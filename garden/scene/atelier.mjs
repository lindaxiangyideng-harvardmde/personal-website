import { poolZ, poolHalfLength } from './court.mjs'
import { belvedere } from './belvedere.mjs'
// Additional fabrication details on the existing conservatory grid, in metres.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const pi = Math.PI
const finishes = {
  StairFace: [0xc6a77d, 0.62, 0.01, ['stone', 0.62, 0.25, 0.58]],
  Limestone: [0xe9d6bc, 0.49, 0.015, ['stone', 0.49, 0.26, 0.55]],
  Cutstone: [0xffedd6, 0.43, 0.018, ['stone', 0.43, 0.19, 0.43]],
  OakFace: [0xe6c39c, 0.44, 0.015, ['oak', 0.44, 0.33, 0.96]],
  Oxide: [0x39554d, 0.39, 0.39],
  Satin: [0xbe9053, 0.32, 0.73],
  Recess: [0x514536, 0.62, 0.12],
}
export function atelier(root, through = false) {
  const batches = {}
  function add(key, g, x, y, z, axis) {
    if (g.index) g = g.toNonIndexed()
    const uv = g.attributes.uv,
      p = g.attributes.position
    if (finishes[key][3]) {
      for (let j = 0; j < p.count; j += 3) {
        const n = new T.Vector3().fromBufferAttribute(g.attributes.normal, j)
        const v = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)]
        const dominant = v.indexOf(Math.max(...v))
        const a = axis ?? (dominant === 0 ? 2 : 0)
        const b = dominant === a ? (a + 1) % 3 : 3 - a - dominant
        for (let k = j; k < j + 3; k++) {
          const q = [p.getX(k) + x, p.getY(k) + y, p.getZ(k) + z]
          if (axis != null)
            uv.setXY(
              k,
              (dominant === a ? q[(a + 2) % 3] : q[a]) / 1.8 + 0.17 * z,
              q[b] / 0.46 + 0.39 * x,
            )
          else uv.setXY(k, q[a] / 1.42 + 0.31 * z, q[b] / 1.42 + 0.26 * x)
        }
      }
    }
    g.translate(x, y, z)
    ;(batches[key] ??= []).push(g)
  }
  function box(k, x, y, z, w, h, d, r = 0, axis) {
    add(k, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), x, y, z, axis)
  }
  function pin(x, y, z, r = 0.014) {
    add('Satin', new T.CylinderGeometry(r, r * 1.12, 0.011, 8).rotateX(pi / 2), x, y, z)
  }
  // A swept annular section with eased arrises. Side arches rotate into YZ.
  function band(k, x, y, z, rx, ry, width, depth, num, side = 0, gap = 0.003) {
    for (let i = 0; i < num; i++) {
      const shape = new T.Shape(),
        steps = Math.max(3, Math.ceil(56 / num))
      for (const outside of [0, 1]) {
        for (let j = 0; j <= steps; j++) {
          const t =
            ((i + (outside ? 1 - j / steps : j / steps)) * pi) / num +
            gap * (1 - 2 * (outside ? 1 - j / steps : j / steps))
          const a = (rx + width * outside) * Math.cos(t),
            b = (ry + width * outside) * Math.sin(t)
          if (!outside && !j) shape.moveTo(a, b)
          else shape.lineTo(a, b)
        }
      }
      shape.closePath()
      const g = new T.ExtrudeGeometry(shape, {
        depth,
        bevelThickness: 0.002,
        bevelSize: 0.002,
        bevelSegments: 1,
      })
      if (side) g.rotateY((-side * pi) / 2)
      add(k, g, x, y, z)
    }
  }
  // Dressed stone after the curve of the lake opening. No bar across the view.
  band('Limestone', 0, 3.29, -12.738, 2.455, 2.455, 0.294, 0.059, 21)
  band('Cutstone', 0, 3.29, -12.705, 2.402, 2.402, 0.069, 0.06, 1, 0, 0)
  band('Satin', 0, 3.29, -12.687, 2.757, 2.757, 0.014, 0.019, 1, 0, 0)
  band('Cutstone', 0, 3.29, -12.774, 2.783, 2.783, 0.085, 0.073, 1, 0, 0)
  for (const s of [-1, 1]) {
    for (const x of [3.815, 5.916]) {
      band('Cutstone', s * x, 3.58, -12.855, 0.995, 1.467, 0.076, 0.052, 9)
      for (const side of [-1, 1]) box('Oxide', s * x + side * 0.944, 2.1, -12.76, 0.021, 3.01, 0.036)
    }
    box('Cutstone', s * 2.61, 1.8, -12.776, 0.295, 2.44, 0.185, 0.013)
    box('Satin', s * 2.61, 2.96, -12.672, 0.35, 0.022, 0.025)
    // Continuous reveals in the two long arcades.
    for (let j = -2; j <= 2; j++) {
      band('Limestone', s * 4.85, 4.06, 5.2 * j, 2.53, 2.09, 0.192, 0.054, 13, s)
      band('Cutstone', s * 4.822, 4.06, 5.2 * j, 2.51, 2.067, 0.045, 0.041, 1, s, 0)
    }
    for (const z of [-7.8, -2.6, 2.6, 7.8]) {
      const x = s * 4.96
      for (const [y, w, h, k] of [
        [0.246, 0.563, 0.039, 'Cutstone'],
        [0.278, 0.52, 0.018, 'Limestone'],
        [3.978, 0.605, 0.065, 'Cutstone'],
        [4.058, 0.69, 0.047, 'Limestone'],
      ])
        box(k, x, y, z, w, h, w, 0.006)
      for (const y of [0.392, 3.758]) {
        add('Satin', new T.CylinderGeometry(0.226, 0.226, 0.012, 36), x, y, z)
      }
      // Tapered bronze shoes at the foot of each roof upright.
      box('Oxide', x, 6.63, z, 0.173, 0.155, 0.18, 0.009)
      box('Satin', x, 6.71, z, 0.179, 0.014, 0.185)
    }
    // Window rebates and horizontal weather stops at the glass edge.
    for (let j = 0; j < 10; j++) {
      const z = -11.7 + j * 2.6
      box('Oxide', s * 6.942, 1.37, z, 0.081, 0.058, 2.51, 0.006)
      box('Satin', s * 6.897, 1.389, z, 0.012, 0.011, 2.51)
      for (const offset of [-1.223, 1.223]) {
        box('Oxide', s * 6.932, 2.586, z + offset, 0.056, 2.38, 0.034)
        box('Satin', s * 6.9, 2.59, z + offset, 0.012, 2.36, 0.01)
      }
    }
  }
  // Pair each main bow with a thin inner flange and bolted splice plates.
  for (const z of [-12.86, -7.8, -2.6, 2.6, 7.8, 12.86]) {
    band('Oxide', 0, 5.12, z - 0.051, 6.922, 3.141, 0.055, 0.102, 1, 0, 0)
    for (let i = 2; i <= 14; i += 2) {
      const t = (i * pi) / 16,
        x = 6.985 * Math.cos(t),
        y = 5.12 + 3.48 * Math.sin(t)
      const a = Math.atan2(-3.48 * Math.cos(t), 6.985 * Math.sin(t))
      add('Oxide', new T.BoxGeometry(0.16, 0.294, 0.093).rotateZ(a), x, y - 0.145, z)
      for (const dx of [-0.045, 0.045])
        pin(x + dx * Math.cos(a), y - 0.145 + dx * Math.sin(a), z + 0.052, 0.016)
    }
  }
  // Replace only the stock oak cuts. No changes to pendant origins or wiring.
  root.remove(root.getObjectByName('Joinery/Oak'))
  for (let j = 0; j < 6; j++) {
    const x = -5.95 + 0.55 * j
    box('OakFace', x, 3.98, 2.18, 0.071, 0.138, 3.9, 0.006, 2)
    box('Oxide', x, 3.98, 4.133, 0.08, 0.142, 0.022, 0.004)
    pin(x, 3.98, 4.149, 0.018)
  }
  for (const z of [0.75, 3.5]) {
    box('OakFace', -4.65, 3.89, z, 3.2, 0.13, 0.145, 0.007, 0)
    for (const x of [-6.19, -3.11]) {
      box('Oxide', x, 3.887, z, 0.112, 0.139, 0.154, 0.006)
      for (const y of [3.85, 3.923]) pin(x, y, z + 0.082)
    }
  }
  for (const x of [-6.19, -3.11]) {
    box('OakFace', x, 1.95, 0.75, 0.115, 3.9, 0.115, 0.006, 1)
    box('Oxide', x, 3.685, 0.75, 0.128, 0.21, 0.13, 0.005)
    for (const y of [3.587, 3.775]) box('Satin', x, y, 0.75, 0.134, 0.015, 0.136)
    for (const y of [3.638, 3.73]) pin(x, y, 0.82)
  }
  // A flush slotted drain on each long edge and a shadow line below the coping.
  for (const s of [-1, 1]) {
    const x = 0.8 + s * 1.74,
      z = poolZ + s * poolHalfLength
    box('Oxide', x - s * 0.093, 0.007, poolZ, 0.02, 0.12, 3.817)
    box('Oxide', 0.8, 0.007, z - s * 0.093, 3.27, 0.12, 0.02)
    box('Recess', x + s * 0.163, 0.007, poolZ, 0.045, 0.002, 3.97)
    for (const d of [0.137, 0.188]) box('Satin', x + s * d, 0.008, poolZ, 0.008, 0.003, 3.97)
    for (let j = -43; j <= 43; j++)
      box('Satin', x + s * 0.162, 0.009, poolZ + j * 0.045, 0.044, 0.003, 0.008 + 0.002 * (j % 2 === 0))
    for (let j = -3; j <= 3; j++) {
      box('Recess', x, 0.0925, poolZ + j * 0.523, 0.198, 0.001, 0.005)
      box('Recess', 0.8 + j * 0.46, 0.0925, z, 0.005, 0.001, 0.198)
    }
  }
  belvedere({ box, band, add, T }, through)
  for (const [key, list] of Object.entries(batches)) {
    const [color, roughness, metalness, finish] = finishes[key]
    const object = new T.Mesh(
      mergeGeometries(list),
      new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide }),
    )
    object.name = 'Atelier/' + key
    object.castShadow = object.receiveShadow = true
    if (finish) object.userData.finish = finish
    root.add(object)
  }
  for (const mesh of root.children) {
    if (/^(Envelope|Vault)\/Frame$|^Rose walk\/(DarkBronze|Patina)$/.test(mesh.name)) {
      mesh.material.color.set(0x425c50)
      mesh.material.roughness = 0.4
      mesh.material.metalness = 0.32
    }
  }
}
