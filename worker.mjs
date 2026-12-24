const owner = 'da3a9f679ed1e4958fc8ba3cdf655ad4393854a2d3314aa3a155d42f505cfef7'
async function authorized(request) {
  const email = request.headers.get('oai-authenticated-user-email')
  if (!email || !request.headers.get('oai-authenticated-user-id')) return false
  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email.trim().toLowerCase()))
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('') === owner
}
function reply(body,type='text/plain',status=200) {
  return new Response(body,{status,headers:{
    'Content-Type':type+(type.startsWith('image/')?'':'; charset=utf-8'),
    'X-Content-Type-Options':'nosniff',
    'Cache-Control':type.startsWith('image/')?'public, max-age=600':'private, no-store',
    'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    'Referrer-Policy':'strict-origin-when-cross-origin'
  }})
}
const error = status => reply('İşlem gerçekleştirilemedi.','text/plain',status)
const uuid = /^[a-f0-9-]{36}$/
export default {async fetch(request,env) {
  const {pathname:path,origin} = new URL(request.url)
  const db = env.BUCKET
  const read = ['GET','HEAD'].includes(request.method)
  if (read && path === '/admin' && !await authorized(request)) {
    return reply('<!doctype html><html lang="tr"><meta charset="utf-8"><title>Yönetici girişi</title><h1>Yönetici girişi</h1><a target="_top" href="/signin-with-chatgpt?return_to=/admin">ChatGPT ile oturum aç</a><p>Yalnızca site sahibine açıktır.</p></html>','text/html',403)
  }
  if (read && path === '/') {
    let html = assets['/'][1].replaceAll('{{origin}}',origin)
    for(const color of ['black','white']) {
      const key = color+'.jpg'
      const logo = await db.head('logos/'+key)
      const src = logo ? '/logos/'+key+'?v='+logo.etag : '/'+key
      html = html.replace('{{'+color+'}}',logo || assets['/'+key] ? '<img alt="" src="'+src+'">' : '')
    }
    return reply(html,'text/html')
  }
  if (read && ['/logos/black.jpg','/logos/white.jpg'].includes(path)) {
    const logo = await db.get(path.slice(1))
    return logo ? reply(logo.body,'image/jpeg') : error(404)
  }
  if (read && Object.hasOwn(assets,path)) {
    const [type,data] = assets[path]
    return reply(type.startsWith('image/')?Uint8Array.from(atob(data),c=>c.charCodeAt(0)):data.replaceAll('{{origin}}',origin),type)
  }
  if (read && path === '/robots.txt') return reply('User-agent: *\nDisallow: /admin\nSitemap: '+origin+'/sitemap.xml')
  if (read && path === '/sitemap.xml') return reply('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+origin+'/</loc></url></urlset>','application/xml')
  if (read && path === '/api/projects') {
    const projects = []
    let cursor
    do {
      const page = await db.list({prefix:'projects/',cursor,limit:20})
      const items = await Promise.all(page.objects.map(o=>db.get(o.key).then(r=>r?.json())))
      projects.push(...items.filter(Boolean))
      cursor = page.truncated ? page.cursor : undefined
    } while(cursor)
    return reply(JSON.stringify(projects.sort((a,b)=>b.updated-a.updated)),'application/json')
  }
  if(read && path.startsWith('/photos/') && uuid.test(path.slice(8))) {
    const file = await db.get(path.slice(1))
    return file ? reply(file.body,file.httpMetadata.contentType) : error(404)
  }
  if ((path !== '/api/logo' && !path.startsWith('/api/projects/')) || !['POST','DELETE'].includes(request.method)) return error(404)
  if (request.headers.get('origin') !== origin || request.headers.get('X-CMS') !== '1' || !await authorized(request)) return error(403)
  if(path === '/api/logo') {
    if(request.method !== 'POST' || !Number(request.headers.get('content-length')) || Number(request.headers.get('content-length'))>3100000) return error(400)
    const data = await request.formData().catch(()=>null)
    const color = data?.get('color')
    const logo = data?.get('logo')
    if(!['black','white'].includes(color) || !logo?.size || logo.size>3000000) return error(400)
    const bytes = new Uint8Array(await logo.arrayBuffer())
    if(![255,216,255].every((v,i)=>bytes[i]===v)) return error(400)
    await db.put('logos/'+color+'.jpg',bytes,{httpMetadata:{contentType:'image/jpeg'}})
    return reply('OK')
  }
  const id = path.slice(14)
  if (id && !uuid.test(id)) return error(400)
  const key = 'projects/'+(id || crypto.randomUUID())
  const record = id ? await db.get(key) : null
  if (id && !record) return error(404)
  const old = await record?.json()
  if (request.method === 'DELETE') {
    if (!old) return error(400)
    await db.delete(key)
    if (old.photo) await db.delete('photos/'+old.photo)
    return reply('OK')
  }
  if (!Number(request.headers.get('content-length')) || Number(request.headers.get('content-length')) > 3100000) return error(413)
  const data = await request.formData().catch(()=>null)
  if (!data) return error(400)
  const field = k=>String(data.get(k) || '').trim()
  const title=field('title'), status=field('status'), description=field('description'), alt=field('alt')
  if (!title || title.length>90 || !description || description.length>1500 || alt.length>130 || !['Devam eden','Tamamlanan'].includes(status)) return error(400)
  let photo = data.has('remove') ? null : old?.photo || null
  const file = data.get('image')
  if(file?.size) {
    if (!alt || file.size>3000000) return error(400)
    const bytes = new Uint8Array(await file.arrayBuffer())
    const starts = values=>values.every((v,i)=>bytes[i]===v)
    const contentType = starts([255,216,255])?'image/jpeg':starts([137,80,78,71,13,10,26,10])?'image/png':null
    if (!contentType) return error(400)
    photo = crypto.randomUUID()
    await db.put('photos/'+photo,bytes,{httpMetadata:{contentType}})
  }
  if (photo && !alt) return error(400)
  const project = {id:key.slice(9),title,status,description,alt,photo,updated:Date.now()}
  const saved = await db.put(key,JSON.stringify(project),record?{onlyIf:{etagMatches:record.etag}}:{})
  if (!saved) {
    if(photo && photo!==old?.photo) await db.delete('photos/'+photo)
    return error(409)
  }
  if(old?.photo && old.photo!==photo) await db.delete('photos/'+old.photo)
  return reply('OK')
}}
