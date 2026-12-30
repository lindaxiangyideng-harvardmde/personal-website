import * as T from 'three'
// Secondary joinery belongs to the hall. Keep the glazed side lights and
// a completely open centre for the view of the far shore.
export function joinery({ geo, twig, box }) {
  const V = (...a) => new T.Vector3(...a),
    pi = Math.PI
  const rib = (m, path, r, count = 24) =>
    geo(m, new T.TubeGeometry(new T.CatmullRomCurve3(path), count, r, 6, false), 0, 0, 0)
  function spandrel(x, y, width, rise, cap, z, depth, material) {
    const profile = new T.Shape()
    profile.moveTo(-width, y)
    for (let j = 1; j <= 48; j++) {
      const a = (j * pi) / 48
      profile.lineTo(-width * Math.cos(a), y + rise * Math.sin(a))
    }
    profile.lineTo(width, cap)
    profile.lineTo(-width, cap)
    profile.closePath()
    const stone = new T.ExtrudeGeometry(profile, { depth, bevelEnabled: false })
    geo(material, stone, x, 0, z)
  }
  spandrel(0, 3.29, 2.65, 2.65, 6.12, -13.135, 0.265, 'Honey')
  for (const s of [-1, 1]) {
    box('Ivory', s * 2.78, 4.707, -12.988, 0.363, 2.812, 0.315, 0.017)
    for (const x of [3.815, 5.916]) {
      spandrel(s * x, 3.58, 0.94, 1.42, 5.18, -13.12, 0.267, 'Ivory')
      for (const side of [-1, 1]) {
        const px = s * (x + side * 0.966)
        box('Shell', px, 2.859, -12.919, 0.134, 4.56, 0.212, 0.012)
        for (const y of [1.07, 3.56, 3.68, 4.98])
          box('Honey', px, y, -12.894, 0.212, 0.075, 0.278, 0.009)
      }
    }
    box('Honey', s * 4.933, 5.594, -13.086, 4.08, 0.845, 0.3)
    for (const [y, w, h, m] of [
      [5.31, 0.36, 0.08, 'Shell'],
      [5.87, 0.38, 0.09, 'Shell'],
      [5.974, 0.441, 0.084, 'Ivory'],
      [5.398, 0.346, 0.02, 'Fillet'],
    ]) {
      box(m, s * 4.925, y, -13.058, 4.15, h, w, 0.005)
    }
    // A turned stone rosette and a leaf stem at each springing.
    for (const [x, y, r] of [
      [2.164, 5.475, 0.338],
      [4.845, 5.604, 0.226],
    ]) {
      for (const f of [1, 0.73])
        geo('Ivory', new T.TorusGeometry(r * f, 0.021, 6, 40), s * x, y, -12.788)
      for (let j = 0; j < 8; j++) {
        const a = pi * 0.25 * j
        const g = new T.SphereGeometry(0.078, 8, 6).scale(r * 1.4, r * 3.37, 0.6).rotateZ(-a)
        geo('Shell', g, s * x + Math.sin(a) * r * 0.322, y + Math.cos(a) * r * 0.322, -12.775)
      }
    }
    // The portal ring has a recessed joint between dressed voussoirs.
    for (let j = 0; j < 9; j++) {
      const t = ((0.5 + j) * pi) / 18
      const p = (r) => V(s * r * Math.cos(t), 3.29 + r * Math.sin(t), -12.683)
      twig('Honey', p(2.484), p(2.788), 0.013)
    }
    // Narrow panels pick up the raking sunlight instead of a dark blank rail.
    if (s > 0)
      for (let k = 0; k < 3; k++) {
        const bottom = k * 0.035
        box(
          k === 1 ? 'Fillet' : 'Ivory',
          0,
          6.212 + bottom,
          -12.881,
          13.54,
          0.029,
          0.51 - 0.022 * k,
          0.004,
        )
      }
  }
  // The sill beyond the arch sits outside the gallery floor.
  box('Honey', 0, -0.112, -13.89, 8.47, 0.22, 1.82, 0.015)
  box('Ivory', 0, 0.035, -14.53, 7.29, 0.14, 0.335, 0.012)
  box('Ivory', 0, 0.747, -14.53, 7.29, 0.098, 0.296, 0.011)
  box('Honey', 0, 0.65, -14.53, 7.27, 0.088, 0.213, 0.012)
  for (let i = -12; i <= 12; i++) {
    const profile = [
      [0.079, 0.09],
      [0.077, 0.14],
      [0.056, 0.18],
      [0.047, 0.24],
      [0.068, 0.34],
      [0.078, 0.409],
      [0.078, 0.45],
      [0.048, 0.501],
      [0.044, 0.556],
      [0.071, 0.61],
      [0.075, 0.65],
    ]
    geo(
      'Shell',
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        12,
      ),
      i * 0.288,
      0,
      -14.53,
    )
  }
  // Slim glazing bars and rolled edges repeat the curve of the roof.
  for (const s of [-1, 1]) {
    const px = s * 4.96
    for (const z of [-7.8, -2.6, 2.6, 7.8]) {
      if (s < 0 && z === 7.8) continue
      const p = [
        [0.195, 0.375],
        [0.202, 0.418],
        [0.193, 0.45],
        [0.192, 0.505],
        [0.162, 3.497],
        [0.162, 3.546],
        [0.167, 3.58],
        [0.173, 3.615],
        [0.185, 3.642],
        [0.187, 3.696],
      ]
      const g = new T.LatheGeometry(
        p.map((pair) => new T.Vector2(...pair)),
        120,
      )
      const pos = g.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i),
          x = pos.getX(i),
          z = pos.getZ(i)
        if (y > 0.47 && y < 3.511) {
          const f = 1 - 0.035 * (0.5 + 0.5 * Math.cos(20 * Math.atan2(x, z)))
          pos.setXYZ(i, f * x, y, f * z)
        }
      }
      geo('Ivory', g, px, 0, z)
      for (const [y, r, thick] of [
        [3.584, 0.167, 0.009],
        [3.597, 0.173, 0.012],
        [3.651, 0.187, 0.008],
        [0.435, 0.2, 0.008],
      ]) {
        geo('Shell', new T.TorusGeometry(r, thick, 6, 40).rotateX(pi * 0.5), px, y, z)
      }
      for (let j = 0; j < 12; j++) {
        const a = (j * pi) / 6
        geo(
          'Honey',
          new T.SphereGeometry(0.036, 8, 5).scale(0.87, 1.9, 1.45).rotateY(a),
          px + 0.2 * Math.sin(a),
          3.853,
          z + 0.2 * Math.cos(a),
        )
      }
    }
  }
  // Decorative scrolls join adjacent roof hoops. Each loop grows from the
  // tension ring, then curls toward the glass instead of filling the view.
  for (const z of [-12.86, -7.8, -2.6, 2.6, 7.8]) {
    for (let i = 0; i < 32; i++) {
      const t = ((i + 0.5) * pi) / 32
      const offset = (a, d) => V(6.98 * Math.cos(a), 5.12 + 3.48 * Math.sin(a) - d, z)
      const points = []
      for (let j = 0; j <= 18; j++) {
        const f = j / 18
        points.push(offset(t + ((f - 0.5) * pi) / 32, 0.14 + 0.081 * Math.cos(f * pi * 2)))
      }
      rib('DarkBronze', points, 0.0115, 16)
      if (i % 2 === 0) geo('Fillet', new T.SphereGeometry(0.029, 7, 5), ...offset(t, 0.102).toArray())
    }
  }
  // Capped beam ends, timber pegs and brass collars along the pergola.
  for (let j = 0; j < 6; j++) {
    const x = -5.95 + j * 0.55
    box('DarkBronze', x, 3.98, 4.119, 0.068, 0.14, 0.043, 0.005)
    box('Fillet', x, 3.98, 4.101, 0.0685, 0.14, 0.013, 0.002)
    for (const z of [3.51, 0.78]) {
      geo('Fillet', new T.SphereGeometry(0.033, 9, 6), x + 0.034, 3.978, z)
      const at = (y, d) => V(x, y, z + d)
      rib(
        'DarkBronze',
        [
          at(3.77, -0.367),
          at(3.755, -0.175),
          at(3.66, -0.055),
          at(3.519, -0.015),
          at(3.442, -0.11),
          at(3.525, -0.177),
          at(3.552, -0.116),
        ],
        0.015,
      )
    }
  }
  // The ends of both cropped brackets have a continuous steel return.
  for (const z of [0.75, 3.5]) {
    box('DarkBronze', -6.931, 1.809, z, 0.134, 2.324, 0.127, 0.008)
    box('Fillet', -6.856, 1.805, z, 0.018, 2.306, 0.063, 0.002)
    geo('Fillet', new T.CylinderGeometry(0.101, 0.112, 0.048, 16), -6.917, 2.889, z)
  }
  box('DarkBronze', -3.32, 3.899, 2.355, 0.084, 0.115, 2.5, 0.008)
  box('DarkBronze', -5.08, 3.907, 3.505, 0.087, 0.133, 0.842, 0.007)
  for (const x of [-3.32, -5.08]) {
    const z = x < -4 ? 3.7 : 2.24
    geo('Fillet', new T.CylinderGeometry(0.04, 0.063, 0.04, 18), x, 3.838, z)
  }
}
