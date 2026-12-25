import assert from 'node:assert/strict';
import worker from './pages/_worker.js';
const memory=new Map(),kv={
 async get(k,type){const v=memory.get(k);return v==null?null:type==='json'?JSON.parse(v):v},
 async put(k,v){memory.set(k,v)},async delete(k){memory.delete(k)}
};
const salt=crypto.randomUUID(),password='Local-test-password-only!';
const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
const hash=salt+':'+Buffer.from(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},key,256)).toString('hex');
const env={INSAAT:kv,ADMIN_PASSWORD_HASH:hash,ASSETS:{fetch:async()=>new Response('test asset')}};
const origin='https://example.test';let cookie='';
globalThis.fetch=async url=>new Response('[]',{headers:{'Content-Type':'application/json'}});
const post=(p,data={},extra={})=>worker.fetch(new Request(origin+'/cms/'+p,{method:'POST',headers:{origin,'X-CMS':'1',cookie,'content-type':'application/json',...extra},body:JSON.stringify(data)}),env);
assert.equal((await post('read')).status,401);
assert.equal((await post('login',{password:'wrong'})).status,401);
assert.equal((await post('login',{password},{origin:'https://other.test'})).status,403);
let r=await post('login',{password});assert.equal(r.status,200);cookie=r.headers.get('set-cookie').split(';')[0];let doc=await r.json();
assert.equal(doc.data.projects.length,0);doc.data.fields['Giriş|Başlık']='Test';
r=await post('save',doc);assert.equal(r.status,200);
assert.equal((await (await post('read')).json()).data.fields['Giriş|Başlık'],'Test');
assert.equal((await post('save',doc)).status,409);
assert.equal((await post('logout')).status,200);assert.equal((await post('read')).status,401);
const publicProjects=await worker.fetch(new Request(origin+'/api/projects'),env);assert.deepEqual(await publicProjects.json(),[]);
assert.equal((await worker.fetch(new Request(origin+'/admin'),{})).status,302);
console.log('PASS: login, wrong password, CSRF, save, persistence, concurrency, logout, public data and legacy fallback');
