/* Manifest V3 content script. Uses only links already rendered by GitHub. */
;(async function () {
  'use strict'
  const wb=globalThis.WhichBuild
  const lang=({zh:'zh',ja:'ja'})[navigator.language.split('-')[0]]||'en'
  const labels={
    zh:['推荐','可选','需确认','选择目标设备','自动检测','依据文件名推断，请核对项目说明'],
    en:['Best match','Matches','Review','Target device','Auto-detect','Based on filenames. Check the release notes.'],
    ja:['おすすめ','一致','要確認','対象端末','自動判定','ファイル名で判定。配布元の情報をご確認ください。']
  }[lang]
  const detected=await wb.detect(navigator)
  let device=detected
  const rendered=new Map()
  function control() {
    const bar=document.createElement('div')
    bar.className='whichbuild-bar'
    const select=document.createElement('select')
    select.setAttribute('aria-label',labels[3])
    const deviceName=d=>wb.label(d.os,lang)+' · '+wb.label(d.arch,lang)
    select.add(new Option(labels[4]+' ('+deviceName(detected)+')','auto'))
    for(const os of ['windows','macos','linux','android']){
      for(const arch of wb.available[os].slice(1)){
        select.add(new Option(deviceName({os,arch}),os+':'+arch))
      }
    }
    select.value=device===detected?'auto':device.os+':'+device.arch
    select.addEventListener('change',()=>{
      const [os,arch]=select.value.split(':')
      device=os==='auto'?detected:{os,arch}
      for(const bar of document.querySelectorAll('.whichbuild-bar select'))bar.value=select.value
      scan()
    })
    const brand=document.createElement('b')
    brand.textContent='WhichBuild'
    const filter=document.createElement('button')
    filter.type='button'
    filter.setAttribute('aria-pressed','false')
    filter.onclick=()=>{
      filter.setAttribute('aria-pressed',String(filter.getAttribute('aria-pressed')!=='true'))
      scan()
    }
    bar.append(brand,select,filter)
    bar.title=labels[5]
    return bar
  }
  function scan(){
    const groups=new Map(),keep=new Set()
    const route=location.pathname.match(/^\/([^/]+\/[^/]+)\/releases(?:\/|$)/)
    if(route){
      const prefix='/'+route[1]+'/releases/download/'
      for(const a of document.querySelectorAll('a[href*="/releases/download/"]')){
        if(a.origin!==location.origin || !a.pathname.startsWith(prefix))continue
        const container=a.closest('ul,ol')
        if(!container || !a.closest('li'))continue
        let name
        try {name=decodeURIComponent(a.pathname.split('/').pop())} catch {continue}
        if(!name)continue
        if(!groups.has(container))groups.set(container,[])
        groups.get(container).push({name,a})
      }
    }
    for(const [list,links] of groups) {
      if(!rendered.get(list)?.isConnected){
        const bar=control()
        list.before(bar)
        rendered.set(list,bar)
      }
      const {best,list:rows}=wb.rank(links,device,route[1])
      const filter=rendered.get(list).querySelector('button')
      const matches=rows.filter(r=>r.state==='match'||r.state==='possible')
      const keepItems=new Set(matches.map(r=>r.asset.a.closest('li')))
      if(!matches.length)filter.setAttribute('aria-pressed','false')
      filter.disabled=!matches.length
      const reduced=filter.getAttribute('aria-pressed')==='true'
      const captions={en:['Matches & candidates','Show all'],zh:['只看匹配与候选','显示全部'],ja:['一致と候補のみ','すべて表示']}[lang]
      const caption=reduced?captions[1]:captions[0]+' ('+matches.length+')'
      if(filter.textContent!==caption)filter.textContent=caption
      for(const child of list.children){
        if(child.tagName==='LI')child.classList.toggle('whichbuild-skip',reduced&&!keepItems.has(child))
      }
      for(const row of rows){
        const a=row.asset.a
        if(!['possible','match'].includes(row.state))continue
        const key=best===row?0:row.state==='match'?1:2
        let badge=a.nextElementSibling
        if(!badge?.classList.contains('whichbuild-label')){
          badge=document.createElement('span')
          badge.className='whichbuild-label'
          a.after(badge)
        }
        keep.add(badge)
        const text=labels[key]+' · '+wb.label(row.kind,lang)
        if(badge.textContent!==text)badge.textContent=text
        badge.title=labels[5]
        badge.dataset.rank=String(key)
      }
    }
    for(const [list,bar] of rendered)if(!groups.has(list)){
      bar.remove()
      for(const child of list.children)child.classList.remove('whichbuild-skip')
      rendered.delete(list)
    }
    for(const el of document.querySelectorAll('.whichbuild-label'))if(!keep.has(el))el.remove()
  }
  let queued=false
  const observer=new MutationObserver(()=>{
    if(queued)return
    queued=true
    requestAnimationFrame(()=>{queued=false;scan()})
  })
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']})
  document.addEventListener('turbo:load',scan)
  scan()
})()
