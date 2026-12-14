'use strict'
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const dir=path.resolve(__dirname,'../web')
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'}
const port=Number(process.env.PORT||8080)
const files=new Set(fs.readdirSync(dir))
const server=http.createServer((req,res)=>{
  const page=req.url.split('?')[0].slice(1)||'index.html'
  if(!files.has(page)||!mime[path.extname(page)])return res.writeHead(404).end('Not found')
  res.setHeader('Content-Type',mime[path.extname(page)]+'; charset=utf-8')
  fs.createReadStream(path.join(dir,page)).pipe(res)
})
server.listen(port,'127.0.0.1',()=>console.log('WhichBuild • http://127.0.0.1:'+server.address().port))
