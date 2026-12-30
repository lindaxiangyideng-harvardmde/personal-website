import * as T from 'three'
import { group } from './pieces.mjs'

// Exhibition-scale interpretations. Dimensions are local to the display case.
const ivory = 0xfff1d6,
  white = 0xfffaf1,
  charcoal = 0x333d42,
  grey = 0x899497,
  wood = 0xb46d3b,
  bronze = 0xca9653,
  moss = 0x6e8546,
  leaf = 0x9bac66,
  glass = 0x37576a,
  pool = 0x477f83,
  amber = 0xffcb76,
  clay = 0xb2492a
const pi = Math.PI,
  tau = 2 * pi
const shapes = [
  new T.BoxGeometry(),
  new T.SphereGeometry(0.5, 14, 10),
  new T.CylinderGeometry(0.5, 0.5, 1, 36),
]
const matte = new T.MeshStandardMaterial({ roughness: 0.6, side: T.DoubleSide })
const lit = new T.MeshStandardMaterial({ emissive: 0xffb75a, emissiveIntensity: 0.74 })
export function maquette(parent, i, j) {
  const base = group(parent, 0, 0.008, 0),
    batches = new Map(),
    temp = new T.Object3D()
  let seed = 52
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  function part(k, c, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) {
    const id = k + (c === amber ? 3 : 0)
    if (!batches.has(id)) batches.set(id, [])
    temp.position.set(x, y, z)
    temp.rotation.set(rx, ry, rz, 'YXZ')
    temp.scale.set(w, h, d)
    temp.updateMatrix()
    batches.get(id).push([temp.matrix.clone(), new T.Color(c)])
  }
  const block = (...a) => part(0, ...a),
    orb = (...a) => part(1, ...a),
    disk = (...a) => part(2, ...a)
  function surface(c, m, n, point) {
    const vs = [],
      idx = []
    for (let r = 0; r <= m; r++)
      for (let s = 0; s <= n; s++) {
        vs.push(...point(r / m, s / n))
        const k = r * (n + 1) + s
        if (s < n && r < m) idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2)
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vs, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    const material = matte.clone()
    material.color.setHex(c)
    const mesh = new T.Mesh(geo, material)
    mesh.castShadow = mesh.receiveShadow = true
    base.add(mesh)
  }
  function tree(x, y, z, h = 0.12) {
    disk(wood, x, y + h * 0.32, z, h * 0.046, 0.64 * h, 0.046 * h)
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4,
        d = rand() * h * 0.15,
        r = (0.18 + rand() * 0.21) * h
      orb(
        k % 3 ? moss : leaf,
        x + Math.sin(a) * d,
        y + h * (0.64 + 0.33 * rand()),
        z + Math.cos(a) * d,
        r,
        r * 1.18,
        r,
      )
    }
  }
  function site() {
    block(wood, 0, 0.011, 0, 1.21, 0.022, 0.635)
    block(ivory, 0, 0.03, 0, 1.224, 0.018, 0.648)
    for (let k = 0; k < 4; k++) block(bronze, -0.54 + 0.023 * k, 0.04, 0.275, 0.011, 0.003, 0.032)
  }
  function biochar() {
    // Turn the open corner toward the approach from the water court.
    base.rotation.y = 0.13
    // Cutaway L-shaped floor plates and the dark vertical processing spine.
    for (let k = 0; k < 12; k++) {
      const y = 0.05 + k * 0.067
      block(white, 0.29, y, -0.046, 0.224, 0.015, 0.475)
      block(glass, 0.3, y + 0.032, -0.04, 0.185, 0.052, 0.448)
      block(ivory, -0.127, y, -0.191, 0.608, 0.015, 0.18)
      if (k < 3 || k > 8 || k === 5) {
        block(white, -0.273, y, 0.081, 0.317, 0.015, 0.368)
        block(grey, -0.275, y + 0.022, 0.251, 0.31, 0.017, 0.008)
        if (k !== 5) block(glass, -0.272, y + 0.034, 0.097, 0.287, 0.05, 0.287)
      }
      if (k % 3 === 0) {
        block(wood, 0.006, y + 0.018, 0.059, 0.234, 0.015, 0.224)
        for (let m = 0; m < 4; m++) tree(-0.08 + m * 0.05, y + 0.025, 0.11, 0.04 + rand() * 0.04)
      }
      for (let t = 0; t < 7; t++) block(ivory, 0.402, y + 0.034, -0.255 + t * 0.067, 0.012, 0.056, 0.017)
    }
    for (let k = 0; k < 8; k++) {
      block(charcoal, 0.012 + k * 0.021, 0.448, 0.2, 0.011, 0.796, 0.018)
      block(ivory, -0.422 + k * 0.076, 0.448, -0.275, 0.011, 0.796, 0.015)
    }
    for (let x of [-0.421, -0.274, -0.126, 0.181, 0.257, 0.33, 0.404])
      for (let z of [-0.096, 0.186, 0.253])
        block(x > 0 ? white : grey, x, 0.439, x > 0 ? Math.min(z, 0.194) : z, 0.012, 0.8, 0.012)
    for (let y of [0.06, 0.32, 0.65, 0.85]) block(clay, 0.09, y, 0.217, 0.202, 0.008, 0.008)
    block(white, 0.293, 0.852, -0.047, 0.237, 0.026, 0.48)
    block(white, -0.215, 0.852, -0.185, 0.445, 0.026, 0.193)
    block(white, -0.272, 0.852, 0.08, 0.335, 0.026, 0.37)
    for (let k = 0; k < 4; k++) {
      const y = 0.146 + 0.166 * k
      block(wood, -0.046, y, 0.084, 0.175, 0.009, 0.038, 0, k % 2 ? 0.77 : -0.77)
      block(charcoal, -0.046, y + 0.034, 0.104, 0.175, 0.004, 0.003, 0, k % 2 ? 0.77 : -0.77)
    }
    for (let k = 0; k < 3; k++) disk(grey, 0.052 + k * 0.043, 0.826, -0.12, 0.038, 0.056, 0.038)
    for (const x of [-0.51, 0.505]) for (let z of [-0.18, 0.18]) tree(x, 0.04, z, 0.112)
  }
  function living() {
    for (let k = 0; k < 5; k++) block(grayStone(k), 0, 0.051 + 0.128 * k, -0.056, 1.02, 0.026, 0.38)
    for (let x = -0.48; x < 0.51; x += 0.12) block(charcoal, x, 0.3, -0.16, 0.02, 0.522, 0.02)
    block(glass, 0, 0.303, -0.227, 1, 0.51, 0.044)
    for (let k = 0; k < 5; k++) {
      const x = -0.475 + 0.235 * k
      surface(white, 40, 36, (u, v) => {
        const a = v * tau + 0.8 * Math.sin(u * pi),
          w = 0.032 + 0.102 * u ** 4 + 0.032 * (1 - u) ** 6
        return [
          x + 0.042 * Math.sin(u * 6 + k * 2) + w * Math.cos(a),
          0.04 + 0.55 * u,
          0.175 + (0.047 + 0.07 * u ** 3) * Math.sin(a),
        ]
      })
    }
    block(white, 0, 0.586, 0.15, 1.084, 0.034, 0.258)
    for (let k = 0; k < 9; k++) tree(-0.49 + k * 0.122, 0.54, -0.11, 0.07 + 0.05 * rand())
  }
  function grayStone(k) {
    return k % 2 ? grey : ivory
  }
  function proxy() {
    block(pool, 0, 0.051, 0, 1.16, 0.02, 0.586)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++)
        block(
          k === 3 ? leaf : grey,
          s * (0.452 + k * 0.022),
          0.073 + 0.026 * k,
          0,
          0.25 - 0.043 * k,
          0.025,
          0.57,
        )
      for (let k = 0; k < 7; k++) tree(0.5 * s, 0.17, -0.24 + k * 0.079, 0.1 + rand() * 0.093)
    }
    for (let k = 0; k < 4; k++) {
      const h = 0.13 + k * 0.118
      block(k === 2 ? charcoal : white, 0, h, 0, 0.443, 0.024, 0.36)
      for (const x of [-0.195, 0.195])
        for (const z of [-0.15, 0.15]) block(bronze, x, h - 0.05, z, 0.009, 0.119, 0.009)
      for (let m = 0; m < 6; m++)
        block(k === 3 ? moss : pool, -0.155 + m * 0.061, h + 0.02, 0, 0.045, 0.022, 0.31)
    }
    for (const s of [-1, 1]) disk(wood, s * 0.257, 0.147, 0.06, 0.066, 0.19, 0.066, 0, pi / 2)
    for (let k = 0; k < 6; k++) tree(-0.16 + 0.06 * k, 0.523, 0.03, 0.085)
  }
  function lens() {
    base.rotation.y = -0.31
    base.scale.set(0.89, 1, 0.91)
    block(wood, 0, 0.065, 0, 0.77, 0.052, 0.44)
    for (let k = 0; k < 5; k++) {
      const z = -0.21 + k * 0.104
      const strip = (u, v, r = 0.0) => {
        const a = pi * u
        return [
          (0.365 + r) * Math.cos(a),
          0.083 + (0.51 + 0.045 * Math.cos(k * 1.9) + r) * Math.sin(a),
          z + (v - 0.5) * (0.052 + 0.049 * Math.sin(a)) + 0.034 * Math.sin(2 * a),
        ]
      }
      surface(glass, 48, 3, strip)
      for (let s of [0, 1]) surface(ivory, 48, 5, (u, v) => strip(u, s, 0.023 * v))
      for (let l = 1; l < 12; l++) {
        const [x, y, d] = strip(l / 12, 0.5, 0.002)
        block(bronze, x, y, d, 0.01, 0.007, 0.083, 0, (l / 12) * pi)
      }
    }
    for (let s of [-1, 1]) {
      block(wood, s * 0.238, 0.26, -0.181, 0.118, 0.363, 0.058)
      for (let j = 0; j < 3; j++)
        tree(s * (0.445 + j * 0.044), 0.04, -0.17 + 0.155 * j, 0.18 + 0.22 * rand())
      block(bronze, s * 0.18, 0.23, 0.18, 0.018, 0.29, 0.022)
    }
    block(amber, 0, 0.359, -0.178, 0.29, 0.012, 0.01)
  }
  function conflict() {
    block(grey, 0, 0.337, 0.107, 0.791, 0.471, 0.076)
    for (let k = 0; k < 22; k++) block(0x666963, -0.377 + k * 0.036, 0.333, 0.146, 0.005, 0.46, 0.006)
    tree(0.401, 0.04, 0.205, 0.21)
    block(charcoal, 0, 0.31, -0.04, 0.824, 0.53, 0.4)
    for (let k = 0; k < 3; k++) {
      const x = -0.27 + k * 0.27
      block(k === 1 ? grey : ivory, x, 0.316, -0.094, 0.264, 0.558, 0.322)
      block(glass, x, 0.163 + k * 0.137, 0.144, 0.298, 0.128, 0.194)
      for (let l = 0; l < 7; l++)
        block(bronze, x - 0.132 + l * 0.044, 0.163 + k * 0.137, 0.246, 0.007, 0.125, 0.008)
      for (let s of [-1, 1]) block(white, x, 0.163 + k * 0.137 + s * 0.071, 0.162, 0.31, 0.017, 0.2)
    }
    for (let k = 0; k < 20; k++)
      block(ivory, -0.49 + 0.026 * k, 0.051 + 0.014 * k, 0.231, 0.028, 0.017, 0.116)
    block(bronze, -0.243, 0.253, 0.293, 0.595, 0.01, 0.01, 0, 0.49)
    tree(-0.49, 0.04, -0.14, 0.26)
    tree(0.498, 0.04, 0.07, 0.23)
  }
  function truck() {
    block(charcoal, 0, 0.046, 0, 1.166, 0.012, 0.58)
    for (let k = 0; k < 4; k++) {
      const x = (k - 1.5) * 0.275,
        y = 0.31 + 0.07 * Math.sin(k)
      block(ivory, x, y / 2 + 0.042, 0, 0.034, y, 0.04)
      for (const s of [-1, 1]) {
        block(bronze, x + s * 0.051, y - 0.042, 0, 0.16, 0.013, 0.014, 0, s * 0.82)
        block(white, x + s * 0.064, y + 0.05, 0, 0.134, 0.021, 0.48, 0, s * 0.17)
        for (let n = 0; n < 6; n++)
          block(glass, x + s * 0.064, y + 0.064, -0.196 + n * 0.078, 0.114, 0.01, 0.069, 0, s * 0.17)
      }
      block(amber, x, 0.153, 0.01, 0.048, 0.075, 0.05)
      block(ivory, x - 0.07, 0.103, 0.172, 0.074, 0.08, 0.158)
      block(wood, x - 0.07, 0.095, 0.274, 0.074, 0.063, 0.04)
      for (let z of [0.11, 0.21, 0.267])
        disk(charcoal, x - 0.07, 0.067, z, 0.032, 0.079, 0.032, 0, pi / 2)
    }
  }
  function gap() {
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.168
      for (let k = 0; k < 3; k++) {
        const y = 0.146 + k * 0.207,
          z = 0.064 * Math.sin(i * 4 + k)
        if ((k === 0 && i % 3 === 1) || (i === 2 && k === 1)) {
          tree(x, 0.04, 0.094, 0.21)
          continue
        }
        block(grayStone(i + k), x, y, z, 0.154, 0.197, 0.306)
        block(glass, x, y, z + 0.158, 0.121, 0.149, 0.013)
        block(amber, x + 0.031, y, z + 0.167, 0.029, 0.13, 0.009)
        for (const s of [-1, 1]) block(bronze, x + s * 0.067, y, z + 0.179, 0.009, 0.166, 0.037)
        block(ivory, x, y - 0.083, z + 0.17, 0.142, 0.012, 0.056)
      }
      if (i % 2 === 0) tree(x, 0.661, -0.043, 0.072)
    }
    for (let k = 0; k < 14; k++)
      block(wood, -0.418 + k * 0.021, 0.054 + k * 0.015, 0.245, 0.024, 0.014, 0.084)
  }
  function lucas() {
    // Long-span sculpted roof, glazed concourse and terraced park.
    for (let s of [-1, 1]) {
      for (let k = 0; k < 5; k++)
        orb(
          k === 4 ? moss : ivory,
          0.422 * s,
          0.05 + k * 0.016,
          -0.018,
          0.39 - 0.035 * k,
          0.048,
          0.566 - 0.052 * k,
        )
      for (let j = 0; j < 6; j++)
        tree(
          s * (0.421 + 0.121 * Math.cos(j * 1.26)),
          0.108,
          0.189 * Math.sin(j * 1.26),
          0.083 + rand() * 0.052,
        )
      surface(white, 32, 56, (u, v) => {
        const a = tau * v,
          w = 0.099 + 0.105 * u ** 3 + 0.045 * (1 - u) ** 4
        return [
          s * (0.316 + 0.049 * u + 0.04 * Math.sin(u * pi)) + w * Math.cos(a),
          0.056 + 0.236 * u,
          0.013 + w * 1.09 * Math.sin(a),
        ]
      })
      disk(glass, s * 0.245, 0.15, 0.014, 0.21, 0.19, 0.25)
      for (let k = 0; k < 13; k++) {
        const a = (k * pi) / 12
        block(
          bronze,
          s * 0.245 + 0.106 * Math.cos(a),
          0.148,
          0.015 + 0.126 * Math.sin(a),
          0.005,
          0.194,
          0.005,
        )
      }
    }
    for (let k = 0; k < 12; k++)
      block(white, 0, 0.043 + 0.005 * k, 0.302 - 0.022 * k, 0.249 - 0.006 * k, 0.009, 0.023)
    const roof = (u, v, offset = 0) => {
      const a = tau * v,
        x = 2 * u - 1,
        edge = Math.sqrt(Math.max(0, 1 - x * x))
      const shape = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.68)
      const half = 0.247 + 0.042 * Math.sin(x * 5) - 0.052 * Math.cos(4 * x)
      const z = (half + offset) * edge * shape(Math.cos(a))
      return [
        0.65 * x,
        0.315 +
          0.037 * x * x +
          0.021 * Math.sin(x * 7 + 0.2) +
          (0.108 + offset) * edge * shape(Math.sin(a)) -
          0.115 * z,
        z + 0.032 * Math.sin(5 * x),
      ]
    }
    surface(white, 108, 64, roof)
    for (const s of [0, 0.5]) {
      surface(glass, 90, 5, (u, v) => roof(0.045 + u * 0.91, s + 0.045 * (v - 0.5), 0.002))
      surface(bronze, 90, 2, (u, v) => roof(0.044 + u * 0.912, s + 0.024 + 0.004 * v, 0.003))
    }
    // Fine ribs and terraces follow the rim instead of cutting through it.
    for (let k = 1; k < 39; k++) {
      const u = k / 40
      const [x, y, z] = roof(u, 0, 0.003)
      block(bronze, x, y, z, 0.0025, 0.046, 0.004)
    }
    for (let k = 0; k < 3; k++) {
      const x = -0.314 + k * 0.278,
        y = 0.415 + 0.022 * Math.sin(10 * x)
      orb(moss, x, y, -0.025, 0.317, 0.037, 0.19)
      for (let j = 0; j < 6; j++) tree(x - 0.123 + j * 0.044, y + 0.007, -0.086, 0.027 + rand() * 0.035)
      orb(white, x + 0.025, y + 0.015, -0.025, 0.187, 0.055, 0.111)
      orb(glass, x + 0.025, y + 0.035, -0.025, 0.128, 0.023, 0.078)
    }
  }
  function museum() {
    disk(bronze, 0, 0.065, 0, 1.146, 0.058, 1.146)
    disk(ivory, 0, 0.107, 0, 1.139, 0.032, 1.139)
    for (let n = 0; n < 40; n++) {
      const a = (tau * n) / 40
      block(glass, 0.546 * Math.sin(a), 0.184, 0.546 * Math.cos(a), 0.078, 0.12, 0.009, a)
      block(bronze, 0.55 * Math.sin(a), 0.19, 0.55 * Math.cos(a), 0.006, 0.142, 0.009, a)
    }
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        if (i * i + j * j > 5) continue
        const x = i * 0.175,
          z = j * 0.17,
          h = 0.11 + 0.19 * rand()
        if (i * j === -1) {
          tree(x, 0.123, z, 0.184)
          continue
        }
        block(white, x, 0.123 + h / 2, z, 0.145, h, 0.138)
        block(i === 0 ? clay : wood, x, 0.126 + h, z, 0.129, 0.008, 0.123)
      }
    for (let k = 0; k < 17; k++) {
      const a = k * 0.255
      orb(amber, 0.466 * Math.cos(a), 0.209, 0.466 * Math.sin(a), 0.024, 0.024, 0.024)
    }
    base.rotation.x = 0.45
    base.position.y = 0.234
  }
  function advisors() {
    for (const s of [-1, 1]) {
      const x = s * 0.302,
        y = 0.531
      block(charcoal, x, y, 0, 0.521, 0.736, 0.061, -s * 0.32)
      const screen = (c, u, v, w, h, z = 0.042) =>
        block(c, x + u * 0.949 - s * z * 0.315, y + v, z * 0.949 + s * u * 0.315, w, h, 0.008, -s * 0.32)
      screen(s < 0 ? clay : glass, 0, 0, 0.489, 0.711)
      screen(ivory, 0, 0.237, 0.366, 0.014, 0.05)
      for (let k = 0; k < 7; k++)
        screen(
          k % 3 === 1 ? amber : ivory,
          -0.04 * rand(),
          0.163 - 0.047 * k,
          0.21 + 0.122 * rand(),
          0.012,
          0.051,
        )
      screen(amber, 0, -0.244, 0.186, 0.067, 0.052)
      disk(bronze, x, 0.105, 0, 0.053, 0.164, 0.053)
      disk(wood, x, 0.048, 0, 0.346, 0.048, 0.234)
    }
    orb(bronze, 0, 0.129, 0.246, 0.157, 0.157, 0.157)
    disk(charcoal, 0, 0.05, 0.246, 0.2, 0.052, 0.2)
  }
  // A small stepped waterfall chart in brass and enamel for the MaaS model.
  function margins() {
    disk(bronze, 0, 0.054, 0, 1.22, 0.06, 0.84)
    disk(charcoal, 0, 0.098, 0, 1.18, 0.04, 0.8)
    for (const [k, h] of [0.33, 0.58, 0.85, 0.67, 0.49, 0.76].entries()) {
      const x = (k - 2.5) * 0.158
      block(k === 5 ? bronze : pool, x, 0.12 + h / 2, 0, 0.127, h, 0.24)
      block(amber, x, 0.13 + h, 0, 0.13, 0.02, 0.245)
      block(ivory, x, 0.14, 0.17, 0.105, 0.01, 0.032)
    }
  }
  if (i === 1) [null, advisors, museum, margins][j]()
  else {
    site()
    if (i === 3) lucas()
    else [living, biochar, proxy, lens, conflict, truck, gap][j]()
  }
  if (i === 1 && j === 1) {
    // Two opposed advisers, with a single fulcrum and suspended pans.
    disk(bronze, 0, 0.304, 0.309, 0.026, 0.51, 0.026)
    orb(amber, 0, 0.566, 0.309, 0.054, 0.054, 0.054)
    block(bronze, 0, 0.548, 0.31, 0.65, 0.018, 0.018, 0, 0.144)
    for (const side of [-1, 1]) {
      const x = side * 0.286,
        y = 0.548 + x * 0.144
      for (const a of [-1, 1])
        block(bronze, x + 0.045 * a, y - 0.106, 0.31, 0.008, 0.232, 0.008, 0, 0.397 * a)
      disk(bronze, x, y - 0.211, 0.31, 0.23, 0.018, 0.23)
      orb(amber, x, y - 0.212, 0.31, 0.204, 0.045, 0.204)
    }
  }
  for (const [id, data] of batches) {
    const mesh = new T.InstancedMesh(shapes[id % 3], id >= 3 ? lit : matte, data.length)
    data.forEach(([matrix, color], n) => {
      mesh.setMatrixAt(n, matrix)
      mesh.setColorAt(n, color)
    })
    mesh.castShadow = mesh.receiveShadow = true
    base.add(mesh)
  }
}
