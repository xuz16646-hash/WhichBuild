'use strict'
;(()=>{
  const db=typeof module==='undefined'?globalThis.WhichBuildData:require('./aidata')
  const fields={
    task:['subtitles','ocr','cutout','upscale','chat'],
    system:['windows','macos','linux'],
    backend:['cpu','cuda','metal','vulkan'],
    interface:['gui','cli','library'],
    output:['srt','segments','text','png','image'],
    repo:db.tools.map(t=>t.repo)
  }
  const inputSchema={type:'object',additionalProperties:false,properties:{
    ...Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,{type:'string',enum:v}])),
    output:{type:'string',enum:fields.output,description:'Use srt for direct subtitle export. Convert segments separately.'},
    repo:{type:'string',enum:fields.repo,description:'One exact repository ID in the bundled AI catalog. Omit for discovery.'},
    vramGB:{type:'number',exclusiveMinimum:0,maximum:1024,description:'Dedicated GPU budget in decimal GB. Omit for CPU and Metal or unified memory.'},
    measuredOnly:{type:'boolean',description:'Only measured inference or smoke tests. If an OS is selected it must be recorded. No guarantee of device or export support.'}
  }}
  function query(q={}){
    if(!q||typeof q!=='object'||Array.isArray(q))throw Error('Expected an object')
    for(const [k,v] of Object.entries(q)){
      const p=Object.hasOwn(inputSchema.properties,k)&&inputSchema.properties[k]
      if(!p || (p.enum?!p.enum.includes(v):k==='measuredOnly'?typeof v!=='boolean':!Number.isFinite(v)||v<=0||v>1024))
        throw Error('Invalid '+k+'; expected '+(p?.enum?.join('|')||p?.type||Object.keys(inputSchema.properties).join('|')))
    }
    if(q.vramGB && ['metal','cpu'].includes(q.backend))throw Error('Omit vramGB for CPU or unified memory')
    if(q.backend==='cuda'&&q.system==='macos'||q.backend==='metal'&&q.system&&q.system!=='macos')
      throw Error('Unsupported backend/system combination')
    const matches=[]
    for(const t of db.tools){
      if(['repo','task','output'].some(k=>q[k]&&t[k]!==q[k])||
         q.system&&!t.systems.includes(q.system)||q.interface&&!t.interfaces.includes(q.interface))continue
      const backends=t.backends.filter(b=> (!q.backend||b===q.backend)&&
        (!q.vramGB||['cuda','vulkan'].includes(b))&&
        !(b==='metal'&&q.system&&q.system!=='macos')&&!(b==='cuda'&&q.system==='macos'))
      if(!backends.length)continue
      // An OS-less benchmark can inform a decision, but cannot prove OS support.
      const runs=t.observations.filter(r=>backends.includes(r.backend))
      const relevant=runs.filter(r=>!q.system||q.system===r.system)
      const referenceRuns=q.system?runs.filter(r=>!r.system):[]
      const observations=relevant.filter(r=>!q.vramGB||r.vramMB<=q.vramGB*1000)
      if(q.measuredOnly&&!observations.length)continue
      const overBudgetRuns=q.vramGB?relevant.filter(r=>r.vramMB>q.vramGB*1000):[]
      const evidence=observations[0]?.kind??(overBudgetRuns.length?'over_budget':
        referenceRuns.length?'reference_only':'unverified')
      const row={...t,backends,observations,evidence}
      if(referenceRuns.length)row.referenceRuns=referenceRuns
      if(overBudgetRuns.length){
        row.overBudgetRuns=overBudgetRuns
        if(!observations.length)row.lowestRecordedMB=Math.min(...overBudgetRuns.map(r=>r.vramMB))
      }
      matches.push(row)
    }
    const rank={local:0,published:0,reference_only:1,unverified:2,over_budget:3}
    matches.sort((a,b)=>rank[a.evidence]-rank[b.evidence])
    return {reviewed:db.reviewed,filters:q,scope:'Local inference after setup. Backend and OS are project-level candidates. Runs apply only to the stated configuration. referenceRuns lack an OS and are outside OS and budget validation. Inference runs do not test subtitle export. Local means tested by the project, not on your device. Memory usage is neither a minimum nor a guarantee. Missing evidence does not imply failure. GPU budget excludes CPU-only paths. Model terms may differ.',matches}
  }
  if(typeof module==='undefined')globalThis.WhichBuildAI={query,inputSchema}
  else module.exports={query,inputSchema}
})()
