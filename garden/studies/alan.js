import { observations } from '../data.js'
const series = await observations('effects')
series.atlas = '/garden/media/radiance.png'
import * as T from 'three'
const $ = (q) => document.querySelector(q),
  reduced = matchMedia('(prefers-reduced-motion:reduce)')
const orb = $('.orb'),
  canvas = $('.orb canvas'),
  range = $('.orb input')
const fixed = document.documentElement.classList.contains('noGL')
if (fixed) {
  const layer = new Image(),
    base = new Image()
  layer.src = '/garden/media/portraits/Earth2015.jpg'
  base.src = '/garden/media/portraits/Earth2025.jpg'
  layer.alt = '2015 night lights'
  base.alt = '2025 night lights'
  for (const img of [layer, base])
    img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'
  canvas.replaceWith(base, layer)
  document.querySelector('#earth .orb').previousElementSibling.textContent =
    'Slide the divider to compare lights in the same view ten years apart.'
  range.oninput = () => {
    layer.style.clipPath = 'inset(0 ' + (100 - range.value) + '% 0 0)'
    orb.style.setProperty('--cut', range.value + '%')
    document
      .querySelectorAll('[data-year]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.year === range.value))
  }
  document.querySelectorAll('[data-year]').forEach(
    (b) =>
      (b.onclick = () => {
        range.value = b.dataset.year
        range.oninput()
      }),
  )
  range.oninput()
  const spectrum = new Image()
  spectrum.src = '/garden/media/portraits/Skies.jpg'
  spectrum.alt = 'Measured spectra in Philadelphia at left and Cherry Springs at right.'
  $('#compare iframe').replaceWith(spectrum)
  $('#compare .row p').textContent =
    'Philadelphia is on the left and Cherry Springs on the right. Look for the amber peak in Philadelphia.'
  $('#cloud').nextElementSibling.hidden = true
  $('#cloud').hidden = true
  $('#cloud').style.display = 'none'
} else {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(39, 1, 0.1, 20)
  cam.position.z = 3.24
  const tex = new T.TextureLoader().load(series.atlas, draw)
  tex.anisotropy = 4
  const m = new T.ShaderMaterial({
    uniforms: { tiles: { value: tex }, cut: { value: 0.5 }, width: { value: 1 } },
    vertexShader: `varying vec2 st;varying float face;
 void main(){st=uv;vec4 p=modelViewMatrix*vec4(position,1.);face=max(0.,dot(normalMatrix*normal,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 st;varying float face;uniform sampler2D tiles;uniform float cut,width;
 void main(){
 vec2 q=vec2(st.x,(st.y*180.-25.)/140.);
 vec3 d=texture2D(tiles,q).rgb;
 bool early=gl_FragCoord.x<cut*width;
 int flags=int(texture2D(tiles,q,-10.).b*255.+.5);
 float v=early?d.r:d.g;
 if(q.y<0.||q.y>1.||(flags & (early?1:2))!=0)v=0.;
 vec3 night=vec3(.026,.054,.099)+vec3(.11,.24,.4)*pow(1.-face,2.)+vec3(.36,.58,.85)*pow(1.-face,13.);
 gl_FragColor=vec4(night+mix(vec3(1.,.54,.18),vec3(1.,.93,.78),v)*pow(v,.76)*1.35,1.);}`,
  })
  const globe = new T.Mesh(new T.SphereGeometry(1, 128, 96), m)
  scene.add(globe)
  globe.rotation.set(0.57, -1.91, 0)
  function draw() {
    renderer.render(scene, cam)
  }
  new ResizeObserver(() =>
    requestAnimationFrame(() => {
      const w = orb.clientWidth,
        h = orb.clientHeight
      renderer.setSize(w, h, false)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      m.uniforms.width.value = canvas.width
      draw()
    }),
  ).observe(orb)
  range.oninput = () => {
    m.uniforms.cut.value = +range.value / 100
    orb.style.setProperty('--cut', range.value + '%')
    document
      .querySelectorAll('[data-year]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.year === range.value))
    draw()
  }
  document.querySelectorAll('[data-year]').forEach(
    (b) =>
      (b.onclick = () => {
        range.value = b.dataset.year
        range.oninput()
      }),
  )
  range.oninput()
  let hold
  canvas.onpointerdown = (e) => {
    hold = [e.clientX, e.clientY, globe.rotation.y, globe.rotation.x]
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    globe.rotation.y = hold[2] + (e.clientX - hold[0]) * 0.008
    globe.rotation.x = T.MathUtils.clamp(hold[3] + (e.clientY - hold[1]) * 0.008, -1.25, 1.25)
    draw()
  }
  canvas.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      globe.rotation.y += e.key === 'ArrowRight' ? 0.18 : -0.18
      draw()
    }
  }
}
const { species, wavelength_nm: wl } = series.curves
const colors = [
  '#f9b962',
  '#6bdac2',
  '#8fb3ff',
  '#ed8772',
  '#bc9aff',
  '#d6e584',
  '#ffb8dd',
  '#7ac6ec',
  '#d2ac84',
]
const syncCloud = () =>
  !fixed && $('#cloud').contentWindow.postMessage({ species: chosen }, location.origin)
$('#cloud').addEventListener('load', syncCloud)
function show(i) {
  syncCloud()
  const s = species[i],
    peaks = []
  const width = Math.max(330, $('#curve').clientWidth),
    height = Math.min(340, width * 0.54)
  const x = (j) => 22 + (j / (wl.length - 1)) * (width - 44),
    y = (v) => height - 35 - v * (height - 65)
  let svg =
    '<svg viewBox="0 0 ' +
    width +
    ' ' +
    height +
    '" role="img" aria-label="Relative sensitivity by wavelength in nanometers">'
  for (let j = 0; j <= 280; j += width < 500 ? 56 : 28)
    svg +=
      '<path stroke="#ffffff24" d="M' +
      x(j) +
      ' 16 V' +
      y(0) +
      '"/><text fill="#ced6de" x="' +
      x(j) +
      '" y="' +
      (height - 10) +
      '" font-size="12" text-anchor="middle">' +
      wl[j] +
      '</text>'
  s.receptors.forEach((r, k) => {
    const peak = Math.max(...r.response),
      nm = wl[r.response.indexOf(peak)]
    peaks.push(nm)
    const c = colors[k]
    const path = r.response.map((v, j) => (j ? 'L' : 'M') + x(j) + ' ' + y(v / peak)).join('')
    svg +=
      '<path d="' +
      path +
      '" fill="none" stroke="' +
      c +
      '" stroke-width="2.3"/><path d="' +
      path +
      ' V' +
      y(0) +
      ' H22 Z" fill="' +
      c +
      '" opacity=".1"/>'
  })
  $('#curve').innerHTML = svg + '</svg>'
  $('#peaks').textContent =
    s.scientific_name + '　 /　 Peak response · ' + peaks.sort((a, b) => a - b).join(', ') + ' nm'
  document.querySelectorAll('.choices button').forEach((b, j) => b.setAttribute('aria-pressed', j === i))
}
let chosen = 3
species.forEach((s, i) => {
  const b = document.createElement('button')
  b.textContent = s.name
  b.onclick = () => show((chosen = i))
  $('.choices').append(b)
})
// The plot changes its own height when rendered. Only a width change
// requires new axis labels. Write the SVG in the next animation frame.
let plotWidth = 0
new ResizeObserver(([{ contentRect }]) => {
  if (plotWidth === contentRect.width) return
  plotWidth = contentRect.width
  requestAnimationFrame(() => show(chosen))
}).observe($('#curve'))
const graph = $('#results canvas'),
  ctx = graph.getContext('2d'),
  category = $('#modes select')
const names = [...new Set(series.effects.map((e) => e[0]))]
let points = [],
  groups = [],
  selected = '',
  mix = 0,
  pie = 0,
  raf,
  w,
  h
const log = (v) => Math.log1p(Math.min(v, 10)) / Math.log(11)
function layout() {
  w = graph.clientWidth
  h = graph.clientHeight
  graph.width = w * 2
  graph.height = h * 2
  ctx.setTransform(2, 0, 0, 2, 0, 0)
  const records = series.effects.filter((e) => !category.value || e[1] === category.value)
  groups = names
    .map((name, i) => ({ name, color: colors[i], items: records.filter((e) => e[0] === name) }))
    .filter((g) => g.items.length)
  points = []
  $('#counts').replaceChildren()
  const r = Math.min(w, h) * 0.47
  let start = -Math.PI / 2
  groups.forEach((g, i) => {
    const n = g.items.length,
      angle = (n / records.length) * Math.PI * 2
    g.start = start
    g.end = start + angle
    start = g.end
    const b = document.createElement('button')
    b.style.setProperty('--c', g.color)
    b.textContent = g.name
    const count = document.createElement('b')
    count.textContent = n + ' · ' + ((100 * n) / records.length).toFixed(1) + '%'
    b.append(count)
    b.onclick = () => {
      selected = selected === g.name ? '' : g.name
      describe()
      paint()
    }
    g.button = b
    $('#counts').append(b)
    g.items.forEach((e, j) => {
      const a = g.start + angle * ((j * 0.61803398875) % 1),
        d = r * Math.sqrt((j + 0.5) / n)
      points.push({
        e,
        g,
        x: 14 + log(e[2]) * (w - 32),
        y: 10 + ((i + 0.1 + 0.8 * ((j * 0.41421356) % 1)) * (h - 46)) / groups.length,
        X: w / 2 + d * Math.cos(a),
        Y: h / 2 + d * Math.sin(a),
        r: Math.max(1, r / 57) * Math.sqrt(0.025 + log(e[2])),
      })
    })
  })
  describe()
  paint()
}
function describe() {
  const g = groups.find((g) => g.name === selected)
  $('#record').textContent =
    (g ? g.name + ' · ' + g.items.length : points.length.toLocaleString('en-US')) +
    ' effects across ' +
    new Set((g ? g.items : points.map((p) => p.e)).map((e) => e[5])).size +
    ' studies'
}
function paint() {
  ctx.clearRect(0, 0, w, h)
  const r = Math.min(w, h) * 0.47
  groups.forEach((g, i) => {
    g.button.setAttribute('aria-pressed', g.name === selected)
    ctx.globalAlpha = mix * 0.21
    ctx.fillStyle = g.color
    ctx.beginPath()
    ctx.moveTo(w / 2, h / 2)
    ctx.arc(w / 2, h / 2, r, g.start, g.end)
    ctx.fill()
    ctx.globalAlpha = (1 - mix) * 0.17
    ctx.fillRect(12, 10 + ((i + 1) * (h - 46)) / groups.length, w - 26, 1)
  })
  ctx.globalAlpha = 1 - mix
  ctx.fillStyle = '#eadfcf'
  ctx.font = '12px DM'
  ctx.textAlign = 'center'
  for (const n of [0, 0.5, 1, 2, 5, 10])
    ctx.fillText(n === 10 ? '10+' : n, 14 + log(n) * (w - 32), h - 12)
  for (const p of points) {
    p.px = p.x + (p.X - p.x) * mix
    p.py = p.y + (p.Y - p.y) * mix
    ctx.globalAlpha = selected && selected !== p.g.name ? 0.09 : 0.84
    ctx.fillStyle = p.g.color
    ctx.beginPath()
    ctx.arc(p.px, p.py, p.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}
graph.onclick = (e) => {
  let near,
    dist = 15
  for (const p of points) {
    if (selected && selected !== p.g.name) continue
    const d = Math.hypot(p.px - e.offsetX, p.py - e.offsetY)
    if (d < dist) {
      dist = d
      near = p.e
    }
  }
  if (near)
    $('#record').textContent =
      near[3] + ' · ' + near[4] + ' · |g| ' + near[2].toFixed(2) + ' · Study ' + near[5]
  else describe()
}
const modes = document.querySelectorAll('#modes button')
modes.forEach(
  (b, i) =>
    (b.onclick = () => {
      modes.forEach((btn, j) => btn.setAttribute('aria-pressed', i === j))
      cancelAnimationFrame(raf)
      const start = performance.now(),
        origin = mix
      pie = i
      function step(t) {
        const u = reduced.matches ? 1 : T.MathUtils.smootherstep(t - start, 0, 920)
        mix = origin + (pie - origin) * u
        paint()
        if (u < 1) raf = requestAnimationFrame(step)
      }
      step(start)
    }),
)
category.onchange = () => {
  selected = ''
  layout()
}
new ResizeObserver(() => requestAnimationFrame(layout)).observe(graph)
