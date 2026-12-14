'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {randomUUID}=require('node:crypto')
const {generate}=require('./table')
async function main(env) {
  const source=env.INPUT_REPOSITORY||env.GITHUB_REPOSITORY
  const lang=env.INPUT_LANGUAGE||'en'
  let file
  if(env.INPUT_FILE){
    const root=fs.realpathSync(env.GITHUB_WORKSPACE)
    file=fs.realpathSync(path.resolve(root,env.INPUT_FILE))
    if(!file.startsWith(root+path.sep)||!file.endsWith('.json')||!fs.statSync(file).isFile())throw Error('Choose a workspace JSON file')
  }
  const eventTag=source===env.GITHUB_REPOSITORY && env.GITHUB_EVENT_NAME==='release' && !file
    ? JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH,'utf8')).release.tag_name : ''
  const result=await generate({source,lang,file,tag:env.INPUT_TAG||eventTag})
  const sep='wb_'+randomUUID()
  fs.appendFileSync(env.GITHUB_OUTPUT,'count='+result.count+'\nmarkdown<<'+sep+'\n'+result.markdown+'\n'+sep+'\n')
  if(env.GITHUB_STEP_SUMMARY)fs.appendFileSync(env.GITHUB_STEP_SUMMARY,result.markdown+'\n')
}
module.exports=main
if(require.main===module)main(process.env).catch(e=>{console.error('WhichBuild:',e.message);process.exitCode=1})
