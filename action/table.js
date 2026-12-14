'use strict'
const fs=require('node:fs')
const {makeTable}=require('../web/table')
const gh=require('../web/github')
async function generate({source,tag,lang='en',file}){
  const q=gh.parse(source)
  if(tag)q.tag=tag
  if(q.tag&&!gh.validTag(q.tag))throw Error('Invalid tag')
  const release=file?gh.normalize(JSON.parse(fs.readFileSync(file,'utf8')),q):await gh.read(q,{signal:AbortSignal.timeout(30000)})
  return makeTable(release,lang)
}
module.exports={generate,makeTable}
if(require.main===module){
  const [source,lang='en',file]=process.argv.slice(2)
  if(!source){
    console.error('node action/table.js owner/repo [en|zh|ja] [release.json]')
    process.exitCode=1
  }else generate({source,lang,file}).then(r=>console.log(r.markdown)).catch(e=>{
    console.error('WhichBuild:',e.message);process.exitCode=1
  })
}
