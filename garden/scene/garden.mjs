import { lakeside } from './lakeside.mjs'
import { atelier } from './atelier.mjs'
import { roseBay } from './rose.mjs'
import * as T from 'three'
import { build } from './model.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// One turned suspension fitting. Profile dimensions in mm, origin on the spindle.
function fitting() {
  const root = new T.Group()
  root.name = 'Globe suspension'
  const mats = {
    Satin: [0xbd8a45, 0.81, 0.32],
    Highlight: [0xf1c87d, 0.84, 0.2],
    Recess: [0x5f401e, 0.73, 0.42],
    Enamel: [0x104542, 0.32, 0.19],
    Steel: [0x4d4a3e, 0.82, 0.29],
  }
  const parts = {}
  function part(material, geometry, xyz = [0, 0, 0], rot = [0, 0, 0]) {
    geometry.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rot)))
    geometry.translate(...xyz)
    geometry.scale(0.001, 0.001, 0.001)
    ;(parts[material] ??= []).push(geometry.index ? geometry.toNonIndexed() : geometry)
  }
  function turn(m, p) {
    part(
      m,
      new T.LatheGeometry(
        p.map(([a, b]) => new T.Vector2(a, b)),
        96,
      ),
    )
  }
  function wire(y, r, t, m = 'Highlight') {
    part(m, new T.TorusGeometry(r, t, 10, 96), [0, y, 0], [Math.PI / 2, 0, 0])
  }
  turn('Satin', [
    [8.1, -62],
    [9, -62],
    [9.7, -61.4],
    [10, -60],
    [10, -54],
    [11, -52],
    [14, -50],
    [14.5, -49],
    [14.5, -47],
    [13, -46],
    [13, -44],
    [15, -41],
    [19, -38],
    [22, -36],
    [23, -34],
    [23, -32],
    [22, -31],
    [22, -26],
    [20, -24],
    [20, 24],
    [22, 26],
    [22, 31],
    [23, 32],
    [23, 34],
    [22, 36],
    [18, 38],
    [14, 41],
    [11, 44],
    [11, 47],
    [12, 48],
    [12, 50],
    [11.4, 51],
    [8, 53],
    [7, 55],
    [7, 60],
    [6, 62],
    [4.1, 62],
    [4.1, 55],
    [8.1, -54],
    [8.1, -62],
  ])
  turn('Enamel', [
    [20, -24.8],
    [20.8, -24.6],
    [21.2, -23.8],
    [21.2, 23.8],
    [20.8, 24.6],
    [20, 24.8],
  ])
  for (const sign of [-1, 1]) {
    wire(24 * sign, 21.3, 0.74)
    wire(26 * sign, 22, 0.6, 'Recess')
    wire(31 * sign, 22.1, 0.62)
    wire(35 * sign, 22.45, 0.48)
    wire(46 * sign, sign === 1 ? 11 : 13, 0.4, 'Recess')
    for (let j = 0; j < 52; j++) {
      const a = (Math.PI * 2 * j) / 52
      part(
        'Highlight',
        new T.CylinderGeometry(0.52, 0.52, 3.65, 7),
        [22 * Math.sin(a), 28.5 * sign, 22 * Math.cos(a)],
        [0, a, 0.18 * sign],
      )
    }
  }
  // Arched wire inlay repeats the section of the glass vault.
  for (let j = 0; j < 10; j++) {
    const a = (j * 2 * Math.PI) / 10
    const at = (u, v, r = 21.26) => new T.Vector3(r * Math.sin(a + u / r), v, r * Math.cos(a + u / r))
    const pts = [
      at(-6.68, -18),
      at(-6.68, -2),
      at(-6, 5),
      at(-4, 11),
      at(0, 17),
      at(4, 11),
      at(6, 5),
      at(6.68, -2),
      at(6.68, -18),
    ]
    part('Highlight', new T.TubeGeometry(new T.CatmullRomCurve3(pts), 42, 0.32, 6, false))
    part('Satin', new T.OctahedronGeometry(1).scale(2.3, 4.8, 0.85), at(0, -2).toArray(), [0, a, 0])
    part('Highlight', new T.SphereGeometry(0.78, 12, 8), at(0, -13).toArray())
  }
  for (const s of [-1, 1]) {
    part('Steel', new T.CylinderGeometry(1.62, 1.85, 1.8, 32), [s * 10, -56, 0], [0, 0, Math.PI / 2])
    part('Recess', new T.BoxGeometry(0.16, 0.45, 2.6), [s * 10.89, -56, 0], [0.7, 0, 0])
  }
  for (const [m, geos] of Object.entries(parts)) {
    const [color, metalness, roughness] = mats[m]
    const mesh = new T.Mesh(
      mergeGeometries(geos),
      new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide }),
    )
    mesh.name = 'Socket/' + m
    mesh.castShadow = true
    mesh.receiveShadow = true
    root.add(mesh)
  }
  return root
}
export async function garden(through, progress) {
  const model = build(0, true, true)
  // Slide the pair of navigation pendants along the existing timber rack.
  // The west bay and the main arch can now both be read beside the text wall.
  const hooks = [
    [-3.32, 2.24],
    [-5.08, 3.7],
  ]
  for (const [k, [x, z]] of hooks.entries()) {
    const pos = model.objects[k]
    for (const part of model.root.children) {
      if (!part.name.startsWith('Pendant ' + (k + 1) + '/')) continue
      part.geometry.translate(x - pos[0], 0, z - pos[2])
    }
    pos[0] = x
    pos[2] = z
  }
  // Return control to the page between geometry batches. The original
  // construction order (and the baked lighting's vertex order) is unchanged.
  await progress('Opening the rose walk…')
  await roseBay(model.root, progress)
  await progress('Building the glasshouse…')
  atelier(model.root, through)
  await progress('Opening the lakeside…')
  lakeside(model.root)
  // A continuous paving inlay leads around the pool. Both entry views share it.
  const paths = route(0)
  const position = []
  const ground = (u) => paths(u)[0].setY(0.008)
  for (let j = 0; j <= 180; j++) {
    const t = j / 60
    const normal = ground(Math.min(3, t + 0.001))
      .sub(ground(Math.max(0, t - 0.001)))
      .normalize()
      .cross(new T.Vector3(0, 1, 0))
    for (const sign of [-1, 1])
      position.push(
        ...ground(t)
          .addScaledVector(normal, sign * 0.027)
          .toArray(),
      )
  }
  const ribbon = new T.BufferGeometry()
  ribbon.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  ribbon.setIndex(Array.from({ length: 180 }, (_, j) => [0, 1, 2, 2, 1, 3].map((k) => j * 2 + k)).flat())
  ribbon.computeVertexNormals()
  const inlay = new T.Mesh(
    ribbon.toNonIndexed(),
    new T.MeshStandardMaterial({
      color: 0x996a37,
      metalness: 0.42,
      roughness: 0.48,
      side: T.DoubleSide,
    }),
  )
  inlay.name = 'Ground/Walk'
  inlay.receiveShadow = true
  model.root.add(inlay)
  const socket = fitting()
  socket.position.fromArray(model.objects[2])
  socket.position.y += 0.39
  model.root.add(socket)
  return { ...model, socket }
}
const V = (x, y, z) => new T.Vector3(x, y, z)
export function route(variant) {
  const straight = variant === 0
  const frames = [
    [
      straight ? V(0, 1.63, 11.65) : V(-1.86, 1.19, 9.95),
      straight ? V(0, 2.36, -4) : V(-5.17, 1.33, 7.17),
    ],
    [V(-2.13, 1.63, 7.85), V(-4.62, 2.03, 3.5)],
    [V(-1.48, 1.72, 3.18), V(0.48, 1.16, -1.57)],
    [V(1.19, 1.6, -6.35), V(4.44, 1.8, -10.21)],
  ]
  const via = [
    [[V(straight ? -1.17 : -2.26, 1.63, 9.42), V(-5.14, 1.73, 5.21)]],
    [[V(-1.92, 1.63, 5.32), V(-1.1, 1.92, -0.91)]],
    [
      [V(-1.88, 1.63, -0.34), V(0.7, 1.91, -4.5)],
      [V(-1.93, 1.63, -3.24), V(0.9, 1.91, -6.4)],
      [V(-0.64, 1.63, -4.88), V(3.08, 2, -8.3)],
    ],
  ]
  const points = [],
    keys = []
  frames.forEach((pair, i) => {
    keys.push(points.length)
    points.push(pair, ...(via[i] || []))
  })
  const spline = (k) =>
    new T.CatmullRomCurve3(
      points.map((p) => p[k]),
      false,
      'catmullrom',
      0.38,
    )
  const eye = spline(0),
    target = spline(1)
  return (value) => {
    const i = Math.min(2, Math.floor(value)),
      f = value - i
    const sample = (t) => T.MathUtils.lerp(keys[i], keys[i + 1], t) / (points.length - 1)
    return [eye.getPoint(sample(f)), target.getPoint(sample(f + 0.09 * Math.sin(f * Math.PI)))]
  }
}
