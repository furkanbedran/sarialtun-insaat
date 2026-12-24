// The CMS owns sign-in. Forward only public reads, without cookies or identity headers.
const cms = 'https://sarialtun-insaat.medeniyet-un-8914.chatgpt.site'
// The original supplied logos remain available even when no CMS logo exists.
// Correct only an exact, known swapped original; preserve any other valid CMS upload.
const oppositeOriginal = {
  black: 'c5a4e454555496d177f0df7293a9c9f25e064daac2ada4a97ce3dca07f2f8fcf',
  white: '7ec8bab934c7a58a6c4edbb1228cc6b66f570b78847864db0f22015ebfb0d7eb'
}
async function isSwapped(result,color) {
  const bytes=await result.clone().arrayBuffer()
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')===oppositeOriginal[color]
}
export default {
  async fetch(request,env) {
    const {pathname} = new URL(request.url)
    if(!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405})
    if(pathname==='/admin') return Response.redirect(cms+'/admin',302)
    const logo=pathname.match(/^\/logos\/(black|white)\.jpg$/)
    if(pathname==='/api/projects' || /^\/photos\/[a-f0-9-]{36}$/.test(pathname) || logo){
      let result
      try {result=await fetch(cms+pathname,{method:request.method,redirect:'manual'})} catch {}
      if(logo && (!result?.ok || !result.headers.get('Content-Type')?.startsWith('image/jpeg') ||
          (request.method==='GET' && await isSwapped(result,logo[1])))){
        const original=new URL('/'+logo[1]+'.jpg',request.url)
        return env.ASSETS.fetch(new Request(original,{method:request.method}))
      }
      if(!result?.ok) return new Response(null,{status:result?.status===404?404:502})
      return new Response(result.body,{headers:{'Content-Type':result.headers.get('Content-Type'),'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}})
    }
    if(!/^\/(|index\.html|hero\.webp|ev[123]\.webp|app\.js|style\.css|robots\.txt|sitemap\.xml)$/.test(pathname)) return new Response(null,{status:404})
    const asset = await env.ASSETS.fetch(request)
    const response = new Response(asset.body,asset)
    response.headers.set('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
    return response
  }
}
