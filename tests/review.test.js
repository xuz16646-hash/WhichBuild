'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const github=require('../web/github')
const {inspect,rank}=require('../web/core')
const {makeTable}=require('../web/table')
const device={os:'windows',arch:'x64'}
for(const part of ['uninstall','Uninstaller','unins000','crashpad','install-helper','cleanup','repair','SetupHelper','crashreporter']){
  test('Windows support file is never the installer: '+part,()=>{
    const name='DeskApp-win-x64-'+part+'.exe'
    assert.equal(inspect(name).eligible,false)
    assert.equal(rank([{name}],device).best,null)
    assert.equal(rank([{name},{name:'DeskApp-win-x64.msi'}],device).best.name,'DeskApp-win-x64.msi')
  })
}
test('a library is not a standalone DuckDB download',()=>{
  const name='libduckdb-windows-amd64.zip',repo='duckdb/duckdb',tag='v1.0.0'
  assert.equal(makeTable({repo,tag,assets:[{name,url:github.download(repo,tag,name)}]}).count,0)
})
test('Godot exception is restricted to its stable Windows release',()=>{
  const name='Godot_v4.5.1-stable_win64.exe.zip'
  assert.equal(inspect(name,'godotengine/godot').kind,'portable')
  assert.equal(inspect(name,'other/game').eligible,false)
  assert.equal(inspect('update-x64.exe.zip','godotengine/godot').eligible,false)
})
test('OBS Apple and Intel disk images have distinct targets',()=>{
  const name='OBS-Studio-33.0.3-macOS-Apple.dmg'
  assert.equal(inspect(name).arch,'unknown')
  assert.equal(inspect(name,'obsproject/obs-studio').arch,'arm64')
  assert.equal(rank([{name}],{os:'macos',arch:'x64'},'obsproject/obs-studio').best,null)
})
test('Lite XL is not a lite edition',()=>{
  const name='lite-xl-v2.1.8-windows-x86_64.zip'
  assert.equal(inspect(name,'lite-xl/lite-xl').eligible,true)
  assert.equal(inspect(name,'other/editor').eligible,false)
})
for(const [old,now] of [['pawelsalawa/sqlitestudio','pawelsalawa/letos'],['rocksdanister/lively','lively-community/lively'],['menloresearch/jan','janhq/jan'],['lobehub/lobe-chat','lobehub/lobehub']]){
  test('preserve old tag links for '+old,async()=>{
    const linked=github.fromFragment('#repo='+encodeURIComponent(old)+'&tag=v1')
    assert.deepEqual(github.parse(linked),{repo:now,tag:'v1'})
    const name='app-win-x64.exe'
    const r=await github.read(github.parse(old),{request:async url=>{
      assert.equal(url,'https://api.github.com/repos/'+now+'/releases/latest')
      return {ok:true,status:200,json:async()=>({tag_name:'v1',assets:[{name,browser_download_url:github.download(now,'v1',name)}]})}
    }})
    assert.equal(r.assets.length,1)
    assert.equal(github.checkedURL(github.download('owner/other','v1',name),now,'v1',name),false)
  })
}
for(const [key,value,expected] of [['x-ratelimit-remaining','0','RATE'],['retry-after','30','RATE'],['x-ratelimit-remaining','28','DENIED'],['message','API rate limit exceeded','RATE'],['message','Forbidden','DENIED']]){
  test('classify 403 '+key+' '+value,async()=>{
    const reply={status:403,headers:{get:k=>k===key?value:null},json:async()=>({message:key==='message'?value:''})}
    await assert.rejects(github.read({repo:'test/repo'},{request:async()=>reply}),new RegExp(expected))
  })
}
test('publisher fallbacks only cover catalog repositories',()=>{
  require('../web/catalog')
  for(const [repo,url]of Object.entries(publisherPages)){
    assert.ok(catalog.some(a=>a[1].toLowerCase()===repo))
    assert.equal(new URL(url).protocol,'https:')
  }
})
