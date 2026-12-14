// A human-facing client of the same function calls used by an assistant.
function researchBox(first='analyze_pair'){
 const choices=researchAPI.labels
 const titles=['5 日','10 日','1 个月','3 个月','1 年']
 const useLab=view===10
 let mode='current',tool=first,range=useLab?labP:(period===5?2:period),pending=0
 const main=useLab?labA:active,other=useLab?labB:(main===0?1:0)
 let ids=[main,other],multi=[...new Set([main,other,2,8,9,10,1])].slice(0,4)
 const escape=value=>String(value).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
 const fmtValue=(v,d=2)=>v==null?'—':taFmt(v,d)
 const percent=v=>v==null?'—':fmtValue(100*v,3)+'%'
 const pair=()=>tool==='analyze_pair',many=()=>['get_matrix','get_quotes'].includes(tool)
 function table(headers,rows){
  return '<div class="researchScroll" tabindex="0"><table><thead><tr>'+headers.map(c=>'<th>'+escape(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+escape(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 }
 function assetSelect(id,j,list){
  const label=pair()&&j?'基准':'标的 '+(j+1)
  return `<select aria-label="${label}" class="selectbox" data-asset="${j}">${data.filter(a=>!many()||id===a.id||!list.includes(a.id)).map(a=>`<option value="${a.id}" ${id===a.id?'selected':''}>${a.name} · ${a.code}</option>`).join('')}</select>`
 }
 openBox('研究工具',`<div class="inner research">
 <div class="bar researchTop"><div class="switch" id="dataset"><button data-source="current">当前数据</button><button data-source="archive">模拟快照</button></div><small id="dataHint"></small></div>
 <div class="options" id="functionList">${Object.keys(choices).map(n=>`<button data-fn="${n}">${choices[n]}</button>`).join('')}</div>
 <div class="tools wraptools" id="toolFilters"></div><div id="toolResult" aria-live="polite"></div></div>`)
 modal.classList.add('detail')
 const result=el('toolResult'),filters=el('toolFilters')
 function renderBox(){
  const list=many()?multi:pair()?ids:tool==='list_instruments'?[]:[ids[0]]
  el('dataHint').textContent=mode==='archive'?'合成行情 · 可重复核对':'可能包含模拟行情，请核对来源'
  for(const b of $$('#dataset button')){b.classList.toggle('on',mode===b.dataset.source);b.setAttribute('aria-pressed',mode===b.dataset.source)}
  for(const b of $$('#functionList button')){b.classList.toggle('on',tool===b.dataset.fn);b.setAttribute('aria-pressed',tool===b.dataset.fn)}
  const timed=!['list_instruments','get_quotes'].includes(tool)
  filters.innerHTML=list.map((i,j)=>(j&&pair()?'<small>基准</small>':'')+assetSelect(i,j,list)).join('')+
   (many()&&list.length<6?'<button class="soft" id="addCode">添加标的</button>':'')+
   (many()&&list.length>2?'<button class="soft" id="lessCode">移除末项</button>':'')+
   (timed?`<select class="selectbox" id="researchPeriod" aria-label="研究区间">${titles.map((t,j)=>`<option value="${j}" ${range===j?'selected':''}>${t}</option>`).join('')}</select>`:'')
  if(el('researchPeriod'))el('researchPeriod').onchange=e=>{range=+e.target.value;run()}
  for(const sel of $$('#toolFilters [data-asset]'))sel.onchange=()=>{
   const target=many()?multi:ids
   target[+sel.dataset.asset]=+sel.value
   if(many())renderBox();else run()
  }
  if(el('addCode'))el('addCode').onclick=()=>{multi.push(data.find(a=>!multi.includes(a.id)).id);renderBox()}
  if(el('lessCode'))el('lessCode').onclick=()=>{multi.pop();renderBox()}
  run()
 }
 function display(out){
  const r=out.result,byCode=c=>data.find(a=>a.code===c)
  let heading='',columns=[],rows=[],note='',plain=[]
  if(tool==='list_instruments'){
   const types={index:'指数',stock:'股票',etf:'交易型基金',fx:'外汇',commodity:'商品',crypto:'加密货币',yield:'国债收益率'}
   heading=r.length+' 个标的'
   columns=['名称','代码','类别','单位']
   rows=r.map(a=>[a.name,a.code,types[a.type],a.unit])
  }else if(tool==='get_quotes'){
   heading='各标的最近一期日线'
   columns=['代码','交易日期','最近值','上期值','涨跌幅','单位']
   rows=r.map(a=>[a.code,a.date,number(byCode(a.code),a.close),number(byCode(a.code),a.previousClose),percent(a.changeRate),byCode(a.code).unit])
   plain=r.map(a=>[a.code,a.date,a.close,a.previousClose,a.changeRate,byCode(a.code).unit])
   note='导出表格中的涨跌幅以小数表示。'
  }else if(tool==='get_history'||tool==='get_indicators'){
   const a=byCode(r.code),history=tool==='get_history',d=digits(a)
   heading=r.rows[0].date+' 至 '+r.rows.at(-1).date+' · '+r.rows.length+' 期'
   columns=history?['日期','开盘','最高','最低','收盘或参考值','成交量'+(r.volumeUnit?'（'+r.volumeUnit+'）':'')]:['日期','收盘','MA5','MA20','上轨','中轨','下轨','DIF','DEA','MACD 柱','RSI']
   const keys=history?['open','high','low','close','volume']:['close','ma1','ma2','top','mid','bottom','dif','dea','hist','rsi']
   plain=r.rows.slice().reverse().map(row=>[row.date,...keys.map(k=>row[k])])
   rows=plain.map(row=>[row[0],...row.slice(1).map((v,i)=>keys[i]==='volume'?volFmt(v):fmtValue(v,keys[i]==='rsi'?2:d))])
   note=history?'缺失的字段显示为破折号。':'采用默认参数，与个人图表设置独立。预热期不足的指标留空。'
  }else{
   const names=r.stats.map(a=>a.code)
   heading=r.start+' 至 '+r.end+' · '+r.observations+' 组共同收益率'
   if(pair()){
    const corr=r.correlation[0][1],covar=r.covariance[0][1]
    heading+=nums([['相关系数',fmtValue(corr,4)],['样本协方差',covar.toExponential(4)],['贝塔系数',fmtValue(r.beta,4)],['区间收益率 · '+names[0],percent(r.stats[0].simpleReturn)]])
    columns=['区间起点','区间终点',names[0]+' 收益率',names[1]+' 收益率','离差乘积']
    plain=r.returns[0].map((x,i)=>{
     const y=r.returns[1][i]
     return [r.dates[i],r.dates[i+1],x,y,(x-r.stats[0].meanReturn)*(y-r.stats[1].meanReturn)]
    }).reverse()
    rows=plain.map(([start,end,x,y,c])=>[start,end,percent(x),percent(y),c.toExponential(4)])
    note='将最后一列加总，再除以 '+(r.observations-1)+'，就得到样本协方差。收益率在导出文件中以小数表示。'
   }else{
    columns=['相关系数',...names]
    rows=r.correlation.map((line,i)=>[names[i],...line.map(v=>fmtValue(v,3))])
    plain=r.correlation.map((line,i)=>[names[i],...line])
    note='各列使用相同的交易日。完整结果还包含样本协方差矩阵和逐期收益率。'
   }
  }
  const info=out.sources.map(a=>`<a href="${escape(a.url)}" rel="noreferrer" target="_blank">${escape(a.code)} · ${escape(a.source)} · ${escape(a.date)}</a>`).join('')
  result.innerHTML=`<div class="researchInfo">${heading}</div>${table(columns,rows)}
   <p>${escape(note)}</p><div class="researchLinks">${info}</div>
   <div class="bar wraptools tools"><button id="toolCSV" class="soft">导出表格 CSV</button><button class="soft" id="toolJSON">导出完整结果 JSON</button></div>
   <details class="researchMeta"><summary>计算口径与调用参数</summary><p>${escape(out.warnings.join(' '))}</p><pre></pre></details>`
  result.querySelector('pre').textContent=JSON.stringify({name:out.name,arguments:out.arguments},null,2)
  const download=(ext,content,mime)=>{
   const url=URL.createObjectURL(new Blob([content],{type:mime})),a=document.createElement('a')
   a.href=url;a.download='观澜_'+tool+'_'+mode+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)
  }
  el('toolJSON').onclick=()=>download('json',JSON.stringify(out,null,2),'application/json')
  el('toolCSV').onclick=()=>{
   const csv=[columns,...(plain.length?plain:rows)].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
   download('csv','\uFEFF'+csv,'text/csv;charset=utf-8')
  }
 }
 async function run(){
  const ticket=++pending
  const args=many()?{codes:multi.map(i=>data[i].code)}:tool==='list_instruments'?{}:{code:data[ids[0]].code}
  if(pair())args.benchmark=data[ids[1]].code
  if(!['list_instruments','get_quotes'].includes(tool))args.period=researchAPI.periods[range]
  const call={name:tool,arguments:args}
  result.textContent='正在计算…'
  try{
   let out
   if(mode==='current')out={...researchAPI.invoke(call,{data,sourceURL}),dataset:'current'}
   else{
    const res=await fetch('/api/v1/call',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(call),signal:AbortSignal.timeout(12000)})
    out=await res.json()
   }
   if(ticket!==pending||!result.isConnected)return
   if(!out.ok){result.textContent=out.error.message;return}
   display(out)
  }catch{if(ticket===pending)result.textContent='无法载入这次结果，请重新选择数据版本或工具。'}
 }
 for(const b of $$('#functionList button'))b.onclick=()=>{tool=b.dataset.fn;renderBox()}
 for(const b of $$('#dataset button'))b.onclick=()=>{mode=b.dataset.source;renderBox()}
 renderBox()
}
