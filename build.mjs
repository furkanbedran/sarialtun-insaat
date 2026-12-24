import {mkdirSync,readFileSync,writeFileSync,existsSync,copyFileSync} from 'node:fs'
const assets={}
for(const [url,file,type] of [['/','index.html','text/html'],['/admin','admin.html','text/html'],['/app.js','app.js','text/javascript'],['/style.css','style.css','text/css'],['/hero.webp','hero.webp','image/webp']]){
  assets[url]=[type,readFileSync(file,type.startsWith('image')?'base64':'utf8')]
}
for(const file of ['ev1.webp','ev2.webp','ev3.webp']) assets['/'+file]=['image/webp',readFileSync(file,'base64')]
for(const color of ['black','white']){
  const file=color+'.jpg'
  if(existsSync(file)) assets['/'+file]=['image/jpeg',readFileSync(file,'base64')]
}
mkdirSync('dist/server',{recursive:true})
mkdirSync('dist/.openai',{recursive:true})
copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+readFileSync('worker.mjs','utf8'))
