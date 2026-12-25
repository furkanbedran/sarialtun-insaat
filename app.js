const $ = selector => document.querySelector(selector)
const form = $('#edit')
const list = $('#list')
let projects = []
function element(tag, text) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}
function photo(p) {
  const button = element('button','')
  button.className = 'photo'
  const image = new Image()
  image.loading = 'lazy'
  image.src = p.image || '/photos/' + p.photo
  image.alt = p.alt
  button.append(image)
  button.onclick = () => {
    const dialog = $('dialog')
    dialog.querySelector('img').src = image.src
    dialog.querySelector('img').alt = p.alt
    dialog.querySelector('p').textContent = p.title + ' · ' + p.alt
    dialog.showModal()
  }
  return button
}
function render() {
  list.replaceChildren()
  for (const p of projects) {
    if (!form && p.status !== $('[aria-pressed=true]').dataset.status) continue
    const card = element('article','')
    if ((p.image || p.photo) && !form) card.append(photo(p))
    card.append(element('h3',p.title), element('p',p.description))
    if (form) {
      const edit = element('button','Düzenle')
      edit.onclick = () => {
        form.reset()
        form.dataset.id = p.id
        for (const name of ['title','description','status','alt']) form.elements[name].value = p[name]
        form.elements.title.focus()
      }
      const del = element('button','Sil')
      del.onclick = () => {
        if (confirm(p.title + ' kalıcı olarak silinsin mi?')) save('DELETE',p.id)
      }
      card.append(element('p',p.status),edit,del)
    }
    list.append(card)
  }
  if (!list.children.length) {
    if (form) return list.append(element('p','Henüz proje eklenmedi.'))
    const link = element('a',$('[aria-pressed=true]').dataset.status + ' projeler hakkında bilgi alın')
    link.href = '#iletisim'
    list.append(link)
  }
}
async function save(method,id='',body) {
  const out = $('[role=status]')
  out.textContent = 'İşleniyor…'
  try {
    const res = await fetch(body?.has('logo')?'/api/logo':'/api/projects/'+id,{method,body,headers:{'X-CMS':'1'}})
    if (!res.ok) throw Error()
    location.reload()
  } catch {
    out.textContent = 'İşlem başarısız. Oturumu, alanları ve fotoğraf boyutunu kontrol edin.'
  }
}
if (form) {
  $('#logos').onsubmit = event => {
    event.preventDefault()
    save('POST','',new FormData(event.target))
  }
  form.onreset = () => delete form.dataset.id
  form.onsubmit = event => {
    event.preventDefault()
    save('POST',form.dataset.id,new FormData(form))
  }
} else {
  const menu = $('#menu')
  const toggle = open => {
    $('#nav').classList.toggle('open',open)
    menu.setAttribute('aria-expanded',String(open))
  }
  menu.onclick = () => toggle(menu.getAttribute('aria-expanded') !== 'true')
  $('#nav').onclick = () => toggle(false)
  document.addEventListener('keydown',e => {if(e.key === 'Escape') toggle(false)})
  const highlight = () => document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active',a.hash === (location.hash || '#anasayfa')))
  highlight()
  window.onhashchange = highlight
  document.querySelectorAll('[data-status]').forEach(b => b.onclick = () => {
    $('[aria-pressed=true]').setAttribute('aria-pressed','false')
    b.setAttribute('aria-pressed','true')
    render()
  })
}
fetch('/api/projects').then(async r => {
  if (!r.ok) throw Error()
  projects = await r.json()
  render()
  if (!form) {
    for (const p of projects) if (p.image || p.photo) $('#photos').append(photo(p))
  }
}).catch(() => {list.textContent = 'Proje bilgileri yüklenemedi. Lütfen tekrar deneyin.'})

if (!form) {
  document.querySelectorAll('.idea').forEach(button => {
    button.onclick = () => {
      const img = button.querySelector('img')
      $('dialog img').src = img.src
      $('dialog img').alt = img.alt
      $('dialog p').textContent = button.textContent
      $('dialog').showModal()
    }
  })
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.remove('waiting')
        observer.unobserve(entry.target)
      }
    }, {rootMargin:'0px 0px -4% 0px'})
    document.querySelectorAll('.idea, #kurumsal > *, #hizmetler article, #iletisim > *, section h2').forEach(node => {
      if (node.getBoundingClientRect().top > innerHeight) {
        node.classList.add('waiting')
        observer.observe(node)
      }
    })
  }
}
document.querySelectorAll('[data-logo]').forEach(img => {
  img.onload = () => {img.hidden = false}
  img.src = img.dataset.logo
})
