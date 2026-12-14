'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const github=require('../web/github'),wb=require('../web/core')
const example=require('./fixtures/release.json')
const reply=data=>({ok:true,json:async()=>data})
test('history requests the first twenty releases and keeps distinct public tags',async()=>{
  const rows=await github.history('owner/repo',{request:async(url,options)=>{
    assert.equal(url,'https://api.github.com/repos/owner/repo/releases?per_page=20')
    assert.equal(options.credentials,'omit')
    return reply([{tag_name:'v3',draft:true},{tag_name:'v2',prerelease:true,published_at:'2026-11-27T00:00:00Z'},
      {tag_name:'stable/1'},{tag_name:'stable/1'},{tag_name:'../bad'},null])
  }})
  assert.deepEqual(rows,[{tag:'v2',prerelease:true,date:'2026-11-27'},{tag:'stable/1',prerelease:false,date:''}])
})
test('history reports invalid response',async()=>{
  await assert.rejects(github.history('valid/repo',{request:async()=>reply({})}),/INVALID_DATA/)
})
test('history handles rate limits',async()=>{
  await assert.rejects(github.history('valid/repo',{request:async()=>({status:429})}),/RATE/)
})
test('history enforces repository syntax',async()=>{
  await assert.rejects(github.history('owner/repo/tree/main',{request:()=>assert.fail()}),/INVALID/)
})
test('catalog contains twelve translated categories, ten unique shortcuts each',()=>{
  require('../web/catalog')
  assert.equal(categories.length,12)
  for(const [i,row]of categories.entries()){
    assert.equal(row.length,3)
    assert.equal(catalog.filter(r=>r[2]===i).length,10)
  }
  for(const entry of catalog.slice(0,6))assert.equal(entry.length,6)
})
test('saved repository names survive reload, including projects outside the directory',()=>{
  let saved='[]'
  const context=vm.createContext({GH:github,memory:{read:()=>saved,save:(_,v)=>{saved=v}},document:{querySelectorAll:()=>[]},$:()=>({})})
  vm.runInContext(fs.readFileSync('web/features.js','utf8'),context)
  vm.runInContext('bookmarks=favorites();toggleStar("Example/Extra");bookmarks=favorites()',context)
  assert.ok(context.hasStar('EXAMPLE/extra'))
  context.toggleStar('example/EXTRA')
  assert.equal(saved,'[]')
  saved='["example/app","../xx","https://github.com/a/b",false]'
  assert.deepEqual(Array.from(context.favorites()),['example/app'])
})
for(const lang of ['zh','en','ja'])test('browser and CLI produce identical Markdown in '+lang,()=>{
  const context=vm.createContext({URL})
  for(const file of ['core','github','table'])vm.runInContext(fs.readFileSync('web/'+file+'.js','utf8'),context)
  const data=github.normalize(example,{repo:'localsend/localsend'})
  const a=context.WhichTable.makeTable(data,lang),b=require('../action/table').makeTable(data,lang)
  assert.equal(a.markdown,b.markdown)
  assert.equal(a.count,b.count)
})
const build=(name,size)=>({...wb.inspect(name),asset:{size}})
test('size deltas have a direction and require matching OS, CPU, format and type',()=>{
  const a=build('App-v1-win-x64.exe',100)
  assert.equal(wb.sizeChange(a,build('App-v2-win-x64.exe',75)),-25)
  assert.equal(wb.sizeChange(a,build('App-v2-win-x64.exe',100)),0)
  assert.equal(wb.sizeChange(a,build('App-v2-win-x64.exe',null)),null)
  assert.equal(wb.sizeChange(a,null),null)
  for(const b of ['App-v2-win-arm64.exe','App-v2-win-x64.zip','App-v2-win-x64-setup.exe','App-v2-linux-x64.zip'])assert.equal(wb.sizeChange(a,build(b,100)),null)
})
for(const [token,os,arch] of [
  ['windowsarm64','windows','arm64'],['windowsamd64','windows','x64'],['winamd64','windows','x64'],
  ['darwinarm64','macos','arm64'],['darwinx64','macos','x64'],['macosarm64','macos','arm64'],
  ['linuxamd64','linux','x64'],['linuxarm64','linux','arm64'],['macosx64','macos','x64']
])test('recognize compact platform names '+token,()=>{
  const r=wb.inspect('Example-'+token+'.zip')
  assert.deepEqual([r.os,r.arch,r.eligible],[os,arch,true])
})
test('generic bit width does not identify a CPU outside scoped rules',()=>{
  assert.equal(wb.inspect('Git-2.48.1-64-bit.exe').arch,'unknown')
  const info=wb.inspect('Git-2.48.1-64-bit.exe','git-for-windows/git')
  assert.equal(info.arch,'x64');assert.equal(info.kind,'installer')
  assert.equal(wb.inspect('MinGit-2.48.1-x64.zip','git-for-windows/git').eligible,false)
})
test('unrecognized and untrusted release links do not leak into exported Markdown',()=>{
  const fake={name:'App-windows-x64.exe',url:'https://example.org/App-windows-x64.exe'}
  const result=require('../web/table').makeTable({assets:[fake],repo:'test/example',tag:'v1'})
  assert.equal(result.count,0)
  assert.ok(!result.markdown.includes('example.org'))
})
