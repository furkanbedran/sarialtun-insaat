import legacy from './pages-worker.mjs';
import {fields,media} from './pages-content.mjs';
const encoder=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(s)));
async function hash(s,salt=crypto.randomUUID()){
 const key=await crypto.subtle.importKey('raw',encoder.encode(s),'PBKDF2',false,['deriveBits']);
 return salt+':'+hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode(salt),iterations:100000,hash:'SHA-256'},key,256))
}
const types={jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
const uuid='[a-f0-9-]{36}';
const uploaded=new RegExp('^/media/'+uuid+'\\.(jpg|png|webp)$');
const oldPhoto=new RegExp('^/photos/'+uuid+'$');
const safeHeaders={'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",'X-Robots-Tag':'noindex'};
function json(data,status=200,headers={}){return new Response(JSON.stringify(data),{status,headers:{...safeHeaders,'Content-Type':'application/json;charset=UTF-8',...headers}})}
function cookie(val,seconds=7200){return {'Set-Cookie':'__Host-insaat='+val+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+seconds}}
function valid(d){
 const str=(s,n=3000)=>typeof s==='string'&&s.length<=n;
 return d && d.fields && d.media && Array.isArray(d.projects) && d.projects.length<=100 &&
 Object.keys(fields).every(k=>str(d.fields[k])) &&
 /^(90|0)?[1-9]\d{9}$/.test(d.fields['İletişim|Telefon'].replace(/[ +()-]/g,'')) &&
 Object.keys(media).every(k=>d.media[k]===media[k]||uploaded.test(d.media[k])) &&
 new Set(d.projects.map(p=>p.id)).size===d.projects.length &&
 d.projects.every(p=>p&&new RegExp('^'+uuid+'$').test(p.id)&&str(p.title,90)&&p.title.trim()&&str(p.description,1500)&&p.description.trim()&&['Devam eden','Tamamlanan'].includes(p.status)&&str(p.alt,130)&&str(p.image,80)&&(!p.image||((uploaded.test(p.image)||oldPhoto.test(p.image))&&p.alt.trim())))
}
async function read(kv,request,env){
 const stored=await kv.get('site','json');if(stored)return stored;
 const r=await legacy.fetch(new Request(new URL('/api/projects',request.url)),env);
 if(!r.ok)throw Error('Mevcut proje verileri okunamadı. Kayıtların korunması için yayımlama durduruldu.');
 const list=await r.json();if(!Array.isArray(list))throw Error('Mevcut proje verileri okunamadı.');
 return {version:'0',data:{fields:{...fields},media:{...media},projects:list.map(p=>({...p,image:p.photo?'/photos/'+p.photo:''}))}}
}
function render(r,doc){
 const d=doc.data, f=d.fields, txt=(rw,selector,key)=>rw.on(selector,{element(e){e.setInnerContent(f[key])}});
 let rw=new HTMLRewriter();
 for(const [s,k] of [['#anasayfa .label','Giriş|Konum'],['#anasayfa h1 em','Giriş|İkinci başlık'],['#anasayfa p','Giriş|Açıklama'],['#anasayfa .btn:not(.ghost)','Giriş|Galeri düğmesi'],['#kurumsal h2','Kurumsal|Başlık'],['#kurumsal p','Kurumsal|Metin'],['#hizmetler h2','Hizmetler|Başlık'],['#galeri h2','Galeri|Başlık'],['#projeler h2','Projeler|Başlık'],['#iletisim h2','İletişim|Başlık'],['#iletisim p','İletişim|Adres'],['title','Arama ve paylaşım|Sayfa başlığı']])if(f[k]!==fields[k])rw=txt(rw,s,k);
 if(f['Giriş|Başlık']!==fields['Giriş|Başlık']||f['Giriş|İkinci başlık']!==fields['Giriş|İkinci başlık']){
   const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
   rw.on('#anasayfa h1',{element(e){e.setInnerContent(escape(f['Giriş|Başlık'])+'<br><em>'+escape(f['Giriş|İkinci başlık'])+'</em>',{html:true})}})
 }
 for(let i=1;i<=3;i++)for(const [tag,prefix] of [['h3','Hizmet '],['p','Açıklama ']])rw=txt(rw,'#hizmetler article:nth-child('+i+') '+tag,'Hizmetler|'+prefix+i);
 for(let i=1;i<=4;i++)rw=txt(rw,'#galeri .idea:nth-child('+i+') span','Galeri|Fotoğraf '+i);
 const phone=f['İletişim|Telefon'],digits='90'+phone.replace(/\D/g,'').slice(-10);
 if(phone!==fields['İletişim|Telefon']){
 rw.on('a[href^="tel:"]',{element(e){e.setAttribute('href','tel:+'+digits);if(e.getAttribute('class')==='phone')e.setInnerContent(phone)}})
 .on('#iletisim a[href^="tel:"]',{element(e){e.setInnerContent(phone)}})
 .on('a[href^="https://wa.me/"]',{element(e){e.setAttribute('href',e.getAttribute('href').replace(/wa\.me\/\d+/,'wa.me/'+digits))}});
 }
 if(f['İletişim|Adres']!==fields['İletişim|Adres'])rw.on('#iletisim a[href^="https://www.google.com/maps"]',{element(e){e.setAttribute('href','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(f['İletişim|Adres']))}});
 rw.on('meta[name="description"]',{element(e){e.setAttribute('content',f['Arama ve paylaşım|Açıklama'])}})
 .on('meta[property="og:title"]',{element(e){e.setAttribute('content',f['Arama ve paylaşım|Paylaşım başlığı'])}});
 return rw.transform(r);
}
export default {async fetch(request,env){
 const u=new URL(request.url),p=u.pathname,kv=env.INSAAT,readMethod=['GET','HEAD'].includes(request.method);
 const configured=!!(kv&&env.ADMIN_PASSWORD_HASH);
 try{
 if(readMethod&&p==='/admin'&&configured){
   const r=await env.ASSETS.fetch(new Request(new URL('/pages-admin',u),{method:request.method}));
   return new Response(r.body,{status:r.status,headers:{...safeHeaders,'Content-Type':'text/html;charset=UTF-8'}})
 }
 if(readMethod&&['/panel.js','/panel.css'].includes(p)&&configured)return env.ASSETS.fetch(request);
 if(p.startsWith('/cms/')){
   if(!configured)return json('Yönetim henüz yapılandırılmadı.',503);
   if(request.method!=='POST'||request.headers.get('origin')!==u.origin||request.headers.get('X-CMS')!=='1')return json('Geçersiz istek.',403);
   const auth=await kv.get('access')||env.ADMIN_PASSWORD_HASH;
   if(!/^[a-f0-9-]{36}:[a-f0-9]{64}$/.test(auth))return json('Yönetim henüz yapılandırılmadı.',503);
   const authHash=await sha(auth);
   const token=(request.headers.get('cookie')||'').match(/(?:^|; )__Host-insaat=([a-f0-9-]{36})/)?.[1];
   const sid=token?'sid:'+await sha(token):null;
   const verify=async s=>typeof s==='string'&&s.length<=256&&await hash(s,auth.split(':')[0])===auth;
   if(p==='/cms/login'){
     const key='fail:'+await sha(request.headers.get('cf-connecting-ip')||'-'),count=Number(await kv.get(key));
     if(count>=8)return json('10 dakika sonra tekrar deneyin.',429);
     const body=await request.json().catch(()=>({}));
     if(!await verify(body.password)){await kv.put(key,String(count+1),{expirationTtl:600});return json('Giriş bilgisi hatalı.',401)}
     const data=await read(kv,request,env),token=crypto.randomUUID();
     await kv.put('sid:'+await sha(token),authHash,{expirationTtl:7200});
     return json(data,200,cookie(token))
   }
   if(!sid||await kv.get(sid)!==authHash)return json('Lütfen giriş yapın.',401);
   if(p==='/cms/logout'){await kv.delete(sid);return json(true,200,cookie('',0))}
   if(p==='/cms/read')return json(await read(kv,request,env));
   if(p==='/cms/password'){
     const {old,next}=await request.json();if(!await verify(old)||typeof next!=='string'||next.length<14||next.length>256||next===old)return json('Mevcut şifreyi kontrol edin. Yeni şifre farklı ve en az 14 karakter olmalı.',400);
     await kv.put('access',await hash(next));await kv.delete(sid);return json(true,200,cookie('',0))
   }
   if(p==='/cms/upload'){
     const ext=Object.keys(types).find(k=>types[k]===request.headers.get('content-type'));
     if(!ext||Number(request.headers.get('content-length'))>5000000)return json('JPG, PNG veya WebP, en fazla 5 MB.',400);
     const b=await request.arrayBuffer(),x=hex(b.slice(0,12));
     if(b.byteLength>5000000||!({jpg:x.startsWith('ffd8ff'),png:x.startsWith('89504e470d0a1a0a'),webp:/^52494646........57454250/.test(x)})[ext])return json('Görsel biçimini kontrol edin.',400);
     const path='/media/'+crypto.randomUUID()+'.'+ext;await kv.put(path,b);return json(path)
   }
   if(p==='/cms/save'){
     if(Number(request.headers.get('content-length'))>400000)return json('İçerik çok büyük.',413);
     const {data,version}=await request.json();
     if(!valid(data)||JSON.stringify(data).length>300000)return json('Telefonu, proje adlarını, açıklamaları ve görselleri kontrol edin.',400);
     const current=await read(kv,request,env);
     if(current.version!==version)return json('İçerik değişmiş. Sayfayı yenileyin.',409);
     const clean={fields:Object.fromEntries(Object.keys(fields).map(k=>[k,data.fields[k]])),media:Object.fromEntries(Object.keys(media).map(k=>[k,data.media[k]])),projects:data.projects.map(({id,title,description,status,alt,image})=>({id,title,description,status,alt,image,updated:Date.now()}))};
     const obj={version:crypto.randomUUID(),data:clean};await kv.put('site',JSON.stringify(obj));return json(obj)
   }
   return json('Bulunamadı.',404)
 }
 if(readMethod&&kv&&uploaded.test(p)){
   const b=await kv.get(p,'arrayBuffer');if(!b)return new Response(null,{status:404});
   return new Response(request.method==='HEAD'?null:b,{headers:{'Content-Type':types[p.split('.').pop()],'X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=31536000,immutable','Content-Security-Policy':"default-src 'none'; sandbox"}})
 }
 if(readMethod&&kv&&(p==='/'||p==='/index.html'||p==='/api/projects'||Object.keys(media).some(k=>p===media[k]))){
   const doc=await kv.get('site','json');
   if(doc){
     if(p==='/api/projects')return new Response(JSON.stringify(doc.data.projects),{headers:{'Content-Type':'application/json;charset=UTF-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
     const k=Object.keys(media).find(k=>media[k]===p);
     if(k&&uploaded.test(doc.data.media[k])){const loc=doc.data.media[k];const b=await kv.get(loc,'arrayBuffer');if(b)return new Response(request.method==='HEAD'?null:b,{headers:{'Content-Type':types[loc.split('.').pop()],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
     if(p==='/'||p==='/index.html')return render(await legacy.fetch(request,env),doc);
   }
 }
 return legacy.fetch(request,env)
 }catch(e){if(p.startsWith('/cms/'))return json(e.message==='Mevcut proje verileri okunamadı. Kayıtların korunması için yayımlama durduruldu.'?e.message:'İşlem tamamlanamadı. Tekrar deneyin.',503);return legacy.fetch(request,env)}
}};
