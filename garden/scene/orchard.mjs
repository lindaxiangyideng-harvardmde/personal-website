// A separate, low-cost layer outside the glass. Boughs and leaf sprays keep
// their orientation in world space, including when viewed from the water.
import * as T from 'three'
const V = (...p) => new T.Vector3(...p),
  Y = V(0, 1, 0)
const radial = (a) => V(Math.cos(a), 0, Math.sin(a))
export function orchard({ mesh, palette }) {
  Object.assign(palette, {
    TreeSunlit: 0xfff4ba,
    TreeVale: 0xadc888,
    TreeSilver: 0x9dd6aa,
    TreeCypress: 0xa2ac8f,
    RidgeBark: 0x796046,
  })
  let seed = 734986
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const delta = () => rnd() - 0.5
  function twig(p, q, r, t) {
    const axis = q.clone().sub(p).normalize()
    const u = V().crossVectors(Y, axis).normalize(),
      v = V().crossVectors(u, axis)
    const points = [],
      indices = []
    for (let j = 0; j < 5; j++) {
      const a = j * 1.256637,
        side = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
      points.push(p.clone().addScaledVector(side, r), q.clone().addScaledVector(side, t))
      const k = j * 2,
        l = (k + 2) % 10
      indices.push(k, l, k + 1, l, l + 1, k + 1)
    }
    mesh('RidgeBark', points, indices)
  }
  function spray(p, d, size, kind) {
    const axis = d.clone().normalize()
    const span = V()
      .crossVectors(axis, Y)
      .normalize()
      .applyAxisAngle(axis, delta() * 2.9)
    const q = p.clone().addScaledVector(axis, size)
    const mid = p.clone().lerp(q, 0.49)
    mid.y += 0.1 * size
    const ps = [],
      uv = [],
      w = size * (0.284 + 0.1 * rnd())
    const u = rnd() < 0.4 ? 0.705 : 0.24,
      width = u > 0.5 ? 0.152 : 0.229
    for (const [j, m] of [p, mid, q].entries()) {
      for (const s of [-1, 1]) {
        ps.push(m.clone().addScaledVector(span, w * s))
        uv.push(u + width * s, 0.661 - j * 0.328)
      }
    }
    mesh(kind, ps, [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4], uv)
  }
  function deciduous(x, z, h, r, lean, count) {
    const root = V(x, -2.7, z)
    const shoulder = V(x + lean * 0.4, -0.9 + h * 0.52, z + delta() * 0.56)
    const crown = V(x + lean, h * 0.84, z + delta() * 0.57)
    twig(root, shoulder, h * 0.034, h * 0.021)
    twig(shoulder, crown, h * 0.022, 0.04)
    for (let i = 0; i < count; i++) {
      const d = radial(i * 2.4 + delta())
      const a = shoulder.clone().lerp(crown, 0.03 + 0.71 * rnd())
      const b = a.clone().addScaledVector(d, r * (0.33 + 0.34 * rnd()))
      b.y += h * (0.015 + rnd() * 0.146)
      const tip = b.clone().addScaledVector(d, r * (0.25 + rnd() * 0.24))
      tip.y += h * (0.15 + rnd() * 0.12)
      twig(a, b, 0.062, 0.037)
      twig(b, tip, 0.038, 0.011)
      for (let j = 0; j < 7; j++) {
        const start = b.clone().lerp(tip, rnd())
        const end = start.clone().addScaledVector(radial(2.4 * j + i), 0.21 + rnd() * r * 0.37)
        end.y += 0.05 + 0.72 * rnd()
        twig(start, end, 0.014, 0.0035)
        const family = rnd() < 0.55 ? 'TreeVale' : 'TreeSilver'
        for (let k = 0; k < 9; k++) {
          const pos = start.clone().lerp(end, 0.17 + 0.83 * rnd())
          const dir = radial(k * 2.4 + i + j + delta())
          dir.y = 0.58 + delta() * 1.63
          const size = (0.435 + 0.49 * rnd()) * Math.min(1.22, r * 0.51)
          spray(pos, dir, size, rnd() < 0.26 ? 'TreeSunlit' : family)
        }
      }
    }
  }
  // The back path is left open to the water. Plane trees flank the two
  // greenhouse returns, with small gaps to let the lake break through.
  for (const args of [
    [-10.7, 8.75, 4.4, 2.1, -0.64, 11],
    [-12, 4.35, 5.8, 2.74, 0.61, 13],
    [-9.74, -1.86, 3.52, 1.86, -0.13, 11],
    [-14.3, -6.61, 6.63, 3.55, 0.87, 12],
    [-9.57, -12.3, 3.99, 2.13, 0.42, 10],
    [-6.41, -17.38, 3.38, 2.5, 0.15, 10],
    [10.7, 6.56, 5.13, 2.79, 0.84, 11],
    [11.2, -1.32, 5.8, 3.04, 0.15, 12],
    [13.74, -9.5, 4.46, 2.84, -0.93, 13],
    [8.62, -15.54, 3.67, 2.41, 0.16, 10],
    [13.36, -16.78, 5.15, 2.87, 0.86, 10],
  ])
    deciduous(...args)
  for (const [x, z, h, r] of [
    [3.53, -17.3, 2.93, 0.42],
    [4.48, -18.45, 3.77, 0.47],
    [-4.36, -19.14, 4.6, 0.59],
    [-3.14, -20.7, 2.44, 0.375],
    [14.32, -13.89, 3.54, 0.49],
    [9.77, -6.75, 3.2, 0.4],
    [-10.26, -8.27, 3.04, 0.46],
    [-14.81, 1.9, 4.53, 0.6],
  ]) {
    const base = V(x, -2.9, z),
      peak = V(x + 0.071, h, z - 0.028)
    twig(base, peak, 0.117, 0.01)
    for (let j = 0; j < 330; j++) {
      const t = 0.29 + rnd() * 0.71
      const v = radial(j * 2.4 + 0.6 * delta())
      const pos = base.clone().lerp(peak, t)
      const size = r * Math.pow(Math.sin((Math.PI * (t - 0.09)) / 0.93), 0.76) * (0.57 + 0.79 * rnd())
      pos.addScaledVector(v, size * 0.36)
      v.y = 1.44 + rnd() * 1.47
      spray(pos, v, size * 1.83, rnd() < 0.08 ? 'TreeVale' : 'TreeCypress')
    }
  }
}
