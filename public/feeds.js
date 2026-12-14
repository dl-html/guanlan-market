function isoDay(sec,tz='UTC'){
 const f=new Intl.DateTimeFormat('sv-SE',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'})
 return f.format(new Date(sec*1000))
}
function validBar([d,o,h,l,c]){
 return /^\d{4}-\d\d-\d\d$/.test(d)&&new Date(d+'T00:00:00Z').toJSON()?.slice(0,10)===d&&[o,h,l,c].every(n=>Number.isFinite(n)&&n>0)&&l<=Math.min(o,c)&&h>=Math.max(o,c)
}
function clean(rows){
 let today=isoDay(Date.now()/1000,'Pacific/Kiritimati')
 return Array.from(new Map(rows.filter(r=>validBar(r)&&r[0]<=today).map(r=>[r[0],r])).values()).sort((a,b)=>a[0].localeCompare(b[0])).slice(-370)
}
async function pull(url,raw=false){
 const controller=new AbortController(),handle=setTimeout(()=>controller.abort(),11000)
 try{
 const r=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
 if(!r.ok)throw Error('upstream '+r.status)
 return raw?await r.text():await r.json()
 }finally{clearTimeout(handle)}
}
function snapshot(source,daily,asof=null,minute=[],extra={}){
 daily=clean(daily)
 if(daily.length<12)throw Error('short series')
 return {source,daily,asof,minute,...extra}
}
async function yahoo(i,intra=false){
 const sym=symbols[i],u='https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(sym)+'?interval='+(intra?'5m&range=1d':'1d&range=1y')+'&includePrePost=false'
 const result=(await pull(u)).chart.result[0],q=result.indicators.quote[0],meta=result.meta
 if(meta.symbol.toUpperCase()!==sym.toUpperCase())throw Error('symbol')
 let tz=meta.exchangeTimezoneName||'UTC',ts=result.timestamp
 const days=ts.map(t=>isoDay(t,tz)),bars=ts.map((t,j)=>[days[j],q.open[j],q.high[j],q.low[j],q.close[j],q.volume?.[j]??null])
 if(intra){
  const minute=bars.map((b,j)=>[ts[j],...b.slice(1)]).filter((m,j)=>days[j]===days.at(-1)&&validBar(bars[j]))
  if(minute.length<2)throw Error('no session')
  return {source:'Yahoo Finance',minute,date:days.at(-1),asof:meta.regularMarketTime}
 }
 if(i===45&&bars.length<12&&validBar(bars.at(-1))&&Number.isFinite(meta.regularMarketTime))return {source:'Yahoo Finance',spot:bars.at(-1)[4],asof:meta.regularMarketTime}
 return snapshot('Yahoo Finance',bars,meta.regularMarketTime)
}
async function asia(i){
 const s=china[i]
 const json=await pull('https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param='+s+',day,,,300,')
 const rows=json.data[s].day
 return snapshot('腾讯行情',rows.map(([d,o,c,h,l,v])=>[d,+o,+h,+l,+c,v==null||v===""?null:+v]))
}
async function cryptoBars(i,intra=false){
 const interval=intra?300:86400,now=Date.now()/1000
 const bars=await pull('https://api.exchange.coinbase.com/products/'+symbols[i]+'/candles?granularity='+interval)
 const rows=bars.filter(b=>b[0]<=now+30).sort((a,b)=>a[0]-b[0]).map(([t,l,h,o,c,v])=>[t,o,h,l,c,v??null])
 if(intra){
  let date=isoDay(rows.at(-1)[0]),minute=rows.filter(r=>isoDay(r[0])===date&&validBar([date,...r.slice(1)]))
  if(minute.length<2)throw Error('no bars')
  return {source:'Coinbase',minute,date,asof:minute.at(-1)[0]}
 }
 return snapshot('Coinbase',rows.map(([t,...rest])=>[isoDay(t),...rest]))
}
async function reference(i){
 let [base,quote]=({43:['EUR','USD'],44:['USD','JPY'],46:['GBP','USD']})[i]
 let since=new Date(Date.now()-366*864e5).toISOString().slice(0,10)
 let json=await pull('https://api.frankfurter.dev/v1/'+since+'..?base='+base+'&symbols='+quote)
 if(json.base!==base)throw Error('base currency')
 return snapshot('Frankfurter / ECB',Object.entries(json.rates).map(([date,v])=>[date,...Array(4).fill(v[quote])]),null,[],{closeOnly:true})
}
async function treasury(i){
 let text=await pull('https://fred.stlouisfed.org/graph/fredgraph.csv?id='+symbols[i]+'&cosd='+new Date(Date.now()-370*864e5).toISOString().slice(0,10),true)
 return snapshot('FRED',text.trim().split('\n').slice(1).map(line=>{let [d,c]=line.split(',');return [d,+c,+c,+c,+c]}),null,[],{closeOnly:true})
}
async function metals(i){
 const sym=i===8?'XAU':'XAG',r=await pull('https://api.gold-api.com/price/'+sym)
 const asof=Date.parse(r.updatedAt)/1000
 if(r.symbol!==sym||!Number.isFinite(asof)||asof>Date.now()/1000+300||!(r.price>0))throw Error('metal')
 return {source:'Gold API',spot:r.price,asof}
}
async function requestMarket(i,intra=false,client=false){
 if(spotIds.includes(i))return metals(i)
 if(digital.includes(i))return cryptoBars(i,intra)
 if(!intra&&fxIds.includes(i)){try{return await reference(i)}catch(e){if(client)throw e}}
 if(client)throw Error('server required')
 if(i>=47&&i<51)return treasury(i)
 if(i>=51&&i<54)throw Error('archive only')
 if(china[i]&&!intra){try{return await asia(i)}catch{}}
 return yahoo(i,intra)
}
