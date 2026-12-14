import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
import worker from '../dist/server/index.js'
const script=file=>fs.readFileSync('public/'+file+'.js','utf8')
const test=vm.runInNewContext([
 ...['archive','catalog','feeds','indicators','core','research'].map(script),
 'const read=(k,d)=>d',script('market'),
 '({archive,data,series,paired,settle,validBar,rets,cor,symbols,researchAPI,sourceURL})'
].join('\n'),{Intl,Date,structuredClone})
const {archive,data,series,paired,settle,validBar,rets,cor,symbols}=test
assert.equal(archive.length,56)
assert.equal(symbols.length,data.length)
for(const a of data){
 assert.equal(a.date,'2026-12-11')
 assert.ok(a.bars.every(validBar))
 assert.equal(a.bars.length,archive[a.id].daily.length)
 assert.ok(Number.isFinite(a.chg))
 assert.equal(series(a,0).length,6)
 assert.ok(series(a,2)[0].date>='2026-11-11')
 const rel=paired([a.id,0],2)
 assert.ok(rel.dates.length>3)
 assert.ok(Math.abs(cor(...rel.values.map(rets)))<=1)
}
assert.equal(data[0].price.toFixed(2),'5342.48')
assert.equal(data[1].price.toFixed(2),'13283.91')
assert.equal(cor([1,2,3],[3,2,1]),-1)
assert.equal(settle(0,{daily:data[0].bars.slice(0,-1)}),false)
assert.equal(settle(1,{daily:[]}),false)
assert.equal(validBar(['2026-11-31',1,3,1,2]),false)
const request=path=>worker.fetch(new Request('https://example.org'+path))
for(const path of ['/','/data.html','/app.js','/archive.js','/terminal.js','/feeds.js','/market.js','/land.svg','/terminal.css'])assert.equal((await request(path)).status,200)
for(const ids of ['','-1','56','1,2,3,4,5,6','url'])assert.equal((await request('/api/market?ids='+ids)).status,400)
const nativeFetch=globalThis.fetch
try{
 globalThis.fetch=async url=>{
  assert.match(url,/^https:\/\/query1\.finance\.yahoo\.com\//)
  const rows=data[0].bars
  const q=Object.fromEntries(['open','high','low','close'].map((name,i)=>[name,rows.map(r=>r[i+1])]))
  return Response.json({chart:{result:[{indicators:{quote:[q]},meta:{symbol:symbols[0],exchangeTimezoneName:'America/New_York'},timestamp:rows.map(r=>Date.parse(r[0]+'T16:00Z')/1000)}]}})
 }
 const values=await (await request('/api/market?ids=0,1')).json()
 assert.equal(values[0].daily.at(-1)[4],data[0].price)
 assert.equal(values[1].error,'unavailable')
}finally{globalThis.fetch=nativeFetch}
console.log('Validated',data.length,'symbols and',data.reduce((n,a)=>n+a.bars.length,0),'records, alignment, correlations, rejection of stale data and built routes')

const ta=vm.runInNewContext(script('indicators')+'\n;({indicators,zoomRange,volumeOf})')
const buildC=xs=>xs.map(x=>[null,x,x,x,x])
const linear=ta.indicators(buildC(Array.from({length:80},(_,i)=>i+1)))
const near=(value,expected)=>assert.ok(Number.isFinite(value)&&Math.abs(value-expected)<1e-8,[value,expected].join(' != '))
assert.equal(linear[3].ma1,null)
near(linear[4].ma1,3)
near(linear[19].mid,10.5)
near(linear[19].top,10.5+2*Math.sqrt(33.25))
near(linear[19].bottom,10.5-2*Math.sqrt(33.25))
assert.equal(linear[13].rsi,null)
near(linear[14].rsi,100)
near(ta.indicators(buildC(Array.from({length:20},(_,i)=>20-i))).at(-1).rsi,0)
near(ta.indicators(buildC(Array(15).fill(10))).at(-1).rsi,50)
near(ta.indicators(buildC([1,2,1,2,1,2,1,2,1,2,1,2,1,2,1,2])).at(-1).rsi,100*7.5/14)
assert.equal(linear[24].dif,null)
assert.equal(linear[32].hist,null)
near(linear[33].dif,7);near(linear[33].dea,7);near(linear[33].hist,0)
const shock=ta.indicators(buildC([...Array(40).fill(100),127])).at(-1)
const shockDif=54/13-54/27
near(shock.dif,shockDif);near(shock.dea,shockDif/5);near(shock.hist,1.6*shockDif)
assert.deepEqual([...ta.zoomRange(100,50,50,25)],[75,25])
assert.deepEqual([...ta.zoomRange(100,50,50,250)],[0,100])
assert.deepEqual([...ta.zoomRange(100,10,50,30,.5)],[20,30])
assert.deepEqual([...ta.zoomRange(3,0,3,1)],[0,3])
for(const item of data){
 const ind=ta.indicators(item.bars)
 assert.deepEqual(ta.indicators(item.bars.slice(0,-1)).at(-1),ind.at(-2))
 for(const values of ind)assert.ok(Object.values(values).every(v=>v==null||Number.isFinite(v)))
}
assert.equal(data.filter(a=>a.bars.some(r=>ta.volumeOf(r)>0)).length,40)
assert.equal(data.flatMap(a=>a.bars).filter(r=>ta.volumeOf(r)!=null).length,10856)
for(const path of ['/chart.js','/indicators.js'])assert.equal((await request(path)).status,200)
console.log('Passed indicator examples, missing inputs, warm-up, historical stability, volume and zoom bounds')

// Contract tests run on the bundled server and the browser's functions independently.
const catalog=await (await request('/api/v1/tools')).json()
assert.equal(catalog.tools.length,6)
assert.equal(catalog.readOnly,true)
assert.equal(new Set(data.map(a=>a.code)).size,56)
const callTool=(body,type='application/json')=>worker.fetch(new Request('https://example.org/api/v1/call',{
 method:'POST',headers:{'Content-Type':type},body:typeof body==='string'?body:JSON.stringify(body)
}))
const checks={
 list_instruments:{},get_quotes:{codes:['000001','BTC/USD','SPX']},
 get_history:{code:'NVDA',period:'3m'},get_indicators:{code:'SPX',period:'10d'},
 analyze_pair:{code:'SPX',benchmark:'IXIC',period:'1m'},
 get_matrix:{codes:['HSI','SPX','XAU/USD','BTC/USD'],period:'1m'}
}
for(const {name,parameters} of catalog.tools){
 const call={name,arguments:checks[name]}
 assert.equal(parameters.additionalProperties,false)
 const response=await callTool(call)
 assert.equal(response.status,200)
 const result=await response.json()
 assert.equal(result.dataset,'archive')
 const local=test.researchAPI.invoke(call,test)
 assert.ok(local.ok)
 assert.deepEqual(result,JSON.parse(JSON.stringify({...local,dataset:'archive'})))
 if(name==='analyze_pair'){
  const q=result.result
  const [x,y]=q.returns
  assert.equal(q.observations,q.dates.length-1)
  const products=x.reduce((n,v,i)=>n+v*y[i],0)
  const xy=(products-x.length*q.stats[0].meanReturn*q.stats[1].meanReturn)/(x.length-1)
  near(xy,q.covariance[0][1]);near(q.beta,xy/q.covariance[1][1])
  near(q.correlation[0][1],xy/(q.stats[0].stdDev*q.stats[1].stdDev))
 }
 if(name==='get_indicators')near(result.result.rows.at(-1).ma1,data[0].bars.slice(-5).reduce((s,r)=>s+r[4]/5,0))
 if(name==='get_matrix'){
  const {covariance,correlation,dates}=result.result
  for(const c of checks[name].codes)assert.ok(dates.every(d=>data.find(a=>a.code===c).bars.some(r=>r[0]===d)))
  for(let i=0;i<covariance.length;i++){
   near(correlation[i][i],1)
   for(let j=0;j<covariance.length;j++)near(covariance[i][j],covariance[j][i])
  }
 }
}
for(const asset of data){
 const resp=test.researchAPI.invoke({name:'get_history',arguments:{code:asset.code,period:'1y'}},test)
 assert.equal(resp.result.rows.at(-1).close,asset.price)
 assert.equal(resp.sources[0].source,'模拟数据')
 assert.equal(resp.sources[0].url,'/data.html')
 if(asset.closeOnly)assert.equal(resp.result.rows[0].open,null)
}
for(const invalid of ['{','null',{},[],{name:'toString',arguments:{}},{name:'get_history',arguments:{code:'SPX',period:'7y'}},
 {name:'get_matrix',arguments:{codes:['SPX','SPX'],period:'1y'}},{name:'get_quotes',arguments:{codes:['ZZZZ']}},
 {name:'list_instruments',arguments:{key:'test'}},{name:'get_quotes',arguments:{codes:[3]}},
 {name:'list_instruments',arguments:{},extra:true}]){
 const r=await callTool(invalid);assert.equal(r.status,400);assert.equal((await r.json()).ok,false)
}
assert.equal((await callTool(' '.repeat(4097))).status,413)
assert.equal((await callTool('{}','text/plain')).status,415)
assert.equal((await request('/api/v1/call')).status,405)
assert.equal((await request('/api/v1/nothing')).status,404)
console.log('All six browser and server calls agree. Passed catalog, units, common dates, covariance and request validation.')

const {analyze,allowed}=vm.runInNewContext(script('ledger')+'\n;PaperLedger')
const mockAsset=(code,prices)=>({code,type:'stock',unit:'美元',id:0,price:prices.at(-1)[1],date:prices.at(-1)[0],bars:prices.map(([d,p])=>[d,p,p,p,p])})
const mockAssets=[mockAsset('X',[['2026-11-01',10],['2026-11-02',20],['2026-11-03',16],['2026-11-04',18]]),mockAsset('Y',[['2026-11-02',5],['2026-11-04',8]])]
const trade=(date,side,size,price,fee='0',code='X')=>({date:'2026-11-0'+date,side,code,size:String(size),price:String(price),fee:String(fee)})
const buy1=trade(1,'buy',10,10,1),buy2=trade(2,'buy',10,20,1),sell1=trade(3,'sell',5,16,1),sell2=trade(4,'sell',15,18,1)
const simulate=(trades,capital='1000')=>analyze({name:'Testing',currency:'美元',capital,trades},mockAssets)
const partial=simulate([sell1,buy2,buy1])
assert.equal(partial.cash,777)
assert.equal(partial.positions[0].average,15.1)
assert.equal(partial.realized,3.5)
assert.equal(partial.floating,43.5)
assert.equal(partial.profit,47)
assert.equal(partial.ledger[2].basisReleased,75.5)
assert.equal(partial.curve.at(-1).equity,partial.equity)
const closed=simulate([buy1,buy2,sell1,sell2])
assert.equal(closed.cash,1046)
assert.equal(closed.realized,46)
assert.equal(closed.floating,0)
assert.equal(closed.positions[0].basis,0)
assert.equal(closed.fees,4)
assert.equal(closed.profit,46)
assert.equal(simulate([buy1,trade(2,'buy',2,5,0,'Y')]).curve[2].equity,1059)
assert.equal(simulate([trade(1,'buy',0.1,10),trade(1,'buy',0.2,10),trade(1,'sell',0.3,10)]).cash,1000)
assert.equal(simulate([trade(1,'buy',3,10,0.01),trade(2,'sell',1,10),trade(2,'sell',1,10),trade(2,'sell',1,10)]).realized,-.01)
assert.throws(()=>simulate([buy1],'100'),/现金不足/)
assert.throws(()=>simulate([buy1,sell2]),/持仓不足/)
assert.throws(()=>simulate([trade(1,'buy',1,0)]),/大于/)
assert.throws(()=>simulate([trade(1,'buy',1,1,-1)]),/手续费/)
assert.throws(()=>simulate([trade(1,'buy',1,1,0,'other')]),/币种/)
assert.throws(()=>simulate([trade(1,'buy','0.000000001',10000)]),/位小数/)
assert.throws(()=>simulate([{...buy1,date:'2026-02-30'}]),/日期/)
assert.equal(simulate([]).returnRate,0)
const investable=data.filter(allowed)
for(const a of investable){
 const fill={date:a.bars[0][0],code:a.code,price:String(a.bars[0][4].toFixed(2)),size:'1',fee:'1',side:'buy'}
 const r=analyze({name:'demo',currency:a.unit,capital:'500000',trades:[fill]},data)
 assert.equal(r.equity,r.curve.at(-1).equity)
 near(r.equity-r.capital,r.realized+r.floating)
}
for(const path of ['/ledger.js','/portfolio.js','/portfolio.css'])assert.equal((await request(path)).status,200)
console.log('Ledger checks passed for', investable.length, 'assets, cash, costs, full and partial sales, fee rounding and invalid entries.')

// Exercise first render of the data status in an empty browser profile.
const badge=vm.runInNewContext([
 ...['archive','catalog','feeds','indicators','core'].map(script),
 'const read=(k,d)=>d,modal={open:false},ui={dataBadge:{classList:{toggle(){}}},statusLine:{}},el=id=>ui[id]',
 script('market'),'badges();ui.dataBadge.textContent'
].join('\n'),{Intl,Date,structuredClone})
assert.equal(badge,'模拟数据')
