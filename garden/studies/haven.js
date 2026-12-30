const parts = document.querySelector('#parts'),
  control = document.querySelector('.assembly input')
const frameSrc = (i) => '/garden/media/fold/' + i + '.webp'
// Decode at most the current frame and a small neighbourhood. Coalesce
// high-frequency input, and never paint a late response over a newer pose.
let selected = 0,
  loading = false,
  scheduled = 0
const nearby = new Map()
function load(i) {
  if (!nearby.has(i)) {
    const frame = new Image()
    frame.decoding = 'async'
    frame.src = frameSrc(i)
    nearby.set(i, frame)
  }
  return nearby.get(i)
}
async function render() {
  scheduled = 0
  if (loading) return
  const i = selected
  loading = true
  try {
    const next = load(i)
    await next.decode()
    if (selected === i) parts.src = next.src
  } catch {
    if (selected === i) parts.src = frameSrc(i)
  } finally {
    loading = false
  }
  if (i !== selected) {
    schedule()
    return
  }
  for (const k of nearby.keys()) if (Math.abs(k - i) > 4) nearby.delete(k)
  if (!navigator.connection?.saveData) {
    for (const k of [i - 1, i + 1]) if (k >= 0 && k <= 72) load(k)
  }
}
function schedule() {
  if (!scheduled) scheduled = requestAnimationFrame(render)
}
function scrub() {
  const i = (selected = +control.value)
  schedule()
  control.setAttribute(
    'aria-valuetext',
    i === 0 ? 'Assembled' : i === 72 ? 'Exploded' : Math.round((i / 72) * 100) + '% open',
  )
}
control.oninput = scrub
let drag
parts.onpointerdown = (e) => {
  if (e.button !== 0 || !e.isPrimary) return
  parts.setPointerCapture(e.pointerId)
  drag = { x: e.clientX, value: +control.value }
}
parts.onpointermove = (e) => {
  if (!drag || !parts.hasPointerCapture(e.pointerId)) return
  control.value = drag.value + Math.round(((e.clientX - drag.x) * 180) / parts.clientWidth)
  scrub()
}
parts.onlostpointercapture = () => (drag = null)
const states = [
  ['clear', 'The bird stays quiet. The phone gives a quick overview of the home.', 'Unlit bird'],
  ['attention', document.querySelector('#status').textContent, 'Amber light'],
  [
    'danger',
    'The design pairs pulsing red light with a chirp. The phone highlights the alert.',
    'Red alert light',
  ],
]
const buttons = document.querySelectorAll('.controls button')
buttons.forEach(
  (button, i) =>
    (button.onclick = () => {
      const [name, text, description] = states[i]
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
      const bird = document.querySelector('#bird'),
        phone = document.querySelector('#phone')
      bird.src = '/garden/media/bird-' + name + '.webp'
      bird.alt = description
      phone.src = '/garden/media/' + name + '.webp'
      phone.alt = button.textContent + ' on the mobile dashboard'
      document.querySelector('#status').textContent = text
    }),
)
