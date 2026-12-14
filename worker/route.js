
const memo=new Map()
async function getQuote(id,intra){
 const key=id+':'+intra,hit=memo.get(key)
 if(hit&&hit.expiry>Date.now())return hit.task
 let task=requestMarket(id,intra).then(value=>({...value,checked:Date.now()})).catch(()=>({error:'unavailable'}))
 memo.set(key,{expiry:Date.now()+(intra||digital.includes(id)||spotIds.includes(id)?45000:180000),task})
 return task
}
export default {async fetch(req){
 const u=new URL(req.url)
 if(u.pathname.startsWith('/api/v1/'))return researchRoute(req,u.pathname)
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405})
 if(u.pathname==='/api/market'){
  const raw=(u.searchParams.get('ids')||'').split(',')
  if(raw.length>5||raw.some(n=>!/^\d{1,2}$/.test(n)||!symbols[+n]))return Response.json({error:'ids'},{status:400})
  const ids=[...new Set(raw.map(Number))],intra=u.searchParams.get('intraday')==='1'
  const pairs=await Promise.all(ids.map(async i=>[i,await getQuote(i,intra)]))
  return Response.json(Object.fromEntries(pairs),{headers:{'Cache-Control':'private, no-store'}})
 }
 let key=u.pathname==='/'?'/index.html':u.pathname
 if(!Object.hasOwn(files,key))return new Response('Not found',{status:404})
 let [mime,str]=files[key]
 return new Response(req.method==='HEAD'?null:str,{headers:{'Content-Type':mime+'; charset=utf-8','Cache-Control':'private, no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
}}
