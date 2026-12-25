const $=s=>document.querySelector(s), group=$('#group'), edit=$('#edit'), save=$('#save');
let doc, dirty=false, busy=false, timer;
const groups=['Giriş','Kurumsal','Hizmetler','Projeler','Galeri','Medya ve logolar','İletişim','Arama ve paylaşım','Güvenlik'];
function say(t){clearTimeout(timer);$('#notice').textContent=t;timer=setTimeout(()=>$('#notice').textContent='',6500)}
async function api(action,data={}){const isFile=data instanceof File;const r=await fetch('/cms/'+action,{method:'POST',headers:{'X-CMS':'1','Content-Type':isFile?data.type:'application/json'},body:isFile?data:JSON.stringify(data)});const x=await r.json().catch(()=>null);if(!r.ok)throw Error(typeof x==='string'?x:'İşlem başarısız. Tekrar deneyin.');return x}
function el(root,tag,text=''){const n=document.createElement(tag);n.textContent=text;root.append(n);return n}
function button(root,t,fn,cls='sub'){const b=el(root,'button',t);b.type='button';b.className=cls;b.onclick=()=>{if(!busy)fn()};return b}
function field(root,title,obj,k,options){const l=el(root,'label',title);let i;
 if(options){i=el(l,'select');for(const o of options)el(i,'option',o)}
 else{i=el(l,String(obj[k]||'').length>65||/Açıklama|Metin/.test(title)?'textarea':'input');i.maxLength=3000}
 i.value=obj[k]||'';i.oninput=()=>{obj[k]=i.value;dirty=true};
}
function image(root,title,obj,k){const l=el(root,'label',title);const m=el(l,'img');m.alt=title;m.hidden=!obj[k];if(obj[k])m.src=obj[k];const f=el(l,'input');f.type='file';f.accept='image/jpeg,image/png,image/webp';
 f.onchange=async()=>{const file=f.files[0];if(!file||busy)return;if(file.size>5000000)return say('En fazla 5 MB yükleyebilirsiniz.');busy=save.disabled=group.disabled=true;say('Yükleniyor…');try{obj[k]=await api('upload',file);m.src=obj[k];m.hidden=false;dirty=true;say('Görsel hazır. Yayımla düğmesine basın.')}catch(e){say(e.message)}finally{busy=save.disabled=group.disabled=false}};
}
function draw(){const g=group.value,d=doc.data;edit.replaceChildren();edit.hidden=save.hidden=g==='Güvenlik';$('#change').hidden=!edit.hidden;if(edit.hidden)return;el(edit,'h2',g);
 if(g==='Projeler'){el(edit,'p','Yalnızca gerçek firma projelerini ekleyin. Değişiklikler Yayımla ile kaydedilir.');button(edit,'+ Proje ekle',()=>{d.projects.unshift({id:crypto.randomUUID(),title:'',description:'',status:'Devam eden',alt:'',image:'',updated:Date.now()});dirty=true;draw()});
 if(!d.projects.length)el(edit,'p','Henüz kayıtlı proje yok.');
 d.projects.forEach((p,i)=>{const a=el(edit,'article');field(a,'Proje adı',p,'title');field(a,'Durum',p,'status',['Devam eden','Tamamlanan']);field(a,'Açıklama',p,'description');image(a,'Proje fotoğrafı',p,'image');field(a,'Fotoğraf açıklaması',p,'alt');const row=el(a,'div');row.className='row';if(i)button(row,'↑ Yukarı',()=>{d.projects.splice(i-1,0,...d.projects.splice(i,1));dirty=true;draw()});if(i<d.projects.length-1)button(row,'↓ Aşağı',()=>{d.projects.splice(i+1,0,...d.projects.splice(i,1));dirty=true;draw()});if(p.image)button(row,'Fotoğrafı kaldır',()=>{p.image='';dirty=true;draw()});button(row,'Sil',()=>{if(confirm('Bu proje listeden kaldırılsın mı?')){d.projects.splice(i,1);dirty=true;draw()}},'danger')});}
 for(const k of Object.keys(d.fields))if(k.startsWith(g+'|'))field(edit,k.split('|')[1],d.fields,k);
 if(g==='Medya ve logolar')for(const k of Object.keys(d.media))image(edit,{'hero.webp':'Kapak ve ilk galeri fotoğrafı','ev1.webp':'Galeri 2','ev2.webp':'Galeri 3','ev3.webp':'Galeri 4','black.jpg':'Üst menü logosu','white.jpg':'Alt bölüm logosu'}[k],d.media,k);
}
function start(x){doc=x;$('#login').hidden=true;$('#login').reset();$('main').hidden=$('#out').hidden=false;group.replaceChildren();for(const g of groups)el(group,'option',g);draw()}
group.onchange=draw;$('#login').onsubmit=async e=>{e.preventDefault();try{start(await api('login',{password:$('#pass').value}))}catch(e){say(e.message)}};
save.onclick=async()=>{save.disabled=busy=edit.inert=group.disabled=true;try{doc=await api('save',doc);dirty=false;draw();say('Yayımlandı. Güncelleme kısa süre içinde görünür.')}catch(e){say(e.message)}finally{save.disabled=busy=edit.inert=group.disabled=false}};
$('#out').onclick=async()=>{if(dirty&&!confirm('Yayımlanmayan değişiklikler kaybolacak. Çıkılsın mı?'))return;try{await api('logout');dirty=false;location.reload()}catch(e){say(e.message)}};
$('#change').onsubmit=async e=>{e.preventDefault();if(dirty)return say('Önce değişiklikleri yayımlayın.');if($('#next').value!==$('#again').value)return say('Şifreler eşleşmiyor.');try{await api('password',{old:$('#old').value,next:$('#next').value});location.reload()}catch(e){say(e.message)}};
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}};api('read').then(start).catch(()=>{});
