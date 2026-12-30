import { poolZ, poolHalfLength } from './court.mjs'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const specs = [
  {
    name: 'Garden Path',
    w: 14,
    l: 26,
    stops: [
      [0, 11.65, 0, -3],
      [-1.3, 7.15, -4.65, 3.5],
      [-1.38, 2.65, 0.72, -1.48],
      [1.45, -6.3, 4.65, -10.15],
    ],
    pool: [0.8, poolZ, 3.48, 2 * poolHalfLength],
  },
  {
    name: 'Glasshouse',
    w: 24,
    l: 16,
    stops: [
      [0, 7.45, 0, -2],
      [-7, 2.8, -7, -2.55],
      [0, 2.8, 0, -2.55],
      [7, 2.8, 7, -2.55],
    ],
    pool: [0, -2.6, 3.7, 3.84],
  },
]
export function curves(index) {
  const spec = specs[index],
    path = [],
    aim = [],
    times = []
  spec.stops.forEach(([x, z, a, b], i) => {
    if (i === 3 && !index) {
      path.push(new T.Vector3(-1.77, 1.63, -1.75), new T.Vector3(-1, 1.63, -4.18))
      aim.push(new T.Vector3(0.9, 1.86, -4.7), new T.Vector3(2.7, 1.9, -7.55))
    }
    times.push(path.length)
    path.push(new T.Vector3(x, 1.63, z))
    aim.push(new T.Vector3(a, i ? 1.96 : 2.26, b))
  })
  const spline = (a) => new T.CatmullRomCurve3(a, false, 'catmullrom', 0.34)
  const camera = spline(path),
    target = spline(aim)
  return (u) => {
    const k = Math.min(2, Math.floor(u)),
      f = u - k,
      t = T.MathUtils.lerp(times[k], times[k + 1], f) / (path.length - 1)
    return [camera.getPoint(t), target.getPoint(t)]
  }
}
const colors = {
  Travertine: 0xe5cda7,
  Plaster: 0xfff3da,
  Paving: 0xf1dec3,
  Inlay: 0xb39873,
  Frame: 0x536457,
  Brass: 0xb07a37,
  Oak: 0xb67c48,
  Bark: 0x745037,
  Shade: 0x365a40,
  Sage: 0x708953,
  Leaf: 0x97a95e,
  Lime: 0xbfca72,
  Petal: 0xe5a290,
  Rose: 0xf5c1b2,
  Blush: 0xffdbbf,
  Water: 0x5c988d,
  Glass: 0xb9e8f5,
  Blue: 0x215468,
  Paper: 0xfff4cb,
  Terra: 0xa75838,
}
export function build(index, study = false, bay = false) {
  const spec = specs[index],
    W = spec.w / 2,
    L = spec.l / 2
  const root = new T.Group(),
    batches = new Map(),
    materials = {}
  let seed = 7724,
    layer = 'Ground'
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const V = (...v) => new T.Vector3(...v)
  function add(geo, m, x, y, z, rot) {
    if (rot) geo.applyQuaternion(rot)
    geo.translate(x, y, z)
    if (
      layer === 'Proxy' ||
      (bay &&
        (layer === 'Planting' ||
          (layer === 'Joinery' && (['Sage', 'Leaf'].includes(m) || (m === 'Plaster' && y === 0.83)))))
    )
      return
    const key = layer + '/' + m
    if (!batches.has(key)) batches.set(key, [])
    const g = geo.index ? geo.toNonIndexed() : geo
    g.deleteAttribute('uv')
    batches.get(key).push(g)
  }
  const box = (m, x, y, z, w, h, d, rot) => add(new T.BoxGeometry(w, h, d), m, x, y, z, rot)
  const post = (m, x, y, z, r, h, r2 = r) => add(new T.CylinderGeometry(r, r2, h, 16), m, x, y, z)
  const ball = (m, x, y, z, a, b = a, c = a, n = 0) =>
    add(new T.IcosahedronGeometry(1, n).scale(a, b, c), m, x, y, z)
  function rod(m, p, q, r, r2 = r) {
    const a = V(...p),
      b = V(...q),
      d = b.clone().sub(a)
    add(
      new T.CylinderGeometry(r2, r, d.length(), 8),
      m,
      ...a.lerp(b, 0.5).toArray(),
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
    )
  }
  function rib(m, pts, r) {
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => V(...p))), 32, r, 7, false), m, 0, 0, 0)
  }
  const arc = (fn, n = 24) => Array.from({ length: n + 1 }, (_, i) => fn((i * Math.PI) / n))
  const [px, pz, pw, pl] = spec.pool
  // Split the slab round a real recess.
  const slab = (x, z, w, l) => box('Paving', x, -0.105, z, w, 0.21, l)
  const x1 = px - pw / 2,
    x2 = px + pw / 2,
    z1 = pz - pl / 2,
    z2 = pz + pl / 2
  slab((x1 - W) / 2, 0, W + x1, L * 2)
  slab((W + x2) / 2, 0, W - x2, L * 2)
  slab(px, (z1 - L) / 2, pw, L + z1)
  slab(px, (L + z2) / 2, pw, L - z2)
  for (let x = -W + 1; x < W; x += 1.5)
    if (x < x1 || x > x2) box('Travertine', x, 0.001, 0, 0.009, 0.003, L * 2)
  for (let z = -L + 1; z < L; z += 1.5)
    if (z < z1 || z > z2) box('Travertine', 0, 0.001, z, W * 2, 0.003, 0.009)
  for (const x of [x1, x2]) box('Travertine', x, 0.01, pz, 0.17, 0.095, pl + 0.17)
  for (const z of [z1, z2]) box('Travertine', px, 0.01, z, pw - 0.17, 0.095, 0.17)
  box('Blue', px, -0.22, pz, pw, 0.05, pl)
  box('Water', px, -0.055, pz, pw, 0.02, pl)
  for (const s of [-1, 1]) {
    box('Inlay', s * (W - 2.38), 0.004, 0, 0.045, 0.006, L * 2)
    box('Plaster', s * W, 0.32, 0, 0.28, 0.64, L * 2)
    box('Travertine', s * W, 0.65, 0, 0.37, 0.09, L * 2)
    box('Inlay', 0, 0.004, s * (L - 1.4), W * 2, 0.006, 0.035)
  }
  layer = 'Envelope'
  const eave = index ? 4.75 : 5.12,
    rise = index ? 4.05 : 3.48
  const roof = (a, z) => [W * Math.cos(a), eave + rise * Math.sin(a), z]
  const bays = index ? 6 : 10
  for (let i = 0; i <= bays; i++) {
    const z = -L + (2 * L * i) / bays
    for (const s of [-1, 1]) {
      const x = W * s
      box('Frame', x, eave / 2, z, 0.092, eave, 0.095)
      box('Brass', x - s * 0.05, eave / 2, z, 0.014, eave, 0.029)
      if (i < bays) {
        box('Glass', x, 2.78, z + L / bays, 0.018, 4.12, (2 * L) / bays)
        box('Frame', x, 2.8, z + L / bays, 0.045, 4.3, 0.038)
      }
    }
  }
  for (const s of [-1, 1]) {
    for (const h of [1.35, 3.83, eave]) box('Frame', W * s, h, 0, 0.081, 0.074, L * 2)
    // End openings frame the horizon.
    for (const side of [-1, 1]) {
      const width = W - 2.6,
        x = side * (2.6 + width / 2)
      box('Travertine', x, 0.31, s * L, width, 0.62, 0.27)
      box('Plaster', x, 0.64, s * L, width, 0.095, 0.34)
      box('Glass', x, (eave + 0.68) / 2, s * L, width, eave - 0.68, 0.02)
      for (let j = 0; j <= Math.ceil(width / 1.3); j++)
        box(
          'Frame',
          side * (2.6 + (width * j) / Math.ceil(width / 1.3)),
          eave / 2,
          s * L,
          0.052,
          eave,
          0.06,
        )
      box('Frame', x, 3.68, s * L, width, 0.047, 0.05)
    }
    for (const x of [-2.6, 2.6]) {
      post('Plaster', x, 1.63, s * L, 0.17, 3.26, 0.22)
      box('Travertine', x, 3.24, s * L, 0.56, 0.18, 0.56)
    }
    layer = 'Vault'
    for (let j = -Math.floor(W); j <= Math.floor(W); j++) {
      const x = j
      const bottom = Math.abs(x) < 2.6 ? 3.29 + Math.sqrt(2.6 ** 2 - x * x) : eave
      const cap = eave + rise * Math.sqrt(1 - (x / W) ** 2)
      if (cap - bottom > 0.06) box('Frame', x, (cap + bottom) / 2, s * L, 0.038, cap - bottom, 0.045)
    }
    layer = 'Envelope'
    for (const dir of [-1, 1]) box('Frame', (dir * (W + 2.6)) / 2, eave, s * L, W - 2.6, 0.07, 0.078)
    rib(
      'Plaster',
      arc((a) => [2.6 * Math.cos(a), 3.29 + 2.6 * Math.sin(a), s * L]),
      0.17,
    )
    rib(
      'Inlay',
      arc((a) => [2.39 * Math.cos(a), 3.29 + 2.39 * Math.sin(a), s * L]),
      0.024,
    )
  }
  layer = 'Vault'
  for (let i = 0; i <= bays; i++) {
    const z = -L + (2 * L * i) / bays
    rib(
      'Frame',
      arc((a) => roof(a, z)),
      i % 2 ? 0.044 : 0.084,
    )
    if (i % 2 === 0)
      rib(
        'Brass',
        arc((a) => {
          const [x, y] = roof(a, z)
          return [x * 0.995, y - 0.083, z]
        }),
        0.014,
      )
  }
  for (let j = 0; j < 32; j++) {
    const [x, y] = roof((j * Math.PI) / 32, 0),
      [a, b] = roof(((j + 1) * Math.PI) / 32, 0)
    if (j % 2 === 0) box('Frame', x, y, 0, 0.041, 0.051, L * 2)
    box(
      'Glass',
      (x + a) / 2,
      (y + b) / 2,
      0,
      Math.hypot(x - a, y - b),
      0.012,
      L * 2,
      new T.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.atan2(b - y, a - x)),
    )
  }
  // Longitudinal arcade versus a single transverse gallery.
  layer = 'Colonnade'
  function column(x, z) {
    post('Plaster', x, 2.09, z, 0.148, 4.18, 0.195)
    for (const [y, r, h] of [
      [0.12, 0.31, 0.24],
      [0.31, 0.245, 0.14],
      [3.73, 0.19, 0.07],
      [3.89, 0.25, 0.18],
      [4.03, 0.32, 0.115],
    ])
      post('Travertine', x, y, z, r, h)
    post('Brass', x, 3.81, z, 0.205, 0.028)
  }
  if (!index) {
    for (const x of [-4.96, 4.96]) {
      for (let j = 0; j <= 5; j++) {
        const z = -13 + j * 5.2
        if (!(bay && x < 0 && j === 4)) column(x, z)
        if (j < 5) {
          rib(
            'Plaster',
            arc((a) => [x, 4.06 + 2.3 * Math.sin(a), z + 2.6 + 2.6 * Math.cos(a)]),
            0.138,
          )
          rib(
            'Inlay',
            arc((a) => [x, 4.06 + 2.11 * Math.sin(a), z + 2.6 + 2.6 * Math.cos(a)]),
            0.022,
          )
        }
      }
      box('Travertine', x, 6.47, 0, 0.24, 0.21, 26)
      layer = 'Vault'
      for (let n = 0; n <= 10; n++) box('Frame', x, 7.02, -13 + 2.6 * n, 0.064, 1.11, 0.072)
      layer = 'Colonnade'
    }
  } else {
    for (const z of [-5.85, 0.12]) {
      for (const x of [-10.5, -3.5, 3.5, 10.5]) column(x, z)
      for (const x of [-7, 0, 7]) {
        rib(
          'Plaster',
          arc((a) => [x + 3.5 * Math.cos(a), 4.06 + 2.64 * Math.sin(a), z]),
          0.145,
        )
        rib(
          'Inlay',
          arc((a) => [x + 3.5 * Math.cos(a), 4.06 + 2.45 * Math.sin(a), z]),
          0.023,
        )
      }
      box('Travertine', 0, 6.82, z, 21.3, 0.18, 0.31)
      layer = 'Vault'
      for (let n = -3; n <= 3; n++) {
        const x = 3.5 * n,
          h = eave + rise * Math.sqrt(1 - (x / W) ** 2)
        box('Frame', x, (6.7 + h) / 2, z, 0.068, h - 6.7, 0.068)
      }
      layer = 'Colonnade'
    }
  }
  layer = 'Planting'
  function bed(x, z, w, d, rose = false) {
    box('Travertine', x, 0.24, z, w, 0.48, d)
    box('Plaster', x, 0.49, z, w + 0.08, 0.07, d + 0.08)
    box('Shade', x, 0.525, z, w - 0.08, 0.015, d - 0.08)
    for (let j = 0; j < w * d * 16; j++) {
      const a = x + (rand() - 0.5) * w,
        b = z + (rand() - 0.5) * d,
        r = 0.13 + rand() * 0.23,
        h = 0.11 + rand() * 0.4
      ball(['Sage', 'Shade', 'Leaf', 'Lime'][j % 4], a, 0.52 + h * 0.65, b, r, h, r * 0.87)
      if (rose && rand() < 0.61)
        ball(j % 2 ? 'Rose' : 'Blush', a, 0.53 + h * 1.54, b, 0.085, 0.072, 0.082)
    }
  }
  function tree(x, z, h, pink) {
    const y = h * 0.52
    rod('Bark', [x, 0.52, z], [x + 0.12, y, z], 0.135, 0.082)
    for (let i = 0; i < 9; i++) {
      const a = 2.4 * i,
        w = 0.36 + rand() * 0.95,
        k = i / 9
      const v = [x + Math.cos(a) * w, y + 0.49 + k * 0.92, z + Math.sin(a) * w]
      rod('Bark', [x + 0.1, y - 0.41, z], v, 0.063, 0.025)
      for (let j = 0; j < 4; j++) {
        const r = 0.41 + rand() * 0.49
        ball(
          (pink ? ['Petal', 'Rose', 'Blush'] : ['Sage', 'Leaf', 'Lime'])[j % 3],
          v[0] + rand() - 0.5,
          v[1] + rand() * 0.64,
          v[2] + rand() - 0.5,
          r,
          r * 0.7,
          r * 0.94,
          1,
        )
      }
    }
  }
  if (index) {
    for (const s of [-1, 1]) {
      bed(s * 3.54, -1.35, 1.36, 2.24, s < 0)
      tree(s * 3.54, -1.5, 4.58, s < 0)
      bed(s * 10.74, -1.4, 1.42, 6.9, s < 0)
      tree(s * 10.72, -3.22, 4.5, false)
      bed(s * 8.78, 5.5, 4.3, 1.24, true)
      bed(s * 6.97, -6.92, 6.3, 1.15, s < 0)
    }
  } else if (!bay) {
    bed(-6.02, 4.65, 1.32, 6.85, true)
    tree(-6.04, study ? 6.55 : 5.55, 4.5, true)
    layer = 'Planting'
    bed(4, 6.18, 2, 6.7)
    tree(3.75, 5.28, 4.92, false)
    bed(-3.93, -0.68, 1.6, 4.3, true)
    tree(-3.9, 0.42, 4.1, false)
    bed(3.65, -3.48, 1.66, 4.46, true)
    tree(study ? 3.16 : 3.66, study ? -2.24 : -3.08, 4.7, true)
    bed(-5.9, -8.46, 1.36, 6.55)
    tree(-5.8, -8.38, 4.9, false)
    bed(6.05, -9.89, 1.3, 4.7)
  }
  layer = 'Joinery'
  const [, , , terrace] = spec.stops
  const [, , left, back] = spec.stops[1]

  for (let i = 0; i < 6; i++) {
    const x = left - 1.3 + i * 0.55
    box('Oak', x, 3.98, back - 1.32, 0.063, 0.134, 3.9)
    if (bay) continue
    for (let j = 0; j < 7; j++) {
      const h = rand() * 0.94 + 0.18
      rod('Sage', [x, 4, back - 1.4], [x - 0.11, 4 - h, back - 1.4], 0.015)
      ball(
        j % 2 ? 'Sage' : 'Leaf',
        x + 0.16 * rand(),
        4 - h * 0.6,
        back - 1.4 + rand(),
        0.13,
        h * 0.48,
        0.15,
      )
    }
  }
  for (const x of [left - 1.54, left + 1.54]) box('Oak', x, 1.95, back - 2.75, 0.115, 3.9, 0.115)
  for (const z of [back - 2.75, back]) box('Oak', left, 3.89, z, 3.2, 0.12, 0.14)
  const tx = terrace[2],
    tz = terrace[3]
  for (let i = 0; i <= 16; i++) {
    const x = tx - (bay ? 1.7 : 2.1) + i * (bay ? 0.2125 : 0.26)
    post(i % 4 ? 'Brass' : 'Plaster', x, bay ? 0.83 : 0.52, tz - 1.71, i % 4 ? 0.019 : 0.074, 1.04)
  }
  box('Plaster', tx, 0.163, tz - 1.71, 3.36, 0.326, 0.49)
  box('Oak', tx, bay ? 1.34 : 1.07, tz - 1.71, bay ? 3.58 : 4.45, 0.08, 0.105)
  for (let i = 0; i < 3; i++)
    box('Plaster', tx, 0.065 * (i + 1), tz - 0.32 - i * 0.46, 3.35, 0.13 * (i + 1), 0.46)
  const objects = []
  // Suspended project maquettes, each with a physical attachment and a world-space anchor.
  for (let i = 0; i < 5; i++) {
    const group = Math.floor(i / 2) + 1,
      [, , a, b] = spec.stops[group]
    const r = i === 4 ? 0 : i % 2 ? 0.845 : -0.845
    const angle = index ? 0 : [0, -0.71, 0.46, 0.68][group]
    const x = a + r * Math.cos(angle),
      z = b + r * Math.sin(angle),
      y = i % 2 ? 1.83 : 2.18
    objects.push([x, y, z])
    if (bay) continue // The salon replaces these legacy pendants.
    layer = 'Pendant ' + (i + 1)
    const top = group === 1 ? 3.87 : eave + rise * Math.sqrt(1 - (x / W) ** 2)
    const socket = study && i === 2
    rod('Brass', [x, top, z], [x, y + (socket ? 0.449 : 0.41), z], socket ? 0.004 : 0.009)
    if (group === 1) rod('Oak', [x, 3.9, z], [x, 3.9, b - 0.13], 0.043)
    else
      rod(
        'Frame',
        [x, top, z],
        [x, top, (Math.round(((z + L) * bays) / (2 * L)) * 2 * L) / bays - L],
        0.024,
      )
    for (const v of socket ? [-0.39] : [-0.39, 0.39]) ball('Brass', x, y + v, z, 0.044)
    rod('Brass', [x, y + (socket ? 0.33 : 0.39), z], [x, y - 0.39, z], 0.008)
    const mat = ['Brass', 'Paper', 'Blue', 'Terra', 'Plaster'][i]
    if (i === 0) {
      ball(mat, x, y, z, 0.28, 0.18, 0.153, 2)
      ball(mat, x - 0.19, y + 0.14, z, 0.136, 0.137, 0.117, 1)
      rod('Oak', [x - 0.25, y + 0.15, z], [x - 0.4, y + 0.13, z], 0.073, 0.002)
      rod(mat, [x + 0.12, y, z], [x + 0.44, y + 0.19, z], 0.132, 0.019)
      ball('Shade', x - 0.225, y + 0.176, z + 0.1, 0.023)
    } else if (i === 1) {
      for (let j = 0; j < 8; j++)
        box(
          j % 2 ? 'Paper' : 'Travertine',
          x + 0.16 * Math.sin((j - 3.5) * 0.34),
          y + 0.16 * Math.cos((j - 3.5) * 0.34) - 0.14,
          z + j * 0.008,
          0.141,
          0.54,
          0.032,
          new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -(j - 3.5) * 0.34),
        )
    } else if (i === 2) {
      ball(mat, x, y, z, 0.294, 0.294, 0.294, 3)
      add(
        new T.TorusGeometry(0.39, 0.014, 7, 48),
        'Brass',
        x,
        y,
        z,
        new T.Quaternion().setFromEuler(new T.Euler(1.26, 0.11, -0.32)),
      )
      for (let j = -2; j <= 2; j++)
        add(
          new T.TorusGeometry(0.301, 0.004, 5, 40),
          'Brass',
          x,
          y,
          z,
          new T.Quaternion().setFromEuler(new T.Euler(0, j * 0.56, 0.31)),
        )
    } else if (i === 3) {
      rod('Brass', [x - 0.38, y + 0.18, z], [x + 0.38, y + 0.11, z], 0.021)
      for (const s of [-1, 1]) {
        const a = x + s * 0.32
        for (const t of [-1, 1])
          rod('Brass', [a, y + 0.145 - s * 0.03, z], [a + 0.148 * t, y - 0.15 - s * 0.03, z], 0.008)
        post('Brass', a, y - 0.175 - s * 0.03, z, 0.159, 0.085, 0.081)
      }
    } else {
      box('Brass', x, y - 0.19, z, 0.57, 0.056, 0.54)
      for (let j = -2; j <= 2; j++) {
        rib(
          mat,
          arc((t) => [x + 0.21 * Math.cos(t), y + 0.055 + 0.21 * Math.sin(t), z + j * 0.105]),
          0.014,
        )
        for (const s of [-1, 1]) post(mat, x + s * 0.21, y - 0.055, z + j * 0.105, 0.014, 0.22)
      }
    }
  }
  for (const [key, list] of batches) {
    const [, m] = key.split('/')
    materials[m] ??= new T.MeshStandardMaterial({
      color: bay && m === 'Oak' ? 0x87613e : colors[m],
      metalness: m === 'Brass' ? 0.5 : 0.025,
      roughness: m === 'Brass' ? 0.29 : 0.76,
      transparent: m === 'Glass',
      opacity: m === 'Glass' ? 0.074 : 1,
      depthWrite: m !== 'Glass',
      side: T.DoubleSide,
    })
    const mesh = new T.Mesh(mergeGeometries(list), materials[m])
    mesh.name = key
    mesh.castShadow = !['Water', 'Glass', 'Paving', 'Inlay'].includes(m)
    mesh.receiveShadow = m !== 'Glass'
    root.add(mesh)
  }
  return { root, objects }
}
