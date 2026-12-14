// Append only. Numeric slots index historical data and the existing browser's saved lists.
// All external calls use stable codes, never numeric slots.
const instruments=Object.freeze([
 ["SPX", "标普 500", "^GSPC", "index", "指数点", 2, "US", "#427f9a"],
 ["IXIC", "纳斯达克", "^IXIC", "index", "指数点", 2, "US", "#427f9a"],
 ["000001", "上证指数", "000001.SS", "index", "指数点", 2, "CN", "#427f9a"],
 ["HSI", "恒生指数", "^HSI", "index", "指数点", 2, "HK", "#427f9a"],
 ["NVDA", "英伟达", "NVDA", "stock", "美元", 2, "N", "#75a61d"],
 ["AAPL", "苹果", "AAPL", "stock", "美元", 2, "A", "#747f92"],
 ["TSLA", "特斯拉", "TSLA", "stock", "美元", 2, "T", "#dc3045"],
 ["00700", "腾讯控股", "0700.HK", "stock", "港元", 2, "腾", "#2576de"],
 ["XAU/USD", "现货黄金", "XAUUSD", "commodity", "美元 / 盎司", 2, "◆", "#c38b26"],
 ["BTC/USD", "比特币", "BTC-USD", "crypto", "美元", 2, "₿", "#f2921b"],
 ["WTI", "原油期货", "CL=F", "commodity", "美元 / 桶", 2, "油", "#3b80a3"],
 ["MSFT", "微软", "MSFT", "stock", "美元", 2, "M", "#2d96c5"],
 ["AMZN", "亚马逊", "AMZN", "stock", "美元", 2, "a", "#d99735"],
 ["DJI", "道琼斯", "^DJI", "index", "指数点", 2, "US", "#427f9a"],
 ["399001", "深证成指", "399001.SZ", "index", "指数点", 2, "CN", "#427f9a"],
 ["000300", "沪深 300", "000300.SS", "index", "指数点", 2, "CN", "#427f9a"],
 ["N225", "日经 225", "^N225", "index", "指数点", 2, "日", "#b83952"],
 ["KOSPI", "韩国综合", "^KS11", "index", "指数点", 2, "韩", "#0056a6"],
 ["DXY", "美元指数", "DX-Y.NYB", "index", "指数点", 2, "$", "#328394"],
 ["ETH/USD", "以太坊", "ETH-USD", "crypto", "美元", 2, "Ξ", "#6474c4"],
 ["600519", "贵州茅台", "600519.SS", "stock", "人民币", 2, "茅", "#c54037"],
 ["09988", "阿里巴巴", "9988.HK", "stock", "港元", 2, "淘", "#ea7b30"],
 ["BRENT", "布伦特原油", "BZ=F", "commodity", "美元 / 桶", 2, "油", "#747e8a"],
 ["002594", "比亚迪", "002594.SZ", "stock", "人民币", 2, "比", "#bb4357"],
 ["XLK", "信息技术", "XLK", "etf", "美元", 2, "信", "#427f9a"],
 ["XLF", "金融", "XLF", "etf", "美元", 2, "金", "#427f9a"],
 ["XLC", "通信服务", "XLC", "etf", "美元", 2, "通", "#427f9a"],
 ["XLY", "可选消费", "XLY", "etf", "美元", 2, "可", "#427f9a"],
 ["XLV", "医疗保健", "XLV", "etf", "美元", 2, "医", "#427f9a"],
 ["XLI", "工业", "XLI", "etf", "美元", 2, "工", "#427f9a"],
 ["XLE", "能源", "XLE", "etf", "美元", 2, "能", "#427f9a"],
 ["XLP", "必选消费", "XLP", "etf", "美元", 2, "必", "#427f9a"],
 ["XLRE", "房地产", "XLRE", "etf", "美元", 2, "房", "#427f9a"],
 ["XLB", "原材料", "XLB", "etf", "美元", 2, "原", "#427f9a"],
 ["XLU", "公用事业", "XLU", "etf", "美元", 2, "公", "#427f9a"],
 ["FTSE", "富时 100", "^FTSE", "index", "指数点", 2, "英", "#41657f"],
 ["DAX", "德国 DAX", "^GDAXI", "index", "指数点", 2, "德", "#41657f"],
 ["CAC", "法国 CAC 40", "^FCHI", "index", "指数点", 2, "法", "#41657f"],
 ["ASX", "澳洲 200", "^AXJO", "index", "指数点", 2, "澳", "#41657f"],
 ["IBOV", "巴西股指", "^BVSP", "index", "指数点", 2, "巴", "#41657f"],
 ["SENSEX", "印度股指", "^BSESN", "index", "指数点", 2, "印", "#41657f"],
 ["XAG/USD", "现货白银", "XAGUSD", "commodity", "美元 / 盎司", 4, "银", "#41657f"],
 ["HG", "铜期货", "HG=F", "commodity", "美元 / 磅", 3, "铜", "#41657f"],
 ["EUR/USD", "欧元兑美元", "EURUSD=X", "fx", "汇率", 4, "€", "#41657f"],
 ["USD/JPY", "美元兑日元", "JPY=X", "fx", "汇率", 3, "¥", "#41657f"],
 ["USD/CNH", "美元兑离岸人民币", "CNH=X", "fx", "汇率", 4, "¥", "#41657f"],
 ["GBP/USD", "英镑兑美元", "GBPUSD=X", "fx", "汇率", 4, "£", "#41657f"],
 ["US02Y", "美国 2 年期", "DGS2", "yield", "收益率 %", 3, "债", "#41657f"],
 ["US05Y", "美国 5 年期", "DGS5", "yield", "收益率 %", 3, "债", "#41657f"],
 ["US10Y", "美国 10 年期", "DGS10", "yield", "收益率 %", 3, "债", "#41657f"],
 ["US30Y", "美国 30 年期", "DGS30", "yield", "收益率 %", 3, "债", "#41657f"],
 ["CN10Y", "中国 10 年期", "CN10", "yield", "收益率 %", 3, "债", "#41657f"],
 ["JP10Y", "日本 10 年期", "JP10", "yield", "收益率 %", 3, "债", "#41657f"],
 ["DE10Y", "德国 10 年期", "DE10", "yield", "收益率 %", 3, "债", "#41657f"],
 ["SOL/USD", "索拉纳", "SOL-USD", "crypto", "美元", 2, "S", "#41657f"],
 ["BNB/USD", "币安币", "BNB-USD", "crypto", "美元", 2, "B", "#41657f"]
].map(([code,name,symbol,type,unit,precision,mark,bg],id)=>Object.freeze({id,code,name,symbol,type,unit,precision,mark,bg})))
const symbols=instruments.map(a=>a.symbol)
const unit=i=>instruments[i].unit
const digits=a=>instruments[a.id].precision
const bond=i=>instruments[i].type==='yield'
const china={2:'sh000001',3:'hkHSI',7:'hk00700',14:'sz399001',15:'sh000300',20:'sh600519',21:'hk09988',23:'sz002594'}
const spotIds=[8,41], fxIds=[43,44,46], digital=[9,19,54]
const fallbackOnly=i=>i>=51&&i<=53
const markets={2:[0,1,13,2,14,15,3,16,17,35,36,37,38,39,40,4,5,6,7,11,12,20,21,23],4:[8,41,10,22,42],5:[18,43,44,45,46],6:[9,19,54,55],7:[47,48,49,50,51,52,53]}
