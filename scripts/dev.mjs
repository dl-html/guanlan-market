import http from 'node:http'
import fs from 'node:fs'
import app from '../worker/index.js'
const server=http.createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost')
 if(!url.pathname.startsWith('/api/')){
 const name=url.pathname==='/'?'index.html':url.pathname.slice(1)
 if(/^[a-z0-9.-]+$/.test(name)&&fs.existsSync('public/'+name)&&fs.statSync('public/'+name).isFile()){
 res.writeHead(200,{'content-type':({css:'text/css',js:'text/javascript',html:'text/html',svg:'image/svg+xml'})[name.split('.').pop()]+'; charset=utf-8'});res.end(fs.readFileSync('public/'+name));return
 }}
 const method=req.method,options={method,headers:req.headers}
 if(!['GET','HEAD'].includes(method))Object.assign(options,{body:req,duplex:'half'})
 let r=await app.fetch(new Request(url,options))
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
 }catch(err){res.writeHead(500);res.end('Request failed')}
})
const index=process.argv.indexOf('--port')
const port=Number(index>=0?process.argv[index+1]:process.env.PORT||4173)
server.listen(port,'127.0.0.1',()=>console.log('观澜 · http://127.0.0.1:'+server.address().port))
