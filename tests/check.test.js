'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
const {query}=require('../web/compat')
const {check,describe}=require('../agent/check')
const win={system:'windows',arch:'x64',ramMiB:16384}
const paths=report=>report.candidates.flatMap(x=>x.paths)
const gpuRuns=r=>paths(r).filter(p=>p.backend==='cuda').flatMap(p=>p.comparisons)
test('OS-less results are reference only even for NVIDIA hardware',()=>{
  const q={task:'subtitles',system:'windows',backend:'cuda',vramGB:8}
  const rows=query(q).matches
  assert.equal(rows.length,4)
  assert.equal(rows[0].evidence,'reference_only')
  assert.ok(rows[0].referenceRuns.every(o=>o.backend==='cuda'&&!o.system))
  assert.ok(rows.every(x=>!x.observations.length))
  assert.deepEqual(query({...q,measuredOnly:true}).matches,[])
})
test('a known and different OS is never a reference match',()=>{
  const row=query({system:'windows',task:'ocr'}).matches[0]
  assert.equal(row.evidence,'unverified')
  assert.equal(row.referenceRuns,undefined)
})
test('across supported filters measuredOnly respects all specified OS and backend fields',()=>{
  for(const system of [undefined,'windows','linux','macos']){
    for(const backend of [undefined,'cpu','cuda','vulkan','metal']){
      if(system==='macos'&&backend==='cuda'||system&&system!=='macos'&&backend==='metal')continue
      const matches=query({...(system&&{system}),...(backend&&{backend}),measuredOnly:true}).matches
      for(const row of matches)assert.ok(row.observations.length&&row.observations.every(o=>
        (!system||system===o.system)&&(!backend||backend===o.backend)))
    }
  }
})
test('partial budget matches keep other runs separate',()=>{
  const row=query({repo:'SYSTRAN/faster-whisper',vramGB:3}).matches[0]
  assert.equal(row.evidence,'published')
  assert.deepEqual(row.observations.map(r=>r.vramMB),[2926])
  assert.deepEqual(row.overBudgetRuns.map(r=>r.vramMB),[4525])
})
test('missing or invalid CSV cannot become a CUDA recommendation',()=>{
  for(const raw of [null,'','N/A, 123','12, 15','-1, -2','8192, 6400, ID']){
    const r=check([],win,()=>raw)
    assert.equal(r.nvidiaStatus,'unknown')
    assert.ok(!paths(r).some(p=>p.backend==='cuda'))
    assert.doesNotMatch(JSON.stringify(r),/6400, ID/)
  }
})
test('two simulated 2 GiB cards are not a 4 GiB card',()=>{
  const r=check(['subtitles'],win,()=> '2048, 2048\r\n2048, 2048')
  assert.equal(r.nvidia.length,2)
  assert.ok(gpuRuns(r).length&&gpuRuns(r).every(o=>o.fitsFreeOnAnyCard===false))
  assert.match(describe(r),/超过单卡空闲量/)
})
test('memory comparison uses free MiB, not total, and converts reported MB',()=>{
  const r=check([],win,()=> '8192, 2800')
  assert.deepEqual(gpuRuns(r).filter(o=>o.fitsFreeOnAnyCard).map(o=>o.vramMB),[2926])
  assert.ok(gpuRuns(r).every(o=>o.system===null))
})
test('low memory warning and GPU availability are independent',()=>{
  const r=check([],{...win,ramMiB:900},()=> '8192, 8192')
  assert.ok(gpuRuns(r).every(o=>o.fitsFreeOnAnyCard))
  assert.match(describe(r),/超过总量/)
})
test('macOS arm64: no probe, no dedicated VRAM claim',()=>{
  const r=check([],{...win,arch:'arm64',system:'macos'},()=>assert.fail())
  assert.ok(paths(r).some(p=>p.backend==='metal'&&p.availability==='unverified'))
  assert.equal(r.nvidiaStatus,'unknown')
})
test('ordinary check invokes only a bounded GPU memory query',()=>{
  const calls=[]
  const r=check(['ocr','--json'],win,(cmd,args)=>{calls.push([cmd,...args]);return null})
  assert.deepEqual(calls,[['nvidia-smi','--query-gpu=memory.total,memory.free','--format=csv,noheader,nounits']])
  assert.equal(r.englishLineTest,undefined)
  assert.deepEqual(Object.keys(r.device).sort(),['arch','ramMiB','system'])
})
test('optional English line test distinguishes absence, failure, mismatch and pass',()=>{
  for(const [version,line,status] of [[null,null,'unavailable'],['5.5.0',null,'error'],['5.5.0','bad','mismatch'],['5.5.0','WhichBuild 2026','passed']]){
    const r=check(['--ocr-test'],win,(cmd,args)=>cmd==='nvidia-smi'?null:
      args[0]==='--version'&&version?'tesseract '+version:line)
    assert.equal(r.englishLineTest.status,status)
  }
})
test('invalid flags fail before invoking external programs',()=>{
  for(const args of [['subtitles','--ocr-test'],['--upload'],['ocr','chat']]){
    assert.throws(()=>check(args,win,()=>assert.fail()),/node agent/)
  }
})
test('CLI local check returns parseable JSON',()=>{
  const p=spawnSync(process.execPath,[require.resolve('../agent/cli'),'check','chat','--json'],{encoding:'utf8'})
  assert.equal(p.status,0)
  assert.equal(JSON.parse(p.stdout).task,'chat')
})
