// Read-only, versioned calls. Never proxy an arbitrary URL or read browser storage.
let builtInStore
function researchStore(){
 return builtInStore??=createMarket(JSON.parse(files['/archive.js'][1].slice('const archive='.length)))
}
async function readToolBody(request){
 if(Number(request.headers.get('content-length'))>4096)return null
 if(!request.body)return ''
 const reader=request.body.getReader(),decoder=new TextDecoder()
 let size=0,text=''
 try{
  while(true){
   const {done,value}=await reader.read()
   if(done)return text+decoder.decode()
   size+=value.length
   if(size>4096){await reader.cancel();return null}
   text+=decoder.decode(value,{stream:true})
  }
 }finally{reader.releaseLock()}
}
async function researchRoute(req,path){
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
 const reply=(value,status=200)=>Response.json(value,{status,headers})
 const error=(status,code,message)=>reply(researchAPI.fail(code,message),status)
 if(path==='/api/v1/tools'&&req.method==='GET')return reply(researchAPI.manifest())
 if(path!=='/api/v1/call'&&path!=='/api/v1/tools')return error(404,'NOT_FOUND','未知路径')
 if(path!=='/api/v1/call'||req.method!=='POST')return error(405,'METHOD','请求方式不支持')
 if(req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return error(415,'MEDIA_TYPE','请使用 application/json')
 let call
 try{
  const raw=await readToolBody(req)
  if(raw===null)return error(413,'TOO_LARGE','请求超过 4096 字节')
  call=JSON.parse(raw)
 }catch{return error(400,'BAD_JSON','请求内容不是有效的 JSON')}
 const answer=researchAPI.invoke(call,researchStore())
 return reply({...answer,dataset:'archive'},answer.ok?200:answer.error.code==='INSUFFICIENT_DATA'?422:400)
}
