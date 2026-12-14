#!/usr/bin/env node
'use strict'
const {query,inputSchema}=require('../web/compat')
const {version}=require('../package.json')
const tool={name:'whichbuild_search',description:'Find local AI tools by task, platform, interface or memory budget. Use output=srt for direct subtitles. Cite observation sources, distinguish reference-only and unverified candidates and never promise a device will fit.',inputSchema}
function respond(line){
  let m
  try{m=JSON.parse(line)}catch{return {jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}}}
  const id=m?.id??null
  const error=(code,message)=>({jsonrpc:'2.0',id,error:{code,message}})
  const ok=result=>({jsonrpc:'2.0',id,result})
  if(m?.jsonrpc!=='2.0'||typeof m.method!=='string')return error(-32600,'Invalid request')
  if(m.id===undefined)return
  switch(m.method){
    case 'initialize':return ok({protocolVersion:'2025-06-18',serverInfo:{name:'whichbuild',version},capabilities:{tools:{}}})
    case 'ping':return ok({})
    case 'tools/list':return ok({tools:[tool]})
    case 'tools/call':
      if(m.params?.name!==tool.name)return error(-32602,'Unknown tool')
      try{
        const result=query(m.params.arguments===undefined?{}:m.params.arguments)
        return ok({content:[{type:'text',text:JSON.stringify(result)}]})
      }catch(e){return ok({isError:true,content:[{type:'text',text:e.message}]})}
    default:return error(-32601,'Method not found')
  }
}
require('node:readline').createInterface({input:process.stdin}).on('line',line=>{
  const result=respond(line)
  if(result)console.log(JSON.stringify(result))
})
