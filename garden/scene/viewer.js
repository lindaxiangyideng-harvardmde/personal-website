import { prepare, refineGarden, queueDetail } from './resources.js'
import { stops } from './salon/space.mjs'
import { clear } from './paths.mjs'
import { frame as loopFrame } from './salon/space.mjs'
import { install } from './salon/show.mjs'
import { forkWalker } from './fork.mjs'
import { junction } from './fork-ui.js'
const trial = 'B'
import { fieldOfView } from './optics.mjs'
import { walker } from './walk.js'
import { gardenLight } from './lens.js'
import { portal } from './portal.js'
import { lightBay } from './irradiance.js'
import { prepareBay } from './daylight.js'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { specs } from './model.mjs'
import { garden } from './garden.mjs'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const assets = prepare().then(() => performance.mark('garden-assets'))
function breathe() {
  if (globalThis.scheduler?.yield) return globalThis.scheduler.yield()
  return new Promise((resolve) => setTimeout(resolve, 0))
}
let nextStatus = performance.now() + 1500
function buildStep(message) {
  if (
    document.body.dataset.status !== 'static' &&
    performance.now() > nextStatus &&
    !document.querySelector('[data-waiting]') &&
    !$('#conservatory').dataset.portrait
  ) {
    nextStatus = performance.now() + 1700
    $('#opening').textContent = message
  }
  return breathe()
}
const stage = $('main'),
  canvas = $('canvas'),
  markers = $('#pins')
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(58, 1, 0.06, 160)
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
})
const gl = renderer.getContext()
const debug = gl.getExtension('WEBGL_debug_renderer_info')
const software =
  !!debug &&
  /swiftshader|llvmpipe|software renderer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
const touch = matchMedia('(pointer: coarse)').matches
const lightView = gardenLight(renderer, software)
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.93
renderer.shadowMap.enabled = true
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.type = T.PCFShadowMap
const sun = new T.DirectionalLight(0xffedcc, 2.15),
  sky = new T.HemisphereLight(0xe4f2ff, 0xffdfc6, 1.58)
sun.castShadow = true
const shadowSize = Math.min(
  renderer.capabilities.maxTextureSize,
  software ? 1024 : touch ? 2048 : 4096,
)
sun.shadow.mapSize.set(shadowSize, shadowSize)
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 65 })
sun.shadow.radius = 2.38
sun.shadow.normalBias = 0.006
sun.shadow.bias = -0.00007
sun.shadow.camera.updateProjectionMatrix()
scene.add(sky, sun, sun.target)
const env = new T.PMREMGenerator(renderer)
const studio = new T.Scene(),
  macroCam = new T.PerspectiveCamera(32, 1, 0.001, 3)
const room = new RoomEnvironment()
const reflection = env.fromScene(room, 0.03, 0.1, 100, { size: 128 }).texture
room.dispose()
env.dispose()
studio.environment = reflection
studio.environmentIntensity = 1.26
studio.background = new T.Color(0x203934)
scene.environment = reflection
scene.environmentIntensity = 0.16
await assets
const view = new T.Group()
scene.add(view)
const fog = new T.FogExp2(0xfff0d9, 0.0082)
const skyColor = new T.Color(0xf0f8ff)
const i = 0,
  model = await garden(!!trial, buildStep)
await breathe()
const [x, z, w, l] = specs[i].pool
const water = new Reflector(new T.PlaneGeometry(w - 0.12, l - 0.12), {
  color: 0x749c9c,
  multisample: 0,
  textureWidth: 512,
  textureHeight: 512,
  clipBias: 0.002,
})
water.rotation.x = -Math.PI / 2
water.position.set(x, -0.03, z)
const mat = water.material
mat.uniforms.wave = { value: new T.Vector3(0, 0, 9) }
// Project the reflection in screen space but propagate the ring in metres.
mat.vertexShader =
  'varying vec2 basin;\n' +
  mat.vertexShader.replace('void main() {', 'void main() { basin=position.xy;')
mat.fragmentShader =
  'uniform vec3 wave; varying vec2 basin;\n' +
  mat.fragmentShader
    .replace(
      'vec4 base = texture2DProj( tDiffuse, vUv );',
      `
 vec2 p=vUv.xy/vUv.w;
 float d=length(basin-wave.xy);
 float a=wave.z;
 float ripple=exp(-pow(abs(d-a*1.36)*5.5,2.))*sin(53.*(d-a*1.36))*max(0.,1.-a*.48);
 vec2 dir=(basin-wave.xy)/(d+.001);
 vec2 current=vec2(sin(24.*basin.y+sin(11.*basin.x)),cos(40.*basin.y+2.1*sin(14.*basin.x)));
 vec2 delta=current*vec2(.00066,.0012)+ripple*dir*vec2(.008,.015);
 vec4 base=textureLod(tDiffuse,clamp(p+delta,vec2(.002),vec2(.998)),.92);
 float edge=min(1.68-abs(basin.x),1.84-abs(basin.y));
 base.rgb=mix(vec3(.043,.168,.136),min(vec3(2.6),base.rgb),.56+.076*current.y);
 base.rgb*=mix(.4,1.,smoothstep(.01,.23,edge));
 base.rgb+=vec3(.18,.169,.12)*max(ripple,0.);`,
    )
    .replace('blendOverlay( base.rgb, color )', 'base.rgb')
scene.background = skyColor
scene.fog = fog
scene.add(model.root, water)
// Avoid filling the shadow map once for every group of decoded textures.
let mapsReady = false
async function sceneLoaded() {
  performance.mark('garden-built')
  // Link shaders in parallel where possible. Keep the poster and pending
  // destination interactive instead of blocking on the first draw call.
  if (renderer.extensions.has('KHR_parallel_shader_compile')) {
    const visible = new T.Scene()
    scene.traverseVisible((o) => {
      if (o.isMesh || o.isPoints || o.isLine) visible.children.push(o)
    })
    try {
      await lightView.warm(visible, cam, scene)
    } catch (error) {
      console.warn('Deferred shader compilation to first draw', error)
    }
  }
  mapsReady = true
  renderer.shadowMap.needsUpdate = true
  invalidate()
}
const { sunPosition, image } = prepareBay(model)
const night = { value: 0 }
const bounceTime = lightBay(model.root, water, night)
const stoneFrame = portal(renderer, image, bounceTime, night)
model.root.getObjectByName('Ground/Water').visible = false
await breathe()
const sample = model.socket.clone()
sample.position.set(0, 0, 0)
studio.add(sample)
const soft = new T.DirectionalLight(0xffebc7, 2.4)
soft.position.set(2, 4, 3)
studio.add(soft)
const hangers = model.objects.map(([x, , z], i) => {
  const pivot = new T.Group()
  pivot.position.set(x, i < 2 ? 3.87 : 8.1, z)
  model.root.add(pivot)
  for (const node of model.root.children.slice())
    if (node.name.startsWith('Pendant ' + (i + 1) + '/') || (i === 2 && node === model.socket))
      pivot.attach(node)
  return { pivot, start: -5000 }
})
for (const h of hangers) h.pivot.removeFromParent()
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const walk = trial
  ? forkWalker(trial, (p) => clear(p) && updateLayout.free(p), loopFrame, stops)
  : walker()
const keys = new Set()
let lastFrame = 0,
  exploring = false
let stop = 0,
  detail = false,
  yaw = -0.37,
  pitch = 0.18,
  grip,
  move,
  frame = 0,
  width,
  height,
  margin = 0,
  wet = -9999
function invalidate() {
  if (mapsReady && !frame) frame = requestAnimationFrame(draw)
}
// Follow the original dial arc. Cache each direction with its shadow map,
// including during camera motion, and stop updating in deep night.
const morning = new T.Color(0xffbf76),
  noon = new T.Color(0xffecc3)
let lastShadow = -Infinity,
  lastDirection = NaN
function solarArc(t, now) {
  if (t === lastDirection || (now - lastShadow < (software ? 150 : touch ? 94 : 46) && !takeProof))
    return
  const bearing = (t - 0.5) * 2.86
  sun.position.set(
    -17 * Math.sin(bearing),
    6.35 + 6.2 * Math.cos(bearing),
    -13 * Math.cos(bearing) + 1.2,
  )
  sunPosition.value.copy(sun.position).normalize()
  bounceTime.value = lastDirection = t
  lastShadow = now
  renderer.shadowMap.needsUpdate = true
}
const amber = new T.Color(0xffa965),
  moon = new T.Color(0xabcaff)
const skyDay = sky.color.clone(),
  skyBlue = new T.Color(0x809fd8)
const groundDay = sky.groundColor.clone(),
  groundNight = new T.Color(0xc49b87)
// Fade light independently of solar travel. The opening holds the poster
// direction during refinement. Neither hold needs new solar shadow maps.
const dayLength = 44_000
function lightWindow(seconds, rise, high, fall, low) {
  return T.MathUtils.smoothstep(seconds, rise, high) - T.MathUtils.smoothstep(seconds, fall, low)
}
let elapsedLight = 0,
  previousLight
function lighting(now) {
  const paused =
    document.hidden ||
    reduce.matches ||
    detail ||
    document.body.classList.contains('portrait') ||
    document.querySelector('dialog[open]') ||
    !document.body.classList.contains('garden-ready')
  if (!paused && previousLight != null)
    elapsedLight = (elapsedLight + Math.min(250, Math.max(0, now - previousLight))) % dayLength
  previousLight = paused ? undefined : now
  const seconds = elapsedLight / 1000
  const twilight = lightWindow(seconds, 4, 11, 32, 40)
  const dark = lightWindow(seconds, 8, 16, 24, 34)
  night.value = dark
  // Only the lit portions of the cycle need a travelling shadow.
  const dial = 0.23 + 0.115 * lightWindow(seconds, 4, 15, 28, 40)
  solarArc(dial, now)
  sun.color
    .copy(morning)
    .lerp(noon, Math.sin(Math.PI * dial))
    .lerp(amber, twilight)
    .lerp(moon, dark)
  sun.intensity = 7.45 * (1 - 0.41 * twilight) * (1 - 0.51 * dark)
  sky.color.copy(skyDay).lerp(skyBlue, dark)
  sky.groundColor.copy(groundDay).lerp(groundNight, dark)
  sky.intensity = 1.58 * (1 - 0.15 * dark)
  return twilight
}
function sceneCopy() {
  delete $('#links').dataset.state
  document.body.dataset.place = String(stop)
  $('#hint').hidden = detail || stop !== 0 || !walk.start()
  $('#enter').hidden = detail || stop !== 0
  $('.back').hidden = detail || !stop
  $('.tools details').open = false
  document.body.classList.toggle('inspect', detail)
  $('footer').hidden = $('.tools').hidden = detail
  $('#back').hidden = !detail
  $('#detail').hidden = detail || stop !== 2
  $('#kicker').textContent = detail
    ? 'Water court   /   124 mm'
    : stop
      ? '0' + stop + '   /   ' + ['', 'Rose walk', 'Water court', 'East terrace'][stop]
      : 'AI Product Manager & Designer'
  $('h1').textContent = detail
    ? 'Brass fitting'
    : ['', 'Products & Interaction', 'Data & Research', 'Architecture'][stop]
  if (!detail && !stop) $('h1').innerHTML = 'Designing AI <br>people can <br><i>see into.</i>'
  $('#subtitle').textContent = detail
    ? 'Drag to rotate the globe’s suspension fitting.'
    : stop
      ? ''
      : ''
  $('#links').innerHTML = ''
  markers.replaceChildren()
  all('[data-stop]').forEach((b) => b.setAttribute('aria-current', +b.dataset.stop === stop))
  invalidate()
}
// Distribute wheel notches over a short, finite interval. No velocity tail.
// Keyboard and pointer input take control immediately.
const pulses = []
// A short, bounded buffer smooths uneven touch delivery without continuing
// to walk after a slow release. A reversal discards the previous direction.
let travel = 0
function queueStride(distance) {
  if (reduce.matches) {
    advance(distance)
    return
  }
  if (Math.sign(travel) !== Math.sign(distance)) travel = 0
  travel = T.MathUtils.clamp(travel + distance, -1.2, 1.2)
}

function halt() {
  travel = 0
  pulses.length = 0
  keys.clear()
  walk.cancel()
  move = false
  grip = null
}
const hint = touch
  ? 'Swipe up to walk · Swipe sideways to look'
  : 'Scroll along the path · Arrow keys to roam · Drag to look'
const fork = trial ? junction(stage, walk, launch) : null
function launch(right) {
  if (!walk.start()) return
  halt()
  walk.choose(right)
  if (reduce.matches) advance(2.75)
  else pulses.push({ d: 2.75, start: performance.now(), duration: 1320, last: 0 })
  invalidate()
}
$('#instructions').textContent = trial ? 'Choose left or right · ' + hint : hint
$('#hint').textContent = touch ? 'Swipe up to walk' : 'Scroll to walk · Drag to look'
function go(n, target = n) {
  halt()
  exploring = false
  stop = n
  detail = false
  walk.focus(target, reduce.matches)
  sceneCopy()
}
function advance(distance) {
  $('#hint').hidden = true
  exploring = true
  walk.follow(distance)
}
function stride(dist) {
  $('#hint').hidden = true
  const held = (...codes) => Number(codes.some((k) => keys.has(k)))
  const side = held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA')
  const fwd = held('ArrowUp', 'KeyW') - held('ArrowDown', 'KeyS')
  const scale = dist / Math.max(1, Math.hypot(side, fwd))
  exploring = true
  walk.step(fwd * scale, side * scale)
}
// For a replay, copy one finished entrance frame before WebGL discards it.
// The drawing never needs a preserved framebuffer or a second render loop.
let takeProof
if (document.getElementById('arrival-dock')) {
  canvas.addEventListener('gardenproof', (event) => {
    takeProof = event.detail
    invalidate()
  })
}
// Portrait stills only. On desktop Dew uses the final camera from frame one.
// During Dew match the focal length of the cover-cropped poster. Ease
// back to the actual viewport lens only once the still has dissolved.
let handoffStart
const poster = document.querySelector('.entryStill img')
function openingLens(now, fov) {
  if (handoffStart === null) return fov
  if (handoffStart === undefined) {
    // A slow first render can land after Dew has finished. Match the
    // underlying still even then. Once started, do not snap on input.
    const dew = document.getElementById('arrival')
    if (
      !poster?.naturalWidth ||
      (width >= 640 && width / height > 1.1) ||
      dew?.dataset.study !== 'dew' ||
      reduce.matches ||
      move ||
      exploring ||
      grip ||
      stop ||
      !walk.start()
    ) {
      handoffStart = null
      return fov
    }
    handoffStart = now
  }
  const age = now - handoffStart
  if (age >= 2450) {
    handoffStart = null
    return fov
  }
  const [w, h] = poster.currentSrc.includes('tall.webp')
    ? [390, 844]
    : poster.currentSrc.includes('tablet.webp')
      ? [820, 1080]
      : [1440, 900]
  const crop = Math.max(1, width / height / (w / h))
  const first =
    (2 * Math.atan(Math.tan((fieldOfView(w, h) * Math.PI) / 360) / crop) * 180) / Math.PI
  return T.MathUtils.lerp(first, fov, T.MathUtils.smootherstep(age, 620, 2450))
}
function draw(now) {
  frame = 0
  if (document.body.dataset.status === 'static') return
  const twilight = lighting(now)
  const framed = !document.body.classList.contains('clean') && !detail
  margin = framed
    ? Math.round(
        parseFloat(getComputedStyle(document.body).getPropertyValue('--panel')) * width * 0.01,
      )
    : 0
  const span = width - margin
  cam.aspect = span / height
  renderer.setViewport(margin, 0, span, height)
  if (detail) {
    sample.rotation.set(pitch, yaw, 0, 'YXZ')
    macroCam.position.set(0, 0, width < 690 ? 0.39 : 0.304)
    macroCam.setViewOffset(
      width,
      height,
      width < 690 ? 0 : -width * 0.072,
      width < 690 ? height * 0.046 : 0,
      width,
      height,
    )
    canvas.style.filter = ''
    renderer.render(studio, macroCam)
    return
  }
  if (travel) {
    const delta =
      Math.abs(travel) < 0.022 ? travel : T.MathUtils.clamp(travel * 0.54, -0.185, 0.185)
    travel -= delta
    advance(delta)
    if (travel) invalidate()
  }
  if (pulses.length) {
    let distance = 0
    for (let i = pulses.length - 1; i >= 0; i--) {
      const pulse = pulses[i]
      const t = T.MathUtils.clamp((now - pulse.start) / pulse.duration, 0, 1)
      const portion = t * t * (3 - 2 * t)
      distance += (portion - pulse.last) * pulse.d
      pulse.last = portion
      if (t === 1) pulses.splice(i, 1)
    }
    if (trial && Math.abs(distance) > 0.157) {
      // One delayed frame must not carry the eye around an entire bend.
      const chunk = Math.sign(distance) * 0.157
      const rest = Math.sign(distance) * Math.min(0.48, Math.abs(distance - chunk))
      pulses.push({ d: rest, start: now, duration: 112, last: 0 })
      distance = chunk
    }
    if (distance) advance(distance)
    if (pulses.length) invalidate()
  }
  if (keys.size) {
    stride(Math.max(0, Math.min(65, now - lastFrame)) * 0.0026)
    lastFrame = now
    invalidate()
  }
  move = walk.tick(now, cam)
  if (move) invalidate()
  if (exploring && !move && walk.area(stop) !== stop) {
    stop = walk.area(stop)
    sceneCopy()
  }
  cam.fov = openingLens(now, fieldOfView(width, height))
  cam.updateProjectionMatrix()
  updateLayout.portrait?.(cam, now)
  const wave = water.material.uniforms.wave.value
  wave.z = (now - wet) * 0.001
  if (wave.z < 2.1) invalidate()
  for (const [i, h] of hangers.entries()) {
    const time = (now - h.start) / 1000
    h.pivot.rotation.z =
      time < 2 ? (0.076 / (i < 2 ? 1.9 : 6)) * Math.sin(time * 6.3) * Math.exp(-time * 1.85) : 0
    if (time < 2) invalidate()
  }
  const grade =
    'contrast(1.045) saturate(1.082)' +
    (!lightView.hdr && night.value
      ? ' brightness(' + (1 - 0.28 * night.value).toFixed(3) + ')'
      : '')
  if (canvas.style.filter !== grade) canvas.style.filter = grade
  water.frustumCulled = false
  cam.updateMatrixWorld()
  updateLayout(stop, cam, walk.start(), margin, span, height, night.value, twilight)
  fork?.update(
    move ||
      !!pulses.length ||
      !!grip?.moved ||
      Math.abs(cam.rotation.y) > 0.36 ||
      Math.abs(cam.rotation.x) > 0.38,
  )
  updateLayout.render(() =>
    lightView(scene, cam, margin, span, height, sun, bounceTime.value, night.value),
  )
  stoneFrame(width, height, margin)
  if (takeProof) {
    const capture = takeProof
    takeProof = null
    capture(canvas)
  }
  if (document.body.dataset.status) {
    document.body.removeAttribute('data-status')
    $('#opening').textContent = ''
    document.body.classList.add('garden-ready')
    document.body.dataset.quality = 'preview'
    performance.mark('garden-ready')
    refineGarden(
      () =>
        !move &&
        !grip &&
        !travel &&
        !pulses.length &&
        !keys.size &&
        !updateLayout.blending() &&
        performance.now() - interactionAt > 350,
      (shadows) => {
        if (shadows) renderer.shadowMap.needsUpdate = true
        invalidate()
      },
    )
    window.dispatchEvent(new Event('gardenready'))
    if ($('#conservatory').dataset.portrait && parent !== window)
      parent.postMessage('ready', location.origin)
  }
  markers.style.visibility = move || grip?.moved ? 'hidden' : 'visible'
  for (const b of markers.children) {
    const marker = b.anchor.clone().project(cam)
    // Don't offer a project through the west column as it crosses the lens.
    const eye = cam.position
    const dx = b.anchor.x - eye.x,
      dz = b.anchor.z - eye.z
    const u = T.MathUtils.clamp(
      ((-4.96 - eye.x) * dx + (7.8 - eye.z) * dz) / (dx * dx + dz * dz + 0.00001),
      0,
      1,
    )
    const obscured = Math.hypot(eye.x + dx * u + 4.96, eye.z + dz * u - 7.8) < 0.185
    const x = margin + (1 + marker.x) * span * 0.5,
      y = (1 - marker.y) * height * 0.5
    b.hidden =
      obscured || Math.abs(marker.z) > 1 || Math.abs(marker.x) > 0.96 || Math.abs(marker.y) > 0.94
    if (b.hidden) continue
    const radius = b.offsetWidth * 0.5
    b.style.left = T.MathUtils.clamp(x, margin + radius + 4, width - radius - 5) + 'px'
    b.style.top = T.MathUtils.clamp(y, 48, height - 50) + 'px'
  }
}
function resize() {
  width = stage.clientWidth
  height = stage.clientHeight
  cam.aspect = width / height
  const pixels = software ? 500000 : touch ? 800000 : 2120000
  renderer.setPixelRatio(
    Math.min(
      software ? 0.82 : 1.75,
      Math.max(1.4, devicePixelRatio),
      Math.sqrt(pixels / (width * height)),
    ),
  )
  renderer.setSize(width, height)
  invalidate()
}
all('[data-stop]').forEach(
  (b) => (b.onclick = () => (+b.dataset.stop === 0 ? $('.brand').click() : go(+b.dataset.stop))),
)
$('.brand').onclick = () => go(0)
function nudge(d) {
  if (keys.size || grip) return
  if (!d) return
  travel = 0
  walk.cancel()
  if (trial && pulses.length && (pulses[0].d * d < 0 || pulses[0].duration > 1000))
    pulses.length = 0
  if (reduce.matches) advance(d)
  else
    pulses.push({
      d,
      start: performance.now(),
      duration: trial ? 188 : Math.abs(d) > 0.72 ? 245 : 86,
      last: 0,
    })
  invalidate()
}
$('#prev').onclick = () => nudge(-0.75)
$('#next').onclick = () => nudge(0.75)
$('#enter').onclick = (e) => {
  if (!document.body.dataset.status) {
    e.preventDefault()
    go(1)
  }
}
$('#showSources').onclick = () => {
  halt()
  $('.tools details').open = false
  $('#credits').showModal()
}
$('#credits').onclose = () => $('summary').focus()
$('.back').onclick = () => $('.brand').click()
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('details')) $('.tools details').open = false
})
$('#detail').onclick = () => {
  halt()
  detail = true
  sceneCopy()
}
$('#back').onclick = () => {
  detail = false
  sceneCopy()
}
window.onkeydown = (e) => {
  if (
    $('#guide')?.open ||
    $('#category-menu')?.open ||
    $('#haven-page')?.open ||
    $('#credits').open ||
    document.body.dataset.status
  )
    return
  if (e.key === 'Escape') {
    if ($('.tools details').open) {
      $('.tools details').open = false
      $('summary').focus()
      return
    }
    if (detail) $('#back').click()
    else $('.brand').click()
    return
  }
  if (
    (e.target.matches('input') && e.key.startsWith('Arrow')) ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey
  )
    return
  if (detail) {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      yaw += e.key === 'ArrowRight' ? 0.35 : -0.35
      invalidate()
    }
    return
  }
  if (!/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(e.code)) return
  e.preventDefault()
  if (e.repeat || keys.has(e.code)) return
  if (!keys.size) lastFrame = performance.now()
  pulses.length = 0
  keys.add(e.code)
  stride(0.062)
  invalidate()
}
window.onkeyup = (e) => keys.delete(e.code)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) halt()
  else invalidate()
})
window.addEventListener('blur', () => {
  halt()
  invalidate()
})
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return
  walk.cancel()
  move = false
  pulses.length = 0
  travel = 0
  canvas.setPointerCapture(e.pointerId)
  grip = {
    id: e.pointerId,
    origin: e.clientX,
    x: e.clientX,
    y: e.clientY,
    time: e.timeStamp,
    speed: 0,
    yaw,
    pitch,
  }
}
// Keep a normal tap on a sign native. Transferring capture on touch-down
// can send a second click through to a newly opened dialog on release.
let signTouch
document.addEventListener('pointerdown', (e) => {
  if (!mapsReady || !document.body.classList.contains('garden-ready')) return
  if (
    e.pointerType === 'touch' &&
    e.isPrimary &&
    e.target.closest('.view-category, #junction button')
  ) {
    signTouch = e
    return
  }
  const pin = e.target.closest('.pin')
  if (!pin || !e.isPrimary || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
    return
  e.preventDefault()
  canvas.onpointerdown(e)
  grip.pin = pin
})
document.addEventListener('pointermove', (e) => {
  if (signTouch?.pointerId !== e.pointerId) return
  if (Math.hypot(e.clientX - signTouch.clientX, e.clientY - signTouch.clientY) < 8) return
  canvas.onpointerdown(signTouch)
  signTouch = null
  canvas.onpointermove(e)
})
for (const name of ['pointercancel', 'pointerup']) {
  document.addEventListener(name, (e) => {
    if (signTouch?.pointerId === e.pointerId) signTouch = null
  })
}
canvas.addEventListener('pointerleave', () => updateLayout.hover?.(false))
canvas.onpointermove = (e) => {
  if (updateLayout.hover && e.pointerType === 'mouse' && !grip) {
    const ray = new T.Raycaster()
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.offsetX - margin)) / (width - margin) - 1,
        1 - (2 * e.offsetY) / height,
      ),
      cam,
    )
    updateLayout.hover(!grip && e.pointerType === 'mouse' && ray)
  }
  if (!grip || e.pointerId !== grip.id) return
  const dx = grip.x - e.clientX,
    dy = grip.y - e.clientY
  if (detail) {
    yaw = grip.yaw - dx * 0.014
    pitch = T.MathUtils.clamp(grip.pitch - dy * 0.01, -1.45, 1.45)
  } else {
    const finger = e.pointerType === 'touch'
    if (!grip.moved) {
      const span = Math.hypot(dx, dy)
      if (span < (finger ? 8 : 4)) return
      // Give ambiguous diagonal motion a little more room to settle.
      if (finger && span < 18 && Math.abs(Math.abs(dx) - Math.abs(dy)) < 4) return
      $('#hint').hidden = true
    }
    grip.moved = true
    grip.x = e.clientX
    grip.y = e.clientY
    if (e.pointerType === 'touch' || e.shiftKey) {
      grip.axis ??= Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      if (grip.axis === 'x' && !e.shiftKey) walk.look(dx * 0.004, 0)
      else {
        if (!grip.picked && fork) {
          fork.pick(grip.origin, margin)
          grip.picked = true
        }
        if (finger && grip.axis === 'y') {
          const dist = dy * T.MathUtils.clamp(11.5 / height, 0.012, 0.018)
          const dt = Math.max(8, e.timeStamp - grip.time)
          if (Math.sign(dist) !== Math.sign(grip.speed)) grip.speed = 0
          grip.speed = 0.55 * grip.speed + (0.45 * dist) / dt
          grip.time = e.timeStamp
          queueStride(dist)
        } else advance((grip.axis === 'x' ? dx : dy) * 0.016)
      }
    } else walk.look(dx * 0.004, -dy * 0.004)
  }
  invalidate()
}
canvas.onlostpointercapture = canvas.onpointercancel = (event) => {
  if (grip?.id !== event.pointerId) return
  travel = 0
  grip = null
  invalidate()
}
canvas.onpointerup = (e) => {
  if (!grip || e.pointerId !== grip.id) return
  if (
    grip.axis === 'y' &&
    !reduce.matches &&
    e.timeStamp - grip.time < 75 &&
    Math.abs(grip.speed) > 0.005
  ) {
    queueStride(T.MathUtils.clamp(grip.speed * 28, -0.32, 0.32))
  }
  const dragged = grip.moved,
    gripPin = grip.pin
  grip = null
  invalidate()
  if (detail || dragged) return
  if (e.offsetX < margin) return
  if (gripPin) {
    if (gripPin.isConnected) gripPin.click()
    return
  }
  const ray = new T.Raycaster()
  ray.setFromCamera(
    new T.Vector2(((e.offsetX - margin) / (width - margin)) * 2 - 1, 1 - (e.offsetY / height) * 2),
    cam,
  )
  if (updateLayout.openExhibit?.(ray)) return
  const hit = ray
    .intersectObjects(
      scene.children.filter((o) => o !== view),
      true,
    )
    .find((h) => h.object.visible && h.object.name !== 'Envelope/Glass')
  if (
    fork &&
    walk.start() &&
    hit &&
    hit.object.parent === model.root &&
    !hit.object.name.startsWith('Pendant ') &&
    hit.object !== water &&
    hit.point.y < 1.4 &&
    hit.point.z > -2
  ) {
    launch(hit.point.x > 0)
  } else if (hit?.object === water) {
    if (!reduce.matches) {
      const p = water.worldToLocal(hit.point.clone())
      water.material.uniforms.wave.value.set(p.x, p.y, 0)
      wet = performance.now()
    }
    // A ripple leaves the visitor where they are.
  }
  invalidate()
}
stage.addEventListener(
  'wheel',
  (e) => {
    if (
      e.ctrlKey ||
      detail ||
      e.target.closest('input,details,header,footer') ||
      e.clientX < margin
    )
      return
    e.preventDefault()
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    if (d > 0 && !pulses.length) fork?.pick(e.clientX, margin)
    nudge(T.MathUtils.clamp(d * (e.deltaMode ? 0.15 : 0.006), -0.72, 0.72))
  },
  { passive: false },
)
let interactionAt = 0
for (const type of ['pointerdown', 'wheel', 'keydown', 'input']) {
  window.addEventListener(
    type,
    () => {
      interactionAt = performance.now()
    },
    { capture: true, passive: true },
  )
}
await breathe()
const updateLayout = install(scene, renderer, invalidate, () => go(3, 4))

window.onresize = resize
resize()
sceneCopy()
lighting(performance.now())
await updateLayout.mounted
// Link the next exhibit shaders after the first frame, before the first
// dissolve. Use the existing lighting rig and upload its maps in idle slots.
if (!reduce.matches && !$('#conservatory').dataset.portrait) {
  const next = updateLayout.nextModels()
  const maps = new Set()
  for (const mesh of next.children) {
    for (const value of Object.values(mesh.material)) if (value?.isTexture) maps.add(value)
  }
  queueDetail(async () => () => {
    lightView.warm(next, cam, scene).catch(() => {}) // regular render can still compile
  }, 2)
  for (const map of maps) queueDetail(async () => () => renderer.initTexture(map), 2)
}
await buildStep('Lighting the garden…')
await sceneLoaded()

const clean = $('#clean')
function toggleView() {
  const hidden = document.body.classList.toggle('clean')
  clean.setAttribute('aria-pressed', hidden)
  const label = hidden ? 'Show controls' : 'Hide controls'
  clean.setAttribute('aria-label', label)
  clean.title = label + ' (H)'
  invalidate()
}
clean.onclick = toggleView
window.addEventListener(
  'keydown',
  (e) => {
    if (
      $('#guide')?.open ||
      $('#category-menu')?.open ||
      $('#haven-page')?.open ||
      $('#credits').open ||
      document.body.dataset.status
    )
      return
    if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'h') toggleView()
    if (e.key === 'Escape' && document.body.classList.contains('clean')) {
      toggleView()
      e.stopImmediatePropagation()
    }
  },
  true,
)
