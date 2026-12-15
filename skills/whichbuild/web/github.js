/* A read-only, unauthenticated GitHub Releases client shared by Web and CLI. */
(function(root, make) {
  if(typeof module==='object' && module.exports) module.exports=make()
  else root.ReleaseClient=make()
})(globalThis,function(){
  'use strict'
  function fail(code) {throw new Error(code)}
  const validTag=t=>typeof t==='string' && t.length>0 && t.length<=240 && !/[\s\x00-\x1f\x7f?#\\]/u.test(t) && t.split('/').every(p=>p && p!=='.' && p!=='..')
  const validFile=name=>typeof name==='string' && name && name.length<=400 && !/[\x00-\x1f\x7f/\\\u202a-\u202e\u2066-\u2069]/u.test(name) && name!=='.' && name!=='..'
  function decode(value) { try { return decodeURIComponent(value) } catch { fail('INVALID') } }
  const moved=new Map([
    ['pawelsalawa/sqlitestudio','pawelsalawa/letos'],
    ['rocksdanister/lively','lively-community/lively'],
    ['menloresearch/jan','janhq/jan'],
    ['lobehub/lobe-chat','lobehub/lobehub']
  ])
  function canonical(repo){return moved.get(repo.toLowerCase())||repo}
  function parse(value) {
    let raw=String(value).trim()
    if(!raw || raw.length>1200 || /[\s\\]/u.test(raw)) fail('INVALID')
    const host=/^(?:https?:\/\/)?(?:www\.)?github\.com\//i
    if(host.test(raw)) raw=raw.replace(host,'').split(/[?#]/)[0]
    const [owner,project,section,mode,...rest]=raw.replace(/\/+$/,'').split('/')
    const repo=(project||'').replace(/\.git$/i,'')
    if(!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(owner) || !/^[\w.-]{1,100}$/.test(repo) || /^\.+$/.test(repo)) fail('INVALID')
    let tag=''
    if(section!==undefined) {
      if(section!=='releases') fail('INVALID')
      if(mode==='tag') {
        tag=decode(rest.join('/'))
        if(!validTag(tag)) fail('INVALID')
      } else if((mode!==undefined && mode!=='latest')||rest.length) fail('INVALID')
    }
    return {repo:canonical(owner+'/'+repo),tag}
  }
  const enc=encodeURIComponent
  function project(repo) {return 'https://github.com/'+repo}
  function releaseURL({repo,tag}) {return project(repo)+'/releases'+(tag?'/tag/'+enc(tag):'')}
  function download(repo,tag,name) {return project(repo)+'/releases/download/'+enc(tag)+'/'+enc(name)}
  // Links must point to this repo, this tag and the exact named asset.
  function checkedURL(url,repo,tag,name) {
    if(typeof url!=='string' || !url.startsWith('https://github.com/')) return false
    try {
      const u=new URL(url), prefix='/'+repo.toLowerCase()+'/releases/download/'
      if(u.search || u.hash || !u.pathname.toLowerCase().startsWith(prefix)) return false
      const tail=u.pathname.slice(prefix.length).split('/')
      return decodeURIComponent(tail.pop())===name && decodeURIComponent(tail.join('/'))===tag
    } catch {return false}
  }
  function normalize(raw,query) {
    const {repo,tag}=query
    if(parse(repo).repo!==repo || !Array.isArray(raw?.assets) || !validTag(raw.tag_name) || (tag && raw.tag_name!==tag) || raw.draft || (!tag && raw.prerelease)) fail('INVALID_DATA')
    const assets=[],seen=new Set()
    for(const a of raw.assets) {
      if(!validFile(a?.name) || a.state && a.state!=='uploaded' || seen.has(a.name)) continue
      if(!checkedURL(a.browser_download_url,repo,raw.tag_name,a.name)) continue
      seen.add(a.name)
      assets.push({name:a.name,size:Number.isSafeInteger(a.size)&&a.size>=0?a.size:null,url:a.browser_download_url})
    }
    if(raw.assets.length && !assets.length) fail('INVALID_DATA')
    return {repo,tag:raw.tag_name,assets,prerelease:!!raw.prerelease}
  }
  function transport(query,{signal,request=globalThis.fetch}={}) {
    const {repo,tag}=query
    if (parse(repo).repo!==repo || (tag && !validTag(tag))) fail('INVALID')
    const api='https://api.github.com/repos/'+repo+'/releases'
    async function get(endpoint) {
      let r
      try { r=await request(api+(endpoint.startsWith('?')?'':'/')+endpoint,{signal,credentials:'omit',referrerPolicy:'no-referrer',headers:{Accept:'application/vnd.github+json'}}) }
      catch(e){ if(signal?.aborted) throw e; fail('NETWORK') }
      if(r.status===404) fail('NOT_FOUND')
      if(r.status===429)fail('RATE')
      if(r.status===403){
        const header=k=>r.headers?.get?.(k)
        if(header('x-ratelimit-remaining')==='0'||header('retry-after'))fail('RATE')
        let message=''
        try{message=(await r.json()).message||''}catch{}
        if(/rate limit/i.test(message))fail('RATE')
        fail('DENIED')
      }
      if(!r.ok) fail('NETWORK')
      try{return await r.json()}catch{fail('INVALID_DATA')}
    }
    return get
  }
  async function history(repo,options={}){
    const get=transport({repo},options)
    const raw=await get('?per_page=20')
    if(!Array.isArray(raw))fail('INVALID_DATA')
    const seen=new Set(), releases=[]
    for(const item of raw){
      if(!validTag(item?.tag_name)||item.draft||seen.has(item.tag_name))continue
      seen.add(item.tag_name)
      const date=/^\d{4}-\d{2}-\d{2}T/.test(item.published_at)?item.published_at.slice(0,10):''
      releases.push({tag:item.tag_name,date,prerelease:!!item.prerelease})
    }
    return releases
  }
  async function read(query,options={}) {
    const {tag}=query
    const get=transport(query,options)
    const raw=await get(tag?'tags/'+enc(tag):'latest')
    if(raw?.assets?.length>=100 && Number.isSafeInteger(raw.id)) {
      const all=[]
      for(let page=1;page<=12;page++){
        const list=await get(raw.id+'/assets?per_page=100&page='+page)
        if(!Array.isArray(list)) fail('INVALID_DATA')
        all.push(...list)
        if(list.length<100) break
        if(page===12) fail('TOO_MANY')
      }
      raw.assets=all
    }
    return normalize(raw,query)
  }
  // URL fragments stay in the browser. Do not include device data.
  function projectLink(base,repo,tag='') {
    if(parse(repo).repo!==repo || (tag&&!validTag(tag))) fail('INVALID')
    const url=new URL(base)
    if(!['http:','https:'].includes(url.protocol)) fail('INVALID')
    url.search=''
    url.hash='repo='+enc(repo)+(tag?'&tag='+enc(tag):'')
    return url.href
  }
  function fromFragment(fragment){
    const params=new URLSearchParams(fragment.slice(1))
    if(!params.has('repo'))return null
    const raw=params.get('repo'),tag=params.get('tag')||''
    const q=parse(raw)
    if(q.repo!==canonical(raw) || (tag && !validTag(tag))) fail('INVALID')
    return tag?releaseURL({repo:q.repo,tag}):q.repo
  }
  return {canonical,history,projectLink,fromFragment,parse,project,releaseURL,normalize,read,download,checkedURL,validTag,validFile}
})
