const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],root=document.documentElement;
const paths={search:'M16.3 16.3 21 21 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',gear:'M4 6h7m4 0h5M4 18h3m4 0h9M4 12h11m4 0h1M15 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3.5 2',plus:'M12 5v14M5 12h14',line:'M3 18l6-7 4 3 8-10',candle:'M7 2v4M4.5 6h5v10h-5zM7 16v5M17 4v6m-2.5 0h5v8h-5zM17 18v4',star:'M12 2.5l2.98 6.03 6.65.97-4.81 4.69 1.13 6.63L12 17.69l-5.95 3.13 1.13-6.63-4.81-4.69 6.65-.97z',sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',moon:'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',close:'M5 5l14 14M5 19 19 5',edit:'M14 6l4 4M4 20l4-1L21 6l-4-4L4 15zM12 20h8'};
const icon=(k,f=false)=>'<svg viewBox="0 0 24 24" width="19" height="19" fill="'+(f?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>';
function icons(){$$('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i))}icons()
let active=0,period=2,kind='line',overview=true,order=1,editing=false,points=[],plot=null,timer;
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('gl.'+k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('gl.'+k,JSON.stringify(v))}catch{}};
let fav=read('favs',[4,5,6,7,8,9,10]);for(let key of ['light','cn'])root.classList.toggle(key,read(key,false));
const fmt=x=>x.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),sign=x=>(x>0?'+':'')+fmt(x),dir=x=>x>=0?'up':'down',last=(a,c=a.chg)=>a.price/(1+c/100)
function badge(a){
let m=a.mark,shape={US:'<rect width="30" height="30" fill="white"/><path stroke="#df4853" stroke-width="3" d="M0 2h30M0 8h30M0 14h30M0 20h30M0 26h30"/><path fill="#365995" d="M0 0h16v16H0z"/><path stroke="white" stroke-width="1.7" stroke-dasharray="1 3" d="M2 5h14M2 9h14M2 13h14"/>',CN:'<rect width="30" height="30" fill="#e43a3f"/><path fill="#ffdb53" d="m11 5 4 12L5 10h12L7 17zM19 5h2v2h-2zm3 4h2v2h-2zm0 4h2v2h-2zm-3 4h2v2h-2z"/>',HK:'<rect width="30" height="30" fill="#e3374a"/>'+[0,72,144,216,288].map(r=>'<path fill="white" transform="rotate('+r+' 15 15)" d="M15 15Q8 8 18 4Q14 8 17 9Q19 13 15 15"/>').join(''),A:'<path fill="white" d="M15 9q0-5 5-6q0 5-5 6m7 2q-3-3-7 0C6 5 3 18 11 25q1 1 4-1q3 0 4 1q3 0 5-6q-6-3-2-8"/>',T:'<path fill="white" d="M5 8q10-4 20 0l-2 4-5-2-3 16-3-16-5 2zM5 5q10-4 20 0v1Q15 3 5 6"/>',N:'<path fill="none" stroke="white" stroke-width="2.3" d="M4 15Q15 3 26 15Q15 27 4 15M9 15q6-7 12 0q-6 7-12 0"/><circle cx="15" cy="15" r="2" fill="white"/>'}[m];
return '<span class="emblem" style="background:'+(a.bg||'#fff')+'">'+(shape?'<svg viewBox="0 0 30 30" width="100%">'+shape+'</svg>':m)+'</span>'}
const label=a=>'<span class="pair">'+badge(a)+'<span class="nm">'+a.name+'<small>'+a.code+' · '+a.date.slice(5)+'</small></span></span>';
function spark(a){let v=series(a).map(o=>o.close),lo=Math.min(...v),spread=Math.max(...v)-lo||1,path=v.map((y,i)=>i*120/(v.length-1)+','+(47-40*(y-lo)/spread).toFixed(2)).join(' '),id='grad'+a.id+(overview?'home':'all')+Math.random().toString(36).slice(2,6);
return '<svg class="spark '+dir(a.chg)+'" viewBox="0 0 120 60" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon points="0,60 '+path+' 120,60" fill="url(#'+id+')"/><polyline points="'+path+'" fill="none" stroke="currentColor" stroke-width="1.65" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>'}
function row(a,wide=false){return '<'+(wide?'div tabindex="0" onkeydown="if(event.key===\'Enter\'&&event.target===this)select('+a.id+')"':'button')+' class="row '+(wide?'allrow':'')+'" onclick="select('+a.id+')">'+label(a)+'<span>'+price(a)+'</span>'+(wide?'<span class="delta '+dir(a.chg)+'">'+(bond(a.id)&&view===7?sign((a.price-last(a))*100):delta(a,a.price-last(a)))+'</span>':'')+'<span class="pct '+dir(a.chg)+'">'+sign(a.chg)+'%</span>'+(wide?spark(a)+(view!==1?`<button class="icon ${fav.includes(a.id)?"gold":""}" aria-label="切换自选" onclick="event.stopPropagation();toggle(${a.id});showExtra()">${icon("star",fav.includes(a.id))}</button></div>`:'<button class="icon" aria-label="移出自选" onclick="event.stopPropagation();toggle('+a.id+')">'+icon('close')+'</button></div>'):'</button>')}
const empty='<div class="empty">还没有自选标的<br><br><button class="action" onclick="search(true)">添加自选</button></div>'
function watch(){
$('#count').textContent=fav.length
$('#list').innerHTML=fav.slice(0,7).map(i=>row(data[i])).join('')||empty
$('#all').innerHTML='<section class="panel"><div class="bar head"><h2>自选列表 · '+fav.length+'</h2><button onclick="search(true)" class="action">添加自选</button></div><div class="labels allrow"><span>名称 / 代码</span><span>最近值</span><span class="delta">涨跌额</span><span>涨跌幅</span><span class="trend">近期走势</span></div>'+(fav.map(i=>row(data[i],true)).join('')||empty)+'</section>'
$('#star').className='icon '+(fav.includes(active)?'gold':'');$('#star').innerHTML=icon('star',fav.includes(active));$('#star').ariaLabel=fav.includes(active)?'移出自选':'加入自选'
}
function toggle(i){let had=fav.includes(i);fav=had?fav.filter(n=>n!==i):[i,...fav];save('favs',fav);watch()
if($('#modal').open){hits();return}$('#notice').innerText=data[i].name+(had?' 已移出自选':' 已加入自选');$('#notice').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#notice').hidden=true,1400)}
function rank(o){order=o;$$('.rank button:not(.row)').forEach((b,i)=>b.classList.toggle('on',i===(o===1?0:1)));$('#rank').innerHTML=data.filter(a=>a.id<24||a.id>=35&&!bond(a.id)).sort((a,b)=>o*(b.chg-a.chg)).slice(0,5).map(a=>row(a)).join('')}
function heat(){
let dims=['1/1/4/5','1/5/3/8','1/8/3/11','4/1/6/5','3/5/6/8','3/8/5/11','1/11/3/13','3/11/4/13','4/11/5/13','5/8/6/11','5/11/6/13']
$('#heat').innerHTML=data.slice(24,35).map((a,i)=>'<button class="tile '+(i<3?'big':'')+'" style="grid-area:'+dims[i]+';background:color-mix(in srgb,'+((a.chg>0)!==root.classList.contains('cn')?'#0cab81':'#e94962')+' '+Math.min(98,22+Math.abs(a.chg)*27)+'%,#273343)" onclick="select('+a.id+')"><b>'+a.name+'</b><span>'+sign(a.chg)+'%</span></button>').join('')}
const periods=['5日','10日','1月','3月','1年']
function render(){
let a=data[active];if(period===5&&!a.minutes||period>2&&period<5&&a.bars.length<=(period===3?24:66))period=2
prepareChart(a)
const closeSeries=a.closeOnly&&period!==5;if(closeSeries)kind='line'
badges()
$('#cards').innerHTML=data.slice(0,4).map(d=>'<button onclick="select('+d.id+')" class="card '+(active===d.id?'sel':'')+'"><div class="pair">'+badge(d)+d.name+'<small>'+d.code+' · '+d.date.slice(5)+'</small></div><div class="price">'+fmt(d.price)+'</div><div class="move '+dir(d.chg)+'"><span>'+sign(d.chg)+'%</span><span class="delta">'+sign(d.price-last(d))+'</span></div>'+spark(d)+'</button>').join('')
updateRange()
$$('[data-chart]').forEach(b=>{b.disabled=closeSeries&&b.dataset.chart==='candle';b.classList.toggle('on',b.dataset.chart===kind);b.onclick=()=>{kind=b.dataset.chart;chartKinds[taMode()]=kind;save('kind4.'+taMode(),kind);render()}})
watch();syncTA();draw();if(typeof syncChart==="function")syncChart()
}
const modal=$('#modal')
function expand(){let full=$('#chart').classList.toggle('full');document.body.classList.toggle('over',full);$('#expand').innerHTML=icon(full?'close':'expand')}
function openBox(title,content){if(title!=='多资产对比')modal.classList.remove('detail');modal.innerHTML='<div class="bar head"><h2>'+title+'</h2><button class="icon" aria-label="关闭" onclick="modal.close()">'+icon('close')+'</button></div>'+content;if(!modal.open)modal.showModal()}
function search(edit=false){editing=edit;openBox(edit?'管理自选':'搜索行情','<div class="field">'+icon('search')+'<input placeholder="输入名称或代码，如 黄金、NVDA" aria-label="标的名称或代码" oninput="hits()" id="query" autocomplete="off"></div><div id="hits"></div>');hits();$('#query').focus()}
function hits(){let query=$('#query').value.trim().toUpperCase();let matches=data.filter(a=>a.name.toUpperCase().replaceAll(' ','').includes(query.replaceAll(' ',''))||a.code.includes(query))
$('#hits').innerHTML=matches.map(a=>'<div class="result"><button onclick="modal.close();select('+a.id+')">'+label(a)+'<strong class="'+dir(a.chg)+'">'+sign(a.chg)+'%</strong></button><button class="icon '+(fav.includes(a.id)?'gold':'')+'" aria-label="'+(fav.includes(a.id)?'移出':'加入')+'自选" onclick="toggle('+a.id+')">'+icon('star',fav.includes(a.id))+'</button></div>').join('')||'<div class="empty">当前列表中没有匹配项</div>'}
function settings(){let cn=root.classList.contains('cn'),light=root.classList.contains('light');openBox('显示设置','<div class="settings"><div class="bar">外观<button class="sq" onclick="pref(\'light\')" aria-label="切换外观">'+icon(light?'moon':'sun')+'</button></div><div class="bar">涨跌颜色<div class="switch"><button class="'+(!cn?'on':'')+'" onclick="pref(\'cn\',false)">绿涨红跌</button><button class="'+(cn?'on':'')+'" onclick="pref(\'cn\',true)">红涨绿跌</button></div></div><p>自选和外观偏好保存在当前浏览器。首页显示最近添加的 7 个自选，完整列表请查看「我的自选」。</p><br><p>图表使用来源日线或 5 分钟线，按标的独立更新。热力图面积固定，颜色表示各板块基金的日涨跌幅。</p></div>')}
function prefs(){$('#theme').innerHTML=icon(root.classList.contains('light')?'moon':'sun');$('#mode').textContent=(root.classList.contains('cn')?'红涨绿跌':'绿涨红跌')+' · 自选保存在当前浏览器'}
function pref(key,value=!root.classList.contains(key)){root.classList.toggle(key,value);save(key,value);prefs();heat();draw();refresh();if(modal.open)settings()}
modal.onclick=e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}}
document.addEventListener('keydown',e=>{if(modal.open){if(e.key==='Enter'&&e.target.id==='query')$('.result button')?.click();return}if(e.key==='Escape'&&$('.full'))expand();if(e.key==='/'&&!$('.full')&&!e.target.matches('textarea,input,select')){e.preventDefault();search()}})

function updateRange(){
let a=data[active]
let from=period===5?points[0].open:points[0].close,now=points.at(-1).close,pct=(now/from-1)*100
$('#symbol').innerHTML=a.name+'<span class="symcode">'+a.code+'</span>';$('#quote').innerHTML='<span class="current">'+price({...a,price:now})+'</span><span class="move '+dir(pct)+'">'+delta(a,now-from)+(bond(active)?' 个百分点':'')+'<span>'+sign(pct)+'%</span></span>'+(period===5?'<small>'+a.minuteSource+' · 5 分钟 · 北京时间 '+points.at(-1).date+'</small>':'<small>'+(points.at(-1).date!==a.date?'查看历史 · '+points.at(-1).date+' · ':'')+'区间涨跌 · '+(points.length-1)+' 期</small>')
$('#periods').innerHTML=(!bond(active)&&!spotIds.includes(active)?'<button id="intra" class="'+(period===5?'on':'')+'" onclick="intraday()">分时</button>':'')+periods.map((p,i)=>i===3&&a.bars.length<=24||i===4&&a.bars.length<=66?'':'<button class="'+(period===i&&!taWindow.custom?'on':'')+'" onclick="period='+i+';resetTA()">'+p+'</button>').join('')
$('#stats').innerHTML=[[period===5?'开盘':'期初',from],['最高',Math.max(...points.map(o=>o.high))],['最低',Math.min(...points.map(o=>o.low))],['振幅',(Math.max(...points.map(o=>o.high))-Math.min(...points.map(o=>o.low)))/from*100]].map(([k,v],i)=>'<span>'+k+'<b>'+(i===3?fmt(v):number(a,v))+(i===3?'%':'')+'</b></span>').join('')
}
