// Nulls mark the warm-up period. No values are imputed.
const defaultsTA={short:5,long:20,band:20,width:2,fast:12,slow:26,signal:9,strength:14}
function emaTA(input,n){
 let acc=0,k=0,v=null
 return input.map(x=>{
  if(!Number.isFinite(x))return null
  if(k<n){acc+=x;k++;if(k===n)v=acc/n}
  else v+=(x-v)*2/(n+1)
  return v
 })
}
function indicators(bars,p=defaultsTA){
 const close=bars.map(r=>r[4])
 const average=n=>close.map((x,i)=>i<n-1?null:close.slice(i+1-n,i+1).reduce((s,v)=>s+v,0)/n)
 const ma1=average(p.short),ma2=average(p.long),mid=average(p.band)
 const fast=emaTA(close,p.fast),slow=emaTA(close,p.slow)
 const dif=fast.map((v,i)=>slow[i]==null?null:v-slow[i]),dea=emaTA(dif,p.signal)
 let up=0,down=0,n=p.strength
 return close.map((v,i)=>{
  let top=null,bottom=null,rsi=null
  if(mid[i]!=null){
   let spread=p.width*Math.sqrt(close.slice(i-p.band+1,i+1).reduce((s,c)=>s+(c-mid[i])**2,0)/p.band)
   top=mid[i]+spread;bottom=mid[i]-spread
  }
  if(i>0){
   const d=v-close[i-1],g=Math.max(0,d),l=Math.max(0,-d)
   if(i<=n){up+=g/n;down+=l/n}
   else {up+=(g-up)/n;down+=(l-down)/n}
   if(i>=n)rsi=up+down===0?50:100*up/(up+down)
  }
  return {ma1:ma1[i],ma2:ma2[i],mid:mid[i],top,bottom,dif:dif[i],dea:dea[i],hist:dea[i]==null?null:2*(dif[i]-dea[i]),rsi}
 })
}
function zoomRange(total,start,count,size,anchor=1){
 const length=Math.max(Math.min(total,5),Math.min(total,Math.round(size)))
 const left=Math.max(0,Math.min(total-length,Math.round(start+anchor*(count-length))))
 return [left,length]
}
function volumeOf(row){return Number.isFinite(row[5])&&row[5]>=0?row[5]:null}
function volumeName(a,intra=false){
 const source=intra?a.minuteSource:a.source
 if(source==='Coinbase')return a.code.split('/')[0]
 if(source==='腾讯行情')return '源单位'
 if([10,22,42].includes(a.id))return '合约'
 if([4,5,6,11,12].includes(a.id)||a.id>=24&&a.id<=34)return '股'
 return '源单位'
}
