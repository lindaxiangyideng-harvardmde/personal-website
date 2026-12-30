import { CatmullRomCurve3, Vector3, MathUtils } from 'three'
import { beats } from './walk.js'
import { stair, exit } from './belvedere.mjs'
const { clamp, lerp } = MathUtils
const pi = Math.PI
export const fields = ['x', 'z', 'a', 'b']
export const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
export const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export function mix(p, q, t) {
  return Object.fromEntries(fields.map((k) => [k, lerp(p[k], q[k], t)]))
}
// Inset walkable strips. Split sides at the pool, platform and tree.
// Overlap at turns allows a diagonal to cross without clipping a post.
const floor = [
  [-6.08, 3.8, 9.98, 11.8],
  [-6.08, 2.39, 8.51, 10.5],
  [-4.21, 1.88, 6.63, 10],
  [-2.67, 1.88, 2.78, 7],
  [-2.67, 2.39, 2.78, 6.11],
  [-2.67, 4.28, 2.78, 5.96],
  [-2.67, -1.35, -3.84, 3.12],
  [-2.67, -1.22, 2.09, 3.12],
  [-3.98, -1.35, -5, -3.18],
  [-3.98, 2.42, -7.15, -3.84],
  [-3.98, 3.85, -7.94, -6.16],
  [-3.98, 1.86, -9.55, -7.5],
  [2.99, 4.34, 1.95, 3.12],
  [3.27, 4.34, -0.78, 4.96],
  [3.27, 4.98, -0.78, 1.95],
  [3.27, 6.41, -0.78, -0.48],
  [5.83, 6.41, -6.93, 0.34],
  [4.98, 6.41, -6.93, -3.32],
  [1.55, 6.41, -6.93, -6.16],
]
export const clear = ({ x, z }) => floor.some(([l, r, b, f]) => x >= l && x <= r && z >= b && z <= f)
// Clip the segment to each rectangular strip and test the union of intervals.
export function visible(p, q) {
  const intervals = []
  for (const [l, r, b, f] of floor) {
    if ((p.x < l && q.x < l) || (p.x > r && q.x > r) || (p.z < b && q.z < b) || (p.z > f && q.z > f))
      continue
    const dx = q.x - p.x,
      dz = q.z - p.z
    const a = Math.max(0, dx ? ((dx > 0 ? l : r) - p.x) / dx : 0, dz ? ((dz > 0 ? b : f) - p.z) / dz : 0)
    const e = Math.min(1, dx ? ((dx > 0 ? r : l) - p.x) / dx : 1, dz ? ((dz > 0 ? f : b) - p.z) / dz : 1)
    if (!a && e === 1) return true
    if (a <= e) intervals.push([a, e])
  }
  let t = 0
  for (const [a, b] of intervals.sort((u, v) => u[0] - v[0])) {
    if (a > t + 1e-8) break
    t = Math.max(t, b)
  }
  return t >= 1 - 1e-8
}
// Short eased transitions into constant pitch keep head height continuous.
function ramp(t) {
  const v = clamp(t, 0, 1),
    k = 0.19
  if (v < k) return (v * v) / (2 * k * (1 - k))
  if (v > 1 - k) return 1 - ramp(1 - v)
  return (v - k / 2) / (1 - k)
}
export function height({ x, z }) {
  if (x < stair.left || z < -3.25) return 0
  const run = stair.count * stair.tread
  return (
    stair.rise *
    stair.count *
    (x > exit.left
      ? 1 - ramp((exit.lip + 0.22 - z) / (run + 0.12))
      : ramp((stair.nose + 0.29 - z) / (run + 0.08)))
  )
}
const west = beats.slice(0, 13)
const east = [
  beats[0],
  [0.82, 10, 0.19, 0.02],
  [1.36, 7.66, 0.37, -0.045],
  [1.71, 6.28, 0.46, -0.068],
  [3.52, 4.74, 0.29, -0.11],
  [4.05, 3.48, 0.012, -0.107],
  [4.08, 1.92, -0.12, -0.08],
  [4.1, 0.54, 0.18, -0.12],
  [4.39, -0.475, 0.72, -0.188],
  [5.02, -0.635, 0.9, -0.26],
  [5.71, -0.62, 0.53, -0.298],
  [6.05, -0.86, 0.12, -0.29],
  [6.13, -1.42, -0.115, -0.24],
  [6.11, -2.56, -0.19, -0.11],
  [5.89, -3.9, -0.36, 0.035],
  [5.57, -5.19, -0.56, 0.058],
  [5.13, -6.16, -0.77, 0.043],
  [4.37, -6.55, -0.54, 0.016],
  [3.34, -6.59, -0.21, 0.02],
  [2.21, -6.56, 0.29, 0.04],
  beats[13],
]
const lake = [
  [0.44, -7.33, 0.32, 0.02],
  [0.04, -8.44, -0.018, -0.012],
  [-0.19, -9.29, -0.045, -0.019],
]
function itinerary(mode, right) {
  if (mode === 'A') return [...(right ? east : [...west, beats[13]]), ...lake]
  // A continuous courtyard circuit. Both directions have independent gaze
  // keys. The eye leads the turn before the visitor reaches the next bay.
  // Bend round the near corner of the water before taking the steps.
  const viaPool = [
    [0, 11.65, 0, 0.047],
    [0.28, 9.05, 0, 0.008],
    [0.53, 6.74, 0, -0.035],
    [0.94, 4.52, 0, -0.122],
    [2.09, 3.12, 0, -0.157],
    [3.51, 2.62, 0, -0.116],
    [4.01, 1.92, 0, -0.096],
  ]
  const viaRoses = [...west]
  viaRoses[9] = [-1.57, 0.9, 0.3, -0.19]
  viaRoses[10] = [-1.69, -1.45, 0.38, -0.07]
  viaRoses[11] = [-1.75, -4.49, 0.53, -0.075]
  viaRoses[12] = [-0.66, -5.79, 0.96, -0.05]
  const loop = [...viaPool, ...east.slice(7), ...viaRoses.slice(1).reverse(), beats[0]]
  const yaw = right
    ? [
        0, 0.045, 0.11, 0.26, 0.42, 0.24, -0.08, -0.03, 0.46, 0.82, 0.53, 0.14, -0.08, -0.28, -0.46,
        -0.59, -0.51, -0.19, 0.06, 0.11, -0.42, -1.43, -2.29, -2.5, -2.29, -2.1, -1.68, -0.78, 0.03,
        0.15, 0.07, 0.02, 0.01, 0,
      ]
    : [
        0,
        -0.25,
        -0.29,
        -0.08,
        0.105,
        0.15,
        0.1,
        0.08,
        0.18,
        0.28,
        0.44,
        0.78,
        1.02,
        0.86,
        0.66,
        0.53,
        0.89,
        1.74,
        2.59,
        2.99,
        3.3,
        3.59,
        4.07,
        4.48,
        4.64,
        4.41,
        4.05,
        4.18,
        4.76,
        5.36,
        5.91,
        6.16,
        6.25,
        2 * pi,
      ]
  if (!right) loop.reverse()
  if (yaw.length !== loop.length) throw Error('Missing gaze key')
  return loop.map(([x, z, , b], i) => [x, z, yaw[i], !right && x > 3 && z < 2 ? -0.18 : b])
}
export function route(mode, right, frame = (keys) => keys) {
  const keys = frame(itinerary(mode, right), right)
  const curve = new CatmullRomCurve3(keys.map(([x, z]) => new Vector3(x, 0, z)))
  const view = new CatmullRomCurve3(
    keys.map(([, , a, b]) => new Vector3(a, b, 0)),
    false,
    'catmullrom',
    0.4,
  )
  const samples = [],
    n = (keys.length - 1) * 48
  for (let i = 0; i <= n; i++) {
    const { x, z } = curve.getPoint(i / n),
      g = view.getPoint(i / n)
    const q = { x, z, a: g.x, b: g.y, s: 0 },
      prev = samples.at(-1)
    if (prev)
      q.s =
        prev.s +
        Math.hypot(dist(prev, q), 1.82 * (q.a - prev.a), 1.1 * (q.b - prev.b), height(prev) - height(q))
    samples.push(q)
  }
  const length = samples.at(-1).s
  function at(s) {
    let lo = 0,
      hi = n
    while (hi - lo > 1) {
      const m = (hi + lo) >> 1
      if (samples[m].s < s) lo = m
      else hi = m
    }
    const l = samples[lo],
      r = samples[hi]
    return { ...mix(l, r, clamp((s - l.s) / (r.s - l.s), 0, 1)), s: clamp(s, 0, length) }
  }
  return { right, samples, length, at }
}
