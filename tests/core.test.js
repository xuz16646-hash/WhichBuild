'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {inspect,rank,detect,available}=require('../web/core')
const {assets}=require('./fixtures/release.json')
const builds=(os,arch,...names)=>rank(names.map(name=>({name})),{os,arch})
const windows=(...names)=>builds('windows','x64',...names).best?.name
for(const [name,os,arch,kind] of [
  ['LocalSend-1.18.2-windows-x86-64.exe','windows','x64','installer'],
  ['PowerToysUserSetup-0.100.0-arm64.exe','windows','arm64','installer'],
  ['ShareX-22.5.0-portable-x64.zip','windows','x64','portable'],
  ['obsidian_1.12.7_amd64.deb','linux','x64','linuxPkg'],
  ['Obsidian-1.15.1.AppImage','linux','unknown','portable'],
  ['Joplin-3.7.24-arm64.DMG','macos','arm64','disk'],
  ['HandBrake-1.9.2-x86_64-Win_GUI.exe','windows','x64','program'],
  ['Example.Win32.x64.zip','windows','x64','archive'],
  ['Example-mac-universal2.dmg','macos','universal','disk'],
  ['Example.macOS.Intel.pkg','macos','x64','installer'],
  ['Example-linux-amd64.tar.gz','linux','x64','archive'],
  ['Example-x86_64-pc-windows-msvc.zip','windows','x64','archive'],
  ['Example-aarch64-apple-darwin.tar.xz','macos','arm64','archive'],
  ['Example-win-ia32.exe','windows','x86','program'],
  ['Example.win-arm64.msixbundle','windows','arm64','installer'],
  ['Example-linux-i686.rpm','linux','x86','linuxPkg'],
  ['Example.linux.x86_64.AppImage','linux','x64','portable'],
  ['Example-armhf-linux.tgz','linux','armv7','archive'],
  ['Example-arm64-v8a.apk','android','arm64','mobile'],
  ['Example-arm64v8.apk','android','arm64','mobile'],
  ['Example-armeabi-v7a.apk','android','armv7','mobile'],
  ['Example-arm32v7.apk','android','armv7','mobile'],
  ['Example-x86_64.apk','android','x64','mobile'],
  ['Example-universal.apk','android','universal','mobile'],
  ['Example-1.4.9.exe','windows','unknown','program'],
  ['Example-Setup-1.2.3.exe','windows','unknown','installer'],
  ['Example-win32.zip','windows','unknown','archive'],
  ['Example.dmg','macos','unknown','disk']
])test('parse '+name,()=>{
  const result=inspect(name,name.startsWith('ShareX')?'ShareX/ShareX':name.startsWith('LocalSend')?'localsend/localsend':'')
  assert.deepEqual([result.os,result.arch,result.kind],[os,arch,kind])
  assert.equal(result.eligible,true)
})
for(const suffix of ['.sig','.sha256','.blockmap','.msi.zip','.nsis.zip','.exe.zip','.pdb','.json','.yml','.exe.asc','-source.zip','-debug.exe','-cli.exe','-symbols.zip','-server.exe','-unsigned.exe','-x86.exe','-rc1.exe','-arm64.exe','-nightly.exe','-AVX2.exe','-linux.zip','-update.exe','-cuda12.exe','-setup.exe.txt','-armv6.zip']){
  test('withhold App-win-x64'+suffix,()=>assert.ok(!windows('App-win-x64'+suffix)))
}
test('prefer installer to archive and unsigned file',()=>{
  assert.equal(windows('App-x64-unsigned.exe','App-win-x64.zip','App-x64-setup.exe'),'App-x64-setup.exe')
})
test('prefer per-user setup',()=>{
  assert.equal(windows('PowerToysSetup-1.0-x64.exe','PowerToysUserSetup-1.0-x64.exe'),'PowerToysUserSetup-1.0-x64.exe')
})
test('do not guess between equivalent builds',()=>{
  const r=builds('windows','x64','A-win-x64.exe','B-win-x64.exe')
  assert.equal(r.best,null);assert.equal(r.tied,true)
})
test('universal mac package works when CPU is private',()=>{
  const r=builds('macos','unknown','Editor-mac-arm64.dmg','Editor-mac-universal.dmg')
  assert.equal(r.best.arch,'universal')
})
test('distro packages and unspecified CPU remain candidates',()=>{
  assert.equal(builds('linux','x64','A-amd64.deb').list[0].state,'possible')
  assert.equal(builds('windows','x64','A.exe').list[0].state,'possible')
  assert.equal(builds('windows','unknown','App-x64.exe').best,null)
})
test('iOS and unknown platforms never get an APK or IPA recommendation',()=>{
  for(const os of ['ios','unknown'])assert.equal(builds(os,'unknown','App-universal.apk','app.ipa').best,null)
})
test('LocalSend fixture across five device configurations',()=>{
  for(const [os,arch,part] of [
    ['windows','x64','x86-64.exe'],['windows','arm64','arm-64.zip'],['linux','x64','x86-64.AppImage'],
    ['android','arm64','arm64v8.apk'],['android','armv7','arm32v7.apk']
  ])assert.ok(rank(assets,{os,arch}).best.name.endsWith(part))
})
test('recommendation invariant across supported settings',()=>{
  for(const [os,arches] of Object.entries(available))for(const arch of arches){
    const {best}=rank(assets,{os,arch})
    if(!best)continue
    assert.equal(best.os,os)
    assert.ok(best.arch==='universal'||(best.arch===arch&&arch!=='unknown'))
    assert.equal(best.eligible,true)
  }
})
test('do not infer Intel from macOS compatibility text',async()=>{
  assert.deepEqual(await detect({userAgent:'Macintosh Intel Mac OS X'}),{os:'macos',arch:'unknown'})
})
test('handle iPad desktop mode',async()=>{
  assert.equal((await detect({userAgent:'Macintosh Intel Mac OS X',maxTouchPoints:5})).os,'ios')
})
test('respect high entropy hints over a frozen user agent',async()=>{
  const nav={userAgent:'Windows NT 10.0 Win64 x64',userAgentData:{getHighEntropyValues:async()=>({architecture:'arm',bitness:'64'})}}
  assert.equal((await detect(nav)).arch,'arm64')
})
test('declined client hints fall back to unknown',async()=>{
  assert.equal((await detect({userAgent:'Android 10 Linux',userAgentData:{getHighEntropyValues:async()=>{throw Error()}}})).arch,'unknown')
})
test('project-specific exceptions do not affect other projects or future versions',()=>{
  const filename='Obsidian-1.15.1.dmg'
  const repo='obsidianmd/obsidian-releases'
  assert.equal(inspect(filename).arch,'unknown')
  assert.equal(inspect(filename,repo).arch,'universal')
  assert.equal(inspect('Obsidian-2.0.0.dmg',repo).arch,'unknown')
  assert.equal(inspect('ShareX-22.5.0-portable-x64.zip','example/project').os,'unknown')
})
