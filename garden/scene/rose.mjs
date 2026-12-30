import { orchard } from './orchard.mjs'
import { conservatory } from './conservatory.mjs'
import { palette as finishes, mapping, backdrop } from './surfaces.mjs'
import { groundCover, clumps } from './nursery.mjs'
// Metres. West return of the entrance arcade. Shared procedural mesh for WebGL and Cycles.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
// Indexed, area-weighted normals for the large contiguous planting batches.
// Write directly to the final typed array, preserving the contact atlas order.
function normals(g) {
  const p = g.attributes.position.array
  const indices = g.index.array
  const n = new Float32Array(p.length)
  for (let i = 0; i < indices.length; i += 3) {
    const a = 3 * indices[i],
      b = 3 * indices[i + 1],
      c = 3 * indices[i + 2]
    const ux = p[c] - p[b],
      uy = p[c + 1] - p[b + 1],
      uz = p[c + 2] - p[b + 2]
    const vx = p[a] - p[b],
      vy = p[a + 1] - p[b + 1],
      vz = p[a + 2] - p[b + 2]
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx
    for (let j = i; j < i + 3; j++) {
      const k = 3 * indices[j]
      n[k] += x
      n[k + 1] += y
      n[k + 2] += z
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i],
      y = n[i + 1],
      z = n[i + 2]
    const len = Math.sqrt(x * x + y * y + z * z) || 1
    n[i] = x / len
    n[i + 1] = y / len
    n[i + 2] = z / len
  }
  g.setAttribute('normal', new T.BufferAttribute(n, 3))
}
export async function roseBay(root, progress) {
  backdrop(root)
  let seed = 202621
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    D = () => R() - 0.5,
    P = Math.PI * 2
  const V = (...a) => new T.Vector3(...a),
    up = V(0, 1, 0),
    rad = (a) => V(Math.cos(a), 0, Math.sin(a))
  const palette = {
    Ivory: 0xe9d3b4,
    Honey: 0xdbc19d,
    Shell: 0xf1dcc0,
    Flax: 0xfff2e4,
    Chalk: 0xfffcf6,
    Buff: 0xf9eee1,
    Vein: 0xab8d64,
    Fillet: 0xb98a43,
    Patina: 0x446357,
    Earth: 0x403423,
    Bark: 0xcbb49f,
    Stem: 0x6b7931,
    Myrtle: 0x82ac87,
    Laurel: 0x9ec399,
    Olive: 0xbacb98,
    Light: 0xe7e3b0,
    Fern: 0xf7ffd6,
    Cream: 0xfff5e6,
    Peach: 0xf8b593,
    Coral: 0xf7908c,
    Blossom: 0xffbdbc,
    Milk: 0xffe1da,
    Pollen: 0xe7a13a,
  }
  const buffers = {}
  function mesh(m, ps, ix, uv) {
    const b = (buffers[m] ??= { p: [], i: [] }),
      k = b.p.length / 3
    for (const p of ps) b.p.push(p.x, p.y, p.z)
    if (uv) for (const f of uv) (b.uv ??= []).push(f)
    for (const i of ix) b.i.push(i + k)
  }
  function geo(m, g, x, y, z) {
    const p = g.attributes.position,
      ps = []
    for (let i = 0; i < p.count; i++)
      ps.push(
        V()
          .fromBufferAttribute(p, i)
          .add(V(x, y, z)),
      )
    mesh(m, ps, g.index ? g.index.array : ps.map((_, i) => i), mapping(m, g, ps, V(x, y, z)))
  }
  const box = (m, x, y, z, w, h, d, r = 0.004) =>
    geo(m, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), x, y, z)
  function twig(m, a, b, r, t = r, n = 5) {
    const v = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5)
    geo(
      m,
      new T.CylinderGeometry(t, r, v.length(), n, 1, true).applyQuaternion(
        new T.Quaternion().setFromUnitVectors(up, v.normalize()),
      ),
      ...mid.toArray(),
    )
  }
  // Stepped stone plinth, turned neck and tapered reeds.
  const x = -4.96,
    z = 7.8
  for (const [y, w, h] of [
    [0.065, 0.63, 0.13],
    [0.151, 0.59, 0.046],
    [0.2, 0.522, 0.064],
    [3.94, 0.49, 0.12],
    [4.04, 0.615, 0.086],
    [4.11, 0.65, 0.05],
  ])
    box('Honey', x, y, z, w, h, w, 0.009)
  const profile = [
    [0.26, 0.225],
    [0.26, 0.257],
    [0.23, 0.27],
    [0.214, 0.287],
    [0.227, 0.31],
    [0.23, 0.33],
    [0.216, 0.35],
    [0.194, 0.36],
    [0.188, 0.39],
    [0.193, 0.407],
    [0.19, 0.421],
    [0.18, 0.425],
    [0.151, 3.6],
    [0.163, 3.61],
    [0.17, 3.63],
    [0.16, 3.66],
    [0.18, 3.73],
    [0.216, 3.79],
    [0.221, 3.84],
    [0.248, 3.877],
    [0.245, 3.9],
  ]
  // Flutes die back into the turning at the neck and the plinth.
  const shaft = new T.LatheGeometry(
    profile
      .flatMap(([r, h]) =>
        h === 0.425
          ? [
              [r, h],
              [0.17985, 0.45],
              [0.1795, 0.49],
              [0.1517, 3.53],
              [0.15125, 3.57],
            ]
          : [[r, h]],
      )
      .map((p) => new T.Vector2(...p)),
    192,
  )
  const pos = shaft.attributes.position
  for (let k = 0; k < pos.count; k++) {
    const h = pos.getY(k),
      a = Math.atan2(pos.getX(k), pos.getZ(k))
    const r = Math.hypot(pos.getX(k), pos.getZ(k))
    const depth =
      0.0068 * T.MathUtils.smoothstep(h, 0.425, 0.49) * (1 - T.MathUtils.smoothstep(h, 3.53, 3.6))
    const radius = r - depth * Math.pow(0.5 + 0.5 * Math.cos(24 * a), 0.63)
    pos.setXYZ(k, radius * Math.sin(a), h, radius * Math.cos(a))
  }
  geo('Ivory', shaft, x, 0, z)
  for (const [h, r] of [
    [0.378, 0.19],
    [3.676, 0.166],
    [3.81, 0.223],
  ])
    geo('Fillet', new T.TorusGeometry(r, 0.007, 8, 80).rotateX(P / 4), x, h, z)
  // West glazing, iron fanlights and beading.
  for (let j = 0; j < 8; j++) {
    const b = 3.9 + j * 0.65
    box('Patina', -6.935, 2.26, b, 0.066, 3.16, 0.034)
    box('Fillet', -6.898, 2.26, b, 0.009, 3.16, 0.008, 0)
    for (let k = 0; k < 24; k++) {
      const pt = (i) =>
        V(-6.93, 3.18 + 0.61 * Math.sin((i * P) / 48), b + 0.325 + 0.325 * Math.cos((i * P) / 48))
      twig('Patina', pt(k), pt(k + 1), 0.015)
    }
    geo('Fillet', new T.TorusGeometry(0.103, 0.009, 6, 32).rotateY(P / 4), -6.91, 3.52, b + 0.325)
  }
  box('Patina', -6.93, 3.18, 6.5, 0.07, 0.04, 5.2)
  for (let j = 0; j < 8; j++) {
    const c = 1.23 + 0.428 + j * 0.856
    box(j % 2 ? 'Ivory' : 'Honey', -5.435, 0.248, c, 0.14, 0.44, 0.852, 0.006)
    for (const [h, w, t] of [
      [0.067, 0.213, 0.125],
      [0.148, 0.183, 0.038],
      [0.419, 0.18, 0.046],
      [0.461, 0.218, 0.04],
      [0.514, 0.274, 0.072],
    ])
      box('Shell', -5.432, h, c, w, t, 0.852, 0.006)
  }
  box('Earth', -6.04, 0.265, 4.65, 1.12, 0.516, 6.82)
  for (const b of [1.25, 8.04]) box('Honey', -6.02, 0.272, b, 1.352, 0.54, 0.135)
  // Preserve the previous independent seed sequence for the west border.
  for (let i = 0; i < 40; i++) R()
  // Folded blades and cupped petals with variable camber.
  function blade(m, p, v, w, bend = 0, cup = 0, steps = 3, petal = false, tilt = 0) {
    const textured = !petal
    const uv = [],
      [x0, y0, x1, y1] = [
        [14, 10, 88, 96],
        [99, 38, 166, 119],
        [7, 97, 102, 210],
        [150, 190, 243, 305],
      ][Math.floor(4 * R())]
    const batch = (buffers[m] ??= { p: [], i: [] })
    const offset = batch.p.length / 3
    const side = V().crossVectors(v, up).normalize().applyAxisAngle(v.clone().normalize(), tilt)
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        f = petal ? Math.pow(Math.sin(t * 2.72), 0.63) : Math.pow(Math.sin(t * Math.PI), 0.82)
      for (let k = -1; k <= 1; k++) {
        const spread = k * w * (textured ? 1.33 : f)
        const lift = bend * t * t + Math.abs(k) * cup * f - (petal ? k * k * t * t * w * 0.36 : 0)
        batch.p.push(
          p.x + v.x * t + side.x * spread,
          p.y + v.y * t + side.y * spread + lift,
          p.z + v.z * t + side.z * spread,
        )
        if (textured) uv.push((x0 + (k + 1) * 0.5 * (x1 - x0)) / 320, (y1 - t * (y1 - y0)) / 320)
      }
      if (j)
        for (let k = 0; k < 2; k++) {
          const n = offset + (j - 1) * 3 + k
          batch.i.push(n, n + 1, n + 3, n + 1, n + 4, n + 3)
        }
    }
    if (textured) (batch.uv ??= []).push(...uv)
  }
  const green = () => ['Myrtle', 'Laurel', 'Olive', 'Light'][Math.floor(R() * 3.45)]
  function flower(p, size, rose) {
    const a = R() * P,
      tone = rose
        ? R() < 0.6
          ? 'Cream'
          : 'Peach'
        : ['Blossom', 'Coral', 'Milk'][Math.floor(R() * 3)]
    for (let j = 0; j < (rose ? 17 : 5); j++) {
      const f = rose ? j / 17 : 0,
        r = size * (1 - 0.77 * f),
        v = rad(a + j * (rose ? 2.4 : P / 5)).multiplyScalar(r)
      v.y = size * (0.46 + 0.77 * f + D() * 0.48)
      if (rose) {
        // Cupped, rolled petal rim. Successive petals close around the heart.
        const pts = [],
          faces = [],
          angle = a + j * 2.4,
          dir = rad(angle),
          side = rad(angle + P / 4)
        const curl = D() * 0.18,
          crown = D() * 0.14,
          axis = rad(a)
        for (let k = 0; k <= 5; k++)
          for (let l = 0; l <= 4; l++) {
            const t = k / 5,
              u = l / 2 - 1,
              b = Math.sin(t * 2.18) ** 0.7
            const depth = t * (1 - 0.34 * u * u) + 0.12 * Math.sin(t * Math.PI)
            const q = p
              .clone()
              .addScaledVector(dir, r * depth)
              .addScaledVector(side, r * 0.75 * u * b)
            q.y +=
              size *
              ((0.58 + 0.41 * f + crown) * t +
                0.14 * Math.sin(t * 3.3) -
                0.13 * u * u * t +
                0.045 * Math.cos(4 * u) * t ** 4 +
                u * curl * t)
            q.y -= 0.42 * axis.dot(q.clone().sub(p))
            pts.push(q)
            if (k && l) {
              const h = k * 5 + l
              faces.push(h - 6, h - 5, h, h - 6, h, h - 1)
            }
          }
        mesh(f > 0.68 ? 'Peach' : tone, pts, faces)
        continue
      }
      blade(
        rose && f > 0.72 ? 'Peach' : tone,
        p,
        v,
        r * 0.62,
        -r * 0.24,
        r * 0.24,
        rose ? 5 : 2,
        true,
        D() * 0.55,
      )
    }
    if (rose) geo('Pollen', new T.IcosahedronGeometry(0.008), p.x, p.y + size * 1.13, p.z)
  }
  function spray(a, b, n, size) {
    twig('Stem', a, b, 0.003, 0.0009)
    const start = R() * P
    for (let i = 0; i < n; i++) {
      const t = i / n,
        p = a.clone().lerp(b, t),
        s = size * (0.5 + R() * 0.6),
        v = rad(start + i * 2.4).multiplyScalar(s)
      v.y = s * (0.32 + R())
      blade(green(), p, v, s * 0.33, -s * (0.35 + R() * 0.62), s * 0.09, 4, false, D() * 1.65)
    }
  }
  for (let j = 0; j < 134; j++) {
    const a = V(-5.58 - R() * 0.91, 0.51, 1.38 + R() * 6.53),
      b = a.clone().add(V(0.07 + D() * 0.36, 0.13 + R() ** 2 * 0.58, D() * 0.45))
    spray(a, b, 10, 0.174)
    if (R() < 0.31 && b.y > 0.76) flower(b, 0.062 + R() * 0.049, true)
  }
  for (let j = 0; j < 14; j++) {
    let a = V(-5.69, 0.53, 3.95 + R() * 4)
    for (let k = 0; k < 6; k++) {
      const b = a.clone().add(V(k < 3 ? 0.136 : D() * 0.116, k < 2 ? 0.12 : -0.117, 0.18 * D()))
      spray(a, b, 4, 0.105)
      a = b
    }
  }
  await progress('Planting the ferns…')
  clumps(mesh)
  // Climbing roses near the pier.
  for (let j = 0; j < 5; j++) {
    let a = V(-5.65, 0.52, 7.46 + R() * 0.38)
    const H = 1.5 + R() * 2.05
    for (let k = 1; k <= 24; k++) {
      const t = k / 24,
        theta = 5 * t + j * 0.37
      const b = V(
        -4.96 - 0.69 * Math.max(0, 1 - t * 4) + 0.244 * Math.cos(theta),
        0.52 + H * t,
        7.8 + 0.233 * Math.sin(theta),
      )
      twig('Bark', a, b, 0.008, 0.006)
      const q = b.clone().add(V(D() * 0.36, 0.08, D() * 0.33))
      spray(b, q, 5, 0.118)
      if (R() < 0.06) flower(q, 0.057, true)
      a = b
    }
  }
  await progress('Opening the canopy…')
  // Forking cherry, short flowering spurs.
  const trunk = [
    [-6.22, 0.45, 6.66],
    [-6.11, 1.03, 6.68],
    [-6.03, 1.55, 6.73],
    [-6.08, 1.95, 6.62],
    [-5.89, 2.34, 6.55],
    [-5.62, 2.64, 6.42],
  ]
  const curve = new T.CatmullRomCurve3(trunk.map((p) => V(...p)))
  const g = new T.TubeGeometry(curve, 36, 1, 28, false)
  for (let j = 0; j <= 36; j++)
    for (let k = 0; k <= 28; k++) {
      const i = j * 29 + k,
        c = curve.getPointAt(j / 36),
        r =
          (0.181 - 0.0028 * j + 0.12 * Math.exp(-j / 3)) *
          (1 + 0.075 * Math.sin(k * 1.57 + j * 0.07) + 0.06 * D())
      const q = V().fromBufferAttribute(g.attributes.position, i).sub(c).multiplyScalar(r).add(c)
      g.attributes.position.setXYZ(i, ...q.toArray())
    }
  geo('Bark', g, 0, 0, 0)
  for (let j = 0; j < 9; j++) {
    const a = curve.getPointAt(j === 0 ? 0.64 : 1),
      b = a.clone().add(V(0.52 + D() * 1.4, 0.21 + R() * 0.88, D() * 1.9))
    twig('Bark', a, b, 0.068, 0.042, 11)
    for (let k = 0; k < 4; k++) {
      const c = b.clone().add(V(0.31 + D() * 1.24, 0.14 + R() * 0.58, D() * 1.65))
      twig('Bark', b, c, 0.029, 0.013, 8)
      for (let n = 0; n < 5; n++) {
        const p = b.clone().lerp(c, 0.24 + 0.76 * R()),
          q = p.clone().add(V(D() * 0.88, D() * 0.77, D() * 0.84))
        twig('Bark', p, q, 0.009, 0.002)
        spray(p, q, 6, 0.105)
        for (let h = 0; h < 4; h++) {
          const l = p.clone().lerp(q, 0.28 + 0.72 * R()),
            m = l.clone().add(V(0.15 * D(), 0.14 * D(), 0.15 * D()))
          twig('Stem', l, m, 0.0015)
          flower(m, 0.023 + 0.024 * R(), false)
        }
      }
    }
  }
  for (let j = 0; j < 119; j++)
    blade(
      R() < 0.5 ? 'Blossom' : 'Milk',
      V(-5.24 + R() ** 2 * 2.12, 0.012, 4.08 + R() * 4.6),
      rad(R() * P).multiplyScalar(0.026),
      0.013,
      0.002,
      0.005,
      3,
      true,
    )

  // Loose drifts above the lower foliage. Keep the bird sight line open.
  for (const [z0, hh] of [
    [7.62, 1.39],
    [6.15, 1.31],
    [5.75, 1.55],
    [4.29, 1.23],
    [3.65, 1.53],
    [2.26, 1.35],
  ]) {
    for (let j = 0; j < 8; j++) {
      const a = V(-5.76, 0.58, z0),
        p = V(-5.47 + D() * 0.54, hh + D() * 0.41, z0 + D() * 0.57)
      const b = a.clone().lerp(p, 0.76)
      spray(a, b, 10, 0.143)
      twig('Stem', b, p, 0.004, 0.002)
      flower(p, 0.041 + R() * 0.045, true)
    }
  }
  // A limb from the same tree filters sun above the pier.
  let start = curve.getPointAt(0.96)
  for (const end of [
    V(-5.34, 2.91, 7.15),
    V(-4.58, 3.39, 8.02),
    V(-4.07, 3.65, 9.09),
    V(-3.38, 3.61, 10.03),
  ]) {
    twig('Bark', start, end, 0.047, 0.033, 9)
    for (let k = 0; k < 7; k++) {
      const a = start.clone().lerp(end, k / 7),
        b = a.clone().add(V((k % 2 ? 1 : -1) * (0.32 + 0.63 * R()), D() * 0.61, R() * 0.66))
      twig('Bark', a, b, 0.016, 0.005)
      for (let j = 0; j < 6; j++) {
        const p = a.clone().lerp(b, 0.27 + 0.72 * R()),
          q = p.clone().add(V(0.66 * D(), D() * 0.45, 0.7 * D()))
        spray(p, q, 8, 0.143)
        if (R() < 0.56) flower(q, 0.044, false)
      }
    }
    start = end
  }
  await progress('Planting the borders…')
  groundCover(mesh, palette)
  await progress('Growing the orchard…')
  orchard({ mesh, palette })
  await progress('Finishing the beds…')
  conservatory({ mesh, geo, twig, box, palette, flower, blade, spray })
  for (const [m, { p, i, uv }] of Object.entries(buffers)) {
    const g = new T.BufferGeometry()
    if (uv && uv.length * 3 !== p.length * 2) throw Error('UV discontinuity ' + m)
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(i)
    normals(g)
    const mat = new T.MeshStandardMaterial({
      color: palette[m],
      side: T.DoubleSide,
      roughness: m === 'Fillet' ? 0.28 : m === 'Flax' || m === 'Shell' ? 0.35 : 0.65,
      metalness: m === 'Fillet' ? 0.78 : 0.02,
    })
    const o = new T.Mesh(g, mat)
    if (finishes[m]) {
      o.userData.finish = finishes[m]
      mat.roughness = finishes[m][1]
    } else if (uv)
      o.userData.species = ['Vinca', 'SpringLeaf', 'RoseLeaf'].includes(m)
        ? 'vinca'
        : m === 'Fern'
          ? 'fern_02'
          : m.startsWith('Tree')
            ? 'elm'
            : m.startsWith('Frond')
              ? 'jacaranda'
              : 'shrub_03'
    o.name = 'Rose walk/' + m
    o.castShadow = !['RidgeBark', 'TreeVale', 'TreeSilver', 'TreeSunlit', 'TreeCypress'].includes(m)
    o.receiveShadow = true
    if (!o.castShadow) o.userData.exterior = true
    root.add(o)
  }
}
