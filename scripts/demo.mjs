// Deterministic teaching fixtures. No downloaded market observations are included.
import { readFileSync, writeFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const instruments = runInNewContext(readFileSync('public/catalog.js','utf8') + '\n;instruments')
const starts = [
  5100,16500,3100,19000,110,170,215,290,2100,58000,65,305,140,39000,
  10500,3650,35500,2450,101,2500,1250,80,70,190,110,42,85,160,125,110,
  76,78,38,73,63,7500,16500,7200,7100,123000,72000,28,4.2,1.06,140,7,1.25,
  3.4,3.6,4,4.3,2.1,1.2,2.4,115,480
]
if(starts.length !== instruments.length) throw Error('Update the demo starting levels for the instrument catalog')
let seed = 20261211
function noise() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 2147483648 - 1
}
const calendar = []
for (let ms=Date.UTC(2025,11,12); ms<=Date.UTC(2026,11,11); ms+=86400000) {
  const d=new Date(ms)
  calendar.push({date:d.toISOString().slice(0,10),weekday:d.getUTCDay()%6!==0,factor:noise()})
}
const round = x => +x.toFixed(6)
const archive = instruments.map(({id,type}) => {
  const closeOnly = ['yield','fx'].includes(type)
  const vol = type==='crypto' ? 0.04 : type==='stock' ? 0.023 : closeOnly ? 0.006 : 0.012
  let price=starts[id]
  const daily=[]
  for(const {date,weekday,factor} of calendar) {
    if(!weekday && type!=='crypto') continue
    const open=round(price*(1+vol*noise()/4))
    price=round(open*(1+0.0002+vol*(0.6*factor+noise())))
    if(closeOnly) {daily.push([date,price,price,price,price,null]);continue}
    const high=round(Math.max(price,open)*(1+vol*Math.abs(noise())/2))
    const low=round(Math.min(price,open)*(1-vol*Math.abs(noise())/2))
    const volume=['stock','crypto','etf','index'].includes(type)?Math.floor(1e6*(2+noise())):null
    daily.push([date,open,high,low,price,volume])
  }
  return {source:'模拟数据',url:'/data.html',daily,closeOnly}
})
writeFileSync('public/archive.js','const archive='+JSON.stringify(archive))
