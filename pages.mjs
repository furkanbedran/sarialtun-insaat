import {copyFileSync, mkdirSync, writeFileSync, readFileSync} from 'node:fs'
mkdirSync('pages',{recursive:true})
for(const file of ['hero.webp','ev1.webp','ev2.webp','ev3.webp','style.css','app.js','black.jpg','white.jpg']) copyFileSync(file,'pages/'+file)
const origin = 'https://sarialtuninsaat.pages.dev'
const html = readFileSync('index.html','utf8').replaceAll('{{origin}}',origin)
  .replace(/\{\{(black|white)\}\}/g,'<img hidden alt="" data-logo="/logos/$1.jpg">')
writeFileSync('pages/index.html',html)
writeFileSync('pages/robots.txt','User-agent: *\nDisallow: /admin\nSitemap: '+origin+'/sitemap.xml')
writeFileSync('pages/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+origin+'/</loc></url></urlset>')
const legacy=readFileSync('pages-worker.mjs','utf8').replace('export default {','const legacy = {')
const content=readFileSync('pages-content.mjs','utf8').replaceAll('export const ','const ')
const cms=readFileSync('pages-cms.mjs','utf8').replace(/^import .*;\n/gm,'')
writeFileSync('pages/_worker.js',legacy+'\n'+content+'\n'+cms)
for(const f of ['pages-admin.html','panel.js','panel.css']) copyFileSync(f,'pages/'+f)
