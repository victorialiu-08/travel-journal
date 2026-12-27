const {chromium}=require('/opt/node-tools/node_modules/playwright');const fs=require('fs');
(async()=>{fs.mkdirSync('png',{recursive:true});const only=process.argv[2]?new RegExp('^('+process.argv[2]+')'):/./;const b=await chromium.launch();const p=await b.newPage({viewport:{width:240,height:220}});
for(const f of fs.readdirSync('svg').filter(f=>only.test(f))){await p.setContent('<style>body{margin:0;background:transparent}svg{display:block}</style>'+fs.readFileSync('svg/'+f,'utf8'));await p.screenshot({path:'png/'+f.replace('svg','png'),omitBackground:true})}
await b.close()})()
