import seam from './seam.json'
import * as T from 'three'
import { clamp, mix, smooth, node, color, seed, texture } from './forms.js'

// The shell shader needs the nearest sampled point along the seam for each
// vertex. A balanced spatial index keeps the exact distance at both LODs.
function indexSeam(points, axis = 0) {
  if (!points.length) return
  points.sort((a, b) => a[axis] - b[axis])
  const middle = points.length >> 1,
    next = (axis + 1) % 3
  return {
    axis,
    point: points[middle],
    left: indexSeam(points.slice(0, middle), next),
    right: indexSeam(points.slice(middle + 1), next),
  }
}
const seamIndex = indexSeam([...seam])
function nearest(node, p, best = 0.1) {
  if (!node) return best
  const a = node.point
  const d = (p.x - a[0]) ** 2 + (p.y - a[1]) ** 2 + (p.z - a[2]) ** 2
  const delta = p.getComponent(node.axis) - a[node.axis]
  best = nearest(delta < 0 ? node.left : node.right, p, Math.min(d, best))
  return delta * delta < best ? nearest(delta < 0 ? node.right : node.left, p, best) : best
}

// Continuous grain across both pieces of the walnut charging dock.
let grainMap
function walnut() {
  const random = seed(512)
  const map = (grainMap ??= texture(1024, 512, (ctx, w, h) => {
    const pixels = ctx.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = y + 10 * Math.sin(x * 0.007 + y * 0.021) + 3 * Math.sin(0.017 * x + 0.07 * y)
        const ring = v * 0.49 + 0.9 * Math.sin(v * 0.19) + 0.32 * Math.sin(v * 1.61)
        const grain =
          1 +
          0.07 * Math.sin(v * 0.09) +
          0.047 * Math.sin(ring) -
          0.13 * Math.pow(0.5 + 0.5 * Math.cos(ring), 8) +
          0.09 * (random() - 0.5)
        pixels.data.set([144 * grain, 79 * grain, 46 * grain, 255], 4 * (y * w + x))
      }
    ctx.putImageData(pixels, 0, 0)
  }))
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, roughness: 0.78, bumpMap: map, bumpScale: 0.00008 })
}

// Positions in millimetres stay fixed to each piece during disassembly.
function surface(mat, wood) {
  const seated = { value: 1 }
  mat.customProgramCacheKey = () => (wood ? 'dock' : 'diffuser')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.seated = seated
    shader.vertexShader =
      'attribute vec4 localPoint; varying vec4 pointMM;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\npointMM = localPoint;',
      )
    shader.fragmentShader =
      'varying vec4 pointMM; uniform float seated;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 p=pointMM.xyz;
      float speckle=fract(sin(dot(floor(p*3.0),vec3(13.31,37.71,91.7)))*4321.)-.5;
      ${
        wood
          ? `
        float contact=length(p.xz/vec2(37.,56.));
        float occlusion=exp(-contact*contact*1.35);
        outgoingLight*=1.-.94*occlusion*seated;
        float grain=p.x*.78+p.y*1.27+.065*p.z+2.8*sin(p.z*.044+p.x*.09);
        outgoingLight*=1.+.044*sin(grain*2.)+.05*sin(grain*4.8)+.105*speckle;
        outgoingLight+=smoothstep(92.,115.,p.y)*vec3(.49,.147,.015)*exp(-length((p.xz-vec2(15.,54.))/vec2(22.,12.)))*seated;
      `
          : `
        float d=pointMM.w;
        float edge=exp(-d*.134);
        outgoingLight*=.84+.072*speckle;
        outgoingLight+=totalEmissiveRadiance*(2.35*edge+.58*exp(-d*.038));
      `
      }
      #include <opaque_fragment>
    `,
      )
  }
  return seated
}

function finish(model) {
  model.updateMatrixWorld(true)
  const wood = walnut(),
    porcelain = color(0xbcb3ae, 0.46, 0),
    maple = color(0xcea985, 0.61, 0)
  const grille = color(0xc1af98, 0.54, 0)
  const surfaces = {
    nest_base: wood,
    nest_lid: wood,
    shell_head: porcelain,
    shell_body: maple,
    shell_wing: grille,
    co_sticker: color(0x77716b, 0.27, 0.55),
  }
  const wires = {
    red: 0xaf3626,
    blue: 0x204570,
    green: 0x165047,
    black: 0x191714,
    yellow: 0xbc8135,
    white: 0xc6bfaa,
  }
  const seated = surface(wood, true)
  for (const mat of [maple, porcelain, grille]) surface(mat, false)
  const electronics = color(0x283c38, 0.52, 0.2)
  model.traverse((o) => {
    if (!o.isMesh) return
    let part = o
    while (part && !surfaces[part.name] && !part.name.startsWith('wire_')) part = part.parent
    if (!part) {
      const c = o.material.color
      if (c && (c.g > c.r * 1.5 || c.b > c.g * 1.5)) o.material = electronics
      return
    }
    const mat = surfaces[part.name]
    if (!mat) {
      o.material = color(wires[part.name.split('_')[1]] ?? 0x242321)
      return
    }
    o.material = mat
    const pos = o.geometry.attributes.position,
      p = new T.Vector3()
    const uv = mat === wood ? new Float32Array(pos.count * 2) : null,
      shades = new Float32Array(pos.count * 3),
      coords = new Float32Array(pos.count * 4)
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)
      const x = p.x - 3.829,
        z = p.z - 0.046
      const dist = mat === wood ? 0.1 : nearest(seamIndex, p)
      coords[i * 4] = x * 1000
      coords[i * 4 + 1] = p.y * 1000
      coords[i * 4 + 2] = z * 1000
      coords[i * 4 + 3] = Math.sqrt(dist) * 1000
      if (uv) {
        uv[i * 2] = z * 4.1 + x * 1.6
        uv[i * 2 + 1] = p.y * 7 + x * 6 - z * 1.5
      }
      const ao =
        mat === wood
          ? 1 - 0.74 * Math.exp(-((x / 0.052) ** 2 + (z / 0.079) ** 2))
          : 0.56 + 0.44 * smooth((p.y - 0.115) / 0.061)
      shades.fill(ao, i * 3, i * 3 + 3)
    }
    o.geometry.setAttribute('localPoint', new T.BufferAttribute(coords, 4))
    if (mat === wood) o.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
    o.geometry.setAttribute('color', new T.BufferAttribute(shades, 3))
    mat.vertexColors = true
  })
  return { seated, porcelain, maple, grille }
}

export function haven({ shellObj, bird, frameChanged }) {
  const model = shellObj.children[0]
  const { seated, porcelain, maple, grille } = finish(model)
  const dock = node(bird)
  const core = new T.MeshBasicMaterial({ color: 0xffdb9e })
  // Recess the diffuser behind the sloping breast grille (CAD sections, mm).
  const diffuser = new T.PlaneGeometry(1, 1, 12, 10)
  const profile = [108, 107.5, 107, 106.5, 106, 105, 103, 101, 98, 94, 90]
  const vertices = diffuser.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const row = Math.floor(i / 13)
    const x = vertices.getX(i) * [15, 18, 22, 26, 30, 33, 34, 34, 31, 27, 20][row]
    vertices.setXYZ(i, 3.829 + x * 0.001, 0.188 - row * 0.005, (profile[row] - x * x * 0.012) * 0.001)
  }
  const bulb = new T.Mesh(diffuser, core)
  model.add(bulb)
  const pieces = {}
  for (const id of ['base', 'lid', 'body', 'wing', 'elec', 'head']) {
    const group = model.getObjectByName('group_' + id)
    const wrapper = node(id === 'base' || id === 'lid' ? dock : model)
    wrapper.attach(group)
    pieces[id] = wrapper
  }
  const swatches = [0xffcc82, 0xff8418, 0xff2611].map((c) => new T.Color(c))
  const col = swatches[0].clone()
  const shellColor = porcelain.color.clone()
  const tint = new T.Color(0xc25337)
  let intensity = 0.39
  const spill = new T.PointLight(0xffb455, 0, 0.66, 1.6)
  bird.add(spill)
  let q = 0,
    demo = 0,
    op = 0,
    opened = false,
    rot = 0,
    goal = 0,
    start = 0,
    lastRot = 0,
    user = 0
  function reset() {
    opened = false
    op = 0
    q = 0
    rot = goal = start = 0
    demo = performance.now()
    user = 0
    lastRot = 0
  }
  function act(action, value) {
    if (action === 'start') start = goal
    if (action === 'drag') {
      goal = clamp(start + value.dx * 4.5, -2.36, 3.26)
      lastRot = performance.now()
    }
    if (action === 'tap' || action === 'inside') {
      opened = !opened
      goal = 0
      frameChanged('inside', opened)
      if (opened) {
        q = 0
        demo = 0
        frameChanged('air', 0)
      }
    }
    if (action === 'air') {
      demo = 0
      q = value
      user = performance.now()
      if (opened) {
        opened = false
        frameChanged('inside', false)
      }
    }
  }
  function step({ t, dt, motion, x, room, hover }) {
    const now = performance.now()
    if (!room) {
      q = op = 0
      opened = false
      goal = rot = 0
      demo = user = 0
    }
    if (now - lastRot > 4600) goal = 0
    if (!motion) demo = 0
    if (demo) {
      const a = (now - demo) / 1000
      const next = a < 1 ? 0 : a < 2.6 ? 0.5 : a < 4.2 ? 1 : 0
      if (next !== q) {
        q = next
        frameChanged('air', q)
      }
      if (a >= 4.2) demo = 0
    }
    if (user && now - user > 11500 && q !== 0) {
      q = 0
      user = 0
      frameChanged('air', 0)
    }
    const k = motion ? 1 - Math.exp(-dt * 7.1) : 1
    op = mix(op, opened ? 1 : 0, k)
    rot = mix(rot, goal, motion ? 1 - Math.exp(-dt * 14) : 1)
    const amount = smooth(op)
    seated.value = 1 - amount
    bulb.visible = amount < 0.08
    const state = q < 0.34 ? 0 : q < 0.72 ? 1 : 2
    const fade = motion && room ? 1 - Math.exp(-dt * 8) : 1
    col.lerp(swatches[state], fade)
    porcelain.color.lerp(state === 2 ? tint : shellColor, fade)
    pieces.elec.visible = amount > 0.001
    core.color.copy(col).multiplyScalar(1.95)
    const target =
      state === 2
        ? 1.35 + (motion ? 0.17 * Math.sin(t * 5) : 0)
        : state === 1
          ? 0.94
          : 0.39 + 0.085 * hover
    intensity = mix(intensity, target, fade)
    const power = (1 - amount) * intensity
    porcelain.emissive.copy(col).multiplyScalar(power)
    maple.emissive.copy(col).multiplyScalar(power * 0.34)
    grille.emissive.copy(col).multiplyScalar(power * 0.44)
    spill.color.copy(col)
    spill.intensity = power * 0.044
    const scale = 4.02 / (1 + 0.924 * amount)
    if (room === 1) shellObj.rotation.y = mix(-0.89, -1.14, amount) + rot + 0.095 * x
    dock.rotation.y = shellObj.rotation.y
    for (const obj of [model, dock]) {
      obj.scale.setScalar(scale)
      const offset = new T.Vector3(-3.829, -0.061, -0.027)
      if (obj === dock) offset.applyQuaternion(dock.quaternion)
      obj.position.copy(offset).multiplyScalar(scale)
    }
    spill.position.set(0, 0.092, 0.102).applyQuaternion(dock.quaternion).multiplyScalar(scale)
    pieces.head.position.y = 0.251 * amount
    pieces.elec.position.y = 0.181 * amount
    pieces.body.position.y = 0.101 * amount
    pieces.wing.position.set(0, 0.12 * amount, 0.087 * amount)
    pieces.lid.position.y = 0.05 * amount
  }
  return { step, act, reset }
}
