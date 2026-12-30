import { applyTexture } from '../resources.js'
import * as T from 'three'
import { nightSurface } from '../product/alan.js'
import { group, box } from './pieces.mjs'
const pi = Math.PI
const finish = (color, metalness = 0.04, roughness = 0.42) =>
  new T.MeshStandardMaterial({ color, metalness, roughness })
const brass = finish(0xd59b52, 0.67, 0.28),
  antique = finish(0x74502e, 0.52),
  jade = finish(0x103933, 0.25)
const milk = new T.MeshStandardMaterial({ color: 0xffdfae, emissive: 0xffae40, emissiveIntensity: 3.7 })
const ivory = finish(0xe8d5b6, 0.01, 0.64)
function add(g, geo, m, x, y, z) {
  const o = new T.Mesh(geo, m)
  o.position.set(x, y, z)
  o.castShadow = m !== milk
  o.receiveShadow = true
  g.add(o)
  return o
}
function lathe(g, m, y, r, h, lower = r, x = 0, z = 0) {
  return add(g, new T.CylinderGeometry(r, lower, h, 96), m, x, y, z)
}
function ring(g, m, y, z, r, t) {
  return add(g, new T.TorusGeometry(r, t, 10, 144), m, 0, y, z)
}
function point(g, c, i, d, x, y, z) {
  const l = new T.PointLight(c, i, d, 1.45)
  l.position.set(x, y, z)
  g.add(l)
}
function glow(g, x, y, z, size, opacity) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 128
  const c = cv.getContext('2d'),
    r = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [p, v] of [
    [0, 1],
    [0.14, 0.69],
    [0.42, 0.22],
    [1, 0],
  ])
    r.addColorStop(p, 'rgba(255,178,81,' + v + ')')
  c.fillStyle = r
  c.fillRect(0, 0, 128, 128)
  const o = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(cv),
      blending: T.AdditiveBlending,
      opacity,
      depthWrite: false,
    }),
  )
  o.scale.setScalar(size)
  o.position.set(x, y, z)
  g.add(o)
}
export function halo(g) {
  // Fluted travertine drum suspended beneath the brass gallery light.
  for (const s of [-1, 1]) {
    lathe(g, antique, 1.245, 0.009, 2.61, 0.009, s * 0.542, -0.08)
    lathe(g, brass, 0.06, 0.022, 0.12, 0.022, s * 0.542, -0.08)
    box(g, 0x805537, s * 0.542, 2.52, -0.27, 0.068, 0.08, 0.55)
  }
  box(g, 0x77472b, 0, 2.52, -0.45, 1.4, 0.1, 0.16)
  ring(g, brass, 0.545, -0.17, 0.69, 0.024)
  ring(g, milk, 0.545, -0.16, 0.661, 0.009)
  ring(g, antique, 0.545, -0.17, 0.716, 0.006)
  for (let j = 0; j < 28; j++) {
    const a = 0.2 + j * 0.101
    glow(g, 0.665 * Math.cos(a), 0.545 + 0.665 * Math.sin(a), -0.14, 0.22, 0.24)
  }
  lathe(g, brass, 1.269, 0.09, 0.072, 0.122, 0, -0.17)
  lathe(g, milk, 1.227, 0.096, 0.014, 0.096, 0, -0.17)
  lathe(g, jade, -0.153, 0.595, 0.048, 0.535)
  lathe(g, brass, -0.123, 0.61, 0.023)
  lathe(g, ivory, -0.069, 0.623, 0.095, 0.59)
  for (let j = 0; j < 84; j++) {
    const a = (j * pi) / 42
    lathe(g, ivory, -0.072, 0.019, 0.082, 0.012, 0.606 * Math.cos(a), 0.606 * Math.sin(a))
  }
  lathe(g, milk, -0.018, 0.627, 0.013)
  lathe(g, brass, -0.005, 0.644, 0.012)
  lathe(g, ivory, 0.009, 0.635, 0.016)
  for (const r of [0.47, 0.56]) ring(g, brass, 0.018, 0, r, 0.003).rotation.x = pi / 2
  point(g, 0xffcf86, 0.81, 1.68, 0.1, 1.12, 0.24)
  point(g, 0xffa844, 0.47, 1.11, -0.41, 0.46, -0.19)
  glow(g, 0, 1.21, -0.14, 0.53, 0.6)
  return 0.665
}
export function illuminate(parent) {
  const signal = { value: new T.Vector2() }
  parent.userData.signal = signal.value
  const bird = parent.children[0],
    found = new Set()
  bird.traverse((o) => {
    if (!o.isMesh) return
    const m = o.material
    if (m.isMeshBasicMaterial) {
      m.color.setRGB(6.8, 2.44, 0.49)
      return
    }
    if (!m.vertexColors || found.has(m)) return
    found.add(m)
    const walnut = !!m.map,
      body = m.color.getHex() === 0xcea985,
      cap = m.color.getHex() === 0xbcb3ae
    if (walnut) {
      m.color.setHex(0xa79a91)
      m.roughness = 0.43
      m.bumpScale = 0.00016
    } else {
      m.emissive.setRGB(0.015, 0.006, 0.002)
      m.roughness = cap ? 0.4 : 0.55
    }
    // Local CAD coordinates keep pores and growth rings aligned across the seam.
    const before = m.onBeforeCompile
    m.customProgramCacheKey = () => 'haven-light-' + [walnut, body, cap].join('-')
    m.onBeforeCompile = (shader) => {
      before(shader)
      shader.uniforms.signal = signal
      shader.fragmentShader = 'uniform vec2 signal;\n' + shader.fragmentShader
      const grain = walnut
        ? `
    float line=p.y*.83+p.z*.114+1.46*sin(p.z*.061+p.y*.027)+.44*sin(p.z*.15+p.x*.07);
    float ray=.5+.5*sin(line*1.78+.27*sin(p.x*.3));
    float pores=pow(ray,7.)*exp(-.65*fwidth(line));
    float wave=p.y*2.9+.52*p.x+.049*p.z+sin(line*.25)*2.;
    outgoingLight*=vec3(.90,1.,1.)*(1.18-.26*pores+.115*sin(line*.46)+.074*speckle+.061*sin(wave)*exp(-.3*fwidth(wave)));
    outgoingLight+=vec3(.55,.143,.012)*exp(-length((p.yz-vec2(113.,60.))/vec2(9.,23.)));
   `
        : `
    float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.3);
    float frontLight=exp(-length((p.yz-vec2(166.,98.))/vec2(33.,32.)));
    float innerLight=exp(-length((p.yz-vec2(183.,49.))/vec2(27.,53.)));
    float edgeLight=exp(-pointMM.w*.31);
    ` +
          (body
            ? `
    float fiber=p.y*1.21+p.z*.17+.9*sin(p.z*.075)+.31*sin(p.y*.26+p.z*.19);
    outgoingLight*=vec3(.79,.78,.79)*(.986+.088*sin(fiber)+.071*sin(fiber*3.21)+.061*sin(.29*fiber)+.04*speckle);
    outgoingLight+=vec3(1.,.33,.041)*(.17+.68*innerLight+2.85*frontLight+.55*edgeLight);
    `
            : cap
              ? `
    outgoingLight*=.74;
    outgoingLight+=vec3(1.,.46,.10)*(.41+3.72*innerLight+1.08*frontLight+.72*rim+1.28*edgeLight);
    `
              : `
    float facet=p.y*.90+abs(p.x)*.68+.017*p.x*p.x;
    float slit=smoothstep(.45,.97,cos(facet))*(1.-smoothstep(172.,184.,p.y));
    float spine=exp(-.36*abs(p.x));
    float led=1.12+3.5*frontLight+frontLight*(1.76*slit+2.45*spine);
    outgoingLight=outgoingLight*.29+vec3(1.,.395,.072)*led+vec3(.18,.23,.12)*slit;
    `)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        grain +
          (walnut
            ? ''
            : `
    vec3 calm=vec3(.93,.861,.81);
    vec3 hot=vec3(2.45,.025,.006);
    float lightMask=${body ? 'frontLight*.32' : '1.'};
    float relief=clamp(outgoingLight.g*.38,.22,1.1);
    outgoingLight=mix(outgoingLight,calm*(.56+relief*.45),signal.x*lightMask);
    outgoingLight=mix(outgoingLight,hot*(.4+relief*.93)+vec3(.17,.03,.005)*rim,signal.y*lightMask);
   `) +
          '\n#include <opaque_fragment>',
      )
      if (cap || (!body && !walnut)) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <tonemapping_fragment>',
          `
     #include <tonemapping_fragment>
     gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.044+.062*relief,.012+.015*rim),.78*signal.y);
    `,
        )
      }
    }
    m.needsUpdate = true
  })
  point(parent, 0xff9738, 0.31, 0.71, -0.237, 0.43, 0.19)
  glow(parent, -0.282, 0.46, 0.278, 0.72, 0.67)
  // Soft shadow on the stone keeps the charger seated in backlight.
  const cv = document.createElement('canvas')
  cv.width = cv.height = 128
  const c = cv.getContext('2d'),
    r = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, '#221108ef')
  r.addColorStop(0.45, '#32170599')
  r.addColorStop(1, '#381c0800')
  c.fillStyle = r
  c.fillRect(0, 0, 128, 128)
  const shadow = add(
    parent,
    new T.PlaneGeometry(0.98, 0.55),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false }),
    0,
    0.0198,
    0,
  )
  shadow.rotation.set(-pi / 2, 0.0, -0.48)
  shadow.castShadow = false
}
export function orrery(g, scale = 0.72) {
  // A hanging table, with a clear air gap above the water and a mirrored underside.
  const ink = finish(0x0b2835, 0.48, 0.31)
  lathe(g, ink, -0.072, 0.701, 0.113, 0.49)
  lathe(g, brass, -0.113, 0.55, 0.012)
  lathe(g, ink, -0.129, 0.464, 0.014)
  ring(g, milk, -0.133, 0, 0.454, 0.004).rotation.x = pi / 2
  lathe(g, brass, -0.009, 0.718, 0.024)
  lathe(g, ink, 0.009, 0.685, 0.018)
  ring(g, milk, -0.026, 0, 0.707, 0.009).rotation.x = pi / 2
  for (let i = 0; i < 60; i++) {
    const a = (i * pi) / 30
    box(
      g,
      i % 5 ? brass : milk,
      0.57 * Math.sin(a),
      0.022,
      0.57 * Math.cos(a),
      0.01,
      0.005,
      i % 5 ? 0.035 : 0.082,
      0.002,
    ).rotation.y = a
  }
  for (const r of [0.46, 0.635, 0.655]) ring(g, brass, 0.02, 0, r, 0.003).rotation.x = pi / 2
  for (const s of [-1, 1]) {
    lathe(g, antique, 3.96 / scale, 0.009, 7.92 / scale + 0.05, 0.008, s * 0.656, -0.099)
    lathe(g, brass, 0.066, 0.022, 0.12, 0.022, s * 0.656, -0.099)
  }
  point(g, 0xffbd71, 0.45, 1.48, 0, 0.186, 0.44)
}
export function nightGlobe(g) {
  const texture = applyTexture(new T.Texture(), 'night.webp')
  document.body.dataset.earth = 'ready'
  texture.anisotropy = 8
  const m = nightSurface(texture)
  m.uniforms.brightness.value = 2.65
  m.fragmentShader = m.fragmentShader.replace(
    'gl_FragColor=vec4(shaded,1.);',
    `
    shaded+=vec3(1.,.49,.12)*(.88*bloom+.38*wide)*smoothstep(.016,.16,bloom);
    shaded+=vec3(.085,.23,.42)*pow(1.-facing,3.);
    gl_FragColor=vec4(shaded,1.);`,
  )
  const clock = group(g, 0, 0.877, 0)
  const globe = add(clock, new T.SphereGeometry(0.678, 128, 80), m, 0, 0, 0)
  globe.rotation.set(0.66, -1.25, -0.16, 'YXZ')
  const meridian = group(clock)
  meridian.rotation.set(0, -0.32, -0.409)
  ring(meridian, brass, 0, 0, 0.765, 0.012)
  ring(meridian, milk, 0, 0, 0.782, 0.0022)
  for (let j = 0; j < 96; j++) {
    const a = (pi * j) / 48
    box(
      meridian,
      brass,
      0.749 * Math.sin(a),
      0.749 * Math.cos(a),
      0,
      0.005,
      j % 4 ? 0.013 : 0.037,
      0.01,
      0.001,
    ).rotation.z = -a
  }
  for (const s of [-1, 1]) {
    lathe(meridian, brass, s * 0.723, 0.018, 0.088)
    lathe(meridian, milk, s * 0.755, 0.026, 0.012)
  }
  // The replaceable meridian seats into the common suspended dial.
  lathe(g, brass, 0.066, 0.034, 0.096, 0.064)
  lathe(g, milk, 0.055, 0.057, 0.014)
  lathe(g, brass, 1.674, 0.036, 0.054, 0.058)
  glow(g, 0, 0.086, 0.065, 0.36, 0.49)
  const orbit = ring(clock, brass, 0, 0, 0.895, 0.008)
  orbit.rotation.set(1.26, 0.32, 0.08)
  orbit.scale.x = 1.09
}
