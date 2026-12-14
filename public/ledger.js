// Simulation only. Prices and quantities enter as decimal strings.
// Amounts are rounded per fill to integer cents, with the remaining basis released on a full sale.
const PaperLedger=(()=>{
 const currencies=['人民币','港元','美元']
 const allowed=a=>!!a&&['stock','etf','crypto'].includes(a.type)&&currencies.includes(a.unit)
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 const div=(a,b)=>(a+b/2n)/b
 const safe=n=>{check(n>=0n&&n<=900000000000000n,'金额过大，请减小金额或数量');return n}
 const scaled=(s,d,key)=>{
  check(typeof s==='string'&&s.length<=24&&/^[0-9]+(?:[.][0-9]+)?$/.test(s),'请填写有效的'+key)
  const [whole,fraction='']=s.split('.')
  check(fraction.length<=d,key+'最多保留 '+d+' 位小数')
  return BigInt(whole+fraction.padEnd(d,'0'))
 }
 const money=n=>Number(n)/100
 const qty=n=>Number(n)/1e8
 const value=(price,size)=>safe(div(price*size,1000000000000n))
 const validDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&new Date(s+'T00:00:00Z').toJSON()?.slice(0,10)===s
 function normalize(book,market){
  check(book&&currencies.includes(book.currency),'请选择组合币种')
  check(typeof book.name==='string'&&book.name.trim()&&book.name.length<=28,'组合名称需为 1 至 28 个字符')
  const capital=safe(scaled(book.capital,2,'初始资金'))
  check(capital>0n,'初始资金须大于 0')
  check(Array.isArray(book.trades)&&book.trades.length<=3000,'每个模拟组合最多支持 3000 笔记录')
  const universe=new Map(market.filter(a=>allowed(a)&&a.unit===book.currency).map(a=>[a.code,a]))
  const trades=book.trades.map((row,index)=>{
   check(row&&universe.has(row.code),'标的不可用或与组合币种不一致')
   check(['buy','sell'].includes(row.side),'交易方向无效')
   check(validDate(row.date),'交易日期无效')
   const amount=scaled(row.size,8,'交易数量'),price=scaled(row.price,6,'成交价'),fee=safe(scaled(row.fee,2,'手续费'))
   check(amount>0n&&price>0n,'数量和成交价必须大于 0')
   const amountValue=value(price,amount)
   check(amountValue>0n,'成交金额不足 0.01，请增加数量')
   return {code:row.code,date:row.date,side:row.side,amount,price,fee,gross:amountValue,index}
  }).sort((a,b)=>a.date.localeCompare(b.date)||a.index-b.index)
  return {capital,universe,trades}
 }
 function analyze(book,market,{history=true}={}){
  const {capital,universe,trades}=normalize(book,market)
  let cash=capital,fees=0n,realized=0n
  const inventory=new Map(),ledger=[],curve=[]
  function execute(t){
   const {code,date,side,amount,price,fee,gross,index}=t
   if(!inventory.has(code))inventory.set(code,{code,size:0n,cost:0n,gain:0n,fees:0n})
   const pos=inventory.get(code),buy=side==='buy'
   let pnl=0n,paid=0n
   if(buy){
    check(cash>=gross+fee,date+' · '+code+' 可用现金不足，请检查数量、手续费和后续记录')
    pos.cost=safe(pos.cost+gross+fee);pos.size+=amount
    cash-=gross+fee
   }else{
    check(pos.size>=amount,date+' · '+code+' 持仓不足，无法卖出该数量')
    paid=amount===pos.size?pos.cost:div(pos.cost*amount,pos.size)
    pos.cost-=paid;pos.size-=amount
    pnl=gross-fee-paid;pos.gain+=pnl;realized+=pnl
    check(cash+gross>=fee,'可用资金不足以支付卖出手续费')
    cash=safe(cash+gross-fee)
   }
   pos.fees+=fee;fees+=fee
   ledger.push({index,date,code,side,size:qty(amount),price:Number(price)/1e6,fee:money(fee),gross:money(gross),
    cash:money(cash),realized:money(pnl),basisReleased:money(paid),remaining:qty(pos.size)})
  }
  const codes=[...new Set(trades.map(t=>t.code))]
  let incomplete=false
  if(history&&trades.length){
   const events=new Map(),marks=new Map()
   function event(date){
    if(!events.has(date))events.set(date,{orders:[],quotes:[]})
    return events.get(date)
   }
   for(const t of trades)event(t.date).orders.push(t)
   for(const code of codes){
    const asset=universe.get(code)
    for(const r of asset.bars)if(r[0]>=trades[0].date)event(r[0]).quotes.push([code,r[4]])
   }
   for(const date of [...events.keys()].sort()){
    const {quotes,orders}=events.get(date)
    for(const t of orders)execute(t)
    for(const [code,q] of quotes)marks.set(code,BigInt(Math.round(q*1e6)))
    let total=cash,complete=true
    for(const p of inventory.values()){
     if(!p.size)continue
     if(!marks.has(p.code)){complete=false;break}
     total+=value(marks.get(p.code),p.size)
    }
    if(complete)curve.push({date,equity:money(safe(total)),profit:money(total-capital)})
    else incomplete=true
   }
  }else for(const t of trades)execute(t)
  let invested=0n,cost=0n
  const positions=[...inventory.values()].map(pos=>{
   const a=universe.get(pos.code)
   const marketValue=value(BigInt(Math.round(a.price*1e6)),pos.size)
   invested+=marketValue;cost+=pos.cost
   const floating=marketValue-pos.cost
   return {code:pos.code,size:qty(pos.size),id:a.id,date:a.date,price:a.price,market:money(marketValue),
    basis:money(pos.cost),average:pos.size?money(pos.cost)/qty(pos.size):0,fees:money(pos.fees),
    realized:money(pos.gain),floating:money(floating),profit:money(pos.gain+floating)}
  }).sort((a,b)=>b.market-a.market)
  const equity=safe(cash+invested),profit=equity-capital
  check(profit===realized+invested-cost,'账目核对失败')
  return {capital:money(capital),cash:money(cash),equity:money(equity),invested:money(invested),profit:money(profit),
   realized:money(realized),floating:money(invested-cost),fees:money(fees),returnRate:Number(profit)/Number(capital),
   positions,ledger,curve,incomplete}
 }
 return Object.freeze({allowed,analyze,currencies:Object.freeze(currencies)})
})()
