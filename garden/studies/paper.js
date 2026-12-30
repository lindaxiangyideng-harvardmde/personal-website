import { sculpture } from '../scene/salon/crease/rig.mjs'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
const $ = (q) => document.querySelector(q),
  canvas = $('#model'),
  slider = $('.track input'),
  play = $('#playFold')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 60)
if (document.documentElement.classList.contains('noGL')) {
  import('./paper-still.js')
} else {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment()
  scene.environment = pm.fromScene(room, 0.045).texture
  scene.environmentIntensity = 0.42
  pm.dispose()
  room.dispose()
  const sun = new T.DirectionalLight(0xffebc8, 2.05)
  sun.position.set(-3, 7, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.009
  scene.add(sun, new T.HemisphereLight(0xfff4dc, 0xffcfac, 0.76))
  const floor = new T.Mesh(new T.PlaneGeometry(50, 50), new T.ShadowMaterial({ opacity: 0.36 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.017
  floor.receiveShadow = true
  scene.add(floor)
  const pose = sculpture(scene)
  let destination = 1,
    angle = 0,
    choice = 0,
    progress = 0,
    playing = false,
    raf,
    lastStage = ''
  const smooth = T.MathUtils.smootherstep
  function draw() {
    const t = progress,
      lit = pose(t, choice)
    sun.intensity = 1.65 - 0.34 * lit
    const focus = new T.Vector3(-0.32 * t - 0.16 * lit, 1.05 * t + 0.16 * lit, 0.4 * t + 0.36 * lit)
    const yaw = 0.49 + angle * smooth(t, 0.48, 1) + 0.12 * t,
      pitch = 1.01 - 0.58 * t
    cam.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(12)
      .add(focus)
    cam.lookAt(focus)
    const aspect = canvas.clientWidth / canvas.clientHeight
    const radius = Math.max(3.45 - 0.95 * t + 0.22 * Math.sin(Math.PI * t), (3.49 - 0.64 * t) / aspect)
    cam.top = radius
    cam.bottom = -radius
    cam.left = -radius * aspect
    cam.right = radius * aspect
    cam.updateProjectionMatrix()
    renderer.render(scene, cam)
    const stage = t < 0.03 ? 0 : t < 0.48 ? 1 : t < 0.95 ? 2 : 3 + choice
    if (stage !== lastStage) {
      lastStage = stage
      const [label, title, text] = [
        [
          '01　/　Write',
          'One sheet',
          'Each note stays on its own panel. Follow “Rain” and “A roof” as the paper rises.',
        ],
        [
          '02　/　Lift',
          'A ridge rises',
          'The first two rows on the right turn inward. Their copper borders catch the light.',
        ],
        [
          '03　/　Refold',
          'A second axis',
          'A second ridge folds toward you. The upright panels become a screen.',
        ],
        [
          '04　/　Projection 1',
          'Can rain be a roof?',
          '“Rain” and “A roof” sit high on the upright sheet. Imagine a shelter made of falling water.',
        ],
        [
          '04　/　Projection 2',
          'A pause in sunlight?',
          '“Sunlight” and “A pause” sit on the front prism. Where would someone stop to feel the sun?',
        ],
      ][stage]
      $('#phase').textContent = label
      $('#phrase').textContent = title
      $('#response').textContent = text
      document
        .querySelectorAll('[data-light]')
        .forEach((el, k) => el.setAttribute('aria-pressed', stage === 3 + k))
    }
    slider.value = Math.round(t * 1000)
    slider.setAttribute('aria-valuetext', Math.round(t * 100) + '% folded')
    play.textContent = playing ? 'Pause' : t >= 1 || (t > 0 && destination === 0) ? 'Unfold' : 'Play'
  }
  function stop() {
    cancelAnimationFrame(raf)
    playing = false
  }
  function set(t) {
    progress = T.MathUtils.clamp(t, 0, 1)
    draw()
  }
  function to(end, ms) {
    destination = end
    stop()
    if (reduced.matches || progress === end) return set(end)
    const from = progress,
      start = performance.now()
    playing = true
    function frame(time) {
      const f = Math.min(1, (time - start) / ms)
      playing = f < 1
      set(from + (end - from) * f)
      if (playing) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
  }
  play.onclick = () => {
    if (playing) {
      stop()
      draw()
      return
    }
    if (progress === 1) destination = 0
    if (progress === 0) destination = 1
    to(destination, Math.max(300, destination ? 5400 * (1 - progress) : 2400 * progress))
  }
  slider.oninput = () => {
    stop()
    destination = 1
    set(+slider.value / 1000)
  }
  document.querySelectorAll('[data-light]').forEach(
    (el, k) =>
      (el.onclick = () => {
        choice = k
        const initial = angle,
          start = performance.now()
        cancelAnimationFrame(turn)
        function pivot(time) {
          const f = reduced.matches ? 1 : smooth(time - start, 0, 750)
          angle = initial + (0.48 * k - initial) * f
          draw()
          if (f < 1) turn = requestAnimationFrame(pivot)
        }
        pivot(start)
        to(1, 1600 * (1 - progress))
      }),
  )
  let grip, turn
  canvas.onpointerdown = (e) => {
    stop()
    destination = 1
    grip = [e.clientX, progress]
    canvas.setPointerCapture(e.pointerId)
    draw()
  }
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId))
      set(grip[1] + (e.clientX - grip[0]) / (canvas.clientWidth * 0.64))
  }
  new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    draw()
  }).observe(canvas)

  // The live garden is either behind this dialog or embedded for direct links.
  const rail = $('#heroFold'),
    surface = $('#turnSheet')
  let demo,
    hold,
    auto = false
  function updateStand(value) {
    rail.value = value
    const target = self === parent ? $('#gallery')?.contentWindow : parent
    target?.postMessage({ type: 'crease', value: Number(rail.value) / 1000 }, location.origin)
  }
  function glide(end, ms, done) {
    cancelAnimationFrame(demo)
    const start = performance.now(),
      from = Number(rail.value)
    function tick(t) {
      const f = reduced.matches ? 1 : smooth(t - start, 0, ms)
      updateStand(from + (end - from) * f)
      if (f < 1) demo = requestAnimationFrame(tick)
      else done?.()
    }
    demo = requestAnimationFrame(tick)
  }
  function interrupt() {
    auto = false
    cancelAnimationFrame(demo)
  }
  rail.oninput = () => {
    interrupt()
    updateStand(rail.value)
  }
  $('#flatten').onclick = () => {
    interrupt()
    glide(0, 1650)
  }
  $('#raise').onclick = () => {
    interrupt()
    glide(1000, 2000)
  }
  surface.onpointerenter = (e) => {
    if (e.pointerType !== 'mouse' || reduced.matches || Number(rail.value) !== 1000) return
    auto = true
    glide(80, 2450, () => glide(1000, 3200, () => (auto = false)))
  }
  surface.onpointerleave = () => {
    if (auto) {
      interrupt()
      glide(1000, 950)
    }
  }
  surface.onpointerdown = (e) => {
    interrupt()
    hold = [e.clientX, Number(rail.value)]
    surface.setPointerCapture(e.pointerId)
  }
  surface.onpointermove = (e) => {
    if (surface.hasPointerCapture(e.pointerId))
      updateStand(hold[1] + (1550 * (e.clientX - hold[0])) / surface.clientWidth)
  }
  // A range input can move while the gallery streams in on a slow phone.
  window.addEventListener('message', (event) => {
    if (
      event.origin === location.origin &&
      event.source === $('#gallery')?.contentWindow &&
      event.data === 'ready'
    )
      updateStand(rail.value)
  })
}
