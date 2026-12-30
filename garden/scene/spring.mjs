import * as T from 'three'
const V = (...p) => new T.Vector3(...p),
  Y = V(0, 1, 0),
  tau = 2 * Math.PI

// Fold each leaf around its midrib. Only sample the inner surface of a
// single scanned leaf. The silhouette, tip and droop are real geometry.
export function leaflet(mesh, m, start, dir, width, roll, drop, rows = 5) {
  const axis = dir.clone().normalize()
  const across = V().crossVectors(axis, Y).normalize().applyAxisAngle(axis, roll)
  const face = V().crossVectors(across, axis).normalize()
  const bend = Math.sin(start.x * 79 + start.y * 147 + start.z * 15)
  const pos = [],
    ix = [],
    uv = []
  for (let j = 0; j <= rows; j++) {
    const t = j / rows,
      arch = Math.sin(t * Math.PI)
    const mid = start
      .clone()
      .addScaledVector(dir, t)
      .addScaledVector(across, width * 0.19 * arch * bend)
    mid.y += width * 0.44 * arch - drop * t * t
    for (let k = -1; k <= 1; k++) {
      const s = k * Math.max(0.003, arch ** 0.78) * (1 + 0.16 * Math.sin(t * 5 + bend))
      const p = mid.clone().addScaledVector(across, width * s)
      p.addScaledVector(face, width * (Math.abs(s) * 0.18 + bend * t * s * 0.31))
      pos.push(p)
      // Scanned blade runs from the lower-left petiole to its upper-right tip.
      uv.push(0.353 + 0.237 * t + 0.022 * s, 0.946 - 0.124 * t + 0.048 * s)
      const b = 3 * j + k + 1
      if (j && k < 1) ix.push(b - 3, b - 2, b, b - 2, b + 1, b)
    }
  }
  mesh(m, pos, ix, uv)
}

// Five separate scalloped petals on a common receptacle. A pale outer rim,
// a warm eye and variable opening angles keep the clusters legible in sun.
export function blossom(mesh, p, size, dir, spin, tone) {
  const r = V().crossVectors(dir, Y).normalize(),
    v = V().crossVectors(dir, r)
  const pos = [],
    ix = [],
    centre = [],
    ci = []
  const cup = 0.23 + 0.17 * Math.sin(8 * spin)
  for (let k = 0; k < 5; k++) {
    const a = spin + (k * tau) / 5 + 0.06 * Math.sin(5 * spin + k)
    const along = r.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
    const side = V().crossVectors(dir, along)
    const i = pos.length
    const radius = size * (0.88 + 0.11 * Math.sin(4 * spin + 2 * k))
    const rise = cup + 0.12 * Math.sin(a * 3)
    for (const [u, w, h] of [
      [0.04, 0, 0.015],
      [0.44, -0.33, 0.07],
      [0.79, -0.43, 0.13],
      [0.99, -0.24, 0.04],
      [0.93, 0, 0],
      [0.99, 0.22, 0.035],
      [0.79, 0.42, 0.1],
      [0.44, 0.31, 0.055],
      [0.59, 0, -0.068],
    ]) {
      pos.push(
        p
          .clone()
          .addScaledVector(along, u * radius)
          .addScaledVector(side, radius * w)
          .addScaledVector(dir, size * (rise * u + h + w * 0.12)),
      )
    }
    for (let j = 0; j < 8; j++) ix.push(i + 8, i + j, i + ((j + 1) % 8))
    centre.push(
      p
        .clone()
        .addScaledVector(along, 0.244 * size)
        .addScaledVector(dir, 0.12 * size),
    )
    ci.push(5, k, (k + 1) % 5)
  }
  centre.push(p.clone().addScaledVector(dir, 0.22 * size))
  mesh(tone, pos, ix)
  mesh('Anther', centre, ci)
}

// Fine secondary spurs emerge from a fork rather than a ball around a tip.
// Work from a private seed to avoid moving existing plants and attachments.
export function pendulous({ mesh, geo, twig }) {
  let state = 7331
  const R = () => (state = (state * 16807) % 2147483647) / 2147483647
  const D = () => R() - 0.5
  function bough(points, r) {
    const c = new T.CatmullRomCurve3(points)
    const tube = new T.TubeGeometry(c, 22, 1, 10, false),
      pos = tube.attributes.position
    for (let j = 0; j <= 22; j++) {
      const centre = c.getPointAt(j / 22)
      for (let i = 0; i <= 10; i++) {
        const id = j * 11 + i
        const p = V()
          .fromBufferAttribute(pos, id)
          .sub(centre)
          .multiplyScalar(r * (0.055 + 0.945 * (1 - j / 22) ** 1.23))
          .add(centre)
        pos.setXYZ(id, p.x, p.y, p.z)
      }
    }
    geo('Bark', tube, 0, 0, 0)
    return c
  }
  for (const [points, radius, n] of [
    [
      [
        [1.665, 2.46, 6.56],
        [1.39, 2.63, 6.75],
        [0.97, 2.82, 6.74],
        [0.72, 2.89, 6.65],
        [0.29, 2.84, 6.5],
        [-0.09, 2.96, 6.43],
      ],
      0.045,
      13,
    ],
    [
      [
        [2.38, 1.66, 6.71],
        [2.39, 2.03, 6.78],
        [2.71, 2.37, 6.93],
        [3.19, 2.62, 6.78],
        [3.63, 2.95, 6.9],
        [3.99, 2.87, 7.1],
      ],
      0.059,
      12,
    ],
    [
      [
        [1.62, 2.45, 6.56],
        [1.19, 2.8, 6.22],
        [0.71, 3.14, 5.98],
        [0.27, 3.29, 5.74],
        [-0.34, 3.34, 5.66],
        [-0.92, 3.21, 5.93],
      ],
      0.044,
      11,
    ],
    [
      [
        [2.95, 2.63, -3.26],
        [3.29, 2.92, -3.08],
        [3.63, 3.12, -2.94],
        [3.98, 3.18, -2.9],
        [4.28, 3.39, -2.84],
      ],
      0.041,
      9,
    ],
  ]) {
    const branch = bough(
      points.map((p) => V(...p)),
      radius,
    )
    for (let j = 0; j < n; j++) {
      const p = branch.getPointAt(0.29 + (0.7 * (j + R() * 0.78)) / n)
      const v = V(-0.17 + D() * 0.4, D() * 0.52 + 0.1, (j % 2 ? 1 : -1) * (0.15 + 0.23 * R()))
      const q = p.clone().add(v)
      const twigline = new T.QuadraticBezierCurve3(
        p,
        p
          .clone()
          .lerp(q, 0.62)
          .add(V(0.018, 0.118, 0.01)),
        q,
      )
      let last = p
      for (let i = 1; i <= 6; i++) {
        const hub = twigline.getPoint(i / 6)
        twig('Umber', last, hub, 0.005 - 0.00055 * i, 0.0044 - 0.00055 * i, 5)
        last = hub
        const a = 2.39 * i + j
        leaflet(
          mesh,
          'SpringLeaf',
          hub,
          V(0.099 * Math.cos(a), 0.038 + D() * 0.115, 0.126 * Math.sin(a)),
          0.029,
          D() * 3,
          0.061,
          4,
        )
        if (i < 3 || R() < 0.19) continue
        const count = 2 + Math.floor(R() * 4)
        for (let k = 0; k < count; k++) {
          const az = a + 2.4 * k
          const stalk = V(Math.cos(az), D() * 1.61 - 0.29, Math.sin(az)).multiplyScalar(
            0.042 + 0.043 * R(),
          )
          const centre = hub.clone().add(stalk)
          twig('Umber', hub, centre, 0.0012, 0.0009, 3)
          blossom(
            mesh,
            centre,
            0.027 + R() * 0.028,
            stalk.normalize(),
            az,
            R() < 0.43 ? 'PetalLight' : R() < 0.78 ? 'PetalPink' : 'PetalDeep',
          )
        }
      }
    }
  }
}
