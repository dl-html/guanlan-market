Object.assign(paths,{refresh:'M20 10A8 8 0 1 0 19 16M20 4v6h-6',
menu:'M3 5h18M3 12h18M3 19h18',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
bell:'M4 18h16l-2-4V9a6 6 0 0 0-12 0v5zM10 21h4M12 2v1',globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20q9-10 0-20',
diamond:'M3 9l5-6h8l5 6-9 12zM3 9h18M8 3l4 18 4-18',swap:'M2 7h19l-4-4M22 17H3l4 4',
coin:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 7h7q5 2 0 5H9h6q5 2 0 5H7M9 7v10M11 5v2m3-2v2m-3 10v2m3-2v2',
bank:'M2 9h20L12 3zM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',calendar:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h2m4 0h2',
news:'M3 5h14v16H5q-2 0-2-2ZM17 9h4v10q0 2-2 2h-2M7 9h6m-6 4h6m-6 4h4',
lab:'M9 3h6m-5 0v7L4 20q0 1 1 1h14q1 0 1-1l-6-10V3M8 14h8',
book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',pause:'M8 5v14M16 5v14',play:'M6 3l14 9-14 9z'})
let view=0,group='全部',comp=[0,1,2],cp=2,filter='全部',level=read('threshold',2),labA=0,labB=1,labP=2,paused=read('paused',false)
const price=a=>number(a,a.price)+(bond(a.id)?'%':'')
paths.wallet='M4 5a2 2 0 0 0 0 4h16v11H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2l13-2v6M20 12h-5v5h5'
const pages=['市场总览','我的自选','全球股市','专业图表','大宗商品','外汇市场','加密货币','债券市场','财经日历','全球资讯','金融实验室','研究笔记','异动中心','模拟组合']
const glyphs=['grid','star','globe','candle','diamond','swap','coin','bank','calendar','news','lab','book','bell','wallet']
$('nav').innerHTML=[0,1,13,2,3,4,5,6,7,8,9,10,11,12].map(i=>({0:'工作台',2:'行情',8:'研究'}[i]?'<small>'+({0:'工作台',2:'行情',8:'研究'}[i])+'</small>':'')+`<button data-page="${i}" onclick="page(${i})" title="${pages[i]}" aria-label="${pages[i]}">${icon(glyphs[i])}<span>${pages[i]}</span></button>`).join('')
icons()
function fold(){if(innerWidth<=1000)root.classList.toggle('reveal');else save('compact',root.classList.toggle('compact'))}
root.classList.toggle('compact',read('compact',false))
const panel=(t,b,tools='')=>`<section class="panel">${headerLine(t,tools)}<div class="inner">${b}</div></section>`
const headerLine=(t,right='')=>`<div class="bar head"><h2>${t}</h2>${right}</div>`
const more=(str,act)=>`<button class="more" onclick="${act}">${str}</button>`
const btn=(str,act)=>`<button class="soft" onclick="${act}">${str}</button>`
const el=i=>document.getElementById(i),asset=i=>data[i].name
const countries=[['上海','Asia/Shanghai',[[570,690],[780,900]]],['香港','Asia/Hong_Kong',[[570,720],[780,960]]],['东京','Asia/Tokyo',[[540,690],[750,930]]],['伦敦','Europe/London',[[480,990]]],['纽约','America/New_York',[[570,960]]]]
function cityTimes(){
return countries.map(([name,timeZone,sessions])=>{
let fields=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]))
let t=+fields.hour*60+(+fields.minute),live=!['Sat','Sun'].includes(fields.weekday)&&sessions.some(([a,b])=>a<=t&&t<b)
return {name,clock:fields.hour+':'+fields.minute,live}
})}
function time(){el('times').innerHTML=cityTimes().map(({live,name,clock})=>`<button onclick="sessions()" class="city" title="常规交易时段参考，未计节假日"><i class="dot ${live?'live':''}"></i>${name}<b>${clock}</b></button>`).join('')}
function sessions(){openBox('各地时钟',`<div class="inner">${cityTimes().map(({name,clock,live})=>`<div class="bar pairline"><b>${name}　${clock}</b><span class="${live?'accent':'muted'}">${live?'常规交易时段':'非交易时段'}</span></div>`).join('')}<br><p>使用设备时间换算。绿点按各交易所工作日常规时段估算，未计入假期、临时休市与提前收市。日线行情按来源交易日独立更新。</p></div>`)}
function tapeView(){const tape=[4,5,8,9,10,18,16,3,7,20,43,49,11,19].map(i=>`<button onclick="select(${i})"><span>${asset(i)}</span>${price(data[i])}<b class="${dir(data[i].chg)}">${sign(data[i].chg)}%</b></button>`).join('')
el('stream').innerHTML=`<div class="ribbon">${tape}</div>`.repeat(2)}
tapeView()
function pauseTape(v=!paused){paused=v;save('paused',v);el('stream').classList.toggle('still',paused);el('pause').innerHTML=icon(paused?'play':'pause')}
pauseTape(paused);time();setInterval(time,15000)
const specs=[['chart','行情主图',8],['watch','我的自选',4],['sectors','板块热力图',5],['mood','市场情绪',3],['bulletin','行情摘要',4],['world','全球市场地图',8],['ranking','涨跌排行',4],['corr','相关性矩阵',8],['alerts','异动中心',4]]
let panels=read('panels2',structuredClone(specs))
for(const item of panels)item[1]=specs.find(s=>s[0]===item[0])?.[1]||item[1]
function arrange(){
for(let [id,,size,off] of panels){let e=el(id);e.style.setProperty('--span',size);e.hidden=!!off;e.classList.toggle('maxed',size===12);$('.layout').append(e)}save('panels2',panels)
}
function layoutEditor(){
openBox('自定义布局',`<div class="inner"><p>拖动排序，或用上下按钮调整。窄屏将自动适配宽度。</p><div class="scroll">${panels.map(([id,t,w,off],j)=>`<div class="layoutItem" draggable="true" data-sort="${j}"><input type="checkbox" aria-label="显示${t}" ${off?'':'checked'} ${id==='chart'?'disabled':''} onchange="panels[${j}][3]=!this.checked;arrange()"><span class="grow">${t}</span><select class="selectbox" aria-label="${t}宽度" onchange="panels[${j}][2]=Number(this.value);arrange()">${[...new Set([specs.find(x=>x[0]===id)[2],6,8,12])].map(s=>`<option ${w===s?'selected':''} value="${s}">${Math.round(s/12*100)}%</option>`).join('')}</select><button class="sq" aria-label="上移" onclick="shiftPanel(${j},${j-1})" ${j===0?'disabled':''}>上</button><button class="sq" aria-label="下移" onclick="shiftPanel(${j},${j+1})" ${j===panels.length-1?'disabled':''}>下</button></div>`).join('')}</div><br><div class="bar">${btn('恢复默认','panels=structuredClone(specs);arrange();layoutEditor()')}<button class="action" onclick="modal.close()">完成</button></div></div>`)
$$('.layoutItem').forEach(e=>{e.ondragstart=v=>v.dataTransfer.setData('text',e.dataset.sort);e.ondragover=v=>{v.preventDefault();e.classList.add('dragover')};e.ondragleave=()=>e.classList.remove('dragover');e.ondrop=v=>{v.preventDefault();let src=Number(v.dataTransfer.getData('text'));if(panels[src])shiftPanel(src,+e.dataset.sort)}})
}
function shiftPanel(a,b){let scroll=$('.scroll').scrollTop;panels.splice(b,0,...panels.splice(a,1));arrange();layoutEditor();$('.scroll').scrollTop=scroll}
function mood(){
let n=markets[2].filter(i=>data[i].chg>0).length,total=markets[2].length,r=n/total,score=Math.round(100*r)
let arcs=['#ea5e70','#ff9558','#e4c263','#89c996','#22bf99'].map((c,i)=>`<circle cx="120" cy="113" r="96" pathLength="100" transform="rotate(${180+36*i} 120 113)" stroke="${c}" fill="none" stroke-width="12" stroke-dasharray="9.5 90.5"/>`).join('')
el('mood').innerHTML=headerLine('市场情绪',more('口径','moodHelp()'))+`<svg class="gauge" viewBox="0 0 240 153">${arcs}<circle cx="24" cy="113" r="7" transform="rotate(${r*180} 120 113)" stroke="var(--card)" stroke-width="3" fill="var(--fg)"/><text x="120" y="88" text-anchor="middle" font-size="39" font-weight="650">${score}</text><text x="120" y="114" text-anchor="middle" font-size="15">${score>55?'偏乐观':score<45?'偏谨慎':'中性'}</text><text x="10" y="135" font-size="12">恐惧</text><text x="204" y="135" font-size="12">贪婪</text></svg><div class="breadth"><div class="bar"><span class="up">上涨 ${n}</span><span class="down">下跌 ${total-n}</span></div><div class="ratio"><i style="width:${r*100}%"></i></div><small>全球股市 · ${total} 个样本</small></div>`
}
function moodHelp(){openBox('市场情绪的计算口径','<div class="inner"><p>这是样本市场广度。分数为「全球股市」中上涨的标的数除以全部样本数，再乘 100 并取整。指数和个股各算一个样本。低于 45 为偏谨慎，高于 55 为偏乐观。</p><p>样本可能跨交易日，未考虑权重及重复持股。本指标不等同于第三方恐惧与贪婪指数。</p></div>')}
function atlas(){return `<div class="atlas">${[[0,-74,40.7,''],[35,-.1,51.5,'west'],[36,8.7,50.1,''],[2,121.5,31,'south'],[16,139.7,35.7,''],[39,-46.6,-23.6,''],[40,72.9,19,'west'],[38,151,-33.8,'west']].map(([i,x,y,side])=>`<button title="${asset(i)}" class="pin ${side} ${dir(data[i].chg)}" onclick="select(${i})" style="left:${(180+x)/3.6}%;top:${(84-y)/1.4}%"><span>${asset(i).split(' ')[0]} ${sign(data[i].chg)}%</span></button>`).join('')}</div>`}
function briefs(){
return [['美股',[0,1,13]],['A股',[2,14,15]],['港股',[3,7,21]],['商品',[8,10,22]],['数字资产',[9,19,54,55]],['债市',[47,48,49,50]]].map(([cat,ids])=>{
const a=data[ids.slice().sort((x,y)=>Math.abs(data[y].chg)-Math.abs(data[x].chg))[0]]
const title=cat==='债市'?a.name+'收益率 '+price(a):a.name+(a.chg===0?' 持平':a.chg>0?' 上涨 '+fmt(a.chg)+'%':' 下跌 '+fmt(-a.chg)+'%')
return [a.date.slice(5),title,a.id,cat,ids.map(i=>asset(i)+' '+price(data[i])+'（'+data[i].date.slice(5)+'，'+sign(data[i].chg)+'%）').join('；')+'。']
}).sort((a,b)=>data[b[2]].date.localeCompare(data[a[2]].date))
}
function feed(full=false){return '<div class="timeline">'+briefs().map(([t,title,i,cat,body],j)=>!full&&j>4||full&&filter!=='全部'&&filter!==cat?'':`<button onclick="story(${j})"><time>${t}</time><div><b>${title}</b>${full?'<p>'+body+'</p>':''}</div></button>`).join('')+'</div>'}
function story(j){let [t,title,i,cat,body]=briefs()[j];openBox('行情摘要 · '+cat+' '+t,`<div class="inner"><h3>${title}</h3><br><p>${body}</p><br>${btn('查看'+asset(i),'modal.close();select('+i+')')}</div>`)}
const alerts=()=>data.filter(a=>Math.abs(a.chg)>=level&&!(a.id>=24&&a.id<=34)&&!bond(a.id)).sort((a,b)=>Math.abs(b.chg)-Math.abs(a.chg))
function alarmRows(full=false){return alerts().slice(0,full?100:5).map(a=>row(a)).join('')||'<div class="empty">没有达到阈值的标的</div>'}
function eventsPage(){page(12)}
function alertView(){return panel('单日涨跌幅绝对值',`<div class="bar"><input type="range" min=".5" max="5" step=".5" value="${level}" aria-label="异动阈值" oninput="changeLevel(+this.value)"><b id="limit">${level}%</b></div><p>按最近两期收盘涨跌幅筛选，排除债券收益率和板块基金。当前页面不发送后台通知。</p>`)+`<div class="panel" id="found">${alarmRows(true)}</div>`}
function changeLevel(x){level=x;save('threshold',x);el('limit').textContent=x+'%';el('found').innerHTML=alarmRows(true);refresh()}


const palette=['#26cda1','#6798f9','#f9b759','#e77ba8']
const sample=(i,p=2)=>series(data[i],p).map(v=>v.close)
function matrix(){
let ids=[0,2,3,8,10,9],keys=['标普','上证','恒生','黄金','原油','比特币'],aligned=analyzeSeries(ids.map(i=>data[i]),2)
if(!aligned)return '<div class="inner"><p>共同交易日不足</p></div>'
let html='<div class="matrix"><span></span>'+keys.map(k=>'<span>'+k+'</span>').join('')
ids.forEach((i,a)=>{html+='<span>'+keys[a]+'</span>';ids.forEach((j,b)=>{let r=aligned.correlation[a][b];if(!Number.isFinite(r)){html+='<span>—</span>';return}html+=`<button title="${asset(i)} / ${asset(j)}" onclick="labA=${i};labB=${j};labP=2;page(10)" style="background:color-mix(in srgb,${r>0?'#21c4b1':'#9e84f7'} ${12+52*Math.sqrt(Math.abs(r))}%,var(--card))">${r.toFixed(2)}</button>`})})
return html+'</div><p style="padding:0 16px 14px">'+(aligned.dates.length<3?'共同交易日不足':aligned.dates[0]+' 至 '+aligned.dates.at(-1)+' · '+(aligned.dates.length-1)+' 组共同区间收益率')+'</p>'
}
function refresh(){
mood()
el('world').innerHTML=headerLine('全球市场地图',more('全球股市','page(2)'))+atlas()
el('alerts').innerHTML=headerLine('异动中心',more('涨跌 ≥ '+level+'%','eventsPage()'))+alarmRows()
el('alertCount').textContent=alerts().length
el('bulletin').innerHTML=headerLine('行情摘要',more('查看全部','page(9)'))+feed()
el('corr').innerHTML=headerLine('资产相关性',more('近一月 · 简单收益率','page(10)'))+matrix()
}
function picker(value,fn,items=data){return `<select class="selectbox" aria-label="选择资产" onchange="${fn}">${items.map(a=>`<option value="${a.id}" ${value===a.id?'selected':''}>${a.name} · ${a.code}</option>`).join('')}</select>`}
const periodsControl=(v,run)=>'<div class="tabs">'+periods.map((p,i)=>`<button class="${v===i?'on':''}" onclick="${run(i)}">${p}</button>`).join('')+'</div>'
const nums=items=>'<div class="metrics">'+items.map(([k,v])=>`<div class="metric"><small>${k}</small><b>${v}</b></div>`).join('')+'</div>'
function lines(ids,p){
let {dates,values}=paired(ids,p);if(dates.length<2)return '<p>没有足够的共同日期</p>';let s=values.map(v=>{return v.map(x=>(x/v[0]-1)*100)})
let max=Math.max(0.00001,...s.flat()),min=Math.min(...s.flat()),w=Math.min(780,innerWidth-94),h=255,right=w-11,px=i=>54+(right-54)*i/(dates.length-1),py=y=>14+(max-y)*205/(max-min)
return '<div class="flex" style="flex-wrap:wrap;margin-top:12px">'+ids.map((id,i)=>`<b style="font-size:14px;color:${palette[i]}">${asset(id)}　${sign(s[i].at(-1))}%</b>`).join('')+'</div>'+`<svg width="100%" viewBox="0 0 ${w} ${h}" style="display:block;max-height:360px;margin-top:8px">${[0,1,2,3,4].map(i=>`<path stroke="var(--grid)" stroke-dasharray="4 3" d="M54 ${14+i*51.25}H${right}"/><text x="49" y="${18+i*51.25}" text-anchor="end" fill="var(--muted)" font-size="12">${(max-(max-min)*i/4).toFixed(1)}%</text>`).join('')}<path stroke="var(--muted)" stroke-dasharray="3 5" d="M54 ${py(0)}H${right}"/>${s.map((arr,j)=>`<polyline points="${arr.map((y,i)=>px(i)+','+py(y)).join(' ')}" fill="none" stroke="${palette[j]}" stroke-width="2" stroke-linejoin="round"/>`).join('')}<text x="54" y="242" font-size="12" fill="var(--muted)">${dates[0]}</text><text x="${right}" y="242" text-anchor="end" font-size="12" fill="var(--muted)">${dates.at(-1)}</text></svg>`
}
function compareDialog(start=true){
if(start){comp=[active,...[0,1,2,8,9].filter(i=>i!==active).slice(0,2)];cp=period===5?2:period}
openBox('多资产对比',`<div class="inner"><div class="tools wraptools">${comp.map((id,j)=>`<div class="tools">${picker(id,'comp['+j+']=+this.value;compareDialog(false)',data.filter(a=>!comp.includes(a.id)||id===a.id))}${comp.length>2?'<button class="icon" aria-label="移除对比" onclick="comp.splice('+j+',1);compareDialog(false)">'+icon('close')+'</button>':''}</div>`).join('')}${comp.length<4?btn('添加资产','comp.push(data.find(a=>!comp.includes(a.id)).id);compareDialog(false)'):''}</div><br>${periodsControl(cp,i=>'cp='+i+';compareDialog(false)')}${lines(comp,cp)}<p>按共同交易日对齐，期初为零。债券为收益率的相对变化。跨市场收盘时刻不同，数据不足时仅显示可用区间。</p></div>`);modal.classList.add('detail')
}
modal.onclose=()=>{if(!modal.open)modal.classList.remove('detail')}
function laboratory(){
const stats=analyzeSeries([data[labA],data[labB]],labP)
const launcher=btn('研究工具','researchBox()')
const controls=`<div class="tools wraptools">${picker(labA,'labA=+this.value;onDemand(labA);showExtra()')}<small>基准</small>${picker(labB,'labB=+this.value;onDemand(labB);showExtra()')}</div><br>${periodsControl(labP,i=>'labP='+i+';showExtra()')}<br><br>`
if(!stats)return panel('双资产分析',controls+'<p>共同交易日不足 3 天，请调整标的或区间。</p>',launcher)
const {beta,observations,start,end}=stats,r=stats.correlation[0][1],a=stats.stats[0],b=stats.stats[1]
return panel('双资产分析',controls+`${nums([['区间简单收益率',sign(a.simpleReturn*100)+'%'],['区间对数收益率',sign(a.logReturn*100)+'%'],['相关系数',Number.isFinite(r)?r.toFixed(3):'—'],['相对基准的贝塔系数',Number.isFinite(beta)?beta.toFixed(3):'—']])}${lines([labA,labB],labP)}<p>${start} 至 ${end}。前两项针对第一个标的。计算基于 ${observations} 个共同日期区间的简单收益率，未做年化。债券按收益率水平计算变化，不代表持有回报。</p><details class="pairline"><summary>查看公式与样本统计量</summary><br><p>简单收益率 = 期末值 ÷ 期初值 − 1。对数收益率 = ln（期末值 ÷ 期初值）。</p><p>两组相邻观测的简单收益率分别为 X、Y。样本协方差为 ${stats.covariance[0][1].toExponential(5)}，X 的标准差为 ${(a.stdDev*100).toFixed(4)}%，Y 的标准差为 ${(b.stdDev*100).toFixed(4)}%。</p><p>相关系数 = 协方差 ÷ 两个标准差的乘积。贝塔系数 = 协方差 ÷ 基准收益率的方差。使用来源收盘值，不含分红再投资。跨市场日期相同但收盘时刻可能不同。</p></details>`,launcher)+`<section class="panel">${headerLine('近一月相关性矩阵','<small>点击色块切换分析对象</small>')}${matrix()}</section>`
}
function categories(items,v,fn){return '<div class="options">'+items.map(t=>`<button class="${v===t?'on':''}" onclick="${fn}='${t}';showExtra()">${t}</button>`).join('')+'</div>'}
const calendar=[
['周一','09:30','中国','居民消费价格指数','同比 0.4%','同比 0.6%','观察消费品价格变化，注意食品价格和基数效应。'],
['周二','15:00','英国','失业率','4.5%','4.6%','结合工资增速判断劳动力市场是否趋紧。'],
['周三','21:30','美国','核心消费价格指数','同比 2.8%','同比 2.9%','关注剔除食品和能源后，服务价格的持续性。'],
['周四','03:00','美国','美联储利率决议','4.25%','4.00%','示例数字为目标区间上限，关注政策声明及前瞻指引。'],
['周四','21:15','欧元区','欧洲央行存款机制利率','2.00%','2.00%','留意政策利率及欧元的同步反应。'],
['周五','21:30','美国','非农就业人数变化','增加 15 万','增加 13 万','同时对照失业率、工资增长和前月修正值。']]
function diary(){return panel('本周财经日历 · 示例周',categories(['全部','美国','中国','英国','欧元区'],filter,'filter')+'<p>示例排期和预期值，非真实日程。时间按北京时间展示。点击事件展开解读。</p>'+calendar.filter(v=>filter==='全部'||v[2]===filter).map(([day,t,c,title,b,f,body])=>`<details class="pairline"><summary>${day}　${t}　<span class="pill">${c}</span>　${title}</summary><br><p>前值　${b}　　 预期　${f}</p><p>${body}</p></details>`).join(''))}
const geo={'美股':[0,1,13,4,5,6,11,12],'A股':[2,14,15,20,23],'港股':[3,7,21],'欧洲':[35,36,37],'其他':[16,17,38,39,40]}
function marketsView(){
let ids=view===2&&group!=='全部'?geo[group]:markets[view]
let tbl=`<section class="panel">${headerLine(view===7?'国债收益率':'行情列表','<small>点击标的查看图表</small>')}<div class="labels allrow"><span>名称 / 代码</span><span>${view===7?'收益率':'最近值'}</span><span class="delta">${view===7?'变动（基点）':'涨跌额'}</span><span>涨跌幅</span><span class="trend">近期走势</span></div>${ids.map(i=>row(data[i],true)).join('')}</section>`
const curve=paired([47,48,49,50],0),yields=curve.values.map(v=>v.at(-1))
let lead=view===2?panel('全球市场地图',atlas()+categories(['全部',...Object.keys(geo)],group,'group')):view===7?panel('美国国债期限结构',!curve.dates.length?'暂无共同交易日':nums([47,48,49,50].map((i,j)=>[['2 年','5 年','10 年','30 年'][j],number(data[i],yields[j])+'%']))+'<p>'+curve.dates.at(-1)+' · 10 年与 2 年期收益率相差 '+fmt((yields[2]-yields[0])*100)+' 个基点。1 个基点等于 0.01 个百分点。</p>'):panel('区间表现 · 近一月',lines(ids.slice(0,3),2))
return lead+tbl
}
function notes(){return panel('研究笔记',`<div class="tools wraptools">${picker(active,'active=+this.value;onDemand(active);render();showExtra()')}${btn('查看行情','select(active)')}</div><br><div class="story">${nums([['最近值',price(data[active])],['单日变化',sign(data[active].chg)+'%'],['五日相对变化',sign((data[active].price/sample(active,0)[0]-1)*100)+'%'],['日线记录',data[active].bars.length]])}</div><textarea id="note" aria-label="研究记录" placeholder="记录观察、假设与验证方法…" rows="9" style="display:block;width:100%;resize:vertical;background:var(--bg);border:1px solid var(--edge);border-radius:9px;padding:14px;color:var(--fg);font:inherit"></textarea><br><div class="bar"><small id="saved">按标的保存在当前浏览器</small>${btn('导出笔记','exportNote()')}</div>`)}
function exportNote(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([asset(active)+' · 行情研究笔记\n'+el('note').value],{type:'text/plain;charset=utf-8'}));a.download=asset(active)+'-笔记.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function showExtra(){
let box=el('extra');box.replaceChildren()
if(view===3){
box.innerHTML=panel('选择标的',`<div class="tools wraptools">${picker(active,'active=+this.value;onDemand(active);render()')}${btn('搜索标的','search()')}${btn('记录研究','page(11)')}</div>`)
box.append(el('chart'))
}else if(markets[view])box.innerHTML=marketsView()
else if(view===8)box.innerHTML=diary()
else if(view===9)box.innerHTML=panel('全球资讯 · 行情摘要',categories(['全部',...new Set(briefs().map(a=>a[3]))],filter,'filter')+feed(true))
else if(view===10)box.innerHTML=laboratory()
else if(view===11){box.innerHTML=notes();let ta=el('note');ta.value=read('note'+active,'');ta.oninput=()=>{save('note'+active,ta.value);el('saved').textContent=read('note'+active,null)===ta.value?'已保存至当前浏览器':'未能保存，请导出备份'}}
else if(view===12)box.innerHTML=alertView()
else if(view===13)portfolio.paint()
}
function syncChart(){if(view===3&&$('#extra select'))$('#extra select').value=active}
function page(n){
if($('.full'))expand()
root.classList.remove('reveal');view=n;overview=n===0;filter='全部';group='全部'
arrange();el('home').hidden=n!==0;el('all').hidden=n!==1;el('extra').hidden=n<2;el('customize').hidden=n!==0
$('h1').textContent=pages[n];$$('nav button').forEach(b=>b.classList.toggle('active',+b.dataset.page===n))
showExtra();render();scrollTo(0,0);if(auto&&ready&&!syncing)synchronize(focusIds())
}
function select(i){
active=i;onDemand(i)
if(!overview&&view!==3)page(3);else render()
const rect=el('chart').getBoundingClientRect()
if(rect.bottom>innerHeight||rect.top<0)el('chart').scrollIntoView({block:'center',behavior:'smooth'})
}
prefs();heat();rank(1);refresh();page(0);ready=true
if(auto)syncAll(false)
setInterval(()=>{if(auto&&!document.hidden&&!syncing&&!modal.open)syncAll(false)},300000)
