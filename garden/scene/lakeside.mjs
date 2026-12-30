// Forced perspective headland. Stagger the quay so the last villas and
// bell tower stay to one side of the axial view across the lake.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export function lakeside(root) {
  const palette = {
    Limewash: 0xffedd3,
    Ochre: 0xeab477,
    Rose: 0xe0a18b,
    Tile: 0xb76246,
    Brick: 0xce7854,
    Slate: 0x52656b,
    Shutter: 0x455656,
    Bank: 0x657150,
    Rock: 0x827f71,
    Quay: 0xb5a28c,
    Cypress: 0x475d40,
    Olive: 0x758052,
  }
  const batches = {}
  let seed = 513
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function part(k, g, x, y, z) {
    g.translate(x, y, z)
    ;(batches[k] ??= []).push(g.index ? g.toNonIndexed() : g)
  }
  const box = (k, x, y, z, w, h, d) => part(k, new T.BoxGeometry(w, h, d), x, y, z)
  // Small ridges and deep eaves stay legible when the villas are just 20 pixels high.
  function villa(x, y, z, w, d, levels, arcade = false) {
    const h = levels * 0.53,
      wall = ['Limewash', 'Ochre', 'Rose', 'Limewash'][Math.floor(rand() * 4)]
    const tile = rand() < 0.58 ? 'Tile' : 'Brick'
    box(wall, x, y + h / 2, z, w, h, d)
    box('Quay', x, y + 0.06, z, w + 0.045, 0.12, d + 0.045)
    box('Limewash', x, y + h - 0.065, z, w + 0.065, 0.084, d + 0.065)
    box('Shutter', x, y + h - 0.013, z, w + 0.1, 0.027, d + 0.1)
    const roof = new T.CylinderGeometry(0.707, 0.707, 0.36, 4).rotateY(Math.PI / 4)
    const p = roof.attributes.position
    for (let i = 0; i < p.count; i++) {
      const high = p.getY(i) > 0
      p.setX(i, p.getX(i) * (high ? w * 0.56 : w + 0.16))
      p.setZ(i, p.getZ(i) * (high ? 0.065 : d + 0.13))
    }
    roof.computeVertexNormals()
    part(tile, roof, x, y + h + 0.18, z)
    box(tile, x, y + h + 0.36, z, w * 0.58, 0.048, 0.083)
    box(wall, x - w * 0.27, y + h + 0.31, z - 0.13, 0.13, 0.52, 0.13)
    box(tile, x - w * 0.27, y + h + 0.58, z - 0.13, 0.17, 0.056, 0.17)
    const face = z + d / 2
    for (let j = 0; j < levels; j++) {
      const py = y + j * 0.53 + 0.27
      for (let i = -1; i <= 1; i++) {
        const px = x + i * w * 0.308
        if (!j && arcade) {
          box('Shutter', px, py - 0.06, face, 0.33, 0.34, 0.028)
          part('Shutter', new T.CircleGeometry(0.165, 12), px, py + 0.103, face + 0.016)
          box('Limewash', px - 0.2, py, face + 0.046, 0.064, 0.52, 0.09)
        } else {
          box('Shutter', px, py, face, 0.145, 0.276, 0.032)
          box('Limewash', px, py - 0.144, face + 0.024, 0.207, 0.034, 0.066)
          if (j && i === 0) {
            box('Limewash', px, py - 0.184, face + 0.07, 0.39, 0.05, 0.17)
            box('Cypress', px, py - 0.118, face + 0.141, 0.37, 0.103, 0.054)
          }
        }
      }
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          box('Shutter', x + (s * w) / 2, py, z + t * d * 0.22, 0.025, 0.26, 0.125)
    }
  }
  function grove(x, y, z, h) {
    const r = 0.058 * h + 0.055
    for (let j = 0; j < 3; j++) {
      const f = 1 - 0.23 * j
      part(
        j === 2 ? 'Olive' : 'Cypress',
        new T.SphereGeometry(1, 7, 6).scale(r * f, h * 0.312, r * f),
        x + 0.024 * j,
        y + h * (0.3 + 0.193 * j),
        z,
      )
    }
  }
  function shrubs(x, y, z, r) {
    for (let k = 0; k < 5; k++) {
      const size = r * (0.44 + 0.46 * rand())
      part(
        k % 3 ? 'Olive' : 'Cypress',
        new T.DodecahedronGeometry(size).rotateX(rand() * 3),
        x + r * (rand() - 0.5),
        y + rand() * r * 0.69,
        z + rand() * 0.28,
      )
    }
  }
  // Three terraces wind up the promontory. Break the roofline with gardens,
  // and reserve the last spur for the trees rather than another house.
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 8; i++) {
      const x = 1.27 - i * 1.87 - row * 1.73
      const z = -40 - row * 4 - i * 0.69 + 0.54 * Math.sin(i * 1.55 + row)
      const y = 0.04 + row * 0.76 + i * 0.175 + 0.12 * Math.sin(i * 2.6)
      box('Quay', x, y / 2 - 0.31, z - 1.24, 1.895, y + 0.62, 4.16)
      if (!row || !i) {
        for (let j = 0; j < 6; j++) {
          const a = x - 0.94 + j * 0.36,
            b = z + 1.26 + 0.39 * Math.sin(i + j * 0.64)
          const h = y + 0.87 + 0.29 * Math.cos(i * 7 + j * 3)
          part(
            j % 2 ? 'Quay' : 'Rock',
            new T.DodecahedronGeometry(1).rotateZ(rand()).scale(0.33, h * 0.27, 0.29),
            a,
            h * 0.75 - 0.91,
            b,
          )
          shrubs(a, h - 0.98, b + 0.18, 0.2 + rand() * 0.26)
        }
      }
      if (!i) {
        for (let j = 0; j < 7; j++) {
          const a = x + 0.79 + 0.39 * Math.sin(j * 0.58),
            b = z + 1 - j * 0.64
          part(
            'Rock',
            new T.DodecahedronGeometry(0.49).scale(1, 0.91 + y * 0.58, 1),
            a,
            y * 0.55 - 0.22,
            b,
          )
          shrubs(a, y - 0.03, b, 0.52)
        }
      }
      if (!row && i === 0) {
        grove(x - 0.4, y, z, 1.92)
        grove(x + 0.11, y, z - 0.43, 1.36)
        shrubs(x, y, z + 0.36, 0.62)
      } else if (row === 1 && i === 2) {
        shrubs(x, y, z, 0.77)
      } else if ((row === 1 && i === 4) || (row === 2 && i === 1)) {
        for (let j = 0; j < 4; j++) grove(x - 0.64 + j * 0.43, y, z + rand(), 1.23 + rand() * 1.65)
      } else {
        villa(
          x,
          y,
          z - 0.46 - rand() * 0.56,
          1.37 + rand() * 0.32,
          1.25,
          2 + Number((i + row) % 3 === 1 && (row > 0 || i > 1)),
          !row,
        )
      }
      if ((row + i) % 3 !== 0) grove(x - 0.84, y, z + 0.47, 1.28 + rand() * 1.37)
      shrubs(x - 0.64, y, z + 0.78, 0.27 + 0.43 * rand())
      shrubs(x + 0.53, y, z + 0.42, 0.31)
    }
  }
  // Continuous planted apron. The last row shares a water datum, even when
  // the silhouette of the point bends away from the arch.
  const bank = new T.PlaneGeometry(1, 1, 156, 12)
  const verts = bank.attributes.position
  function profile(u, t) {
    const x = 3.26 - 18 * u,
      tip = Math.max(0, 1 - u * 7)
    const z = -38.68 - 5.3 * u + 0.49 * Math.sin(22 * u) - tip * tip * 3.15
    const width = 1.42 + 0.44 * Math.sin(u * 17) + 0.14 * Math.sin(53 * u)
    const height = 0.04 + 1.39 * u + 0.14 * Math.sin(23 * u)
    const relief =
      (0.09 * Math.sin(91 * u + 6 * t) + 0.084 * Math.cos(123 * u - 5 * t)) * Math.sin(t * Math.PI)
    return [
      x,
      T.MathUtils.lerp(height, -0.77, t ** 1.37) + relief - tip ** 3 * 0.65 * (1 - t),
      z + width * t,
    ]
  }
  for (let j = 0; j <= 12; j++)
    for (let i = 0; i <= 156; i++) {
      const u = i / 156,
        t = j / 12
      const [a, h, b] = profile(u, t)
      verts.setXYZ(j * 157 + i, a, h, b)
      if (j > 0 && j < 12 && rand() < 0.32) {
        const rock = t > 0.76 || Math.sin(37 * u + 3 * t) > 0.74
        const size = Math.min(0.07 + 0.18 * rand(), 0.78 - h * 0.05 - t * 0.69)
        const k = rock ? (rand() < 0.48 ? 'Quay' : 'Rock') : rand() < 0.4 ? 'Olive' : 'Cypress'
        part(k, new T.IcosahedronGeometry(size, 0).rotateX(rand() * 6).scale(1.28, 0.8, 1), a, h, b)
      }
    }
  // The grid runs east to west. Reverse winding to face the sky.
  for (let i = 0; i < bank.index.count; i += 3) {
    const a = bank.index.getX(i)
    bank.index.setX(i, bank.index.getX(i + 1))
    bank.index.setX(i + 1, a)
  }
  bank.computeVertexNormals()
  part('Bank', bank, 0, 0, 0)
  for (let j = 0; j < 104; j++) {
    const u = rand()
    const [a, h, b] = profile(u, 0.03 + rand() * 0.55)
    shrubs(a, h, b, 0.12 + rand() * 0.29)
    if (j % 9 === 2 && u > 0.06) grove(a, h, b, 0.73 + rand() * 1.31)
  }
  // Uneven silhouettes between the quayside loggia and the upper street.
  for (const [a, b, h] of [
    [-1.51, -39.97, 2.12],
    [-1.84, -39.85, 1.73],
    [-3.43, -40.57, 2.36],
    [0.41, -39.51, 1.65],
    [0.74, -39.29, 1.06],
    [-5.19, -41.84, 2.63],
  ]) {
    grove(a, 0.21, b, h)
    shrubs(a, 0.26, b + 0.16, 0.39)
  }
  const x = -2.98,
    z = -44.58
  // A nave and lower aisle anchor the campanile to the hillside.
  villa(x - 1.39, 1.13, z - 0.69, 1.89, 1.53, 3, true)
  box('Limewash', x, 1.95, z, 0.76, 3.4, 0.76)
  for (const y of [2.31, 3.04, 3.66, 4.46]) box('Ochre', x, y, z, 0.89, 0.09, 0.89)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) box('Limewash', x + 0.295 * a, 4.06, z + 0.295 * b, 0.17, 0.78, 0.17)
  for (const s of [-1, 1]) {
    box('Limewash', x + s * 0.34, 2.1, z + 0.39, 0.061, 1.87, 0.048)
    part('Limewash', new T.RingGeometry(0.21, 0.31, 16, 1, 0, Math.PI), x, 4.17, z + 0.38 * s)
  }
  part('Slate', new T.CylinderGeometry(0.089, 0.168, 0.275, 10), x, 4.09, z)
  box('Limewash', x, 4.54, z, 0.98, 0.088, 0.98)
  part('Slate', new T.ConeGeometry(0.65, 1.27, 4).rotateY(Math.PI / 4), x, 5.13, z)
  part('Ochre', new T.SphereGeometry(0.078, 8, 6), x, 5.8, z)
  part('Slate', new T.CylinderGeometry(0.217, 0.217, 0.035, 20).rotateX(Math.PI / 2), x, 3.35, z + 0.39)
  part(
    'Limewash',
    new T.CylinderGeometry(0.17, 0.17, 0.035, 20).rotateX(Math.PI / 2),
    x,
    3.35,
    z + 0.415,
  )
  for (const [k, list] of Object.entries(batches)) {
    const mat = new T.MeshStandardMaterial({
      color: palette[k],
      roughness: 0.86,
      emissive: 0x28364a,
    })
    const mesh = new T.Mesh(mergeGeometries(list), mat)
    mesh.name = 'Lakeside/Shore' + k
    root.add(mesh)
  }
}
