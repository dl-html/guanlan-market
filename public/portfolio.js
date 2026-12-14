const portfolio=(()=>{
 const key='gl.simulation.v1',ledger=PaperLedger
 const colors=['#25bea6','#6487f1','#b48aec','#f3b35d','#eb738a','#48b6e4','#8393a7']
 const html=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const byCode=code=>data.find(a=>a.code===code)
 const num=n=>n.toLocaleString('en-US',{maximumFractionDigits:8})
 const span=(n,s=sign(n))=>`<span class="${n===0?'':dir(n)}">${s}</span>`
 const buttons=(text,fn,cls='soft')=>`<button type="button" class="${cls}" onclick="portfolio.${fn}">${text}</button>`
 const message=text=>{el('simError').textContent=text}
 const sampleBook={name:'示例 · 美股组合',currency:'美元',capital:'100000',trades:[
  ['MSFT',100,50],['AAPL',100,85],['XLV',82,100],['NVDA',65,35],['MSFT',48,20,'sell'],['XLV',30,50],['AAPL',16,15,'sell']
 ].map(([code,n,q,side='buy'])=>{
  const bar=archive[byCode(code).id].daily.at(-n)
  return {date:bar[0],code,side,size:String(q),fee:'1',price:bar[4].toFixed(2)}
 })}
 let selected=-1,books=[],revision,tab=0,plotMode=0,range=0,report,blocked=false
 function loadBooks(){
  try{
   const text=localStorage.getItem(key),saved=text?JSON.parse(text):{selected:-1,books:[]}
   if(!Array.isArray(saved.books)||!Number.isInteger(saved.selected)||saved.selected< -1||saved.selected>=saved.books.length)throw Error()
   for(const book of saved.books)ledger.analyze(book,data,{history:false})
   selected=saved.selected;books=saved.books;revision=text;blocked=false
  }catch{blocked=true}
 }
 loadBooks()
 const book=()=>books[selected]||sampleBook
 const eligible=currency=>data.filter(a=>ledger.allowed(a)&&a.unit===currency)
 function commit(next,index){
  if(blocked)throw Error('无法读取本地记录，为保护原数据已暂停保存。请检查浏览器存储权限。')
  if(localStorage.getItem(key)!==revision)throw Error('其他页面修改了模拟组合，请刷新后再试。')
  const nextText=JSON.stringify({selected:index,books:next})
  try{localStorage.setItem(key,nextText)}catch{throw Error('未能保存，请检查浏览器存储空间和权限。')}
  revision=nextText;selected=index;books=next
 }
 function persist(next,index=selected){
  ledger.analyze(next,data,{history:false})
  const copy=books.slice()
  if(index<0)index=copy.length
  copy[index]=next;commit(copy,index)
 }
 function complete(info){
  if(modal.open)modal.close()
  paint();notify(info)
 }
 function change(i){
  try{commit(books,i);tab=0;range=0;paint();if(auto&&!syncing)synchronize(focus())}
  catch(e){notify(e.message);paint()}
 }
 function focus(){return [...new Set(book().trades.map(t=>byCode(t.code).id))]}
 function card(label,main,sub){
  return `<div class="simStat"><small>${label}</small><strong>${main}</strong><div>${sub}</div></div>`
 }
 function allocation(r){
  const parts=r.positions.filter(a=>a.size>0).map(a=>[a.code,a.market])
  if(parts.length>5)parts.splice(5,parts.length-5,['其他',parts.slice(5).reduce((s,x)=>s+x[1],0)])
  parts.push(['现金',r.cash])
  let total=0
  const legend=parts.map(([name,v],i)=>{
   const part=r.equity?v/r.equity*100:0,color=colors[name==='现金'?6:i]
   const start=total;total+=part
   return {slice:color+' '+start+'% '+total+'%',line:`<div><i style="background:${color}"></i><span>${name}</span><b>${part.toFixed(1)}%</b></div>`}
  })
  return `<div class="simDistribution"><div class="simRing" style="background:${r.equity?'conic-gradient('+legend.map(x=>x.slice).join(',')+')':'var(--edge)'}"><div><b>${r.equity?(100*r.invested/r.equity).toFixed(1)+'%':'—'}</b><small>持仓占比</small></div></div><div class="simLegend">${legend.map(x=>x.line).join('')}</div></div>`
 }
 function table(headers,rows){
  return `<div class="simScroll" tabindex="0"><table><thead><tr>${headers.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
 }
 function symbol(p){
  return `<button class="pair simSymbol" onclick="select(${p.id})">${badge(data[p.id])}<span>${data[p.id].name}<small>${p.code} · ${p.date.slice(5)}</small></span></button>`
 }
 function records(r){
  const held=r.positions.filter(p=>p.size>0)
  if(!r.ledger.length||!tab&&!held.length)return `<div class="simEmpty"><strong>${r.ledger.length?'已全部卖出':'当前组合只有现金'}</strong><p>${r.ledger.length?'已实现盈亏可在「盈亏归因」中查看。':'选择交易日期，以当日日线或自定价格模拟买入。'}</p>${buttons('模拟买入','trade()','action')}</div>`
  if(tab===0)return table(['持仓 / 行情日期','数量','单位成本','日线价','持仓市值','浮动盈亏','仓位','模拟操作'],held.map(p=>[
   symbol(p),num(p.size),taFmt(p.average,4),fmt(p.price),fmt(p.market),
   span(p.floating)+'<small>'+(p.basis?sign(p.floating/p.basis*100)+'%':'—')+'</small>',
   r.equity?(p.market/r.equity*100).toFixed(1)+'%':'—',`<div class="tools">${buttons('买入','trade('+p.id+')')}${buttons('卖出',"trade("+p.id+",'sell')")}</div>`
  ]))
  if(tab===1)return table(['日期','标的','方向','数量','成交价','费用','已实现盈亏','成交后现金','操作'],r.ledger.slice().reverse().map(t=>[
   t.date,t.code,t.side==='buy'?'买入':'卖出',num(t.size),num(t.price),fmt(t.fee),t.side==='sell'?span(t.realized):'—',fmt(t.cash),
   `<div class="tools">${buttons('修改','trade('+byCode(t.code).id+',null,'+t.index+')')}${buttons('删除','remove('+t.index+')')}</div>`
  ]))
  return table(['标的 / 行情日期','状态','已实现盈亏','浮动盈亏','累计费用','盈亏贡献'],r.positions.slice().sort((a,b)=>b.profit-a.profit).map(p=>[symbol(p),p.size?'持有':'已清仓',span(p.realized),span(p.floating),fmt(p.fees),span(p.profit)]))
 }
 function paint(){
  if(view!==13)return
  const b=book(),r=report=ledger.analyze(b,data),demo=selected<0
  const current=r.positions.filter(p=>p.size>0),dates=[...new Set(current.map(p=>p.date))].sort()
  const stamp=dates.length?(dates.length>1?dates[0]+' 至 ':'')+dates.at(-1):'暂无持仓'
  el('extra').innerHTML=`<div class="simulation">
   <div class="bar simControls"><div class="tools"><select class="selectbox" aria-label="切换模拟组合" onchange="portfolio.change(+this.value)">
    ${[sampleBook,...books].map((item,i)=>`<option value="${i-1}" ${selected===i-1?'selected':''}>${html(item.name)} · ${item.currency}</option>`).join('')}</select>
   ${buttons(demo?'复制示例':'组合设置',demo?"edit('copy')":"edit('change')")}</div>
   <div class="tools">${buttons('导出与恢复','backup()')}${buttons('新建组合',"edit('new')")}${buttons('模拟交易','trade()','action')}</div></div>
   <div class="simCaption"><span class="pill">${demo?'示例组合':'模拟组合'}</span> ${demo?'使用模拟数据演示，修改将另存副本。':'仅保存在当前浏览器。'}不会提交真实订单。${buttons('计算规则','rules()','more')}</div>
   ${blocked?'<p class="simError">本地存储暂不可用，已暂停写入。</p>':''}
   <section class="panel simStats">
    ${card('总资产 · '+b.currency,fmt(r.equity),'初始资金　'+fmt(r.capital))}
    ${card('累计盈亏',span(r.profit),'收益率　'+span(r.returnRate,sign(r.returnRate*100)+'%'))}
    ${card('持仓市值',fmt(r.invested),'浮动盈亏　'+span(r.floating))}
    ${card('可用现金',fmt(r.cash),'已实现盈亏　'+span(r.realized))}
   </section>
   <div class="simVisual">
   <section class="panel simChart"><div class="bar">
   <div class="tabs">${['总资产','累计盈亏'].map((str,i)=>buttons(str,'chart('+i+','+range+')',plotMode===i?'on':'')).join('')}</div>
   <div class="tabs">${['全部','近一月','近三月'].map((str,i)=>buttons(str,'chart('+plotMode+','+i+')',i===range?'on':'')).join('')}</div></div>
   <div id="simReadout"></div><div id="simPlot"></div></section>
   <section class="panel simWeights"><div class="bar"><h2>资产分布</h2><small>${current.length} 个持仓</small></div>${allocation(r)}</section>
   </div>
   <section class="panel simLedger"><div class="bar simTableTop"><div class="tabs">${['持仓明细','交易记录','盈亏归因'].map((s,i)=>buttons(s,'section('+i+')',i===tab?'on':'')).join('')}</div>
    <small>累计费用 ${fmt(r.fees)} ${b.currency}</small></div>${records(r)}
   <p class="simFooter">估值可能含模拟行情　·　行情日期　${stamp}　·　各标的按最近可用日线独立估值，可能延迟。${r.incomplete?'部分早期行情缺失，曲线仅展示可估值日期。':''}</p></section></div>`
  drawCurve(r)
 }
 function drawCurve(r){
  const rows=range?rangeRows(r.curve,range===1?2:3,p=>p.date):r.curve,box=el('simPlot')
  if(!rows.length){el('simReadout').textContent='';box.innerHTML='<div class="simEmpty">记录模拟交易后，这里会显示资产走势。</div>';return}
  const w=Math.max(255,box.clientWidth),h=216,amount=p=>plotMode?p.profit:p.equity,values=rows.map(amount),low=Math.min(...values),high=Math.max(...values)
  const margin=Math.max(.01,(high-low)*.1),min=low-margin,max=high+margin
  const left=5,right=w-Math.min(116,Math.max(66,fmt(Math.max(Math.abs(max),Math.abs(min))).length*7+14))
  const x=i=>rows.length===1?(left+right)/2:left+i/(rows.length-1)*(right-left)
  const y=n=>9+(max-n)/(max-min)*174
  const path=values.map((v,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)).join('')
  const ticks=Math.min(rows.length-1,Math.max(1,Math.floor((right-left)/90)))
  const end=rows.length-1
  box.innerHTML=`<svg tabindex="0" role="img" aria-label="模拟组合历史走势，左右键逐日查看" viewBox="0 0 ${w} ${h}">
   <defs><linearGradient id="simFill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".28"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
   ${[0,1,2,3,4].map(i=>{const v=min+(max-min)*i/4;return `<path stroke="var(--grid)" stroke-dasharray="4 5" d="M${left} ${y(v)}H${right}"/><text x="${w-2}" text-anchor="end" y="${y(v)+4}">${fmt(v)}</text>`}).join('')}
   ${Array.from({length:ticks+1},(_,k)=>{let i=ticks?Math.round(k*end/ticks):0;return `<text x="${x(i)}" y="209" text-anchor="${!ticks?'middle':k===0?'start':k===ticks?'end':'middle'}">${rows[i].date.slice(5)}</text>`}).join('')}
   <path d="${path}L${x(end)} 184 L${x(0)} 184Z" fill="url(#simFill)"/>
   ${plotMode&&min<0&&max>0?`<path d="M${left} ${y(0)}H${right}" stroke="var(--muted)" stroke-dasharray="3 4"/>`:''}
   <path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round"/>
   <line id="simLine" y1="7" y2="184" stroke-dasharray="3 4" stroke="var(--muted)"/>
   <circle r="4.5" id="simPoint" fill="var(--accent)" stroke="var(--card)" stroke-width="2"/></svg>`
  let cur=end
  function inspect(i){
   cur=Math.max(0,Math.min(end,i))
   const p=rows[cur]
   el('simPoint').setAttribute('cx',x(cur));el('simPoint').setAttribute('cy',y(amount(p)))
   for(const k of ['x1','x2'])el('simLine').setAttribute(k,x(cur))
   el('simReadout').innerHTML=`<small>${p.date}</small><strong>${plotMode?sign(p.profit):fmt(p.equity)}</strong>${span(p.profit,sign(p.profit/r.capital*100)+'%')}`
  }
  box.onpointerdown=box.onpointermove=e=>inspect(Math.round((e.clientX-box.getBoundingClientRect().left-left)/(right-left)*end))
  box.onpointerleave=e=>{if(e.pointerType==='mouse')inspect(end)}
  box.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();inspect(cur+(e.key==='ArrowRight'?1:-1))}}
  inspect(end)
 }
 const watcher=new ResizeObserver(()=>{if(view===13&&el('simPlot')&&report)drawCurve(report)})
 watcher.observe(document.getElementById('extra'))
 function chart(i,j){plotMode=i;range=j;paint()}
 function section(i){tab=i;paint()}
 const errors='<p id="simError" role="alert" class="simError"></p>'
 function formBox(title,body,submit,action){
  openBox(title,`<form class="inner simForm" id="simForm">${body}${errors}<div class="bar"><button type="button" class="soft" onclick="modal.close()">取消</button><button class="action" id="simSubmit">${submit}</button></div></form>`)
  const form=el('simForm')
  form.onsubmit=e=>{e.preventDefault();try{action()}catch(err){message(err.message)}}
  return form
 }
 function unique(prefix){
  let name=prefix,j=1
  while(books.some(b=>b.name===name))name=prefix+' '+(++j)
  return name
 }
 function validateName(name,index){
  if(books.some((b,i)=>i!==index&&b.name===name)||name===sampleBook.name)throw Error('已有同名组合，请换个名称')
 }
 function edit(mode){
  const fresh=mode==='new',copy=mode==='copy',old=book(),idx=mode==='change'?selected:-1
  const currency=fresh?'人民币':old.currency
  const title=fresh?'新建模拟组合':copy?'复制示例组合':'组合设置'
  formBox(title,`<label>组合名称<input id="simName" required maxlength="28" value="${html(fresh?unique('我的组合'):copy?unique('美股练习'):old.name)}"></label>
   <label>记账币种<select id="simCurrency" ${fresh?'':'disabled'}>${ledger.currencies.map(c=>`<option ${c===currency?'selected':''}>${c}</option>`).join('')}</select></label>
   <label>初始资金<input id="simCapital" required inputmode="decimal" value="${fresh?'100000':old.capital}"></label>
   <p id="simInstruments"></p><p>${fresh?'每个组合使用一种货币，不自动换汇。':copy?'沿用示例的 7 笔模拟交易，保存后可自行修改。':'更改初始资金将重新计算整个组合的收益率。'}</p>
   ${mode==='change'?buttons('删除此组合','discard()','simDanger'):''}`,fresh?'创建组合':'保存组合',()=>{
    const name=el('simName').value.trim()
    validateName(name,idx)
    persist({name,currency:el('simCurrency').value,capital:el('simCapital').value.trim(),trades:fresh?[]:old.trades},idx)
    tab=0;range=0;complete('已保存到当前浏览器')
   })
  const info=()=>{const items=eligible(el('simCurrency').value);el('simInstruments').textContent='可模拟 '+items.length+' 个标的，包括'+items.slice(0,3).map(a=>a.name).join('、')+'。'}
  el('simCurrency').onchange=info;info()
 }
 function discard(){
  if(selected<0)return
  formBox('删除模拟组合',`<p>确认删除「${html(book().name)}」和其中 ${book().trades.length} 笔记录？删除后仅可从已导出的备份恢复。</p>`,'确认删除',()=>{
   const copy=books.filter((_,index)=>index!==selected)
   commit(copy,copy.length-1);tab=0;complete('组合已删除')
  })
 }
 function trade(id,side='buy',index=-1){
  const editing=index>=0,b=book(),demo=selected<0,assets=eligible(b.currency),prev=b.trades[index]
  const initial=prev?byCode(prev.code):assets.find(a=>a.id===id)||assets.find(a=>a.id===active)||assets[0]
  let direction=prev?.side||side
  const form=formBox(editing?'修改模拟交易':'模拟交易',`<div class="bar"><span>${html(b.name)}</span><small>${b.currency} · 仅模拟</small></div>
    <div class="switch simSide"><button type="button" id="simBuy">模拟买入</button><button type="button" id="simSell">模拟卖出</button></div>
    <label>交易标的<select id="simAsset">${assets.map(a=>`<option value="${a.code}" ${a===initial?'selected':''}>${a.name} · ${a.code}</option>`).join('')}</select></label>
    <label>交易日期<select id="simDate"></select></label>
    <div class="simFields"><label>成交单价<input id="simPrice" required inputmode="decimal"></label>
    <label>交易数量<input id="simSize" required inputmode="decimal" placeholder="填写数量" value="${prev?.size||''}"></label>
    <label>手续费<input id="simFee" required inputmode="decimal" value="${prev?.fee||'0'}"></label></div>
    <div class="bar"><button type="button" id="simQuote" class="more"></button><button type="button" id="simAll" class="more">全部卖出</button></div>
    <div id="simEstimate"></div>
    <p>按日期依次记账，同日按录入顺序。日线可能延迟，可自行填写模拟价格。${demo?'保存时会自动创建一个独立副本。':''}</p>`,
   demo?'另存副本并记账':editing?'保存修改':'确认模拟交易',()=>{
    const candidate=proposed()
    persist(candidate)
    if(demo)tab=0
    complete('已保存模拟交易')
   })
  const field=k=>el('sim'+k)
  function buildTrade(){
   return {side:direction,code:field('Asset').value,date:field('Date').value,price:field('Price').value.trim(),size:field('Size').value.trim(),fee:field('Fee').value.trim()}
  }
  function proposed(){
   const trades=b.trades.slice();trades[editing?index:trades.length]=buildTrade()
   return {...b,name:demo?unique('美股练习'):b.name,trades}
  }
  function available(){
   const t=buildTrade()
   const trades=b.trades.filter((v,j)=>j!==index&&(v.date<t.date||v.date===t.date&&(!editing||j<index)))
   const before=ledger.analyze({...b,trades},data,{history:false})
   return {cash:before.cash,size:before.positions.find(p=>p.code===t.code)?.size||0}
  }
  function estimate(){
   message('')
   const a=available(),selling=direction==='sell'
   field('All').hidden=!selling;field('All').disabled=!a.size
   for(const item of ['Buy','Sell']){
    const on=(item==='Buy')!==selling
    field(item).classList.toggle('on',on);field(item).setAttribute('aria-pressed',on)
   }
   field('Estimate').innerHTML=`<div class="bar"><small>交易前可用现金</small><b>${fmt(a.cash)}</b></div><div class="bar"><small>交易前持有</small><b>${num(a.size)}</b></div>`
   field('Submit').disabled=true
   if(!field('Size').value||!field('Price').value||!field('Fee').value)return
   try{
    const next=proposed(),check=ledger.analyze(next,data,{history:false}),fill=check.ledger.find(t=>t.index===(editing?index:next.trades.length-1))
    field('Estimate').innerHTML+=`<div class="bar"><small>成交后现金</small><b>${fmt(fill.cash)}</b></div><div class="bar"><small>${selling?'本笔已实现盈亏':'含费用支出'}</small><b>${selling?span(fill.realized):fmt(fill.gross+fill.fee)}</b></div>`
    field('Submit').disabled=false
   }catch(e){message(e.message)}
  }
  function setPrice(){
   const a=byCode(field('Asset').value),r=a.bars.find(row=>row[0]===field('Date').value)
   field('Quote').textContent=r?'取日线价 '+fmt(r[4]):'当日行情缺失'
   field('Quote').disabled=!r
   field('Price').value=r?r[4].toFixed(2):prev?.price||''
   estimate()
  }
  function dates(date){
   const a=byCode(field('Asset').value),days=a.bars.map(r=>r[0]).reverse()
   if(date&&!days.includes(date))days.unshift(date)
   field('Date').innerHTML=days.map(d=>`<option ${date===d?'selected':''}>${d}</option>`).join('')
   setPrice()
  }
  field('Buy').onclick=()=>{direction='buy';estimate()}
  field('Sell').onclick=()=>{direction='sell';estimate()}
  field('Asset').onchange=()=>dates()
  field('Date').onchange=setPrice;field('Quote').onclick=setPrice
  field('All').onclick=()=>{field('Size').value=available().size.toFixed(8).replace(/\.?0+$/,'');estimate()}
  form.oninput=e=>{if(e.target.matches('input'))estimate()}
  dates(prev?.date)
  if(prev){field('Price').value=prev.price;estimate()}
 }
 function remove(index){
  const b=book(),t=b.trades[index],demo=selected<0
  formBox('删除模拟记录',`<p>${t.date}　${t.code}　${t.side==='buy'?'买入':'卖出'} ${t.size}，单价 ${t.price}。</p><p>删除后将重算后续持仓和盈亏。${demo?'示例保持不变，结果另存为副本。':''}</p>`,demo?'另存删除后的副本':'确认删除',()=>{
   persist({...b,name:demo?unique('美股练习'):b.name,trades:b.trades.filter((_,i)=>i!==index)})
   complete('已删除交易并重新核算')
  })
 }
 function backup(){
  const b=book()
  openBox('导出与恢复',`<div class="inner simForm"><p>导出「${html(b.name)}」的全部模拟交易。备份文件包含组合配置和交易流水，不包含每日行情。</p>
   <div class="tools wraptools"><button class="soft" id="simCSV">导出流水 CSV</button><button class="soft" id="simJSON">备份组合 JSON</button></div>
   <label>恢复组合副本<input type="file" id="simFile" accept="application/json,.json"></label>
   <p>选择观澜导出的 JSON。导入会新建一个组合，使用当前行情估值，原组合保持不变。</p>${errors}
   <button class="action" id="simImport">导入为新组合</button></div>`)
  const download=(type,text,mime)=>{
   const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([text],{type:mime}))
   link.download='观澜模拟组合_'+b.currency+'_'+new Date().toISOString().slice(0,10)+'.'+type
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500)
  }
  el('simCSV').onclick=()=>{
   const rows=[['交易日','币种','标的代码','名称','方向','数量','单价','金额','手续费','已实现盈亏','交易后现金','交易后数量'],...report.ledger.map(t=>[t.date,b.currency,t.code,byCode(t.code).name,t.side==='buy'?'买入':'卖出',t.size,t.price,t.gross,t.fee,t.realized,t.cash,t.remaining])]
   download('csv','\uFEFF'+rows.map(r=>r.join(',')).join('\r\n'),'text/csv;charset=utf-8')
  }
  el('simJSON').onclick=()=>download('json',JSON.stringify({format:'guanlan-paper-1',book:b},null,2),'application/json')
  el('simImport').onclick=async()=>{
   const target=el('simImport'),file=el('simFile').files[0]
   if(!file||file.size>2000000)return message('请选择小于 2 MB 的组合备份文件')
   try{
    const saved=JSON.parse(await file.text())
    if(!modal.open||!target.isConnected)return
    if(saved.format!=='guanlan-paper-1'||!Array.isArray(saved.book?.trades))throw Error('请选择观澜的模拟组合备份')
    const {name,capital,currency,trades}=saved.book
    ledger.analyze(saved.book,data)
    const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10)
    if(trades.some(t=>t.date>today))throw Error('备份中包含未来日期的交易，请核对交易日期')
    const imported={name:unique(name.slice(0,19)+' 副本'),capital,currency,trades:trades.map(({code,date,side,size,price,fee})=>({code,date,side,size,price,fee}))}
    persist(imported,-1);tab=0;range=0;complete('已恢复为新组合')
   }catch(e){if(target.isConnected)message(e instanceof SyntaxError?'备份文件格式错误':e.message)}
  }
 }
 function rules(){
  openBox('模拟组合计算规则',`<div class="inner simForm">
   <p>仅用于模拟。可记录股票、交易型开放式指数基金和加密货币，允许小数数量。不模拟交易所手数、交收、分红、拆股、税费或卖空。</p>
   <p>买入总成本为成交金额加手续费。部分卖出按卖出比例分摊当前成本，最后一次卖出结清尾差。金额按分四舍五入，数量最多 8 位小数。</p>
   <p>已实现盈亏为卖出收入减卖出手续费和分摊成本。浮动盈亏为持仓市值减剩余成本。两项相加等于总资产减初始资金，累计费用已包含在内。</p>
   <p>时间轴从首笔交易起按可用日线估值，各市场使用当地日期。某标的当日缺少报价时沿用上次可用值，没有历史报价的日期跳过。收益率以初始资金为基数。组合之间不换汇。</p>
   <p>模拟记录只存于当前浏览器。清除站点数据或更换设备前请备份。示例使用合成价格模拟成交，成交记录仅作展示。</p></div>`)
 }
 return {paint,chart,section,trade,change,edit,discard,remove,backup,rules,focus}
})()
