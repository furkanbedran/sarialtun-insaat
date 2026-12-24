// The CMS owns sign-in. Forward only public reads, without cookies or identity headers.
const cms = 'https://sarialtun-insaat.medeniyet-un-8914.chatgpt.site'
export default {
  async fetch(request,env) {
    const {pathname} = new URL(request.url)
    if(!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405})
    if(pathname==='/admin') return Response.redirect(cms+'/admin',302)
    if(pathname==='/api/projects' || /^\/photos\/[a-f0-9-]{36}$/.test(pathname) || /^\/logos\/(black|white)\.jpg$/.test(pathname)){
      const result=await fetch(cms+pathname,{redirect:'manual'})
      if(!result.ok) return new Response(null,{status:result.status===404?404:502})
      return new Response(result.body,{headers:{'Content-Type':result.headers.get('Content-Type'),'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}})
    }
    if(!/^\/(|index\.html|hero\.webp|ev[123]\.webp|app\.js|style\.css|robots\.txt|sitemap\.xml)$/.test(pathname)) return new Response(null,{status:404})
    const asset = await env.ASSETS.fetch(request)
    const response = new Response(asset.body,asset)
    response.headers.set('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
    return response
  }
}
