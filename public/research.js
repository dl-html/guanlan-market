// Pure daily analytics. Dates refer to exchange-local observations, rates are fractions.
function analyzeSeries(assets,period){
 const {dates,values}=alignSeries(assets,period)
 if(dates.length<3)return null
 const returns=values.map(rets)
 const covariance=returns.map(x=>returns.map(y=>cov(x,y)))
 const correlation=returns.map(x=>returns.map(y=>{
  const r=cor(x,y)
  return Number.isFinite(r)?r:null
 }))
 const stats=values.map((v,i)=>{
  const ratio=v.at(-1)/v[0]
  return {code:assets[i].code,simpleReturn:ratio-1,logReturn:Math.log(ratio),
   stdDev:Math.sqrt(covariance[i][i]),meanReturn:avg(returns[i])}
 })
 return {start:dates[0],end:dates.at(-1),observations:dates.length-1,dates,returns,
  stats,covariance,correlation,beta:covariance[1][1]>0?covariance[0][1]/covariance[1][1]:null}
}

const researchAPI=(()=>{
 const periods=['5d','10d','1m','3m','1y']
 const code={type:'string',enum:instruments.map(a=>a.code)}
 const range={type:'string',enum:periods,description:'5d 和 10d 取最近 5 或 10 个观测区间。其他周期按自然月或年回溯。'}
 const codes=(minItems,maxItems)=>({type:'array',items:code,uniqueItems:true,minItems,maxItems})
 const object=(properties)=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
 const tool=(label,description,fields,execute)=>({label,description,parameters:object(fields),execute})
 function identity(a){return {code:a.code,name:a.name,type:a.type,unit:a.unit}}
 function origin(a,store){
  return {...identity(a),date:a.date,source:a.source,url:store.sourceURL(a.id),
   mode:!a.checked?'archive':a.cached?'cache':'fetched',checkedAt:a.checked?new Date(a.checked).toISOString():null,
   marketTime:Number.isFinite(a.asof)?new Date(a.asof*1000).toISOString():null,closeOnly:a.closeOnly}
 }
 const ops={
  list_instruments:tool('标的目录','列出可用标的、稳定代码、类型和单位。',{},(_,ctx)=>ctx.data.map(identity)),
  get_quotes:tool('日线报价','查询最近两条日线及其变化率，按标的分别返回日期。',{codes:codes(1,12)},assets=>assets.map(a=>{
   const prev=a.bars.at(-2)
   return {code:a.code,date:a.date,close:a.price,previousDate:prev[0],previousClose:prev[4],change:a.price-prev[4],changeRate:a.chg/100}
  })),
  get_history:tool('历史行情','按日期升序返回日线。缺失的成交量或开高低价为 null。',{code,period:range},([a],ctx,p)=>{
   const hasVol=a.bars.some(r=>volumeOf(r)>0)
   return {code:a.code,volumeUnit:hasVol?volumeName(a):null,rows:ranged(a,p).map(r=>({
    date:r[0],open:a.closeOnly?null:r[1],high:a.closeOnly?null:r[2],low:a.closeOnly?null:r[3],close:r[4],volume:hasVol?volumeOf(r):null
   }))}
  }),
  get_indicators:tool('技术指标','按默认参数用全部日线计算，再截取指定时间段。预热期返回 null，MACD 柱取差值的两倍。',{code,period:range},([a],ctx,p)=>{
   const ta=indicators(a.bars)
   return {code:a.code,parameters:{...defaultsTA},rows:a.bars.map((r,i)=>({date:r[0],close:r[4],...ta[i]})).slice(-ranged(a,p).length)}
  }),
  analyze_pair:tool('双资产分析','用共同日期计算简单收益率、对数收益率、相关系数、样本协方差和贝塔。第二项为基准。',{code,benchmark:code,period:range},(assets,ctx,p)=>analyzeSeries(assets,p)),
  get_matrix:tool('相关性矩阵','按请求顺序返回 2 到 6 个资产的相关系数和协方差矩阵，全部使用同一组共同日期。',{codes:codes(2,6),period:range},(assets,ctx,p)=>{
   const r=analyzeSeries(assets,p)
   if(!r)return null
   const {beta,...matrix}=r
   return matrix
  })
 }
 // The validator supports the exact subset of JSON Schema above. Unknown types fail closed.
 function valid(x,s){
  if(s.type==='object')return x!==null&&typeof x==='object'&&!Array.isArray(x)
   &&Object.keys(x).length===s.required.length&&s.required.every(k=>Object.hasOwn(x,k)&&valid(x[k],s.properties[k]))
  if(s.type==='array')return Array.isArray(x)&&x.length>=s.minItems&&x.length<=s.maxItems&&new Set(x).size===x.length&&x.every(v=>valid(v,s.items))
  return s.type==='string'&&s.enum.includes(x)
 }
 const fail=(code,message)=>({version:'1',ok:false,error:{code,message}})
 const manifest=()=>({version:'1',readOnly:true,dataset:'archive',tools:Object.entries(ops).map(([name,t])=>({
  type:'function',name,description:t.description,parameters:structuredClone(t.parameters),strict:true
 }))})
 function invoke(call,store){
  if(!call||typeof call!=='object'||Array.isArray(call)||Object.keys(call).length!==2||!Object.hasOwn(call,'name')||!Object.hasOwn(call,'arguments')||typeof call.name!=='string')return fail('INVALID_CALL','需要 name 和 arguments 两个字段')
  const {name,arguments:args}=call
  if(!Object.hasOwn(ops,name))return fail('UNKNOWN_TOOL','未注册的工具')
  const op=ops[name]
  if(!valid(args,op.parameters))return fail('INVALID_ARGUMENTS','请检查代码、周期、标的数量和参数名称')
  const requested=args.codes??(args.code?[args.code,...(args.benchmark?[args.benchmark]:[])]:[])
  const assets=requested.map(c=>store.data.find(a=>a.code===c))
  const p=periods.indexOf(args.period)
  const result=op.execute(assets,store,p)
  if(!result)return fail('INSUFFICIENT_DATA','共同交易日不足 3 天，请调整区间或标的')
  const sources=assets.map(a=>origin(a,store))
  const warnings=[]
  if(assets.length)warnings.push('日线可能延迟，最新一条可能未收盘。收益率以小数表示，未计分红再投资。')
  if(new Set(sources.map(s=>s.date)).size>1)warnings.push('各标的末条日线日期不同。')
  if(assets.some(a=>a.type==='yield'))warnings.push('债券按收益率水平计算相对变化，不代表持有回报。')
  if(name==='analyze_pair'||name==='get_matrix')warnings.push('按当地日期取交集，再算相邻区间收益率。未年化，跨市场收盘时间可能不同。零方差对应的未定义统计量为 null。')
  if(p>=0){
   const count=result.dates?.length??result.rows.length
   const start=result.start??result.rows[0].date
   const end=result.end??result.rows.at(-1).date
   if(p<2?count<[6,11][p]:Date.parse(end)-Date.parse(start)<[0,0,25,80,350][p]*86400000)warnings.push('数据未覆盖完整区间，请以实际起止日期为准。')
  }
  return {version:'1',ok:true,name,arguments:structuredClone(args),sources,warnings,result}
 }
 return Object.freeze({manifest,invoke,fail,periods:Object.freeze(periods),labels:Object.freeze(Object.fromEntries(Object.entries(ops).map(([n,t])=>[n,t.label])))})
})()
