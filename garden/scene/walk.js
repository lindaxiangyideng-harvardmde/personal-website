import { elevation } from './belvedere.mjs'
import { CatmullRomCurve3, Vector3, MathUtils } from 'three'

// x, z, gaze azimuth, elevation. Eye height and lens stay constant.
export const beats = [
  [0, 11.65, 0, 0.047],
  [-2.28, 10.97, -0.28, 0.044],
  [-4.6, 10.32, -0.26, 0.019],
  [-5.29, 9.62, -0.034, 0.015],
  [-4.88, 8.98, 0.095, 0.012],
  [-3.92, 8.43, 0.116, 0.012],
  [-2.75, 6.85, 0.164, 0.015],
  [-2.27, 5.53, 0.19, 0.026],
  [-1.48, 3.18, 0.39, -0.098],
  [-1.94, 1, 0.44, -0.048],
  [-2.18, -1.86, 0.51, 0.014],
  [-1.86, -3.96, 0.78, 0.043],
  [-0.56, -5.18, 0.91, 0.055],
  [1.19, -6.35, 0.7, 0.045],
]
const track = new CatmullRomCurve3(beats.map(([x, z]) => new Vector3(x, 0, z)))
const gaze = new CatmullRomCurve3(beats.map(([, , a, b]) => new Vector3(a, b, 0)))
const { clamp, lerp } = MathUtils
const resolution = 50
const count = (beats.length - 1) * resolution
const samples = Array.from({ length: count + 1 }, (_, i) => {
  const p = track.getPoint(i / count),
    g = gaze.getPoint(i / count)
  return { x: p.x, z: p.z, a: g.x, b: g.y }
})
let length = 0
for (const [i, p] of samples.entries()) {
  const q = samples[i - 1]
  if (q) {
    // Ease the pace beside the vine-covered column, where parallax is strongest.
    const radius = Math.hypot(p.x + 4.96, p.z - 7.8)
    length += Math.hypot(q.x - p.x, q.z - p.z) * (1 + 0.68 * Math.exp((-radius * radius) / 2.9))
  }
  p.s = length
}
const stops = [0, 5, 8, 13].map((i) => samples[i * resolution])
function at(s) {
  let i = count,
    low = 0
  while (i - low > 1) {
    const m = (i + low) >> 1
    if (samples[m].s < s) low = m
    else i = m
  }
  const l = samples[i - 1],
    r = samples[i],
    t = clamp((s - l.s) / (r.s - l.s), 0, 1)
  return Object.fromEntries(['x', 'z', 'a', 'b', 's'].map((k) => [k, lerp(l[k], r[k], t)]))
}
// Inset floor cross-sections. Check each crossed boundary on both sides,
// so a diagonal shortcut back to the path cannot cut through a planter.
const floor = [
  [9.99, -6.1, 3.8],
  [8.51, -6.1, 1.55],
  [6.63, -4.22, 1.55],
  [2.48, -2.67, 1.55],
  [1.85, -2.67, 4.99],
  [0.86, -2.67, 1.55],
  [-3.18, -2.67, -1.35],
  [-3.84, -3.98, -1.35],
  [-6.1, -3.98, 2.42],
  [-8, -3.98, 3.85],
  [-Infinity, -3.98, 1.86],
]
function clear(p) {
  const [, l, r] = floor.find(([bottom]) => p.z > bottom)
  return p.z >= -9.55 && p.z <= 11.8 && p.x >= l && p.x <= r
}
// Return via the foot of the stairs, then the cross aisle.
function stairLane({ x, z }) {
  return x >= 3.24 && x <= 4.99 && z >= -0.81 && z <= 2.16
}
function visible(a, b) {
  for (const [z] of floor) {
    if (z < Math.min(a.z, b.z) || z > Math.max(a.z, b.z) || a.z === b.z) continue
    const x = lerp(a.x, b.x, (z - a.z) / (b.z - a.z))
    if (!clear({ x, z }) || !clear({ x, z: z + 0.00001 })) return false
  }
  return true
}
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export function walker() {
  let p = { ...stops[0] },
    flight,
    offPath = false,
    connection
  function nearest(origin = p) {
    let best,
      score = Infinity
    for (const q of samples) {
      const cost = (origin.x - q.x) ** 2 + (origin.z - q.z) ** 2
      if (cost < score && visible(origin, q)) {
        score = cost
        best = q
      }
    }
    return best
  }
  function place(s) {
    const q = at(s),
      base = at(p.s)
    q.a += p.a - base.a
    q.b = clamp(q.b + p.b - base.b, -1.15, 1.15)
    p = q
  }
  // The wheel travels a signed distance from the exact point where the
  // visitor left the keys. Both directions share that origin, so reversing
  // during the merge retraces it. No clock runs while the visitor is still.
  function makeBranch(origin, base, sign) {
    const dx = origin.x - base.x,
      dz = origin.z - base.z
    const gap = Math.hypot(dx, dz)
    const span = Math.min(sign > 0 ? length - base.s : base.s, 1.25 + 1.65 * gap)
    // Try a long parallel merge first. Tighten the curve near a corner.
    for (const fraction of [1, 0.75, 0.5, 0.25, 0.1, 0]) {
      const run = span * fraction
      const steps = Math.ceil((run + gap) / 0.035) + 1
      const points = [{ ...origin, s: base.s, d: 0 }]
      for (let j = 1; j <= steps; j++) {
        const t = j / steps,
          q = at(base.s + sign * run * t)
        const weight = 1 - t * t * (3 - 2 * t)
        q.x += dx * weight
        q.z += dz * weight
        const prev = points.at(-1)
        if (!clear(q) || !visible(prev, q)) break
        // Bound movement and rotation even on the inside of a tight bend.
        q.d = prev.d + Math.max(Math.hypot(q.x - prev.x, q.z - prev.z), Math.abs(q.s - prev.s), 1e-9)
        points.push(q)
      }
      if (points.length === steps + 1) return points
    }
    return [
      { ...origin, s: base.s, d: 0 },
      { ...base, d: gap },
    ]
  }
  function follow(d) {
    if (!d) return
    flight = null
    if (!offPath) {
      place(p.s + d)
      return
    }
    if (!connection && !clear(p)) {
      const down = Math.min(2.16 - p.z, Math.abs(d))
      p.z += down
      d -= Math.sign(d) * down
      if (!d) return
    }
    if (!connection) {
      const base = nearest()
      connection = { base, origin: { ...p }, distance: 0 }
      p.s = base.s
    }
    const c = connection
    c.distance += d
    const sign = c.distance < 0 ? -1 : 1
    const line = (c[sign] ??= makeBranch(c.origin, c.base, sign))
    const end = line.at(-1),
      dist = Math.abs(c.distance)
    if (dist >= end.d) {
      place(end.s + sign * (dist - end.d))
      connection = null
      offPath = false
      return
    }
    const i = line.findIndex((v, j) => j > 0 && v.d >= dist)
    const l = line[i - 1],
      r = line[i],
      t = (dist - l.d) / (r.d - l.d)
    place(lerp(l.s, r.s, t))
    p.x = lerp(l.x, r.x, t)
    p.z = lerp(l.z, r.z, t)
  }
  function step(d, side = 0) {
    if (!d && !side) return
    flight = null
    connection = null
    offPath = true
    const n = Math.max(1, Math.ceil(Math.hypot(d, side) / 0.045))
    for (let i = 0; i < n; i++) {
      const x = p.x + (Math.sin(p.a) * d + Math.cos(p.a) * side) / n
      const z = clamp(p.z + (Math.sin(p.a) * side - Math.cos(p.a) * d) / n, -9.55, 11.8)
      if (clear({ x, z: p.z }) || stairLane({ x, z: p.z })) p.x = x
      if (clear({ x: p.x, z }) || stairLane({ x: p.x, z })) p.z = z
    }
  }
  function focus(i, instant) {
    const end = stops[i]
    connection = null
    const foot = clear(p) ? p : { ...p, z: 2.16 }
    const descent = foot.z - p.z
    if (offPath) p.s = nearest(foot).s
    const direct = !descent && offPath && Math.hypot(p.x - end.x, p.z - end.z) < 4.5 && visible(p, end)
    const join = direct ? end : at(p.s)
    const lead = descent + Math.hypot(foot.x - join.x, foot.z - join.z)
    const distance = lead + Math.abs(end.s - join.s)
    flight = {
      from: p,
      foot,
      descent,
      join,
      end,
      lead,
      distance,
      start: performance.now(),
      duration: Math.min(7400, 830 + distance * 318),
    }
    if (instant) {
      flight = null
      offPath = false
      p = { ...end }
    }
  }
  function tick(now, cam) {
    if (flight) {
      const { from, foot, descent, join, end, lead, distance, start, duration } = flight
      const t = clamp((now - start) / duration, 0, 1),
        u = t * t * (3 - 2 * t),
        d = u * distance
      offPath = d < lead
      p =
        d < descent
          ? { ...join, x: from.x, z: from.z + d }
          : d < lead
            ? {
                ...join,
                x: lerp(foot.x, join.x, (d - descent) / (lead - descent)),
                z: lerp(foot.z, join.z, (d - descent) / (lead - descent)),
              }
            : at(join.s + Math.sign(end.s - join.s) * (d - lead))
      p.a += angle(from.a - join.a) * (1 - u)
      p.b += (from.b - join.b) * (1 - u)
      if (t === 1) {
        flight = null
        p = { ...end }
      }
    }
    cam.position.set(p.x, 1.63 + elevation(p.x, p.z), p.z)
    cam.rotation.set(p.b, -p.a, 0, 'YXZ')
    return !!flight
  }
  function area(current) {
    // Change the project copy, never the camera. Hysteresis avoids flicker
    // when pausing between two bays.
    const edges = [10.12, 5.25, -2.75]
    while (current < 3 && p.z < edges[current] - 0.34) current++
    while (current > 0 && p.z > edges[current - 1] + 0.34) current--
    return current
  }
  return {
    step,
    focus,
    tick,
    area,
    follow,
    cancel() {
      flight = null
    },
    look(dx, dy) {
      flight = null
      p.a += dx
      p.b = clamp(p.b + dy, -1.15, 1.15)
    },
  }
}
