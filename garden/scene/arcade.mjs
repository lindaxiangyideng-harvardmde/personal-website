import * as T from 'three'
const V = (...a) => new T.Vector3(...a)
const pi = Math.PI

// Longitudinal gallery and terminal fanlights, all sprung from the existing grid.
export function arcade({ geo, twig, box }) {
  function rib(name, points, r, steps = 28, sides = 6) {
    geo(name, new T.TubeGeometry(new T.CatmullRomCurve3(points), steps, r, sides, false), 0, 0, 0)
  }
  const sample = (fn, n = 16) => Array.from({ length: n + 1 }, (_, i) => fn((pi * i) / n))
  function bead(x, y, z, r, mat = 'Fillet') {
    geo(mat, new T.SphereGeometry(r, 10, 7), x, y, z)
  }
  // Incised lines under the vault, with tied spandrels instead of solid partitions.
  const roof = (t, z, offset) => V(6.985 * Math.cos(t), 5.12 + 3.48 * Math.sin(t) - offset, z)
  for (const z of [-12.87, -7.8, -2.6, 2.6, 7.8, 12.87]) {
    rib(
      'DarkBronze',
      sample((t) => roof(t, z, 0.237), 36),
      0.039,
      56,
    )
    rib(
      'Fillet',
      sample((t) => roof(t, z, 0.287), 36),
      0.012,
      56,
    )
    for (let i = 0; i <= 32; i++) {
      const t = (i * pi) / 32
      twig('DarkBronze', roof(t, z, 0.045), roof(t, z, 0.224), 0.011)
      if (i % 4 === 0) bead(...roof(t, z, 0.241).toArray(), 0.052)
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 4.96
    box('Ivory', x, 6.326, 0, 0.315, 0.092, 26, 0.01)
    box('Fillet', x - s * 0.16, 6.37, 0, 0.026, 0.018, 26, 0)
    for (let j = 0; j < 6; j++) {
      const z = -13 + 5.2 * j
      if (!(s < 0 && j === 4)) {
        for (const [y, r, h] of [
          [0.215, 0.275, 0.09],
          [0.362, 0.227, 0.084],
          [0.43, 0.2, 0.04],
          [3.685, 0.19, 0.045],
          [3.785, 0.221, 0.037],
          [3.97, 0.284, 0.041],
        ]) {
          geo('Shell', new T.CylinderGeometry(r, r, h, 32), x, y, z)
        }
        for (const h of [0.447, 3.714])
          geo('Fillet', new T.TorusGeometry(0.19, 0.009, 5, 36).rotateX(pi / 2), x, h, z)
      }
      if (j === 5) continue
      const bay = z + 2.6
      rib(
        'Honey',
        sample((t) => V(x, 4.055 + 2.17 * Math.sin(t), bay + 2.6 * Math.cos(t))),
        0.119,
        40,
      )
      rib(
        'Shell',
        sample((t) => V(x - s * 0.09, 4.06 + 2.065 * Math.sin(t), bay + 2.545 * Math.cos(t))),
        0.045,
        40,
      )
      rib(
        'Fillet',
        sample((t) => V(x - s * 0.136, 4.06 + 2.05 * Math.sin(t), bay + 2.54 * Math.cos(t))),
        0.012,
        40,
      )
      for (const d of [-1, 1]) {
        const centre = bay + d * 2.02
        geo('DarkBronze', new T.TorusGeometry(0.308, 0.029, 6, 32).rotateY(pi / 2), x, 5.94, centre)
        geo(
          'Fillet',
          new T.TorusGeometry(0.241, 0.012, 5, 28).rotateY(pi / 2),
          x - s * 0.024,
          5.94,
          centre,
        )
        const u = bay + d * 2.52
        box('DarkBronze', x, 5.342, u, 0.062, 1.9, 0.078, 0)
        rib(
          'DarkBronze',
          [
            V(x, 4.55, u),
            V(x, 5.26, u - 0.09 * d),
            V(x, 5.56, centre),
            V(x, 6.12, centre - 0.56 * d),
            V(x, 6.285, bay + d * 0.85),
          ],
          0.02,
          18,
        )
      }
    }
    // The open sill is shared by every bay, and catches the light at eye level.
    for (const [h, d] of [
      [0.157, 0.34],
      [0.548, 0.32],
      [0.682, 0.424],
    ])
      box('Ivory', s * 6.91, h, 0, d, 0.057, 26, 0.006)
    box('Fillet', s * 6.74, 0.638, 0, 0.028, 0.022, 26, 0)
    for (let j = 0; j < 10; j++) {
      const z = -11.7 + 2.6 * j
      if (s < 0 && z > 3.8 && z < 9.11) continue
      rib(
        'DarkBronze',
        sample((t) => V(6.93 * s, 3.68 + 1.19 * Math.sin(t), z + 1.24 * Math.cos(t))),
        0.034,
        22,
      )
      rib(
        'Fillet',
        sample((t) => V(6.89 * s, 3.68 + 1.148 * Math.sin(t), z + 1.2 * Math.cos(t))),
        0.012,
        22,
      )
      for (const sign of [-1, 1])
        box('DarkBronze', 6.932 * s, 2.24, z + sign * 0.643, 0.057, 3.08, 0.029, 0)
    }
  }
  // The lake opening is framed by a deep ring of stone with a high glazed fan.
  for (const [y, r, z, w, m] of [
    [3.29, 2.69, -12.91, 0.146, 'Honey'],
    [3.29, 2.52, -12.81, 0.108, 'Ivory'],
    [3.29, 2.38, -12.76, 0.036, 'Fillet'],
    [3.29, 2.86, -12.92, 0.045, 'Shell'],
  ]) {
    rib(
      m,
      sample((t) => V(r * Math.cos(t), y + r * Math.sin(t), z), 32),
      w,
      56,
      10,
    )
  }
  for (const s of [-1, 1]) {
    for (const [w, h, y] of [
      [0.82, 0.21, 0.13],
      [0.684, 0.34, 0.38],
      [0.74, 0.084, 0.59],
      [0.63, 0.24, 3.06],
      [0.82, 0.13, 3.247],
      [0.93, 0.08, 3.37],
    ])
      box('Shell', s * 2.61, y, -12.91, w, h, 0.77, 0.018)
    for (const sign of [-1, 1])
      twig(
        'Ivory',
        V(s * 2.61 + sign * 0.171, 0.6, -12.81),
        V(s * 2.61 + sign * 0.171, 3.01, -12.81),
        0.116,
        0.086,
        18,
      )
    box('Honey', s * 4.89, 5.16, -12.98, 4.28, 0.18, 0.42, 0.012)
    for (const k of [3.81, 5.91]) {
      rib(
        'DarkBronze',
        sample((t) => V(s * k + 0.97 * Math.cos(t), 3.58 + 1.432 * Math.sin(t), -12.81)),
        0.052,
        28,
      )
      for (const d of [-1, 1]) box('DarkBronze', s * k + d * 0.97, 2.11, -12.81, 0.074, 2.97, 0.069, 0)
      for (let n = 1; n < 6; n++) {
        const t = (n * pi) / 6
        twig(
          'DarkBronze',
          V(s * k, 3.61, -12.805),
          V(s * k + 0.96 * Math.cos(t), 3.58 + 1.41 * Math.sin(t), -12.805),
          0.015,
        )
      }
      geo('Fillet', new T.TorusGeometry(0.217, 0.015, 6, 28), s * k, 3.63, -12.795)
    }
  }
  box('Shell', 0, 6.145, -12.96, 13.18, 0.193, 0.35, 0.016)
  box('Fillet', 0, 6.005, -12.79, 12.8, 0.026, 0.082, 0.004)
  for (let j = -8; j <= 8; j++) {
    const t = j * 0.139
    const dx = Math.sin(t),
      dy = Math.cos(t)
    const r = 1 / Math.hypot(dx / 6.58, dy / 2.13)
    twig('DarkBronze', V(0.49 * dx, 6.26 + 0.49 * dy, -12.84), V(r * dx, 6.26 + r * dy, -12.84), 0.023)
  }
  for (const r of [0.46, 0.636])
    rib(
      'Fillet',
      sample((t) => V(r * Math.cos(t), 6.265 + r * Math.sin(t), -12.81)),
      0.036,
      26,
    )
  // Three nosings and a landing finish the previously exposed terrace edge.
  box('Ivory', 4.5, 0.194, -12.2, 3.38, 0.388, 1.36, 0.008)
  for (let j = 0; j < 3; j++) {
    const z = -10.15 - 0.32 - 0.46 * j
    box('Shell', 4.5, 0.13 * (j + 1) - 0.014, z, 3.44, 0.047, 0.498, 0.008)
    box('Fillet', 4.5, 0.13 * (j + 1) - 0.03, z + 0.252, 3.32, 0.01, 0.011, 0)
  }
  for (const s of [-1, 1]) {
    const x = 4.5 + s * 1.76
    for (const z of [-10.41, -11.93]) {
      const y = z < -11 ? 0.39 : 0.082
      box('Honey', x, y + 0.345, z, 0.185, 0.72, 0.185, 0.012)
      box('Ivory', x, y + 0.743, z, 0.242, 0.088, 0.242, 0.013)
      bead(x, y + 0.861, z, 0.079)
    }
    twig('DarkBronze', V(x, 0.83, -10.41), V(x, 1.135, -11.93), 0.042)
    twig('DarkBronze', V(x, 0.136, -10.41), V(x, 0.437, -11.93), 0.032)
    for (let j = 1; j < 7; j++)
      twig(
        'DarkBronze',
        V(x, 0.135 + j * 0.044, -10.41 - j * 0.218),
        V(x, 0.828 + j * 0.044, -10.41 - j * 0.218),
        0.012,
      )
    box('Honey', x, 0.194, -11.93, 0.25, 0.39, 0.25, 0.008)
    box('Honey', x, 0.05, -10.41, 0.25, 0.1, 0.25, 0.008)
  }
  // Vines are trained along the return to the column and the terrace handrail.
  const rail = -11.86
  for (const x of [2.78, 3.64, 4.5, 5.36, 6.22]) {
    box('Shell', x, 0.88, rail, 0.134, 0.986, 0.143, 0.009)
    box('Honey', x, 0.504, rail, 0.19, 0.208, 0.213, 0.005)
    box('Ivory', x, 1.26, rail, 0.21, 0.071, 0.21, 0.007)
    bead(x, 1.477, rail, 0.068)
  }
  box('DarkBronze', 4.5, 1.404, rail, 3.65, 0.063, 0.142, 0.004)
  box('Fillet', 4.5, 1.444, rail, 3.65, 0.016, 0.141, 0.004)
  box('Shell', 4.5, 0.466, rail, 3.66, 0.138, 0.192, 0.006)
  for (let j = 0; j < 4; j++) {
    const x = 3.21 + j * 0.86
    geo('DarkBronze', new T.TorusGeometry(0.174, 0.012, 6, 28), x, 0.945, rail + 0.035)
    for (const side of [-1, 1]) {
      rib(
        'DarkBronze',
        [
          V(x, 0.945, rail + 0.03),
          V(x + side * 0.18, 1.045, rail + 0.03),
          V(x + side * 0.272, 1.254, rail + 0.03),
          V(x + side * 0.365, 1.307, rail + 0.03),
        ],
        0.01,
        10,
      )
      rib(
        'DarkBronze',
        [
          V(x, 0.945, rail + 0.03),
          V(x + side * 0.18, 0.846, rail + 0.03),
          V(x + side * 0.272, 0.628, rail + 0.03),
          V(x + side * 0.365, 0.55, rail + 0.03),
        ],
        0.01,
        10,
      )
    }
  }
  for (const z of [-9.95, -9.32, -8.69, -8.06]) {
    twig('DarkBronze', V(5.08, 0.02, z), V(5.08, 3.15, z), 0.014)
    bead(5.08, 3.15, z, 0.029)
    twig('DarkBronze', V(5.08, 0.46, z), V(5.48, 0.46, z), 0.023)
    geo('Fillet', new T.CylinderGeometry(0.036, 0.062, 0.075, 16), 5.08, 0.045, z)
  }
  for (const y of [1.12, 1.83, 2.54, 3.11])
    twig('DarkBronze', V(5.08, y, -9.95), V(5.08, y, -7.85), 0.011)
  for (const s of [-1, 1]) {
    box('DarkBronze', s * 5.89, 4.97, -12.82, 1.96, 0.054, 0.08, 0.006)
    for (const x of [3.81, 5.91]) {
      for (const y of [3.63, 1.18]) {
        box('DarkBronze', x * s, y, -12.817, 1.99, 0.043, 0.067, 0)
      }
    }
  }
  // Slim braces at the pergola return. Seat the ends into the side arcade.
  for (const z of [0.75, 3.5]) {
    box('DarkBronze', -4.95, 3.786, z, 4.1, 0.078, 0.121, 0.006)
    box('Fillet', -4.95, 3.84, z, 4.1, 0.018, 0.129, 0.003)
    rib(
      'DarkBronze',
      [V(-6.93, 2.82, z), V(-6.82, 3.31, z), V(-6.48, 3.655, z), V(-5.9, 3.751, z)],
      0.035,
    )
    geo('Fillet', new T.TorusGeometry(0.16, 0.014, 6, 24), -6.66, 3.53, z)
  }
  twig('DarkBronze', V(-3.11, 3.81, 0.75), V(-3.11, 3.81, 3.5), 0.047)
  twig('DarkBronze', V(-3.11, 3.98, 3.5), V(-3.11, 8.03, 2.6), 0.011)
  for (const x of [-6.19, -3.11]) {
    for (const [h, r, w] of [
      [0.079, 0.16, 0.155],
      [0.18, 0.117, 0.051],
      [0.248, 0.097, 0.066],
      [3.552, 0.095, 0.033],
      [3.653, 0.129, 0.106],
      [3.723, 0.155, 0.042],
    ]) {
      geo(h < 0.155 ? 'Honey' : 'DarkBronze', new T.CylinderGeometry(r, r, w, 24), x, h, 0.75)
    }
  }
  // Old gold fasteners accent the handrails rather than drawing a full border.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) bead(4.5 + 1.76 * s, 0.835 + 0.086 * i, -10.41 - 0.435 * i, 0.046)
    for (const h of [0.16, 0.636]) box('Honey', s * 2.62, h, -12.91, 0.89, 0.045, 0.813, 0.006)
  }
}
