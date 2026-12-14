function rangeRows(rows,p,key){
 if(p<2)return rows.slice(-[6,11][p])
 if(rows.length<2)return rows
 let end=new Date(key(rows.at(-1))+'T12:00Z'),day=end.getUTCDate()
 end.setUTCDate(1);end.setUTCMonth(end.getUTCMonth()-[0,0,1,3,12][p]+1);end.setUTCDate(0)
 end.setUTCDate(Math.min(end.getUTCDate(),day))
 let start=end.toISOString().slice(0,10)
 return rows.filter(r=>key(r)>=start)
}
const ranged=(a,p)=>rangeRows(a.bars,p,r=>r[0])
function alignSeries(assets,p){
 const sets=assets.map(asset=>new Map(asset.bars.map(r=>[r[0],r[4]])))
 const end=sets.map(s=>Array.from(s.keys()).at(-1)).sort()[0]
 let dates=Array.from(sets[0].keys()).filter(d=>sets.every(m=>m.has(d))&&d<=end)
 dates=rangeRows(dates,p,d=>d)
 return {dates,values:sets.map(m=>dates.map(d=>m.get(d)))}
}
const rets=a=>a.slice(1).map((v,i)=>v/a[i]-1)
const sum=a=>a.reduce((x,y)=>x+y,0),avg=a=>sum(a)/a.length
const cov=(a,b)=>{let x=avg(a),y=avg(b);return sum(a.map((v,i)=>(v-x)*(b[i]-y)))/(a.length-1)}
const cor=(a,b)=>{const r=cov(a,b)/Math.sqrt(cov(a,a)*cov(b,b));return Number.isFinite(r)?Math.min(1,Math.max(-1,r)):NaN}
function provenanceURL(a,archive){
 const i=a.id
 switch(a.source){
 case 'Yahoo Finance':return 'https://finance.yahoo.com/quote/'+encodeURIComponent(symbols[i])+'/history/'
 case 'FRED':return 'https://fred.stlouisfed.org/series/'+symbols[i]
 case 'Coinbase':return 'https://exchange.coinbase.com/trade/'+symbols[i]
 case 'Frankfurter / ECB':return 'https://frankfurter.dev/'
 case '腾讯行情':return 'https://gu.qq.com/'+china[i]
 default:return archive[i].url
 }
}
function createMarket(archive,read=(_,fallback)=>fallback){
 const data=instruments.map(a=>({...a}))
const archiveSource=i=>archive[i].url.includes('stockanalysis')?'Stock Analysis':'英为财情'
function settle(i,o,isCache=false){
 let a=data[i]
 let rows=clean(o.daily),end=rows.at(-1)
 if(rows.length<12||end[0]<(a.date||archive[i].daily.at(-1)[0])||rows.some((r,j)=>j&&r[0]<=rows[j-1][0]))return false
 if(rangeRows(rows,2,r=>r[0]).length<2||o.asof&&a.asof&&o.asof<a.asof&&end[0]===a.date)return false
 const change=(end[4]/rows.at(-2)[4]-1)*100
 if(!Number.isFinite(change)||Math.abs(change)>75)return false
 if(o.checked&&a.checked&&o.checked<a.checked)return false
 if(a.bars&&o.source===a.source&&a.bars.some(r=>volumeOf(r)!=null)){
  const known=new Map(a.bars.map(r=>[r[0],r]))
  rows=rows.map(r=>{
   const prior=known.get(r[0])
   return volumeOf(r)==null&&prior&&volumeOf(prior)!=null&&r.slice(1,5).every((v,j)=>Math.abs(v-prior[j+1])<1e-5)?[...r.slice(0,5),prior[5]]:r
  })
 }
 a.bars=rows;a.date=end[0];a.price=end[4];a.chg=change;a.source=o.source
 a.asof=Number.isFinite(o.asof)?o.asof:null;a.checked=o.checked||null;a.closeOnly=!!o.closeOnly;a.cached=isCache
 if(a.minuteDay&&a.date>a.minuteDay){a.minutes=null;a.minuteDay=null}
 return true
}
function initialize(){
 data.forEach((a,i)=>{
  const raw=archive[i]
  if(!settle(i,{daily:raw.daily,source:raw.source||archiveSource(i),closeOnly:raw.closeOnly}))throw Error('Invalid history '+i)
  let prev=read('day3.'+i,null)
  if(prev&&Array.isArray(prev.daily)&&['Yahoo Finance','腾讯行情','Coinbase','Frankfurter / ECB','FRED'].includes(prev.source)&&Number.isFinite(prev.checked)&&prev.checked<=Date.now()+300000)try{settle(i,prev,true)}catch{}
 })
}
 initialize()
 return {data,settle,sourceURL:i=>provenanceURL(data[i],archive),paired:(ids,p)=>alignSeries(ids.map(i=>data[i]),p)}
}
