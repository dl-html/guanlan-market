const states=new Map(), busy=new Set(), attempted=new Map()
let auto=read('refresh3',false), syncing=false, progress='',ready=false
function number(a,v){return v.toLocaleString('en-US',{maximumFractionDigits:digits(a),minimumFractionDigits:digits(a)})}
function delta(a,v){return (v>0?'+':'')+number(a,v)}
const cnTime=t=>new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
const {data,settle,sourceURL,paired}=createMarket(archive,read)
const historyLabel=a=>a.checked?(a.cached?'本机缓存':'联网日线'):'模拟快照'
function series(a,p=2){
 if(p===5&&a.minutes)return a.minutes.map(([t,open,high,low,close])=>({open,high,low,close,date:cnTime(t*1000)}))
 return ranged(a,p).map(([date,open,high,low,close])=>({date,open,high,low,close}))
}
function frequency(i){
 if(spotIds.includes(i)||data[i].spot)return '现货价格单独展示，日线保留模拟快照'
 if(fallbackOnly(i))return '仅收录历史日线'
 if(i>=47&&i<51||fxIds.includes(i))return '日度参考值'
 return '延迟不定，末根日线可能未收盘'
}
function sourceLine(a){
 if(period===5&&a.minutes)return `<div class="sourceNote"><button onclick="detailsMarket(${a.id})">日线详情 · ${a.source} · ${a.date}</button><span>分时可能延迟 · ${unit(a.id)}</span></div>`
 const tag=states.get(a.id),status=busy.has(a.id)?'请求中':tag||historyLabel(a)
 return `<div class="sourceNote"><button onclick="detailsMarket(${a.id})">${a.source} · 日线截至 ${a.date} · ${unit(a.id)}</button><span>${status}</span></div>`
}
function detailsMarket(i){
 const a=data[i]
 openBox(asset(i)+' · 数据详情',`<div class="inner">
 ${[['来源',a.source],['末条交易日',a.date],['上一条记录',a.bars.at(-2)[0]],['价格单位',unit(i)],['状态',historyLabel(a)],['最近取数成功',a.checked?cnTime(a.checked)+' 北京时间':'尚未在线更新'],['行情时间',a.asof?cnTime(a.asof*1000)+' 北京时间':'仅提供日期'],['日线数量',a.bars.length]].map(([k,v])=>`<div class="bar pairline"><small>${k}</small><span>${v}</span></div>`).join('')}
 <br><p>${frequency(i)}。涨跌按相邻两条记录的收盘值计算，可能不同于结算价或复权收益。交易日采用来源当地日期。取数时间不等于成交时间。</p>
 <br><div class="bar"><a href="${sourceURL(i)}" target="_blank" rel="noreferrer">查看来源说明</a>${btn('下载日线 CSV','exportData('+i+')')}</div></div>`)
}
function exportData(i){
 const a=data[i],hasVol=a.bars.some(r=>volumeOf(r)>0),rows=a.bars.map(r=>a.closeOnly?[r[0],r[4]]:hasVol?[...r.slice(0,5),volumeOf(r)]:r.slice(0,5)),names=a.closeOnly?'日期,收盘或参考值':'日期,开盘,最高,最低,收盘'+(hasVol?',成交量（'+volumeName(a)+'）':'')
 const blob=new Blob(['\uFEFF'+names+',代码,单位,来源\r\n'+rows.map(r=>[...r,a.code,unit(i),a.source].join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})
 let link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=a.name+'_'+a.date+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function catalogRows(){
 return data.map(a=>`<button class="bar pairline entry" onclick="detailsMarket(${a.id})"><span class="nm">${a.name}<small>${a.source} · ${a.date}</small></span><small>${busy.has(a.id)?'请求中':states.get(a.id)||historyLabel(a)}</small></button>`).join('')
}
function dataCenter(){
 let tags=catalogRows()
 openBox('行情数据中心',`<div class="inner"><p>行情存在延迟。内置行情均为模拟数据。手动刷新或开启自动更新会请求第三方服务。未更新的标的仍可能使用模拟数据。交易日可能不同，不代表同步行情。</p>
 <div class="bar pairline"><span>查询、分析与导出</span><button class="soft" onclick="researchBox('get_history')">研究工具</button></div>
 <div class="bar pairline"><label for="auto3">每 5 分钟更新当前视图</label><input id="auto3" type="checkbox" style="width:20px;height:20px;accent-color:var(--accent)" ${auto?'checked':''} onchange="auto=this.checked;save('refresh3',auto)"></div>
 <div class="bar pairline"><small id="batch">${progress||'选择标的查看出处、下载日线'}</small>${btn(syncing?'正在更新':'更新全部','if(!syncing){modal.close();syncAll()}')}</div>
 <div id="catalog" class="scroll" style="max-height:38vh">${tags}</div></div>`)
}
function badges(){
 if(modal.open&&el('catalog')){
  el('catalog').innerHTML=catalogRows()
  const action=el('batch').nextElementSibling;action.disabled=syncing;action.textContent=syncing?'正在更新':'更新全部'
  el('batch').textContent=progress||'选择标的查看出处、下载日线'
 }

 el('dataBadge').textContent=syncing?'更新中':data.some(a=>a.source==='模拟数据')?(data.every(a=>a.source==='模拟数据')?'模拟数据':'含模拟数据'):'数据中心'
 el('dataBadge').classList.toggle('connected',data.some(a=>a.checked&&!a.cached))
 el('dataBadge').title=progress||'数据中心 · 点击查看各标的数据来源'
 let bar=el('statusLine')
 let dates=[...new Set(data.map(a=>a.date))].sort()
 bar.innerHTML=`<span>${data.some(a=>a.source==='模拟数据')?'含模拟行情 · ':''}${dates.length===1?'日线截至 '+dates[0]:'各标的日期不同 · '+dates[0]+' 至 '+dates.at(-1)}　·　${progress||'行情可能延迟'}</span><button onclick="dataCenter()">来源与导出</button>`
 if(el('source')){let a=data[active];el('source').innerHTML=sourceLine(a)+(a.spot?`<small class="spot">${a.spot.source} 参考价　${number(a,a.spot.price)} ${unit(a.id)}　${cnTime(a.spot.t*1000)} 北京时间</small>`:'')}
}
function paintMarkets(){
 tapeView();heat();rank(order);refresh();render();badges()
 if([2,4,5,6,7,9,12].includes(view)&&!modal.open&&!document.activeElement.matches('input,select,textarea'))showExtra()
 if(view===13&&!modal.open&&!document.activeElement.matches('select'))portfolio.paint()
 if(view===10&&!modal.open&&!document.activeElement.matches('select'))showExtra()
}
async function endpoint(ids,intra=false){
 let t=setTimeout(()=>ctrl.abort(),24000),ctrl=new AbortController()
 try{
 const resp=await fetch('/api/market?ids='+ids.join(',')+(intra?'&intraday=1':''),{signal:ctrl.signal,cache:'no-store'})
 if(!resp.ok)return {}
 return await resp.json()
 }catch{return {}}finally{clearTimeout(t)}
}
async function requestBatch(ids){
 ids.forEach(i=>{busy.add(i);attempted.set(i,Date.now())});badges()
 const results=await endpoint(ids)
 let count=0
 await Promise.all(ids.map(async i=>{
  try{
   let o=results[i]
   if((!o||o.error)&&(digital.includes(i)||spotIds.includes(i)||fxIds.includes(i)))o={...await requestMarket(i,false,true),checked:Date.now()}
   if(!o||o.error)throw Error()
   if((spotIds.includes(i)||i===45)&&Number.isFinite(o.spot)&&o.spot>0&&Number.isFinite(o.asof)&&o.asof>0&&o.asof<Date.now()/1000+300){
     data[i].spot={source:o.source,price:o.spot,t:o.asof};states.set(i,'现货另列');count++;return
   }
   if(!settle(i,o))throw Error()
   save('day3.'+i,o);states.set(i,'已取日线');count++
  }catch{states.set(i,'更新失败 · 保留旧值')}finally{busy.delete(i)}
 }))
 return count
}
function focusIds(){
 if(view===13)return portfolio.focus()
 if(view===1)return fav
 if(markets[view])return markets[view]
 if(view===10)return [labA,labB,0,2,3,8,10,9]
 if(view===9)return [0,1,13,2,14,15,3,7,21,8,10,22,9,19,54,55,47,48,49,50]
 if(view===12)return data.map(a=>a.id).filter(i=>!bond(i)&&(i<24||i>34))
 if([3,11].includes(view))return [active]
 if(view===8)return []
 return [active,0,1,2,3,...fav.slice(0,7)]
}
async function synchronize(items,force=false){
 let ids=[...new Set(items)].filter(i=>!fallbackOnly(i)&&!busy.has(i)&&(force||Date.now()-(attempted.get(i)||0)>240000))
 if(!ids.length){badges();return}
 let success=0
 for(let j=0;j<ids.length;j+=5){
  success+=await requestBatch(ids.slice(j,j+5))
  progress=`已获取 ${success}/${Math.min(j+5,ids.length)} 项 · 延迟不定`
  paintMarkets()
 }
 progress=success===0?'更新未成功，保留原数据':`本轮获取 ${success}/${ids.length} 项 · ${success<ids.length?'其余保留旧值':'行情可能延迟'}`
 badges()
}
async function syncAll(all=true){
 if(syncing)return
 syncing=true;el('sync').disabled=true;el('sync').classList.add('spin')
 try{
 const ids=all?data.map(a=>a.id):focusIds()
 if(!ids.length){progress='当前视图没有可更新的行情';return}
 await synchronize(ids,true)
 if(period===5&&data[active].minutes&&(view===3||overview))await intraday()
 }
 finally{syncing=false;el('sync').disabled=false;el('sync').classList.remove('spin');badges()}
}
function onDemand(i){
 if(ready&&auto&&!syncing&&!fallbackOnly(i))synchronize([i])
}
async function intraday(){
 let a=data[active],i=a.id
 if(a.minutes&&Date.now()-a.fetched<60000){period=5;render();return}
 const startPeriod=period,trigger=el('intra')
 if(trigger){trigger.disabled=true;trigger.innerText='加载中'}
 try{
  let o=(await endpoint([i],true))[i]
  if((!o||o.error)&&digital.includes(i))o=await cryptoBars(i,true)
  if(!o?.minute?.length||o.date<a.date||o.minute.length<2||!o.minute.every(r=>Number.isFinite(r[0])&&validBar([o.date,...r.slice(1)])))throw Error()
  a.minutes=o.minute;a.minuteDay=o.date;a.minuteSource=o.source;a.fetched=Date.now()
  if(i===active&&period===startPeriod&&(overview||view===3)){period=5;render()}
 }catch{if(i===active){render();notify('分时数据暂不可用，保留原图')}}
}
function notify(message){clearTimeout(timer);el('notice').textContent=message;el('notice').hidden=false;timer=setTimeout(()=>el('notice').hidden=true,3500)}
