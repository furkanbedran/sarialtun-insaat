const { chromium } = require('playwright')
const http = require('node:http')
const assert = require('node:assert/strict')
const worker = require('./dist/server/index.js').default
const files = new Map()
const BUCKET = {
 async head(key){return files.get(key)},
 async list(){return {objects:[...files.keys()].filter(k=>k.startsWith('projects/')).map(key=>({key}))}},
 async put(key,body,meta){files.set(key,{body,json:()=>JSON.parse(body),...meta});return {}},
 async get(key){return files.get(key)},
 async delete(key){files.delete(key)}
}
let loggedIn=false
const server=http.createServer(async(req,res)=>{
 const chunks=[]
 for await(const chunk of req) chunks.push(chunk)
 const headers=new Headers(req.headers)
 headers.delete('oai-authenticated-user-id')
 headers.delete('oai-authenticated-user-email')
 if(loggedIn){
 headers.set('oai-authenticated-user-id','test')
 headers.set('oai-authenticated-user-email',process.env.TEST_EMAIL)
 }
 const r=await worker.fetch(new Request('http://'+req.headers.host+req.url,{headers,method:req.method,body:chunks.length?Buffer.concat(chunks):undefined}),{BUCKET})
 res.writeHead(r.status,Object.fromEntries(r.headers))
 res.end(Buffer.from(await r.arrayBuffer()))
})
server.listen(0,'127.0.0.1',async()=>{
 const base='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{
 for(const path of ['/robots.txt','/sitemap.xml','/hero.webp']) assert.equal((await fetch(base+path)).status,200)
 assert.equal((await fetch(base+'/admin')).status,403)
 const post=(origin)=>fetch(base+'/api/projects/',{method:'POST',headers:{origin,'X-CMS':'1'}})
 assert.equal((await post(base)).status,403)
 for(const width of [360,1440]){
 const p=await browser.newPage({viewport:{width,height:900}})
 await p.goto(base,{waitUntil:'networkidle'})
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth && [...document.links].every(a=>a.hash?document.querySelector(a.hash):/^(https:|tel:)/.test(a.protocol))))
 if(width<700)await p.click('#menu')
 await p.click('nav a[href="#projeler"]')
 await p.click('[data-status="Tamamlanan"]')
 await p.waitForSelector('#list a')
 if(!await p.evaluate(()=>!!window.axe)) await p.evaluate(require('axe-core').source)
 const violations=await p.evaluate(async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]))
 console.log(width,JSON.stringify(violations))
 await p.goto(base)
 await p.emulateMedia({reducedMotion:'reduce'})
 assert.equal(await p.locator('.idea').count(),4)
 await p.locator('.idea').first().click()
 await p.waitForSelector('dialog[open]')
 await p.keyboard.press('Escape')
 assert.equal(await p.locator('h1').evaluate(el=>getComputedStyle(el).animationName),'none')
 await p.goto(base)
 await p.screenshot({path:'/tmp/'+width+'.png'})
 await p.close()
 }
 if(!process.env.TEST_EMAIL) throw Error('Set TEST_EMAIL to owner address')
 loggedIn=true
 assert.equal((await post('https://example.com')).status,403)
 const p=await browser.newPage()
 p.setDefaultTimeout(4000)
 await p.goto(base+'/admin')
 await p.fill('[name=title]','Test')
 await p.fill('[name=description]','<script>alert(1)</script>')
 await p.fill('[name=alt]','Test fotoğrafı')
 await p.setInputFiles('[name=image]','/tmp/360.png')
 await p.click('[type=submit]')
 await p.waitForSelector('article')
 await p.getByText('Düzenle').click()
 await p.selectOption('[name=status]','Tamamlanan')
 await p.click('[type=submit]')
 await p.waitForSelector('article')
 assert.equal((await (await fetch(base+'/api/projects')).json())[0].status,'Tamamlanan')
 await p.goto(base)
 await p.click('#photos button')
 await p.waitForSelector('dialog[open]')
 assert(await p.evaluate(()=>document.querySelector('dialog img').naturalWidth>0))
 await p.goto(base+'/admin')
 p.on('dialog',d=>d.accept())
 await p.getByText('Sil',{exact:true}).click()
 await p.waitForSelector('#list p')
 assert.equal(files.size,0)
 const logo=new FormData()
 logo.set('color','black')
 logo.set('logo',new Blob([await p.screenshot({type:'jpeg'})]),'test.jpg')
 const upload=()=>fetch(base+'/api/logo',{method:'POST',headers:{origin:base,'X-CMS':'1'},body:logo})
 assert.equal((await upload()).status,200)
 assert((await (await fetch(base)).text()).includes('/logos/black.jpg'))
 loggedIn=false
 assert.equal((await upload()).status,403)
 console.log('CMS OK')
 }finally{await browser.close();server.close()}
})
