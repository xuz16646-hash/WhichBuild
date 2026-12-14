'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {crc32,deflateRawSync}=require('node:zlib')
const root=path.resolve(__dirname,'..')
process.chdir(root)
const out='build'
const ext=out+'/extension'
const site=out+'/web'
fs.mkdirSync(out,{recursive:true})
fs.cpSync('extension',ext,{recursive:true})
fs.copyFileSync('web/core.js',ext+'/core.js')
fs.copyFileSync('LICENSE',ext+'/LICENSE')
fs.cpSync('web',site,{recursive:true})
// ZIP writer for the small, flat extension directory. No external CLI required.
function zip(folder,files){
  const chunks=[],index=[]
  let offset=0
  for(const f of files){
    const src=fs.readFileSync(path.join(folder,f)),name=Buffer.from(f)
    const body=deflateRawSync(src),header=Buffer.alloc(30)
    header.writeUInt32LE(0x04034b50)
    header.writeUInt16LE(20,4)
    header.writeUInt16LE(8,8)
    header.writeUInt16LE(0x21,12)
    header.writeUInt32LE(crc32(src),14)
    header.writeUInt32LE(body.length,18)
    header.writeUInt32LE(src.length,22)
    header.writeUInt16LE(name.length,26)
    const entry=Buffer.alloc(46)
    entry.writeUInt32LE(0x02014b50)
    entry.writeUInt16LE(20,4)
    header.copy(entry,6,4)
    entry.writeUInt32LE(offset,42)
    chunks.push(header,name,body)
    index.push(entry,name)
    offset+=header.length+name.length+body.length
  }
  const directory=Buffer.concat(index),end=Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(files.length,8)
  end.writeUInt16LE(files.length,10)
  end.writeUInt32LE(directory.length,12)
  end.writeUInt32LE(offset,16)
  return Buffer.concat([...chunks,directory,end])
}
const files=['manifest.json','core.js','content.js','content.css','icon16.png','icon48.png','icon128.png','LICENSE']
fs.writeFileSync(site+'/WhichBuild-Extension.zip',zip(ext,files))
fs.appendFileSync(site+'/catalog.js','\nglobalThis.extensionAvailable=true\n')
const read=f=>fs.readFileSync('web/'+f,'utf8')
const embed=f=>'data:image/svg+xml;base64,'+Buffer.from(read(f)).toString('base64')
const portable=read('index.html')
  .replace('href="./"','href=""')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace(/<script src="([\w-]+\.js)" defer><\/script>/g,(_,file)=>'<script defer src="data:text/javascript;base64,'+Buffer.from(read(file)).toString('base64')+'"></script>')
  .replace(/(?:parcel|delivery|cloud)\.svg/g,embed)
fs.writeFileSync(out+'/index.html',portable)
console.log('Built build/web, build/extension and standalone build/index.html')
fs.writeFileSync(site+'/compatibility.json',JSON.stringify(require('../web/aidata'),null,2)+'\n')
fs.mkdirSync(site+'/data',{recursive:true})
fs.copyFileSync('data/ocr.png',site+'/data/ocr.png')
