'use strict'
const os=require('node:os')
const {spawnSync}=require('node:child_process')
const {resolve}=require('node:path')
const {query,inputSchema}=require('../web/compat')
const tasks=inputSchema.properties.task.enum
const systems=new Map([['linux','linux'],['win32','windows'],['darwin','macos']])
const MiB=1024**2
const fixture=resolve(__dirname,'../data/ocr.png')
const usage='node agent/cli.js check ['+tasks.join('|')+'] [--json] [--ocr-test]'

function invoke(file,args){
  const p=spawnSync(file,args,{encoding:'utf8',timeout:6000,maxBuffer:16384,windowsHide:true})
  return p.status===0&&!p.error?p.stdout.trim():null
}
function readCards(run){
  const raw=run('nvidia-smi',['--query-gpu=memory.total,memory.free','--format=csv,noheader,nounits'])
  if(!raw)return []
  const result=[]
  for(const line of raw.split(/\r?\n/)){
    const m=/^(\d+)\s*,\s*(\d+)$/.exec(line.trim())
    if(!m)continue
    const totalMiB=Number(m[1]),freeMiB=Number(m[2])
    if(totalMiB>0&&Number.isSafeInteger(totalMiB)&&freeMiB<=totalMiB)result.push({totalMiB,freeMiB})
  }
  return result
}
function host(){
  const limit=process.constrainedMemory()
  return {system:systems.get(os.platform())||'unknown',arch:os.arch(),
    ramMiB:Math.floor(Math.min(os.totalmem(),limit||Infinity)/MiB)}
}
function testOCR(run){
  const version=run('tesseract',['--version'])?.match(/^tesseract\s+([0-9.]+)/i)?.[1]
  if(!version)return {status:'unavailable'}
  const result=run('tesseract',[fixture,'stdout','-l','eng','--psm','7'])
  return {version,status:result===null?'error':result==='WhichBuild 2026'?'passed':'mismatch'}
}
function check(args,device=host(),run=invoke){
  const input=args.filter(a=>!['--ocr-test','--json'].includes(a))
  const task=input[0]??(args.includes('--ocr-test')?'ocr':'subtitles')
  if(input.length>1||!tasks.includes(task)||(args.includes('--ocr-test')&&task!=='ocr'))throw Error(usage)
  const supported=inputSchema.properties.system.enum.includes(device.system)
  const nvidia=supported&&device.system!=='macos'?readCards(run):[]
  const report={task,device,nvidia,nvidiaStatus:nvidia.length?'reported':'unknown',candidates:[],
    scope:'This process host only. Project records are not local tests. Memory comparisons use a snapshot, not a guarantee. GPU detection covers nvidia-smi only. Other GPUs and driver compatibility are unknown.'}
  if(args.includes('--ocr-test'))report.englishLineTest=testOCR(run)
  if(!supported)return report
  const {matches}=query({system:device.system,task})
  for(const t of matches){
    const paths=[]
    for(const backend of t.backends){
      if(backend==='cuda'&&!nvidia.length)continue
      if(backend==='metal'&&device.arch!=='arm64')continue
      const runs=[...t.observations,...(t.referenceRuns||[])].filter(o=>o.backend===backend)
      const comparisons=runs.map(o=>{
        const row={kind:o.kind,device:o.device,version:o.version,model:o.model,precision:o.precision,
          system:o.system??null,source:o.source}
        if(o.vramMB){
          row.vramMB=o.vramMB
          // Compare each card separately. Never pool VRAM or treat RAM as VRAM.
          row.fitsFreeOnAnyCard=nvidia.some(g=>g.freeMiB*MiB>=o.vramMB*1e6)
        }
        if(o.ramMB){
          row.ramMB=o.ramMB
          row.withinRamCapacity=device.ramMiB*MiB>=o.ramMB*1e6
        }
        return row
      })
      paths.push({backend,availability:backend==='cpu'?'cpu':'unverified',comparisons})
    }
    if(paths.length)report.candidates.push({name:t.name,source:t.source,output:t.output,setup:t.setup[0],paths})
  }
  return report
}
function describe(report){
  const {device,nvidia,candidates,englishLineTest}=report
  const lines=['WhichBuild · '+report.task+' · '+device.system+' / '+device.arch+' · RAM '+device.ramMiB+' MiB',
    nvidia.length?nvidia.map((g,i)=>'NVIDIA '+(i+1)+' 空闲 / 总量 '+g.freeMiB+' / '+g.totalMiB+' MiB').join('\n'):
      '未取得 NVIDIA 显存数据，其他显卡状态未知。','以下为项目资料，不能证明能在本机运行。']
  for(const t of candidates){
    lines.push('',t.name+' · '+t.output+' · '+t.setup)
    for(const p of t.paths){
      const label=p.backend.toUpperCase()+(p.availability==='unverified'?'（支持情况待核对）':'')
      if(!p.comparisons.length)lines.push('  '+label+' · 暂无实测')
      for(const o of p.comparisons){
        const mem=o.vramMB?'显存 '+o.vramMB+' MB'+(o.fitsFreeOnAnyCard?'（未超过单卡空闲量）':'（超过单卡空闲量）'):
          o.ramMB?'内存 '+o.ramMB+' MB'+(o.withinRamCapacity?'（未超过总量）':'（超过总量）'):'占用未知'
        lines.push('  '+[label,o.system||'参考值，系统未注明',o.device,o.model,o.precision,mem].filter(Boolean).join(' · '))
      }
    }
    lines.push('  '+t.source)
  }
  if(!candidates.length)lines.push('没有可列出的候选。可手动查询其他计算方式。')
  if(englishLineTest)lines.push('本机单行英文识别测试 · '+englishLineTest.status)
  return lines.join('\n')
}
module.exports={check,describe,usage}
