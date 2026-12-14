import './demo.mjs'

import fs from 'node:fs'
const files={},mime={js:'text/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml'}
for(let file of fs.readdirSync('public')){
 const type=mime[file.split('.').pop()]
 if(!type)throw Error('unsupported asset '+file)
 files['/'+file]=[type,fs.readFileSync('public/'+file,'utf8')]
}
const shared=['catalog','feeds','indicators','core','research'].map(k=>files['/'+k+'.js'][1])
const server=['research','route'].map(k=>fs.readFileSync('worker/'+k+'.js','utf8'))
fs.writeFileSync('worker/index.js',['const files='+JSON.stringify(files),...shared,...server].join('\n;\n'))
