// The gallery stays alive behind in-place visits. Shared URLs can be read
// independently, without booting the garden or allocating a GPU context.
const article = document.getElementById('case')
const { project, style, embedded } = article.dataset
const framed = embedded === 'true' && self !== parent
const origin = location.origin
if (framed) {
  const exit = (payload) => parent.postMessage(payload, origin)
  article.addEventListener('click', (e) => {
    const a = e.target.closest('a')
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return
    if (a.matches('.garden,.list,#following')) {
      e.preventDefault()
      exit(
        a.id === 'following' ? { project: a.dataset.project } : a.matches('.list') ? 'index' : 'garden',
      )
    }
  })
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')) exit('garden')
  })
} else if (embedded === 'true') {
  location.replace(location.pathname + location.hash)
}

function canRender() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}
function whenNear(selector, load, margin = '650px') {
  const target = typeof selector === 'string' ? document.querySelector(selector) : selector
  if (!target) return
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      observer.disconnect()
      load()
    },
    { rootMargin: margin },
  )
  observer.observe(target)
}
if (project === 'Haven') import('./studies/haven.js')
if (project === 'MAS') import('./studies/mas.js')
if (project === 'Museum') import('./studies/museum.js')
if (project === 'Analytics') import('./studies/analytics.js')
if (style === 'archive') import('./studies/archive.js')
if (project === 'Crease' || project === 'ALAN') {
  const gl = canRender()
  if (!gl) document.documentElement.classList.add('noGL')
  if (project === 'Crease') {
    if (!framed && gl) {
      const scene = document.createElement('iframe')
      scene.id = 'gallery'
      scene.src = '/?portrait=crease'
      scene.setAttribute('aria-hidden', 'true')
      scene.tabIndex = -1
      scene.title = 'Crease on the garden stand'
      document.body.prepend(scene)
      addEventListener('message', (event) => {
        if (event.source !== scene.contentWindow || event.origin !== origin) return
        if (event.data === 'ready') scene.classList.add('visible')
        if (event.data === 'poster') document.documentElement.classList.add('noGL')
      })
    }
    if (!gl) import('./studies/paper-still.js')
    else import('./studies/paper.js')
  }
  if (project === 'ALAN') {
    whenNear('.orb', () => import('./studies/alan.js'), '850px')
    if (gl)
      for (const frame of document.querySelectorAll('iframe[data-src]')) {
        whenNear(
          frame,
          () => {
            frame.src = frame.dataset.src
          },
          '350px',
        )
      }
  }
}

// Use the real scrolling document, also when embedded over the garden.
// The header itself never changes size as a new image or chart loads.
const header = article.querySelector('header')
let frame
function measureProgress() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    const range = document.documentElement.scrollHeight - innerHeight
    const read = range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0
    header.style.setProperty('--read', String(read))
  })
}
addEventListener('scroll', measureProgress, { passive: true })
addEventListener('resize', measureProgress)
addEventListener('pageshow', measureProgress)
new ResizeObserver(measureProgress).observe(article)
measureProgress()
article.dataset.readerReady = 'true'
