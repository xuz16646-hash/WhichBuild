'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {name,version,engines}=require('../package.json')
const root=path.resolve(__dirname,'..')
const skill=path.join(root,'skills/whichbuild')

// GitHub skill installers copy only the skill directory. Keep its runtime
// byte-identical to the standalone package without depending on symlinks.
function packageAgent(out){
  const files=['agent/cli.js','agent/check.js','agent/mcp.js','agent/tools.js',
    'web/compat.js','web/aidata.js','web/core.js','web/github.js','data/ocr.png','LICENSE']
  for(const file of files){
    const dest=path.join(out,file)
    fs.mkdirSync(path.dirname(dest),{recursive:true})
    fs.copyFileSync(path.join(root,file),dest)
  }
  if(out!==skill)fs.copyFileSync(path.join(skill,'SKILL.md'),path.join(out,'SKILL.md'))
  const manifest={name,version,private:true,type:'commonjs',engines}
  fs.writeFileSync(path.join(out,'package.json'),JSON.stringify(manifest,null,2)+'\n')
}
if(require.main===module){
  const out=process.argv[2]==='--sync'?skill:path.join(root,'build/whichbuild')
  packageAgent(out)
  console.log(path.relative(root,out))
}
module.exports=packageAgent
