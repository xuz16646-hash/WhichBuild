'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {spawnSync}=require('node:child_process')
const {query,inputSchema}=require('../web/compat')
const entries=require('../agent/tools')
const packageAgent=require('../scripts/package-agent')
const skill=path.resolve('skills/whichbuild')
const match=entries.find(e=>e.command==='match').run
const target={system:'windows',arch:'arm64',repo:'localsend/localsend'}
const files=require('./fixtures/release.json').assets.map(asset=>asset.name)
function run(script,args=[],input='',cwd=process.cwd()){
  const result=spawnSync(process.execPath,[script,...args],{encoding:'utf8',input,cwd})
  assert.equal(result.status,0,result.stderr)
  return result.stdout.trim()
}
function isolated(t){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'whichbuild-'))
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}))
  fs.writeFileSync(path.join(tmp,'package.json'),'{"type":"module"}')
  return tmp
}

test('GitHub skill contains the full standalone package and current runtime',t=>{
  const out=path.join(isolated(t),'whichbuild')
  packageAgent(out)
  const tree=dir=>fs.readdirSync(dir,{recursive:true}).sort()
  assert.deepEqual(tree(skill),tree(out),'Run npm run sync:skill')
  for(const file of tree(out)){
    const src=path.join(out,file)
    if(fs.statSync(src).isFile())
      assert.ok(fs.readFileSync(src).equals(fs.readFileSync(path.join(skill,file))),file+': run npm run sync:skill')
  }
  const md=fs.readFileSync(path.join(skill,'SKILL.md'),'utf8')
  assert.match(md,/^---\r?\nname: whichbuild\r?\ndescription: .{1,1024}\r?\n/)
  for(const {tool} of entries)assert.ok(md.includes(tool.name))
})

test('isolated installation runs the documented MCP exchange from another working directory',t=>{
  const tmp=isolated(t)
  const installed=path.join(tmp,'example project/.agents/skills/whichbuild')
  fs.cpSync(skill,installed,{recursive:true})
  const docs=fs.readFileSync('docs/compatibility.md','utf8')
  const input=docs.split("node agent/mcp.js <<'JSONL'")[1].split('JSONL')[0].trim()+'\n'
  const rows=run(path.join(installed,'agent/mcp.js'),[],input,tmp).split('\n').map(s=>JSON.parse(s))
  assert.deepEqual(rows.map(r=>r.id),[1,2,3,4])
  const [init,list,ai,release]=rows.map(r=>r.result)
  assert.deepEqual(init.serverInfo,{name:'whichbuild',version:require('../package.json').version})
  const cli=(...args)=>JSON.parse(run('agent/cli.js',args,'',installed))
  const commands=cli('tools')
  assert.deepEqual(commands.map(({command,...tool})=>tool),list.tools)
  assert.deepEqual(list.tools.map(tool=>tool.name),['whichbuild_search','whichbuild_match_release_assets'])
  for(const {command,inputSchema} of commands)assert.deepEqual(cli(command,'--help'),inputSchema)
  assert.deepEqual(cli('--help'),inputSchema)
  for(const result of [ai,release])assert.deepEqual(result.structuredContent,JSON.parse(result.content[0].text))
  assert.deepEqual(ai.structuredContent.matches.map(item=>item.name),['whisper.cpp','Whisper'])
  assert.equal(release.structuredContent.best,'App-win-arm64.zip')
  assert.equal(cli('check','ocr','--json').task,'ocr')
})

test('README and skill CLI examples stay executable and agree with the query engine',()=>{
  for(const file of ['README.md','README.zh-CN.md','skills/whichbuild/SKILL.md']){
    const lines=fs.readFileSync(file,'utf8').matchAll(/^node agent\/cli\.js (match|search) '(.+)'\r?$/gm)
    const commands=[]
    for(const [,command,raw] of lines){
      commands.push(command)
      const result=JSON.parse(run('agent/cli.js',[command,raw]))
      if(command==='search')assert.deepEqual(result,query(JSON.parse(raw)))
      else assert.equal(result.best,'App-win-arm64.zip')
    }
    assert.deepEqual(commands,['match','search'])
  }
})

test('release JSON on stdin reuses project rules and keeps ambiguous choices unresolved',()=>{
  const result=JSON.parse(run('agent/cli.js',['match','-'],JSON.stringify({...target,files})))
  assert.equal(result.best,'LocalSend-1.18.2-windows-arm-64.zip')
  assert.equal(result.files[0].kind,'portable')
  assert.equal(result.tied,false)
  assert.equal(match({...target,arch:undefined,files}).best,null)
  const tie=match({...target,files:['A-win-arm64.msi','B-win-arm64.msi']})
  assert.equal(tie.tied,true)
  assert.equal(tie.best,null)
  assert.equal(match({...target,files:['A-win-arm64.msi.sha256','App-win-x64.exe']}).best,null)
})

test('invalid release arguments are rejected before ranking',()=>{
  const valid={...target,files:['App.exe']}
  for(const patch of [{system:'__proto__'},{arch:'armv7'},{org:'extra'},{repo:'https://github.com/org/name'},
    {files:[]},{files:['A','A']},{files:[null]},{files:['../A.exe']},{files:['bad\nname']},
    {files:Array.from({length:501},(_,i)=>String(i))}])assert.throws(()=>match({...valid,...patch}))
  for(const invalid of [null,[],42])assert.throws(()=>match(invalid))
})

test('MCP distinguishes unknown tools and bad arguments without exposing host probes',()=>{
  const call=(id,name,args)=>JSON.stringify({jsonrpc:'2.0',id,method:'tools/call',params:{name,arguments:args}})
  const input=[call(1,'check',{}),call(2,'whichbuild_match_release_assets',{}),
    call(3,'whichbuild_search',{task:'ocr',backend:'cpu'})].join('\n')
  const rows=run('agent/mcp.js',[],input).split('\n').map(line=>JSON.parse(line))
  assert.equal(rows[0].error.code,-32602)
  assert.equal(rows[1].result.isError,true)
  assert.equal(rows[2].result.structuredContent.matches[0].name,'Tesseract')
})
