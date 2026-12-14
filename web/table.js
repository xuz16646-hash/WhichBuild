/* Shared browser and Node renderer. Only validated GitHub releases may supply links. */
(function(root, factory) {
  if(typeof module==='object' && module.exports)module.exports=factory(require('./core'),require('./github'))
  else root.WhichTable=factory(root.WhichBuild,root.ReleaseClient)
})(globalThis,function(wb,gh){
'use strict'
const headers={
  zh:['系统','处理器','类型','下载','没有识别到安装包，请查看项目说明。','按文件名分类，请核对系统要求。'],
  en:['System','Processor','Type','Download','No packages identified. Check the project instructions.','Grouped by filename. Check the system requirements.'],
  ja:['OS','CPU','種類','ダウンロード','インストーラーが見つかりません。プロジェクトをご確認ください。','ファイル名で分類しています。動作条件をご確認ください。']
}
function safeText(value){
  return Array.from(value,x=>/[a-zA-Z0-9.\- _]/.test(x)?x:'&#'+x.codePointAt(0)+';').join('')
}
function makeTable(data,lang='en'){
  if(!wb.languages.includes(lang))throw Error('Use zh, en or ja')
  const words=headers[lang]
  const order=['windows','macos','linux','android']
  const assets=data.assets.map(a=>({...wb.inspect(a.name,data.repo),a}))
    .filter(f=>f.eligible && gh.checkedURL(f.a.url,data.repo,data.tag,f.name))
    .sort((a,b)=>order.indexOf(a.os)-order.indexOf(b.os) || a.arch.localeCompare(b.arch,'en') || b.weight-a.weight || a.name.localeCompare(b.name,'en'))
  if(!assets.length)return {markdown:words[4],count:0}
  const rows=assets.map(r=>{
    const url=gh.download(data.repo,data.tag,r.name).replace(/[()'!*]/g,x=>'%'+x.charCodeAt(0).toString(16))
    return '| '+[wb.label(r.os,lang),wb.label(r.arch,lang),wb.label(r.kind,lang),'['+safeText(r.name)+']('+url+')'].join(' | ')+' |'
  })
  const markdown=['| '+words.slice(0,4).join(' | ')+' |','| --- | --- | --- | --- |',...rows,'','> '+words[5]].join('\n')
  if(2*markdown.length>850000)throw Error('Table exceeds output limit')
  return {markdown,count:rows.length}
}
return {makeTable}
})
