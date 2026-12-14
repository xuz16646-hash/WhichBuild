'use strict'
const $ = id => document.getElementById(id)
const esc = value => String(value).replace(/[&<>"']/g, c=>'&#'+c.charCodeAt(0)+';')
const WB = globalThis.WhichBuild, GH = globalThis.ReleaseClient
const memory = {
  read(k) { try {return localStorage.getItem('wb:'+k)} catch {return null} },
  save(k,v) { try {if(v===null)localStorage.removeItem('wb:'+k);else localStorage.setItem('wb:'+k,v)} catch {} }
}
bookmarks=favorites()
const mobile = matchMedia('(max-width:680px)')
let lang = memory.read('lang') || 'zh'
if(!WB.languages.includes(lang)) lang='zh'
let dark=memory.read('theme')==='dark'
let device={os:WB.platform(navigator),arch:'unknown'}
let chosen=false, current=null, task=null
const systemKeys=Object.keys(WB.available)
try {
  const saved=JSON.parse(memory.read('device'))
  if(saved && systemKeys.includes(saved.os) && WB.available[saved.os].includes(saved.arch)) {
    device=saved
    chosen=true
  }
} catch {}
const t = key => words[key]?.[WB.languages.indexOf(lang)] || key
const label = key=>WB.label(key,lang)
const btn = (id,key,style='secondary')=>'<button class="'+style+'" id="'+id+'">'+t(key)+'</button>'
const link = (url,title,style='')=>'<a target="_blank" rel="noopener noreferrer" class="'+style+'" href="'+esc(url)+'">'+title+'</a>'
const tip = (k,txt)=>'<h3>'+t(k)+'</h3><p>'+t(txt)+'</p>'
function modal(title,html){
  $('heading').textContent=title
  $('inside').innerHTML=html
  if(!$('modal').open) $('modal').showModal()
  $('modal').scrollTop=0
}
function close(){ $('modal').close() }
function on(id,fn){ if($(id)) $(id).onclick=fn }
function placeholder(){ $('repo').placeholder=t(mobile.matches?'short':'placeholder') }
function theme(){
  document.documentElement.dataset.mode=dark?'dark':'light'
  $('theme').innerHTML=icon(dark?'sun':'moon')
  $('theme').title=t(dark?'light':'dark')
  $('theme').setAttribute('aria-label',$('theme').title)
}
function translate(){
  document.documentElement.lang=lang==='zh'?'zh-CN':lang
  document.title='WhichBuild · '+t('title')+t('accent')
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t))
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
  for(const [id,key] of Object.entries({language:'language',favorites:'saved',close:'close',reset:'clear',help:'help',repo:'placeholder',device:'edit'})){
    $(id).setAttribute('aria-label',t(key))
    if(id!=='repo') $(id).title=t(key)
  }
  document.querySelectorAll('[data-lang]').forEach(el=>{
    const active=el.dataset.lang===lang
    el.classList.toggle('active',active)
    if(active) $('localeName').textContent=el.textContent
  })
  theme(); placeholder(); showDevice(); paintStars()
  $('cards').innerHTML=catalog.slice(0,6).map(([name,,,...desc],idx)=>
    '<button class="project" data-project="'+idx+'">'+icon(idx)+'<span><b>'+esc(name)+'</b><small>'+esc(desc[WB.languages.indexOf(lang)])+'</small></span></button>').join('')
  render()
}
function showDevice(){
  const arch = device.arch==='unknown'?t('unsure'):label(device.arch)
  const os = device.os==='unknown'?t('unsure'):label(device.os)
  const name=os+(['ios','unknown'].includes(device.os)?'':' · '+arch)
  $('device').innerHTML=icon(device.os)+name+icon('down')
  $('device').setAttribute('aria-label',t('edit')+' '+name)
}
function chooseDevice(){
  function options(values,selected){
    return values.map(k=>'<option value="'+k+'" '+(k===selected?'selected':'')+'>'+(k==='unknown'?t('unsure'):label(k))+'</option>').join('')
  }
  modal(t('edit'),'<label for="os">'+t('system')+'</label><div class="select"><select id="os">'+options(systemKeys,device.os)+'</select>'+icon('down')+'</div>'+
    '<div id="chipwrap"><label for="cpu">'+t('chip')+'</label><div class="select"><select id="cpu"></select>'+icon('down')+'</div></div>'+
    '<p style="margin-top:16px">'+t('guide2p')+'</p><div class="actions">'+btn('auto','auto')+btn('apply','apply','primary')+'</div>')
  function chips(){
    const values=WB.available[$('os').value]
    $('cpu').innerHTML=options(values,$('os').value===device.os?device.arch:'unknown')
    $('chipwrap').hidden=values.length===1
  }
  chips(); $('os').onchange=chips
  on('apply',()=>{
    chosen=true
    device={os:$('os').value,arch:$('cpu').value}
    memory.save('device',JSON.stringify(device))
    close(); showDevice(); render()
  })
  on('auto',async()=>{
    memory.save('device',null); chosen=false; close()
    await autodetect()
  })
}
async function autodetect(){
  if(chosen) return
  const actual=await WB.detect(navigator)
  if(!chosen) { device=actual; showDevice(); render() }
}
function manual(){
  modal(t('manual'),'<p>'+t('paste')+'</p><textarea id="filenames" rows="7" aria-label="'+t('manual')+'" placeholder="App-win-x64.exe&#10;App-arm64.dmg&#10;App-amd64.AppImage" maxlength="160000"></textarea><div role="alert" class="warning" id="pasteError"></div><div class="actions">'+btn('analyze','find','primary')+'</div>')
  on('analyze',()=>{
    const names=[...new Set($('filenames').value.split(/\r?\n/).map(a=>a.trim()).filter(Boolean))]
    if(!names.length||names.length>1000||!names.every(GH.validFile)){
      $('pasteError').textContent=t('invalidPaste'); return
    }
    clear(); close()
    current={mode:'data',data:{assets:names.map(name=>({name}))},local:true}
    render(true)
  })
}
function demo(query,why=''){
  const [tag,items]=samples[query.repo.toLowerCase()]
  const assets=items.map(a=>typeof a==='string'?{name:a}:{name:a[0],size:a[1]})
  current={mode:'data',data:{repo:query.repo,tag,assets},sample:true,why}
  render(true)
}
function clearLink(){
  if(location.hash.startsWith('#repo='))history.replaceState(null,'',location.pathname+location.search)
}
function clear(){
  clearLink()
  task?.abort(); task=null; current=null
  $('repo').value=''; $('reset').hidden=true
  render()
}
async function lookup(value,fromLink=false){
  if(!fromLink) clearLink()
  task?.abort()
  const ctrl=new AbortController()
  task=ctrl
  $('repo').value=value.trim()
  $('reset').hidden=!$('repo').value
  let q
  try {q=GH.parse(value)}
  catch {current={mode:'error',code:'INVALID'}; task=null; render(true); return}
  current={mode:'loading',q}; render(true)
  const timer=setTimeout(()=>ctrl.abort(),12000)
  try {
    const data=await GH.read(q,{signal:ctrl.signal})
    if(task!==ctrl)return
    current={mode:'data',data}
  } catch(e) {
    if(task!==ctrl)return
    const code=words[e.message]?e.message:'NETWORK'
    const example=samples[q.repo.toLowerCase()]
    if(['NETWORK','RATE'].includes(code) && example && (!q.tag||q.tag===example[0])) {
      demo(q,code);return
    }
    current={mode:'error',code,q}
  } finally {
    clearTimeout(timer)
    if(task===ctrl) task=null
  }
  render(true)
}
function unit(bytes) {
  if(!Number.isFinite(bytes))return ''
  const units=['B','KB','MB','GB']
  let i=0
  while(bytes>=1024&&i<3){bytes/=1024;i++}
  return Number(bytes.toFixed(bytes<10?2:1))+' '+units[i]
}
function files(list,open) {
  if(!list.length)return ''
  return '<details '+(open?'open':'')+'><summary>'+t('files')+' ('+list.length+')</summary>'+
    (list.length>5?'<div class="filters"><input type="search" id="fileFilter" placeholder="'+t('filter')+'" aria-label="'+t('filter')+'"><div class="select"><select id="fileType" aria-label="'+t('fileTypes')+'">'+['fileTypes','likely','apps','otherFiles'].map(k=>'<option value="'+k+'">'+t(k)+'</option>').join('')+'</select>'+icon('down')+'</div></div>':'')+
    '<div class="list" id="fileList"></div></details>'
}
function drawRows(list){
  if(!$('fileList'))return
  const filter=$('fileFilter')?.value.toLowerCase().trim()||''
  const type=$('fileType')?.value
  $('fileList').innerHTML=list.filter(a=>a.name.toLowerCase().includes(filter) &&
    (type==='apps'?a.eligible:type==='otherFiles'?!a.eligible:type==='likely'?['match','possible'].includes(a.state):true)).map(a=>{
    const desc=[t(a.state),a.os!=='unknown'&&label(a.os),a.os!=='unknown'&&label(a.arch),!a.hidden&&label(a.kind),unit(a.asset.size)].filter(Boolean).join(' · ')
    const download=a.asset.url?link(a.asset.url,'<span class="sr-only">'+t('download')+' '+esc(a.name)+'</span>'+icon('download')):''
    return '<div class="row"><div><b>'+esc(a.name)+'</b><div class="meta">'+desc+'</div></div>'+download+'</div>'
  }).join('') || '<p class="sub">'+t('empty')+'</p>'
}
function embedLinks(repo,tag){
  const latest=GH.projectLink(location.href,repo)
  const fixed=GH.projectLink(location.href,repo,tag)
  const md='['+t('find')+' · WhichBuild]('+latest+')'
  const line=(id,key,value)=>'<label for="'+id+'">'+t(key)+'</label><input id="'+id+'" readonly value="'+esc(value)+'">'
  modal(t('embed'),'<p>'+t('embedInfo')+'</p>'+line('latest','follow',latest)+line('pinned','pin',fixed)+line('markdown','README · Markdown',md)+'<div class="actions">'+btn('copy','copy','primary')+'</div><p id="copyStatus" role="status"></p>')
  for(const id of ['latest','pinned','markdown'])on(id,()=>$(id).select())
  on('copy',async()=>{
    try{await navigator.clipboard.writeText(md);$('copyStatus').textContent=t('copied')}
    catch{$('markdown').focus();$('markdown').select();$('copyStatus').textContent=t('manualCopy')}
  })
}
function official(repo){
  const url=repo && publisherPages[repo.toLowerCase()]
  return url ? link(url,t('official'),'secondary') : ''
}
function report(s) {
  const {repo,tag,assets,prerelease}=s.data
  const {list,best,tied}=WB.rank(assets,device,repo)
  const storeID=device.os==='ios' && repo && !s.sample && iosListings[repo.toLowerCase()]
  const origin=repo?link(GH.releaseURL({repo,tag}),t('orig')):''
  let html='<div class="sectionTitle"><h2>'+esc(repo||t('local'))+(repo?starMarkup(repo):'')+'</h2>'+(repo?'<span class="meta">'+esc(tag)+' · '+origin+'</span>':'')+'</div>'
  if(s.local)html+='<div class="actions">'+btn('clearLocal','clear')+btn('newLocal','manual')+'</div>'
  if(s.sample)html+='<p class="warning">'+(s.why?t(s.why)+' ':'')+t('snapshot')+'</p>'
  if(repo?.toLowerCase()==='phw/peek')html+='<p class="warning">'+t('archiveNote')+'</p>'
  if(prerelease)html+='<p class="warning">'+t('prerelease')+'</p>'
  html+='<div class="report">'
  if(best){
    const meta=[label(best.os),label(best.arch),label(best.kind),unit(best.asset.size)].filter(Boolean).join(' · ')
    html+='<h3 class="good">'+icon('check')+t('best')+'</h3><p class="name">'+esc(best.name)+'</p><p class="sub">'+meta+'</p><p class="meta">'+t('reason')+'</p>'

  } else {
    let reason='noos'
    if(tied)reason='tieP'
    else if(device.os==='ios')reason='ios'
    else if(!list.length)reason='noAssets'
    else if(repo?.toLowerCase()==='windingwind/zotero-pdf-translate' && list.some(a=>/\.xpi$/i.test(a.name)))reason='extensionNote'
    else if(!list.some(a=>a.eligible))reason='nofiles'
    else if(device.os==='unknown'||device.arch==='unknown')reason='choose'
    else if(list.some(a=>a.state==='possible'))reason='uncertain'
    if(storeID)html+='<h3>'+icon('ios')+t('iosTitle')+'</h3><p class="sub">'+t('iosCopy')+'</p>'
    else html+='<h3>'+t(tied?'tie':'none')+'</h3><p class="sub">'+t(reason)+'</p>'
  }
  html+='<div class="actions">'+(storeID?link('https://apps.apple.com/app/id'+storeID,t('store'),'primary'):'')+(best?.asset.url?link(best.asset.url,icon('download')+t('download'),'primary'):'')+(!best?official(repo):'')+(!best&&list.length?btn('change','edit'):'')+(repo?link(GH.project(repo),t('home'),'secondary'):'')+(s.sample?btn('retry','retry'):'')+'</div></div>'
  if(repo&&!s.sample)html+='<div class="toolrow"><button id="compare">'+icon('compare')+t('compare')+'</button>'+(list.some(a=>a.eligible)?'<button id="showTable">'+icon('table')+t('table')+'</button>':'')+'</div>'
  if(best){
    const type=best.format==='dmg'?'dmg':best.os==='windows'&&best.kind==='installer'?'exe':best.os==='android'?'apk':best.os==='linux'?'linuxTip':'general'
    html+='<details><summary>'+t('install')+'</summary><p class="sub">'+t(type)+'</p></details>'
  }
  html+='<p class="meta">'+t('caution')+'</p>'+files(list,!best && device.os!=='ios')
  if(repo && !s.sample && /^https?:$/.test(location.protocol)) html+='<div class="actions">'+btn('embed','embed','meta')+'</div>'
  $('results').innerHTML=html
  on('embed',()=>embedLinks(repo,tag))
  const star=$('results').querySelector('[data-star]')
  if(star)star.onclick=()=>toggleStar(repo)
  on('compare',()=>compareView(s.data));on('showTable',()=>tableView(s.data))
  on('change',chooseDevice);on('clearLocal',clear);on('newLocal',manual)
  on('retry',()=>lookup($('repo').value))
  if($('fileFilter'))$('fileType').onchange=$('fileFilter').oninput=()=>drawRows(list)
  drawRows(list)
  return storeID?t('iosTitle'):(best?t('best')+' '+best.name:t(tied?'tie':'none'))
}
function render(focus=false) {
  const r=$('results')
  r.hidden=!current
  $('submit').disabled=current?.mode==='loading'
  document.body.classList.toggle('show',!!current)
  r.innerHTML=''
  let say=''
  if(current){
    const {mode,code,q}=current
    if(mode==='loading'){
      say=t('waiting')
      r.innerHTML='<div class="sectionTitle"><h3><span class="spinner"></span>'+say+'</h3>'+btn('stop','cancel')+'</div>'
      on('stop',clear)
    } else if(mode==='error'){
      say=t(code)
      r.innerHTML='<h2>'+t('failure')+'</h2><p class="sub">'+say+'</p><div class="actions">'+(q?official(q.repo)+btn('retry','retry')+link(GH.releaseURL(q),t('orig'),'secondary'):'')+btn('again','manual')+'</div>'
      on('retry',()=>lookup($('repo').value));on('again',manual)
    } else say=report(current)
    if(focus){window.scrollTo(0,0); r.focus({preventScroll:true})}
  }
  $('live').textContent=say
}
function toggleLanguages(show){
  $('locales').hidden=!show
  $('language').setAttribute('aria-expanded',String(show))
}
document.addEventListener('click',e=>{
  const project=e.target.closest('[data-project]')
  if(project) {close();lookup(catalog[Number(project.dataset.project)][1])}
  const choice=e.target.closest('[data-lang]')
  if(choice) {
    lang=choice.dataset.lang;memory.save('lang',lang)
    translate();toggleLanguages(false)
  }
  if(!e.target.closest('.locale'))toggleLanguages(false)
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleLanguages(false)})
on('language',()=>toggleLanguages($('locales').hidden))
on('theme',()=>{dark=!dark;memory.save('theme',dark?'dark':'light');theme()})
on('help',()=>{
  modal(t('help'),tip('guide1','guide1p')+tip('guide2','guide2p')+tip('guide3','guide3p')+btn('demo','demo','primary'))
  on('demo',()=>{clear();close();$('repo').value=catalog[0][1];$('reset').hidden=false;demo(GH.parse($('repo').value))})
})
on('privacy',()=>modal(t('privacy'),'<p>'+t('priv1')+'</p><p>'+t('priv2')+' '+t('stored')+'</p>'))
on('developer',()=>{
  const ext=globalThis.extensionAvailable?'<p><a download href="WhichBuild-Extension.zip">WhichBuild-Extension.zip</a></p>':'<p>'+t('build')+'</p>'
  modal(t('dev'),tip('table','toolGuide')+tip('ext','extP')+ext+tip('GitHub Action','action')+'<code>npm run table -- localsend/localsend '+lang+'</code>')
})
on('close',close)
on('modal',e=>{if(e.target===$('modal')){
  const b=$('modal').getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()
}})
on('device',chooseDevice);on('browse',()=>directory());on('favorites',()=>directory(true));on('manual',manual)
on('reset',()=>{clear();$('repo').focus()})
$('lookup').onsubmit=e=>{e.preventDefault();lookup($('repo').value)}
$('repo').oninput=()=>{
  clearLink()
  $('reset').hidden=!$('repo').value
  if(current){task?.abort();task=null;current=null;render()}
}
mobile.addEventListener('change',placeholder)
translate()
autodetect()

function openLinkedProject(){
  let value
  try{value=GH.fromFragment(location.hash)}
  catch{clear();current={mode:'error',code:'INVALID'};render(true);return}
  if(value)lookup(value,true)
}
window.addEventListener('hashchange',openLinkedProject)
openLinkedProject()
