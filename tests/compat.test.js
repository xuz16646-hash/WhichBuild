'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
const db=require('../web/aidata')
const {query,inputSchema}=require('../web/compat')
const common={task:'subtitles',output:'srt',vramGB:8,measuredOnly:true}
const run=(script,args=[],input='')=>spawnSync(process.execPath,[require.resolve('../agent/'+script),...args],{input,encoding:'utf8'})
test('all tools have sources, valid dimensions and localized setup',()=>{
  assert.equal(new Set(db.tools.map(t=>t.repo)).size,db.tools.length)
  for(const t of db.tools){
    assert.equal(t.source,'https://github.com/'+t.repo)
    assert.equal(t.setup.length,3)
    for(const k of ['task','output','interfaces','systems','backends']){
      const values=[].concat(t[k])
      assert.ok(values.length)
      for(const v of values)assert.ok(inputSchema.properties[k.replace(/s$/,'')].enum.includes(v))
    }
    for(const r of t.observations){
      assert.ok(t.backends.includes(r.backend)&&r.device&&r.model&&r.version)
      if(r.kind==='local'){
        assert.equal(r.expected,r.actual)
        assert.ok(r.command&&require('node:fs').existsSync(r.source))
      }else{
        assert.equal(r.kind,'published')
        assert.match(r.source,/^https:\/\//)
        assert.ok(r.seconds>0&&(r.backend==='cpu'?r.ramMB:r.vramMB)>0)
      }
    }
  }
})
test('8 GB direct SRT results omit segment-only APIs and undocumented runs',()=>{
  const rows=query(common).matches
  assert.deepEqual(rows.map(t=>t.name),['whisper.cpp','Whisper'])
  assert.deepEqual(rows.map(t=>t.observations[0].vramMB),[4127,4708])
})
test('GUI is available but unverified',()=>{
  const [item]=query({...common,interface:'gui',measuredOnly:false}).matches
  assert.equal(item.evidence,'unverified')
})
test('3 GB permits a single recorded configuration',()=>{
  const rows=query({task:'subtitles',vramGB:3,measuredOnly:true}).matches
  assert.equal(rows.length,1)
  assert.deepEqual(rows[0].observations.map(r=>r.vramMB),[2926])
})
test('over-budget is distinct from unknown and preserves evidence',()=>{
  const row=query({repo:'openai/whisper',vramGB:2}).matches[0]
  assert.equal(row.evidence,'over_budget')
  assert.equal(row.overBudgetRuns[0].vramMB,4708)
  assert.equal(row.observations.length,0)
})
test('CPU RAM is distinct and a Linux smoke test cannot prove Windows',()=>{
  assert.equal(query({backend:'cpu',task:'subtitles',measuredOnly:true}).matches.length,3)
  assert.equal(query({task:'ocr',system:'windows',measuredOnly:true}).matches.length,0)
  assert.equal(query({task:'ocr',system:'linux'}).matches[0].evidence,'local')
})
test('unified memory has no NVIDIA results',()=>{
  assert.equal(query({system:'macos',backend:'metal',measuredOnly:true}).matches.length,0)
  assert.equal(query({system:'macos',vramGB:8,task:'subtitles'}).matches.length,0)
})
test('reject invalid queries',()=>{
  for(const q of [{vramGB:-1},{vramGB:'8'},{measuredOnly:1},{backend:'cpu',vramGB:8},{system:'linux',backend:'metal'},{constructor:1},null,[]])assert.throws(()=>query(q))
})
test('CLI round trip and bad input',()=>{
  assert.deepEqual(JSON.parse(run('cli',[JSON.stringify(common)]).stdout),query(common))
  assert.equal(run('cli',['{']).status,2)
})
test('MCP initialize, notification, list, call, malformed line and recovery',()=>{
  const request=(method,id,params)=>JSON.stringify({jsonrpc:'2.0',id,method,params})
  const call=(id,args)=>request('tools/call',id,{name:'whichbuild_search',arguments:args})
  const proc=run('mcp',[],[request('initialize',1,{protocolVersion:'2025-06-18'}),request('notifications/initialized'),request('tools/list',2),call(3,common),'{',call(4,{task:'bad'}),request('ping',5)].join('\n')+'\n')
  assert.equal(proc.status,0)
  const rows=proc.stdout.trim().split('\n').map(s=>JSON.parse(s))
  assert.deepEqual(rows.map(r=>r.id),[1,2,3,null,4,5])
  assert.equal(rows[0].result.protocolVersion,'2025-06-18')
  assert.deepEqual(rows[1].result.tools[0].inputSchema,inputSchema)
  assert.deepEqual(JSON.parse(rows[2].result.content[0].text),query(common))
  assert.equal(rows[3].error.code,-32700)
  assert.equal(rows[4].result.isError,true)
})
