const can=$('#canvas'),tip=$('#tip'),clampTA=(x,l,h)=>Math.max(l,Math.min(h,x))
let config={...defaultsTA,...read('config4',{})},taWindow={},taSource,taSeries=[],taCache,taKey,taScale,taCursor=-1
const taModes=[{ma:true,boll:false,vol:false,macd:false,rsi:false},{ma:true,boll:false,vol:true,macd:true,rsi:false}].map((s,i)=>({...s,...read('shown4.'+i,{})}))
const taMode=()=>+(view===3),studies=()=>taModes[taMode()]
const chartKinds=[read('kind4.0','line'),read('kind4.1','candle')]
const taColors=()=>root.classList.contains('light')?['#ae6200','#315bca','#824dcc','#127d95']:['#f5bb55','#84a6ff','#c199ff','#4ac8e2']
function prepareChart(a){
 let mode=taMode()
 kind=chartKinds[mode]
 const rows=period===5?a.minutes:a.bars,key=active+'-'+period+'-'+mode
 if(taSource!==rows||taCache!==config||taKey!==key){
  const previous=taSource?.[taWindow.start]?.[0],atEnd=taWindow.start+taWindow.length===taSource?.length
  if(taKey===key&&taWindow.custom&&taSource!==rows){
   const nextIndex=rows.findIndex(r=>r[0]>=previous)
   if(atEnd)taWindow.start=rows.length-taWindow.length
   else if(nextIndex<0){taWindow={};notify('原区间已超出可用数据，已还原时间轴')}
   else taWindow.start=nextIndex
  }
  const all=indicators(rows,config)
  taSeries=rows.map(([t,open,high,low,close],j)=>({date:period===5?cnTime(t*1000):t,open,high,low,close,...all[j],vol:volumeOf(rows[j])}))
  if(!taSeries.some(r=>r.vol>0))taSeries.forEach(r=>r.vol=null)
  if(taKey!==key)taWindow={}
  taKey=key;taSource=rows;taCache=config;taCursor=-1
 }
 let n=rows.length
 if(!taWindow.custom){
  let len=period===5?n:ranged(a,period).length
  taWindow={start:n-len,length:len,custom:false}
 }else{
  let len=Math.min(taWindow.length,n)
  taWindow={start:clampTA(taWindow.start,0,n-len),length:len,custom:true}
 }
 points=taSeries.slice(taWindow.start,taWindow.start+taWindow.length)
}
function resetTA(){taWindow={};taCursor=-1;render()}
function setRange(start,length){
 const from=clampTA(Math.round(start),0,taSeries.length-length)
 if(from===taWindow.start&&length===taWindow.length)return
 taWindow={start:from,length,custom:true};taCursor=-1
 points=taSeries.slice(from,from+length)
 updateRange();syncTA();draw()
}
function zoomTA(f,anchor=1){
 const {start,length}=taWindow
 setRange(...zoomRange(taSeries.length,start,length,f*length,anchor))
}
const taInfo={ma:['均线','ma1',()=>config.short],boll:['布林带','mid',()=>config.band],vol:['成交量','vol',()=>0],macd:['MACD','hist',()=>config.slow+config.signal-1],rsi:['RSI','rsi',()=>config.strength+1]}
function hasTA(id){return points.some(p=>p[taInfo[id][1]]!=null)}
function missingTA(id){return id==='vol'?'本区间没有可用成交量':taInfo[id][0]+' 需要至少 '+taInfo[id][2]()+' 期记录'}
function lowerTA(){return ['vol','macd','rsi'].filter(id=>studies()[id]&&hasTA(id))}
function syncTA(){
 const s=studies()
 for(const b of $$('[data-ta]')){
  const id=b.dataset.ta,avail=hasTA(id)
  b.setAttribute('aria-pressed',!!s[id]&&avail)
  b.classList.toggle('dim',!avail)
  b.title=avail?'切换'+taInfo[id][0]:missingTA(id)
 }
 const plot=$('.plot'),num=lowerTA().length
 plot.style.setProperty('--extraHeight',num*101+'px')
 $('#zoomIn').disabled=points.length<=5
 $('#zoomOut').disabled=points.length===taSeries.length
 $('#zoomReset').disabled=!taWindow.custom
 $('#windowLabel').textContent=(period===5?points[0].date:points[0].date.slice(2))+' – '+(period===5?points.at(-1).date.slice(-5):points.at(-1).date.slice(2))+'  ·  '+points.length+' 根'
}
for(const b of $$('[data-ta]'))b.onclick=()=>{
 const id=b.dataset.ta,m=taMode()
 if(!hasTA(id)){notify(missingTA(id));return}
 taModes[m][id]=!taModes[m][id];save('shown4.'+m,taModes[m]);syncTA();draw()
}
$('#zoomOut').onclick=()=>zoomTA(1.45)
$('#zoomIn').onclick=()=>zoomTA(.7)
$('#zoomReset').onclick=resetTA
function taSettings(){
 const fields=[['简单移动平均线 · Simple Moving Average',[['short','短期'],['long','长期']],'最近 N 期收盘价的算术平均值。'],
 ['布林带 · Bollinger Bands',[['band','周期'],['width','标准差倍数']],'中轨为均线，上下轨在中轨两侧各偏移指定倍数的总体标准差。'],
 ['指数平滑异同移动平均线 · MACD',[['fast','快线'],['slow','慢线'],['signal','信号线']],'Moving Average Convergence Divergence。快慢两条指数移动平均线之差为 DIF，DIF 的指数移动平均为 DEA。柱值取两者差的两倍。各指数均线以首段简单均值起算。'],
 ['相对强弱指数 · Relative Strength Index',[['strength','周期']],'RSI 采用 Wilder 平滑，按平均涨幅占平均涨幅与平均跌幅绝对值之和的百分比计算。价格完全不变时取 50。参考线为 30 和 70。']]
 openBox('技术指标设置',`<form class="inner taForm"><p>拖动图表平移，双指或滚轮缩放，双击还原。轻触查值，也可用左右方向键逐期查看。</p>
 ${fields.map(([name,items,text])=>`<fieldset><legend>${name}</legend><div>${items.map(([id,label])=>`<label>${label}<input type="number" name="${id}" value="${config[id]}" min="${id==='width'?0.1:2}" max="${id==='width'?8:200}" step="${id==='width'?0.1:1}" required></label>`).join('')}</div><p>${text}</p></fieldset>`).join('')}
 <p>按当前数据源的全部可用收盘价计算，分时按当日 5 分钟线单独起算。样本不足时留空。成交量沿用来源单位，缺失时不绘制。</p>
 <p role="alert" id="taError"></p><div class="bar taSubmit"><button type="button" id="taDefault" class="soft">恢复默认参数</button><button class="soft" type="submit">应用设置</button></div></form>`)
 const form=$('.taForm')
 $('#taDefault').onclick=()=>{for(const key in defaultsTA)form.elements[key].value=defaultsTA[key]}
 form.onsubmit=e=>{
  e.preventDefault()
  const obj=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,Number(v)]))
  if(obj.fast>=obj.slow||obj.short>=obj.long){$('#taError').textContent='请确保快线周期小于慢线周期，短期均线周期小于长期均线周期。';return}
  config=obj;save('config4',obj);modal.close();render()
  const unavailable=Object.keys(taInfo).filter(k=>k!=='vol'&&studies()[k]&&!hasTA(k))
  if(unavailable.length)notify(missingTA(unavailable[0]))
 }
}
const taFmt=(v,d=2)=>v==null?'—':v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const volFmt=v=>v==null?'—':v>=1e8?taFmt(v/1e8)+'亿':v>=1e4?taFmt(v/1e4)+'万':taFmt(v,v%1?3:0)
function readout(p){
 const [gold,blue,purple,cyan]=taColors(),d=digits(data[active]),s=studies()
 const tag=(color,k,v)=>`<span style="color:${color}">${k} <b>${taFmt(v,d)}</b></span>`
 $('#readouts').innerHTML=(s.ma&&hasTA('ma')?tag(gold,'MA'+config.short,p.ma1)+tag(blue,'MA'+config.long,p.ma2):'')+(s.boll&&hasTA('boll')?tag(purple,'上轨',p.top)+tag(cyan,'中轨',p.mid)+tag(purple,'下轨',p.bottom):'')
}
function draw(index=-1){
 tip.hidden=true
 if((!overview&&view!==3)||!points.length)return
 const w=can.clientWidth,h=can.clientHeight
 if(w<20||h<20)return
 const ctx=can.getContext('2d'),ratio=Math.min(3,devicePixelRatio||1)
 if(can.width!==Math.round(w*ratio)||can.height!==Math.round(h*ratio)){can.width=Math.round(w*ratio);can.height=Math.round(h*ratio)}
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h)
 const css=getComputedStyle(root),color=k=>css.getPropertyValue('--'+k).trim(),pos=color('pos'),neg=color('neg'),muted=color('muted'),grid=color('grid'),fg=color('fg'),s=studies()
 const [gold,blue,purple,cyan]=taColors()
 const n=points.length,assetNow=data[active],precision=digits(assetNow),quote=v=>taFmt(v,precision),panels=lowerTA(),first=13,last=h-30-panels.length*101
 ctx.font='12px "Segoe UI", Arial, sans-serif';ctx.textBaseline='middle'
 const highs=points.map(p=>p.high),lows=points.map(p=>p.low)
 const all=highs.concat(lows)
 for(const key of [...(s.ma?['ma1','ma2']:[]),...(s.boll?['top','bottom']:[])])all.push(...points.map(p=>p[key]).filter(Number.isFinite))
 let lo=Math.min(...all),hi=Math.max(...all),margin=Math.max((hi-lo)*.07,10**(-precision))
 lo-=margin;hi+=margin
 const left=3,right=w-Math.max(62,ctx.measureText(quote(hi)).width+13),step=(right-left)/n,x=i=>left+(i+.5)*step,y=v=>first+(hi-v)/(hi-lo)*(last-first)
 taScale={left,right,step}
 const inspected=Number.isInteger(index)&&index>=0&&index<n,j=inspected?index:n-1,p=points[j]
 taCursor=inspected?j:-1;readout(p)
 function line(x0,y0,x1,y1,ink,dash=[]){
  ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();ctx.setLineDash([])
 }
 function label(str,x,y,ink=muted,align='left'){ctx.fillStyle=ink;ctx.textAlign=align;ctx.fillText(str,x,y)}
 function trace(key,py,ink,weight=1.4){
  ctx.strokeStyle=ink;ctx.lineWidth=weight;ctx.lineJoin='round';ctx.beginPath()
  let started=false
  points.forEach((r,i)=>{if(r[key]==null){started=false;return}
   if(started)ctx.lineTo(x(i),py(r[key]));else ctx.moveTo(x(i),py(r[key]))
   started=true
  });ctx.stroke()
 }
 const rows=last>250?5:4
 for(let i=0;i<=rows;i++){let v=hi-(hi-lo)*i/rows;line(left,y(v),right,y(v),grid,[4,4]);label(quote(v),w-2,y(v),muted,'right')}
 const k=Math.min(n-1,Math.max(1,Math.floor((right-left)/69)))
 for(let b=0;b<=k;b++){
  const i=Math.round((n-1)*b/k),tx=b===0?left:b===k?right:x(i)
  if(b>0&&b<k)line(tx,first,tx,h-30,grid,[2,6])
  label(points[i].date.slice(-5),tx,h-11,muted,b===0?'left':b===k?'right':'center')
 }
 if(s.boll&&hasTA('boll')){
  const start=points.findIndex(r=>r.top!=null)
  ctx.beginPath()
  for(let i=start;i<n;i++)ctx.lineTo(x(i),y(points[i].top))
  for(let i=n-1;i>=start;i--)ctx.lineTo(x(i),y(points[i].bottom))
  ctx.closePath();ctx.fillStyle=purple+'16';ctx.fill()
  trace('top',y,purple);trace('bottom',y,purple);trace('mid',y,cyan)
 }
 const end=points[n-1],ink=end.close>=points[0].close?pos:neg
 const width=Math.max(1,Math.min(27,step*.67))
 if(kind==='line'){
  const grad=ctx.createLinearGradient(0,first,0,last)
  grad.addColorStop(0,ink+'3c');grad.addColorStop(1,ink+'02')
  trace('close',y,ink,2);ctx.lineTo(x(n-1),last);ctx.lineTo(x(0),last);ctx.closePath();ctx.fillStyle=grad;ctx.fill()
  for(const size of [8,3.5]){ctx.fillStyle=ink+(size===8?'39':'');ctx.beginPath();ctx.arc(x(n-1),y(end.close),size,0,Math.PI*2);ctx.fill()}
 }else points.forEach((r,i)=>{
  const c=r.close>=r.open?pos:neg
  line(x(i),y(r.low),x(i),y(r.high),c)
  ctx.fillStyle=c;ctx.fillRect(x(i)-width/2,y(Math.max(r.close,r.open)),width,Math.max(1,Math.abs(y(r.open)-y(r.close))))
 })
 if(s.ma){trace('ma1',y,gold);trace('ma2',y,blue)}
 const axis=(value,py)=>label(value,w-2,py,muted,'right')
 panels.forEach((id,idx)=>{
  const boundary=last+idx*101+9,up=boundary+25,base=boundary+91
  line(0,boundary,w,boundary,grid)
  let tx=left
  const key=(str,c=muted)=>{label(str,tx,boundary+14,c);tx+=ctx.measureText(str).width+12}
  if(id==='vol'){
   const peak=Math.max(0,...points.map(r=>r.vol||0))
   key('成交量',fg);key(volFmt(p.vol)+(volumeName(assetNow,period===5)==='源单位'?'':' '+volumeName(assetNow,period===5)),p.close>=p.open?pos:neg)
   if(peak)axis(volFmt(peak),up+4)
   points.forEach((r,i)=>{
    if(r.vol==null||peak===0)return
    const size=(base-up)*r.vol/peak
    ctx.fillStyle=(r.close>=r.open?pos:neg)+'a8';ctx.fillRect(x(i)-width/2,base-size,width,size)
   })
  }
  if(id==='rsi'){
   const ry=v=>base-(base-up)*v/100
   key('RSI ('+config.strength+')',fg);key(taFmt(p.rsi),purple)
   ctx.fillStyle=purple+'10';ctx.fillRect(left,ry(70),right-left,ry(30)-ry(70))
   for(const level of [30,70]){line(left,ry(level),right,ry(level),muted,[3,5]);axis(level,ry(level))}
   trace('rsi',ry,purple,1.75)
  }
  if(id==='macd'){
   const limit=Math.max(1e-9,...points.flatMap(r=>[r.dif,r.dea,r.hist]).map(Math.abs)),my=v=>(base+up)/2-(base-up)*v/(2*limit)
   const d=Math.max(2,Math.min(6,1-Math.floor(Math.log10(limit))))
   key(w>515?'MACD ('+[config.fast,config.slow,config.signal].join(', ')+')':'MACD',fg)
   key('DIF '+taFmt(p.dif,d),gold);key('DEA '+taFmt(p.dea,d),blue)
   if(w>410)key('柱 '+taFmt(p.hist,d),p.hist>=0?pos:neg)
   axis('0',my(0));line(left,my(0),right,my(0),grid)
   if(limit>1e-8){axis(taFmt(limit,d),up+4);axis(taFmt(-limit,d),base-3)}
   points.forEach((r,i)=>{if(r.hist!=null){ctx.fillStyle=(r.hist>=0?pos:neg)+'ac';ctx.fillRect(x(i)-width/2,my(0),width,my(r.hist)-my(0))}})
   trace('dif',my,gold);trace('dea',my,blue)
  }
 })
 if(inspected){
  line(x(j),first,x(j),h-29,muted,[4,4]);line(left,y(p.close),right,y(p.close),muted,[4,4])
  ctx.beginPath();ctx.arc(x(j),y(p.close),3.5,0,2*Math.PI);ctx.fillStyle=fg;ctx.fill()
  const rows=assetNow.closeOnly&&period!==5?[['参考值',p.close]]:[['开',p.open],['高',p.high],['低',p.low],['收',p.close]]
  tip.innerHTML='<small>'+p.date+'</small>'+rows.map(([name,v])=>'<div>'+name+' <b>'+quote(v)+'</b></div>').join('')+(p.vol!=null?'<div>量 <b>'+volFmt(p.vol)+'</b></div>':'')
  tip.hidden=false
  tip.style.left=clampTA(x(j)>w/2?x(j)-tip.offsetWidth-16:x(j)+16,0,w-tip.offsetWidth)+'px'
  tip.style.top='12px'
 }
}
const contacts=new Map()
let dragTA=null
function pointAt(x){return clampTA(Math.floor((x-taScale.left)/taScale.step),0,points.length-1)}
function anchorAt(x){return clampTA((x-taScale.left)/(taScale.right-taScale.left),0,1)}
function eventX(e){return e.clientX-can.getBoundingClientRect().left}
function startGesture(){
 const xs=[...contacts.values()]
 dragTA={...taWindow,x:xs[0],scale:taScale.step,dist:Math.abs(xs[0]-xs[1]),anchor:anchorAt((xs[0]+xs[1])/2)}
}
can.onpointerdown=e=>{
 if(e.button!==0||!taScale)return
 can.setPointerCapture(e.pointerId);contacts.set(e.pointerId,eventX(e));startGesture()
 if(contacts.size===1)draw(pointAt(eventX(e)))
}
can.onpointermove=e=>{
 if(!taScale)return
 let px=eventX(e)
 if(!contacts.has(e.pointerId)){if(!contacts.size&&e.pointerType==='mouse')draw(pointAt(px));return}
 contacts.set(e.pointerId,px)
 const g=dragTA
 if(contacts.size>1){
  const [a,b]=[...contacts.values()],dist=Math.abs(a-b)
  if(g.dist>10&&dist>10)setRange(...zoomRange(taSeries.length,g.start,g.length,g.length*g.dist/dist,g.anchor))
 }else if(Math.abs(px-g.x)>6&&taSeries.length>g.length){
  setRange(g.start+(g.x-px)/g.scale,g.length)
 }else draw(pointAt(px))
}
function endGesture(e){
 contacts.delete(e.pointerId)
 if(contacts.size)startGesture();else dragTA=null
}
can.onpointerup=can.onpointercancel=can.onlostpointercapture=endGesture
can.onpointerleave=e=>{if(e.pointerType==='mouse'&&!contacts.size)draw()}
can.ondblclick=resetTA
can.addEventListener('wheel',e=>{
 if(!taScale||!e.deltaY)return
 if(!e.ctrlKey&&(e.deltaY>0&&points.length===taSeries.length||e.deltaY<0&&points.length<=5))return
 e.preventDefault();zoomTA(e.deltaY<0?.8:1.25,anchorAt(eventX(e)))
},{passive:false})
can.onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight','+','=','-','0','Escape'].includes(e.key))return
 e.preventDefault()
 if(e.key==='0')resetTA()
 else if(e.key==='Escape')draw()
 else if(e.key.startsWith('Arrow')){
  let dir=e.key==='ArrowLeft'?-1:1
  const j=taCursor<0?points.length-1:taCursor+dir
  if(j<0||j>=points.length)setRange(taWindow.start+dir,points.length)
  draw(clampTA(j,0,points.length-1))
 }else zoomTA(e.key==='-'?1.45:.7)
}
new ResizeObserver(()=>draw()).observe(can)
