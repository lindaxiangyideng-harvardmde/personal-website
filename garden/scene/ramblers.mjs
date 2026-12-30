import { leaflet } from './spring.mjs'
// Compound climbing sprays follow short, bowed canes. Each plant has its own
// seed, so changing the eastern stair planting does not move the western roses.
import * as T from 'three'
const V = (...a) => new T.Vector3(...a),
  Y = V(0, 1, 0),
  tau = 2 * Math.PI
export function ramblers({ mesh, twig, blade, palette }) {
  Object.assign(palette, {
    Porcelain: 0xfff5e1,
    BlushTip: 0xf9d5c7,
    Apricot: 0xf3b596,
    Heart: 0xd78a61,
    NewLeaf: 0xcecd73,
  })
  let seed
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    D = () => R() - 0.5
  function rose(origin, axis, size, open, blushed, near) {
    const right = V().crossVectors(axis, Y).normalize(),
      front = V().crossVectors(axis, right)
    const az = R() * tau,
      count = open < 0.4 ? 7 : near ? 20 : 12
    for (let n = 0; n < count; n++) {
      const f = n / count,
        theta = az + n * 2.39996 + 0.14 * D()
      const r = size * (1 - f * 0.87) * (0.97 + R() * 0.1),
        curl = 0.21 + 0.28 * R(),
        low = 0.15 * D()
      const rows = near ? 5 : 3,
        cols = near ? 7 : 4,
        points = [],
        idx = []
      for (let j = 0; j <= rows; j++) {
        const v = j / rows
        for (let k = 0; k <= cols; k++) {
          const u = (2 * k) / cols - 1,
            t = v * (1 - 0.21 * u * u + 0.025 * Math.sin(u * 8 + theta) * v ** 3)
          const a = theta + u * (0.86 + 0.17 * f) * Math.pow(t, 0.3) + t * 0.23
          const dist =
            r * (0.105 + 0.75 * Math.sin(t * 1.57) + t * t * 0.25 - (1 - open) * 0.76 * t * t * t)
          const height =
            size *
            ((0.8 + 0.14 * f + low) * t +
              0.18 * Math.sin(t * Math.PI) -
              curl * (1 - f) * open * t ** 5 +
              0.077 * u * u * v +
              0.039 * Math.sin(6 * u + theta) * t ** 4 +
              0.033 * u * Math.sin(4 * theta) * v * v)
          points.push(
            origin
              .clone()
              .addScaledVector(right, Math.cos(a) * dist)
              .addScaledVector(front, Math.sin(a) * dist)
              .addScaledVector(axis, height),
          )
          if (k && j) {
            const q = j * (cols + 1) + k
            idx.push(q - cols - 2, q - cols - 1, q, q - cols - 2, q, q - 1)
          }
        }
      }
      mesh(
        f > 0.91 ? 'Heart' : f > 0.67 ? 'Apricot' : blushed || f > 0.58 ? 'BlushTip' : 'Porcelain',
        points,
        idx,
      )
    }
    for (let n = 0; n < 5; n++) {
      const dir = right
        .clone()
        .multiplyScalar(Math.cos(n * 1.257) * size * 0.61)
        .addScaledVector(front, Math.sin(n * 1.257) * size * 0.61)
        .addScaledVector(axis, -size * 0.19)
      blade('Olive', origin, dir, size * 0.14, 0, 0.004, 2)
    }
  }
  function cane(points, seed0, count, near = false, orientation = [0.75, 0.6]) {
    seed = seed0
    const c = new T.CatmullRomCurve3(points.map((a) => V(...a)))
    let last = c.getPoint(0)
    const N = Math.ceil(c.getLength() * 12)
    for (let j = 1; j <= N; j++) {
      const t = j / N,
        p = c.getPoint(t)
      twig('Umber', last, p, 0.007 - 0.004 * t, 0.006 - 0.004 * t, 5)
      last = p
      const angle = j * 2.4 + 0.68 * D()
      const stem = V(Math.sin(angle) * 0.2, 0.05 + R() * 0.12, 0.19 * Math.cos(angle))
      const tip = p.clone().add(stem)
      twig('Moss', p, tip, 0.0029, 0.0015, 4)
      for (let k = 0; k < 7; k++) {
        const a = angle + (k % 2 ? 1 : -1) * (1.25 - k * 0.12)
        const dir = V(Math.sin(a), D() * 0.89 + 0.4, Math.cos(a)).multiplyScalar(0.071 + 0.066 * R())
        const tone = k % 3 ? 'RoseLeaf' : R() < 0.3 ? 'Light' : 'Laurel'
        const origin = p.clone().lerp(tip, 0.28 + 0.12 * k)
        const roll = D() * 2
        if (tone === 'RoseLeaf') {
          R() // keep this cane's other shoots in place
          leaflet(mesh, tone, origin, dir, dir.length() * 0.32, roll, 0.031, near ? 6 : 4)
        } else blade(tone, origin, dir, dir.length() * 0.29, -0.037, 0.009, 4, false, roll)
      }
    }
    for (let j = 0; j < count; j++) {
      const t = 0.12 + (0.85 * (j + R() * 0.79)) / count,
        p = c.getPointAt(t)
      const out = V(
        orientation[0] + 1.2 * D(),
        0.03 + 0.73 * R(),
        orientation[1] + 1.38 * D(),
      ).normalize()
      const tip = p.clone().addScaledVector(out, 0.071 + 0.149 * R())
      twig('Moss', p, tip, 0.004, 0.003)
      const blush = R() < 0.27
      for (let k = 0; k < (j % 3 === 0 ? 3 : 2); k++) {
        const a = k * 2.39 + j
        const offset = V(Math.cos(a) * 0.092, Math.sin(a) * 0.101, 0.077 * D())
        const q = tip.clone().add(offset)
        const axis = out
          .clone()
          .addScaledVector(offset, 5.6)
          .addScaledVector(Y, R() * 0.54)
          .normalize()
        twig('Stem', tip, q, 0.003, 0.0026)
        rose(
          q,
          axis,
          (k === 0 ? 0.076 : k === 1 ? 0.05 : 0.027) * (0.79 + 0.35 * R()),
          k === 2 ? 0.26 : 0.49 + 0.51 * R(),
          blush,
          (near || (q.x < -2.96 && q.z > 2.5 && q.y < 3.7)) && k === 0,
        )
      }
    }
  }
  cane(
    [
      [-5.46, 0.51, 7.73],
      [-5.21, 0.92, 7.96],
      [-5.02, 1.47, 8.04],
      [-5.17, 1.89, 7.99],
      [-5.16, 2.63, 7.93],
      [-4.94, 3.15, 8.04],
    ],
    3444,
    7,
    true,
  )
  cane(
    [
      [-5.66, 0.505, 5.96],
      [-5.59, 1.22, 5.81],
      [-5.26, 1.44, 5.94],
      [-5.03, 1.16, 6.31],
    ],
    7394,
    3,
    true,
  )
  cane(
    [
      [-4.12, 0.51, 0.86],
      [-4.42, 1.57, 0.86],
      [-4.69, 2.57, 0.73],
      [-4.49, 3.42, 0.71],
      [-4.01, 3.87, 0.87],
    ],
    287,
    6,
  )
  cane(
    [
      [3.3, 0.5, 8.36],
      [3.29, 0.91, 8.01],
      [3.12, 0.78, 7.63],
      [3.28, 1.21, 7.07],
    ],
    5018,
    5,
    false,
    [-0.85, 0.33],
  )
  cane(
    [
      [3.21, 0.48, -2.1],
      [3.58, 1.39, -2.9],
      [3.26, 1.22, -3.59],
      [2.88, 0.71, -4.09],
    ],
    401,
    6,
    false,
    [-0.7, 0.6],
  )
  cane(
    [
      [5.76, 0.51, -9.65],
      [5.15, 1.16, -9.32],
      [5.09, 1.87, -8.69],
      [4.93, 2.32, -7.99],
      [4.85, 3.24, -7.94],
      [4.89, 3.84, -7.61],
    ],
    99,
    7,
    false,
    [-0.91, 0.24],
  )
  cane(
    [
      [5.99, 0.52, -11.27],
      [5.73, 1.2, -11.54],
      [5.08, 1.42, -11.78],
      [4.61, 1.26, -11.8],
    ],
    6903,
    4,
    false,
    [-0.64, 0.75],
  )
  // New growth rises beside the lacquered posts, leaving sight lines to
  // both suspended objects and to the lake.
  for (const [points, id, n, facing] of [
    [
      [
        [3.57, 0.51, 7.36],
        [3.5, 0.96, 7.11],
        [3.76, 1.43, 6.75],
        [3.92, 1.78, 6.6],
        [3.91, 2.22, 6.59],
      ],
      736,
      7,
      [-0.84, 0.64],
    ],
    [
      [
        [3.35, 0.51, 6.69],
        [3.28, 0.84, 6.59],
        [3.56, 1.03, 6.49],
        [3.91, 1.21, 6.34],
      ],
      1227,
      6,
      [-0.94, 0.63],
    ],
    [
      [
        [3.37, 0.51, 8.1],
        [3.32, 0.87, 7.64],
        [3.37, 1.1, 7.14],
        [3.57, 1.27, 6.8],
      ],
      642,
      5,
      [-0.64, 0.92],
    ],
    [
      [
        [-3.58, 0.51, 5.06],
        [-3.39, 0.92, 5.46],
        [-3.24, 1.16, 5.54],
        [-3.16, 1.29, 5.84],
      ],
      99,
      4,
      [0.77, 0.65],
    ],
    [
      [
        [-3.46, 0.51, 2.71],
        [-3.22, 0.95, 2.22],
        [-3.51, 1.43, 2.06],
      ],
      127,
      4,
      [0.69, 0.74],
    ],
    [
      [
        [-4.61, 0.51, 2.32],
        [-4.92, 0.98, 2.71],
        [-4.8, 1.73, 2.75],
        [-5.02, 2.41, 2.81],
        [-4.91, 3.32, 2.77],
      ],
      557,
      9,
      [0.5, 0.92],
    ],
    [
      [
        [-3.26, 0.51, 0.87],
        [-3.05, 1.61, 0.77],
        [-3.16, 2.26, 0.87],
        [-3.08, 3.31, 0.82],
        [-3.53, 3.87, 0.79],
      ],
      109,
      6,
      [0.5, 0.92],
    ],
    [
      [
        [5.67, 0.5, -8.06],
        [5.13, 1.29, -7.89],
        [4.86, 1.92, -7.81],
        [4.89, 2.6, -7.61],
      ],
      63,
      5,
      [-0.19, 0.86],
    ],
    [
      [
        [3.41, 0.51, -4.18],
        [3.32, 1.11, -4.43],
        [3.23, 1.51, -4.7],
      ],
      422,
      4,
      [-0.66, 0.84],
    ],
    [
      [
        [-3.06, 0.51, -12.09],
        [-2.61, 1.47, -12.31],
        [-2.87, 2.15, -12.54],
        [-2.77, 3.24, -12.42],
        [-2.21, 4.38, -12.64],
      ],
      473,
      10,
      [0.61, 0.88],
    ],
    [
      [
        [-3.76, 0.47, -11.92],
        [-3.21, 1.02, -11.66],
        [-2.72, 1.67, -11.95],
      ],
      643,
      6,
      [0.1, 0.93],
    ],
    [
      [
        [3.01, 0.51, -9.43],
        [2.77, 1.03, -9.38],
        [2.45, 1.35, -9.57],
      ],
      943,
      5,
      [-0.74, 0.8],
    ],
  ])
    cane(points, id, n, false, facing)

  // The two leading canes share a planter with the original rose. The
  // returning tips thread between the beams instead of floating below them.
  cane(
    [
      [-4.52, 0.51, 2.77],
      [-4.67, 1.32, 2.84],
      [-4.82, 2.44, 2.81],
      [-5.08, 3.21, 2.85],
      [-4.86, 3.69, 3.21],
      [-4.64, 3.84, 3.59],
      [-4.29, 3.95, 3.68],
      [-3.85, 3.97, 3.59],
      [-3.66, 3.79, 3.6],
      [-3.59, 3.31, 3.74],
    ],
    928,
    12,
    true,
    [0.54, 0.91],
  )
  cane(
    [
      [-5.71, 0.51, 3.33],
      [-5.58, 1.29, 3.43],
      [-5.29, 2.27, 3.49],
      [-5.65, 3.1, 3.61],
      [-5.71, 3.59, 3.54],
      [-5.55, 3.93, 3.73],
      [-5.16, 3.93, 3.72],
      [-4.98, 3.74, 3.79],
      [-4.96, 3.46, 3.95],
    ],
    5138,
    9,
    false,
    [0.85, 0.6],
  )
  cane(
    [
      [-4.38, 0.51, 5.54],
      [-4.43, 0.87, 5.69],
      [-4.31, 1.17, 5.73],
      [-4.1, 1.38, 5.45],
      [-3.93, 1.3, 5.06],
    ],
    816,
    4,
    true,
    [0.32, 0.95],
  )
  cane(
    [
      [-4.39, 0.51, 5.62],
      [-4.28, 0.69, 5.91],
      [-4, 0.75, 6.19],
      [-3.76, 0.62, 6.27],
      [-3.54, 0.32, 6.31],
    ],
    9284,
    3,
    true,
    [0.24, 0.87],
  )
  cane(
    [
      [3.72, 0.52, 8.24],
      [3.49, 0.91, 8.47],
      [3.35, 1.18, 8.66],
      [3.44, 1.45, 8.54],
      [3.65, 1.8, 8.17],
    ],
    8171,
    5,
    true,
    [-0.83, 0.59],
  )
  cane(
    [
      [3.62, 0.52, 8.8],
      [3.42, 0.88, 9.08],
      [3.23, 0.72, 9.36],
      [3.11, 0.61, 9.53],
      [3.04, 0.38, 9.44],
    ],
    263,
    4,
    true,
    [-0.9, 0.56],
  )
}
