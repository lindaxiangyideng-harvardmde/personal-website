// Shared texture coordinates in metres. Cycles flips image V at import.
import * as T from 'three'
export const palette = {
  Ivory: ['stone', 0.46, 0.29, 0.46],
  Shell: ['stone', 0.39, 0.33, 0.64],
  Honey: ['stone', 0.53, 0.42, 0.77],
  Vein: ['stone', 0.52, 0.27, 0.64],
  Bark: ['bole', 0.76, 0.85, 0.94],
  Flax: ['marble', 0.25, 0.31, 0.52],
  Chalk: ['marble', 0.22, 0.26, 0.48],
  Buff: ['marble', 0.28, 0.29, 0.48],
}
// Use the actual stone joints rather than allowing the source tile seams
// to run across mouldings or appear in the middle of another slab.
const tiles = [
  [0.072, 0.213, 0.454, 0.435],
  [0.48, 0.22, 0.68, 0.428],
  [0.32, 0.46, 0.575, 0.669],
  [0.613, 0.46, 0.895, 0.664],
  [0.36, 0.705, 0.64, 0.97],
  [0.69, 0.705, 0.936, 0.969],
  [0.36, 0.012, 0.63, 0.19],
]
export function mapping(m, g, ps, c) {
  if (!palette[m]) return
  const uv = [],
    n = g.attributes.normal,
    local = g.attributes.uv
  const slab = palette[m][0] === 'marble'
  const j = Math.round((c.z - 4.125) / 0.75),
    i = Math.round((c.x + 5.625) / 0.75)
  const tile = tiles[Math.abs(j * 3 + i * 5) % tiles.length]
  for (let k = 0; k < ps.length; k++) {
    const p = ps[k]
    if (slab) {
      const [a, b, d, e] = tile
      let s = (p.x - c.x) / 0.75 + 0.5,
        t = (p.z - c.z) / 0.75 + 0.5
      if (i % 2) s = 1 - s
      if (j % 2) t = 1 - t
      uv.push(a + (d - a) * s, b + (e - b) * t)
    } else if (m === 'Bark') {
      const tube = g.type === 'TubeGeometry' || g.type === 'SphereGeometry'
      uv.push(
        tube ? local.getY(k) : local.getX(k) * Math.min(1, 6.28 * g.parameters.radiusBottom),
        tube ? -local.getX(k) * 2.72 : -local.getY(k) * g.parameters.height,
      )
    } else if (g.type === 'LatheGeometry') {
      uv.push(local.getX(k), -p.y / 1.7)
    } else {
      const a = Math.abs(n.getX(k)),
        b = Math.abs(n.getY(k)),
        d = Math.abs(n.getZ(k))
      uv.push(
        (a > d && a > b ? p.z : p.x) / 1.26 + (c.z % 1) * 0.23,
        (b > a && b > d ? p.z : -p.y) / 1.26 + (c.x % 1) * 0.1,
      )
    }
  }
  return uv
}
// A single non-shadowing panorama shared by the glass, the water and the gallery.
export function backdrop(root) {
  const g = new T.SphereGeometry(69, 112, 56)
  const p = g.attributes.position,
    uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const t = uv.getX(i) * Math.PI * 2,
      lat = (uv.getY(i) - 0.5) * Math.PI
    const r = 69 * Math.cos(lat)
    p.setXYZ(i, Math.sin(t) * r, 1.23 + 78 * Math.sin(lat), -Math.cos(t) * r)
    uv.setXY(i, 0.7 + t / (Math.PI * 2), 0.5 - lat / Math.PI)
  }
  const o = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffffff, fog: false, side: T.DoubleSide }))
  o.name = 'Rose walk/Vista'
  root.add(o)
}
