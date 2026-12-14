'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {generate,makeTable}=require('../action/table')
const gh=require('../web/github')
const main=require('../action/run')
const file='tests/fixtures/release.json'
const source='localsend/localsend'
for(const [lang,title] of [['zh','处理器'],['en','Processor'],['ja','CPU']])test('table in '+lang,async()=>{
  const {markdown,count}=await generate({file,source,lang})
  assert.equal(count,13)
  assert.ok(markdown.includes(title))
  assert.doesNotMatch(markdown,/unsigned|CLI-/)
  assert.match(markdown,/v1\.18\.2\/LocalSend-1.18.2-windows-x86-64.exe/)
})
test('only supported languages',async()=>assert.rejects(generate({file,source,lang:'zzz'})))
test('empty asset list',()=>assert.equal(makeTable({assets:[]}).count,0))
test('Markdown table preserves punctuation without creating extra cells',()=>{
  const name='Example-x64-Windows-[a]|(b).exe'
  const r=makeTable({repo:source,tag:'v1',assets:[{name,url:gh.download(source,'v1',name)}]})
  assert.equal(r.count,1)
  assert.equal(r.markdown.split('\n')[2].split('|').length,6)
  assert.match(r.markdown,/%28b%29/)
})
test('action writes deterministic table and count to job files', async t=>{
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'wb-'))
  t.after(()=>fs.rmSync(folder,{recursive:true,force:true}))
  const env={GITHUB_WORKSPACE:process.cwd(),GITHUB_OUTPUT:path.join(folder,'output'),
    GITHUB_STEP_SUMMARY:path.join(folder,'summary'),INPUT_FILE:file,INPUT_LANGUAGE:'zh',INPUT_REPOSITORY:source}
  await main(env)
  const plain=fs.readFileSync(env.GITHUB_OUTPUT,'utf8')
  const summary=fs.readFileSync(env.GITHUB_STEP_SUMMARY,'utf8')
  const [count,begin]=plain.split('\n')
  assert.equal(count,'count=13')
  assert.ok(plain.endsWith(summary+begin.split('<<')[1]+'\n'))
  assert.ok(summary.includes('安装版'))
})
test('extension manifest and package share the version',()=>{
  const ext=require('../extension/manifest.json')
  assert.equal(ext.version,require('../package.json').version)
  assert.equal(ext.manifest_version,3)
  assert.equal(ext.permissions,undefined)
})
