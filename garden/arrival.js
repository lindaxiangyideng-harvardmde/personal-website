import { allowPathChoice } from './path-choice.js'

// No WebGL imports, blocking timers, synthetic progress or frame loop.
// The optional worker builds one impression per playback. The viewer
// never waits for a response, including on devices without worker support.
function arrange() {
  const stage = document.querySelector('#arrival')
  if (!stage) return
  allowPathChoice(document.getElementById('opening'))
  const strip = document.querySelector('#arrival-dock')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let selection = stage.dataset.study
  let stopProof
  const paint = () => {
    stopProof?.()
    stopProof = undefined
    if (stage.hidden) return
    const drawing = selection === 'drawing' || selection === 'ink'
    if (!window.Worker) {
      if (drawing) finish()
      return
    }
    let worker
    try {
      worker = new Worker('/garden/runtime/impression.js')
    } catch {
      finish()
      return
    }
    const live = !!strip && document.body.classList.contains('garden-ready')
    const still = document.querySelector('.entryStill img')
    const root = stage.querySelector('.proof')
    // Keep the same exhibit under its lines even if the stand rotates.
    const exposure = stage.querySelector('.exposure')
    const layers = [
      ...root.children,
      stage.querySelector(selection === 'ink' ? '.condensation' : '.frost canvas'),
    ]
    stage.toggleAttribute('data-still', !live)
    let cancelled = false
    function release() {
      cancelled = true
      worker.terminate()
      root.removeAttribute('data-ready')
      for (const c of [...layers, exposure]) c.width = c.height = 1
      window.removeEventListener('resize', finish)
      still.removeEventListener('load', fromStill)
    }
    stopProof = release
    worker.onerror = finish
    worker.onmessage = ({ data }) => {
      if (cancelled) return
      for (const [i, bitmap] of data.entries()) {
        const c = layers[i]
        c.width = bitmap.width
        c.height = bitmap.height
        c.getContext('2d').putImageData(bitmap, 0, 0)
      }
      // A cold request can resolve halfway through the reveal. Sweep the
      // remaining ink onto the page without extending the 3.6s timeline.
      if (drawing) {
        const clock = stage.getAnimations()[0]
        const time = Number(clock?.currentTime) || 0
        const total = Number(clock?.effect.getTiming().duration) || 3600
        for (const c of root.children) {
          const stroke = c.getAnimations()[0]
          if (!stroke) continue
          const delay = selection === 'ink' ? 0 : Math.min(total * 0.13, time * 0.66)
          stroke.effect.updateTiming({ delay, duration: total - delay })
        }
      }
      root.dataset.ready = selection
      worker.terminate()
    }
    window.addEventListener('resize', finish, { once: true })
    let jamb
    function capture(source) {
      if (cancelled) return
      const w = stage.clientWidth,
        h = stage.clientHeight
      const scale = Math.min(
        devicePixelRatio,
        Math.sqrt(1600000 / (w * h)),
        selection === 'dew' ? 0.85 : 2,
      )
      // Snapshot before WebGL discards the frame. Transfer the pixel buffer
      // once, avoiding the intermittent empty bitmap on mobile WebKit.
      const tmp = live && drawing ? exposure : document.createElement('canvas')
      const width = (tmp.width = Math.round(w * scale))
      const height = (tmp.height = Math.round(h * scale))
      const ctx = tmp.getContext('2d', { willReadFrequently: true })
      if (!ctx || width < 16 || height < 16) {
        finish()
        return
      }
      const sw = source.naturalWidth || source.width,
        sh = source.naturalHeight || source.height
      const ratio = Math.max(width / sw, height / sh)
      try {
        if (jamb) {
          // Give the condensation worker the same projection as the visible plate.
          const box = source.getBoundingClientRect()
          ctx.drawImage(source, box.left * width / w, box.top * height / h,
            box.width * width / w, box.height * height / h)
          ctx.drawImage(jamb, 0, 0, width, height)
        } else {
          ctx.drawImage(
            source,
            (width - sw * ratio) *
              (matchMedia('(min-width:640px) and (aspect-ratio > 11/10)').matches ? 0.6605 : 0.5),
            (height - sh * ratio) / 2,
            sw * ratio,
            sh * ratio,
          )
        }
        const frame = ctx.getImageData(0, 0, width, height)
        if (!frame.data[4 * (Math.floor(height / 2) * width + Math.floor(width / 2)) + 3]) {
          finish()
          return
        }
        worker.postMessage({ frame, mode: selection, live }, [frame.data.buffer])
      } catch {
        finish()
      } finally {
        if (tmp !== exposure) tmp.width = tmp.height = 1
      }
    }
    function fromStill() {
      if (still.currentSrc.endsWith('/bay.webp')) {
        jamb = new Image()
        jamb.src = '/garden/arrivals/stills/jamb.webp'
      }
      Promise.all([still.decode(), jamb?.decode()])
        .then(() => capture(still))
        .catch(() => {
          if (!cancelled) finish()
        })
    }
    if (live)
      document
        .querySelector('#conservatory main > canvas')
        .dispatchEvent(new CustomEvent('gardenproof', { detail: capture }))
    else if (still.complete && still.naturalWidth) fromStill()
    else still.addEventListener('load', fromStill, { once: true })
  }
  const finish = () => {
    stopProof?.()
    stopProof = undefined
    stage.hidden = true
    if (!strip) cleanup()
  }
  function interrupt(event) {
    if (strip?.contains(event.target) && event.code !== 'Escape') return
    if (
      event.type === 'keydown' &&
      !/^(Arrow|Page|Home|End|Escape|Enter|Key[WASD]|Space)/.test(event.code)
    )
      return
    finish()
  }
  function completed(event) {
    if (event.target === stage && event.animationName === 'garden-arrival') finish()
  }
  const triggers = ['pointerdown', 'wheel', 'keydown']
  function cleanup() {
    for (const type of triggers) document.removeEventListener(type, interrupt, true)
    stage.removeEventListener('animationend', completed)
    reduced.removeEventListener('change', finish)
  }
  stage.addEventListener('animationend', completed)
  for (const type of triggers)
    document.addEventListener(type, interrupt, { capture: true, passive: true })
  reduced.addEventListener('change', finish)
  if (reduced.matches || location.hash || document.querySelector('dialog[open]')) finish()
  paint()
  if (!strip) return
  const speed = strip.querySelector('[data-speed]')
  strip.addEventListener('click', (event) => {
    const button = event.target.closest('button')
    if (!button) return
    if (button === speed) {
      const slow = speed.getAttribute('aria-pressed') !== 'true'
      speed.setAttribute('aria-pressed', String(slow))
      speed.textContent = slow ? '½×' : '1×'
      stage.toggleAttribute('data-slow', slow)
    }
    selection = button.dataset.show || selection
    for (const tab of strip.querySelectorAll('[data-show]')) {
      tab.setAttribute('aria-pressed', String(tab.dataset.show === selection))
    }
    // Only restart the lightweight entrance layers, not the Three scene.
    stage.hidden = true
    stage.dataset.study = selection
    stage.dataset.replay = 'true'
    void stage.offsetWidth
    stage.hidden = false
    paint()
  })
}
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', arrange, { once: true })
else arrange()
