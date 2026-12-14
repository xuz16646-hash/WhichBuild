/* Extra release workflows. Keep catalog filters local and fetch release history on demand. */
function favorites(){
  try{
    const rows=JSON.parse(memory.read('favorites')||'[]')
    return Array.isArray(rows)?[...new Set(rows.filter(v=>{
      try{return typeof v==='string' && GH.parse(v).repo===GH.canonical(v)}catch{return false}
    }).map(GH.canonical))]:[]
  }catch{return []}
}
let bookmarks
function hasStar(repo){return bookmarks.some(x=>x.toLowerCase()===repo.toLowerCase())}
function starMarkup(repo){
  const saved=hasStar(repo)
  const title=t(saved?'removeFav':'addFav')+' · '+repo
  return '<button class="favorite" data-star="'+esc(repo)+'" title="'+esc(title)+'" aria-label="'+esc(title)+'" aria-pressed="'+saved+'">'+icon('star')+'</button>'
}
function paintStars(){
  document.querySelectorAll('[data-star]').forEach(el=>{
    const active=hasStar(el.dataset.star)
    el.setAttribute('aria-pressed',String(active))
    el.title=t(active?'removeFav':'addFav')+' · '+el.dataset.star
    el.setAttribute('aria-label',el.title)
  })
  $('savedCount').textContent=bookmarks.length||''
}
function toggleStar(repo){
  bookmarks=hasStar(repo)?bookmarks.filter(x=>x.toLowerCase()!==repo.toLowerCase()):[repo,...bookmarks]
  memory.save('favorites',JSON.stringify(bookmarks))
  paintStars()
}
function directory(favs=false){
  const col=WB.languages.indexOf(lang)
  let category=-1,page=0
  const per=12
  modal(t('library'),' <div class="tabs"><button id="allTab">'+t('library')+' · '+catalog.length+'</button><button id="savedTab">'+icon('star')+t('saved')+'</button></div>'+
    '<div class="finder">'+icon('search')+'<input type="search" id="dirSearch" placeholder="'+t('search')+'" aria-label="'+t('search')+'"></div>'+
    '<div id="categories"></div><div id="entries"></div><div id="pages"></div>')
  $('modal').classList.add('wide')
  $('modal').addEventListener('close',()=>$('modal').classList.remove('wide'),{once:true})
  $('categories').innerHTML=[t('any'),...categories.map(c=>c[col])].map((c,i)=>'<button data-cat="'+(i-1)+'">'+c+'</button>').join('')
  function refresh(){
    $('allTab').setAttribute('aria-pressed',String(!favs))
    $('savedTab').setAttribute('aria-pressed',String(favs))
    $('categories').hidden=favs
    $('categories').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.cat===category)))
    const term=$('dirSearch').value.trim().toLowerCase()
    const rows=favs?bookmarks.map(repo=>catalog.find(r=>r[1].toLowerCase()===repo.toLowerCase())||[repo.split('/')[1],repo,-1]):catalog
    const selected=rows.filter(row=>(favs||category===-1||row[2]===category)&&[row[0],row[1],...row.slice(3),...(categories[row[2]]||[])].join(' ').toLowerCase().includes(term))
    const pages=Math.max(1,Math.ceil(selected.length/per))
    page=Math.min(page,pages-1)
    $('entries').innerHTML=selected.slice(page*per,(page+1)*per).map(row=>{
      const [name,repo,cat]=row
      const idx=catalog.indexOf(row)
      const mark=idx>=0&&idx<6?icon(idx):'<span class="initial tone'+(Math.max(0,cat)%6)+'">'+esc(Array.from(name)[0].toUpperCase())+'</span>'
      return '<div class="entry"><button data-open="'+esc(repo)+'" title="'+esc(repo)+'">'+mark+'<span><b>'+esc(name)+'</b><small>'+esc(repo)+'</small></span></button>'+starMarkup(repo)+'</div>'
    }).join('')||'<p class="empty">'+t(favs&&!bookmarks.length?'noFav':'empty')+'</p>'
    $('pages').innerHTML='<span class="meta" role="status">'+selected.length+' '+t('matches')+'</span>'+(pages>1?'<div>'+btn('before','prev')+'<span>'+ (page+1)+' / '+pages+'</span>'+btn('after','next')+'</div>':'')
    if(pages>1){
      $('before').disabled=page===0;$('after').disabled=page===pages-1
      on('before',()=>{page--;refresh();$('modal').scrollTop=0})
      on('after',()=>{page++;refresh();$('modal').scrollTop=0})
    }
  }
  function reset(saved){favs=saved;page=0;category=-1;$('dirSearch').value='';refresh()}
  on('allTab',()=>reset(false));on('savedTab',()=>reset(true))
  $('dirSearch').oninput=()=>{page=0;refresh()}
  on('categories',e=>{
    const b=e.target.closest('[data-cat]')
    if(b){category=+b.dataset.cat;page=0;refresh()}
  })
  on('entries',e=>{
    const b=e.target.closest('[data-open]'),star=e.target.closest('[data-star]')
    if(b){close();lookup(b.dataset.open)}
    if(star){toggleStar(star.dataset.star);if(favs)refresh()}
  })
  refresh()
  if(!mobile.matches)$('dirSearch').focus()
}
function tableView(data){
  modal(t('table'),'<p>'+esc(data.repo)+' · '+esc(data.tag)+'</p><p>'+t('tableIntro')+'</p>'+
    '<div class="select"><select id="tableLang" aria-label="'+t('tableLang')+'">'+WB.languages.map((l,i)=>'<option value="'+l+'">'+['简体中文','English','日本語'][i]+'</option>').join('')+'</select>'+icon('down')+'</div>'+
    '<label for="md">Markdown</label><textarea readonly id="md" dir="ltr" rows="9"></textarea><div class="actions">'+btn('saveMd','mdSave')+btn('copyMd','copy','primary')+'</div><div id="statusMd" class="meta" role="status"></div>')
  $('tableLang').value=lang
  function generate(){
    let result
    try{result=WhichTable.makeTable(data,$('tableLang').value)}catch{result={markdown:t('TOO_MANY'),count:0}}
    $('md').value=result.markdown
    $('saveMd').disabled=$('copyMd').disabled=!result.count
    $('statusMd').textContent=result.count?result.count+' '+t('packages'):result.markdown
  }
  $('tableLang').onchange=generate
  on('saveMd',()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([$('md').value+'\n'],{type:'text/markdown;charset=utf-8'}))
    a.download=data.repo.split('/')[1]+'-'+data.tag.replace(/[^a-z0-9._-]/gi,'_')+'-'+$('tableLang').value+'.md'
    document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  })
  on('copyMd',async()=>{
    const status=$('statusMd'),area=$('md')
    try{await navigator.clipboard.writeText(area.value);status.textContent=t('copied')}
    catch{area.focus();area.select();status.textContent=t('manualCopy')}
  })
  generate()
}
function comparisonPanel(data,key,date){
  const {best,tied,list}=WB.rank(data.assets,device,data.repo)
  const packages=list.filter(r=>r.eligible)
  const systems=Array.from(new Set(packages.map(a=>label(a.os))))
  const html='<article><div class="meta">'+t(key)+'</div><h3>'+esc(data.tag)+'</h3><small class="'+(data.prerelease?'warning':'good')+'">'+t(data.prerelease?'beta':'stable')+(date?' · '+esc(date):'')+'</small>'+
    '<p>'+packages.length+' '+t('packages')+'</p><div class="meta">'+t('supported')+'</div><p>'+(systems.join(' · ')||'—')+'</p>'+
    '<div class="meta">'+t('matchHere')+'</div><p>'+ (best?esc(best.name)+'<br>'+unit(best.asset.size):t(tied?'tie':'none'))+'</p>'+
    link(GH.releaseURL(data),t('orig'))+'</article>'
  return {html,best}
}
async function compareView(data){
  const loading='<div class="actions"><span class="spinner"></span>'+t('waiting')+'</div>'
  modal(t('compare'),'<p>'+esc(data.repo)+' · '+label(device.os)+' · '+label(device.arch)+'</p><p>'+t('releaseHelp')+'</p><div id="history">'+loading+'</div>')
  const dialog=$('modal'),host=$('history')
  dialog.classList.add('wide')
  let ctrl
  dialog.addEventListener('close',()=>{ctrl?.abort();dialog.classList.remove('wide')},{once:true})
  const cache=new Map()
  const fail=e=>'<p class="warning">'+t(['NETWORK','NOT_FOUND','RATE','DENIED','INVALID_DATA','TOO_MANY'].includes(e.message)?e.message:'NETWORK')+'</p>'
  async function timed(fetcher){
    ctrl?.abort()
    const c=ctrl=new AbortController()
    const timer=setTimeout(()=>c.abort(),15000)
    try{return await fetcher(c.signal)}finally{clearTimeout(timer)}
  }
  let list
  try{list=await timed(signal=>GH.history(data.repo,{signal}))}
  catch(e){host.innerHTML=fail(e)+link(GH.releaseURL(data),t('orig'));return}
  if(!host.isConnected||!dialog.open)return
  const options=list.filter(r=>r.tag!==data.tag)
  if(!options.length){host.innerHTML='<p>'+t('single')+'</p>'+link(GH.project(data.repo)+'/releases',t('orig'));return}
  host.innerHTML='<div class="select"><select id="version" aria-label="'+t('target')+'">'+options.map((r,i)=>'<option value="'+i+'">'+esc(r.tag)+' · '+t(r.prerelease?'beta':'stable')+(r.date?' · '+r.date:'')+'</option>').join('')+'</select>'+icon('down')+'</div><div id="comparison" aria-live="polite"></div>'
  const picker=$('version'),output=$('comparison')
  picker.value=String(Math.max(0,options.findIndex(r=>!r.prerelease)))
  let seq=0
  async function compare(){
    const n=++seq, opt=options[+picker.value]
    ctrl?.abort()
    output.innerHTML=loading
    try {
      const other=cache.get(opt.tag)||await timed(signal=>GH.read({repo:data.repo,tag:opt.tag},{signal}))
      if(seq!==n||!output.isConnected||!dialog.open)return
      cache.set(opt.tag,other)
      const a=comparisonPanel(data,'base',list.find(r=>r.tag===data.tag)?.date)
      const b=comparisonPanel(other,'target',opt.date)
      const delta=WB.sizeChange(a.best,b.best)
      output.innerHTML='<div class="sides">'+a.html+b.html+'</div>'+(delta===null?'':'<p>'+t('difference')+' '+(delta>0?'+':delta<0?'−':'')+unit(Math.abs(delta))+'</p>')+
        '<div class="actions">'+btn('switchVersion','switchTo','primary')+'</div>'
      on('switchVersion',()=>{
        close();clearLink();$('repo').value=GH.releaseURL(other);$('reset').hidden=false
        current={mode:'data',data:other};render(true)
      })
    }catch(e){if(seq===n)output.innerHTML=fail(e)+link(GH.releaseURL({repo:data.repo,tag:opt.tag}),t('orig'))}
  }
  picker.onchange=compare
  compare()
}
