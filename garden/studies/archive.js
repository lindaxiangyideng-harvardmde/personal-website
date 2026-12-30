;(() => {
  const $ = (sel) => document.querySelector(sel)
  const { frames, first, title } = JSON.parse($('#sheets').content.textContent)
  const choices = [...document.querySelectorAll('[data-frame]')]
  const images = [...document.querySelectorAll('.images a')]
  let selected = first,
    revision = 0
  const two = (n) => String(n).padStart(2, '0')
  async function select(i) {
    selected = (i + frames.length) % frames.length
    const frame = frames[selected],
      job = ++revision
    const sources = [frame.src, frame.diagram].filter(Boolean)
    choices.forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.frame) === selected))
    $('.images').setAttribute('aria-busy', 'true')
    const next = await Promise.all(
      sources.map(async (url) => {
        const img = new Image()
        const thumb = url.replace('/portfolio/', '/garden/media/plates/').replace(/\.(jpg|webp)$/, '')
        img.sizes = '(max-width:860px) 92vw, 65vw'
        img.srcset = thumb + '-640.webp 640w, ' + thumb + '-1440.webp 1440w'
        img.src = thumb + '-1440.webp'
        try {
          await img.decode()
        } catch {
          img.removeAttribute('srcset')
          img.src = url
        }
        return img
      }),
    )
    if (job !== revision) return
    images.forEach((anchor, k) => {
      const label = frame.label + (k ? ' · construction' : '') + ' · ' + title
      anchor.href = sources[k]
      anchor.setAttribute('aria-label', 'Enlarge ' + label)
      next[k].alt = label
      anchor.replaceChildren(next[k])
      if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
        next[k].animate([{ opacity: 0.68 }, { opacity: 1 }], { duration: 240 })
    })
    $('#sheet').textContent = frame.label
    $('#index').textContent = two(selected + 1) + '　/　' + two(frames.length)
    $('#caption').textContent = frame.caption
    $('.images').setAttribute('aria-busy', 'false')
  }
  choices.forEach((button, k) => {
    button.onclick = () => select(+button.dataset.frame)
    button.onkeydown = (e) => {
      const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
      if (!dir) return
      e.preventDefault()
      const other = choices[(k + dir + choices.length) % choices.length]
      other.focus({ preventScroll: true })
      other.click()
    }
  })
  $('#next').onclick = () => select(selected + 1)
  $('#prev').onclick = () => select(selected - 1)
  const dialog = $('#viewer'),
    paper = $('.paper'),
    full = $('.paper img')
  const zoom = (on, x = 0.5, y = 0.5) => {
    paper.classList.toggle('magnified', on)
    $('#size').textContent = on ? '−' : '＋'
    $('#size').setAttribute('aria-label', on ? 'Zoom out' : 'Zoom in')
    paper.scrollLeft = x * full.clientWidth - paper.clientWidth / 2
    paper.scrollTop = y * full.clientHeight - paper.clientHeight / 2
  }
  $('#size').onclick = () => zoom(!paper.classList.contains('magnified'))
  $('#shut').onclick = () => dialog.close()
  dialog.addEventListener('close', () => {
    zoom(false)
    full.removeAttribute('src')
  })
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') e.stopPropagation()
  })
  document.querySelectorAll('a[data-zoom]').forEach(
    (a) =>
      (a.onclick = (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        full.alt = $('#imageTitle').textContent = a.querySelector('img').alt
        full.src = a.href
        dialog.showModal()
      }),
  )
  paper.onclick = (e) => {
    if (e.target !== full) {
      dialog.close()
      return
    }
    const r = full.getBoundingClientRect()
    zoom(
      !paper.classList.contains('magnified'),
      (e.clientX - r.left) / r.width,
      (e.clientY - r.top) / r.height,
    )
  }
})()
