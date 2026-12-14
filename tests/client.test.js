'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const gh=require('../web/github')
const q=gh.parse('owner/repo')
const asset=(name)=>({name,browser_download_url:gh.download(q.repo,'v1',name),size:1234})
const release={tag_name:'v1',id:123,assets:[asset('Example-windows-x64.exe')]}
const reply=body=>({ok:true,status:200,json:async()=>body})
test('project URLs, release URLs, tags and query strings',()=>{
  for(const s of ['owner/repo','https://github.com/owner/repo.git','github.com/owner/repo/releases/latest','https://github.com/owner/repo/?tab=readme','owner/repo/releases/']) assert.deepEqual(gh.parse(s),q)
  assert.equal(gh.parse('https://github.com/owner/repo/releases/tag/desktop%2Fv1#assets').tag,'desktop/v1')
})
for(const bad of ['','project','owner/..','a/b/wiki','https://other.test/owner/repo','owner/repo/releases/tag/','u/r/releases/tag/%2E%2E','u/r/releases/tag/aa%0Ab','u/r/releases/tag/%GG','u/r/issues/12']){
  test('reject invalid input '+bad,()=>assert.throws(()=>gh.parse(bad),/INVALID/))
}
test('fetch latest from the public endpoint without stored credentials',async()=>{
  const result=await gh.read(q,{request:async(url,opts)=>{
    assert.equal(url,'https://api.github.com/repos/owner/repo/releases/latest')
    assert.equal(opts.credentials,'omit');return reply(release)
  }})
  assert.equal(result.assets[0].url,release.assets[0].browser_download_url)
})
test('tagged URL uses encoded slash and allows explicit pre-release',async()=>{
  const r=await gh.read({...q,tag:'a/v1'},{request:async(url)=>{
    assert.ok(url.endsWith('/tags/a%2Fv1'));return reply({tag_name:'a/v1',assets:[],prerelease:true})
  }})
  assert.equal(r.tag,'a/v1')
})
test('other repo, wrong file, draft and unrequested prerelease excluded',()=>{
  for(const data of [
    {...release,assets:[{...asset('A.zip'),name:'B.zip'}]},
    {...release,assets:[{name:'A.zip',browser_download_url:'https://github.com/o/o/releases/download/v1/A.zip'}]},
    {...release,draft:true},{...release,prerelease:true}
  ])assert.throws(()=>gh.normalize(data,q),/INVALID_DATA/)
})
test('empty release is not a fabricated download',()=>assert.deepEqual(gh.normalize({...release,assets:[]},q).assets,[]))
test('pagination and deduplication',async()=>{
  const many=Array.from({length:100},(_,i)=>asset(i+'.zip'))
  const data=await gh.read(q,{request:async url=>reply(url.endsWith('latest')?{...release,assets:many}:url.endsWith('page=1')?many:[...release.assets,many[0]])})
  assert.equal(data.assets.length,101)
})
for(const [status,code] of [[403,'DENIED'],[429,'RATE'],[404,'NOT_FOUND'],[502,'NETWORK']])test('map HTTP '+status,async()=>{
  await assert.rejects(gh.read(q,{request:async()=>({status})}),new RegExp(code))
})
test('offline network',async()=>{
  await assert.rejects(gh.read(q,{request:async()=>{throw Error('offline')}}),/NETWORK/)
})
test('directory and snapshots remain internally consistent',()=>{
  require('../web/catalog');require('../web/samples');require('../web/i18n')
  assert.equal(catalog.length,120)
  assert.equal(new Set(catalog.map(row=>gh.parse(row[1]).repo.toLowerCase())).size,120)
  for(const entry of catalog.slice(0,6)) assert.ok(samples[entry[1].toLowerCase()])
  for(const line of Object.values(words))assert.equal(line.length,3)
})
test('share links contain only repo and optional tag',()=>{
  const url=gh.projectLink('https://example.org/WhichBuild/?x=1#device','Example/App','test/v1.2+3')
  assert.equal(url,'https://example.org/WhichBuild/#repo=Example%2FApp&tag=test%2Fv1.2%2B3')
  assert.deepEqual(gh.parse(gh.fromFragment(new URL(url).hash)),{repo:'Example/App',tag:'test/v1.2+3'})
  assert.equal(gh.fromFragment('#repo=owner/repo'),'owner/repo')
})
test('ignore unrelated links and reject bad share inputs',()=>{
  assert.equal(gh.fromFragment('#packages'),null)
  assert.throws(()=>gh.fromFragment('#repo=example/project&tag=../tag'))
  assert.throws(()=>gh.fromFragment('#repo=https://github.com/owner/repo'))
})
