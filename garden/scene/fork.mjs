import { MathUtils } from 'three'
import { beats } from './walk.js'
import { route, clear, visible, angle, dist, height } from './paths.mjs'
const { clamp, lerp } = MathUtils
const ease = (t) => t * t * (3 - 2 * t)
const defaultStops = [0, 5, 8, 13].map((i) => {
  const [x, z, a, b] = beats[i]
  return { x, z, a, b }
})
// Waypoints inside overlaps of the floor strips. They are used only for
// explicit category travel and for detours from the corners of free space.
const portals = [
  [-5.32, 10.32],
  [-3.8, 9.22],
  [-2.28, 7.01],
  [-2.13, 2.74],
  [-1.9, -1.4],
  [-1.99, -4.39],
  [0.54, -6.65],
  [1.07, -7.76],
  [2.03, -6.55],
  [4.87, -6.55],
  [6.05, -6.55],
  [6.1, -4],
  [6.1, -0.61],
  [4.1, -0.61],
  [4.06, 1.34],
  [4.02, 2.45],
  [1.66, 4.33],
  [1.48, 7.21],
  [0.3, 10.43],
].map(([x, z]) => ({ x, z }))
const edges = portals.map((p) => portals.map((q) => (visible(p, q) ? dist(p, q) : Infinity)))
function detour(p, target) {
  if (visible(p, target)) return [p, target]
  const nodes = [...portals, p, target],
    cost = nodes.map(() => Infinity),
    from = [],
    seen = new Set()
  cost[portals.length] = 0
  while (true) {
    let k = -1
    for (let j = 0; j < nodes.length; j++) if (!seen.has(j) && cost[j] < (cost[k] ?? Infinity)) k = j
    if (k < 0) throw Error('Disconnected walk')
    if (k === nodes.length - 1) {
      const points = []
      while (k !== undefined) {
        points.unshift(nodes[k])
        k = from[k]
      }
      return points
    }
    seen.add(k)
    nodes.forEach((q, j) => {
      if (seen.has(j)) return
      const d = edges[k]?.[j] ?? (visible(nodes[k], q) ? dist(nodes[k], q) : Infinity)
      if (cost[k] + d < cost[j]) {
        cost[j] = cost[k] + d
        from[j] = k
      }
    })
  }
}
const xy = (p, q, t) => ({ x: lerp(p.x, q.x, t), z: lerp(p.z, q.z, t) })
function round(points) {
  const line = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const l = points[i - 1],
      p = points[i],
      r = points[i + 1]
    let rad = Math.min(0.87, dist(l, p) * 0.43, dist(p, r) * 0.43)
    while (rad > 0.01) {
      const a = xy(p, l, rad / dist(p, l)),
        b = xy(p, r, rad / dist(p, r))
      if (visible(a, b)) {
        for (let j = 0; j <= 16; j++) {
          const t = j / 16
          line.push(xy(xy(a, p, t), xy(p, b, t), t))
        }
        break
      }
      rad *= 0.55
    }
    if (rad <= 0.01) line.push(p)
  }
  return [...line, points.at(-1)]
}
function timed(line) {
  let total = 0
  const points = line.map((p, i) => {
    if (i) total += Math.max(1e-9, dist(line[i - 1], p))
    return { ...p, d: total }
  })
  return {
    total,
    at(d) {
      let l = 0,
        r = points.length - 1
      while (l + 1 < r) {
        const i = (l + r) >> 1
        if (points[i].d < d) l = i
        else r = i
      }
      const a = points[l],
        b = points[r]
      return xy(a, b, clamp((d - a.d) / (b.d - a.d), 0, 1))
    },
  }
}
// Build a reversible, position-driven on-ramp. The first wheel tick cannot
// rotate to a preset view, even after a drag interrupted a category flight.
function merge(p, base, line, dir) {
  const gap = dist(p, base)
  const span = Math.min(dir > 0 ? line.length - base.s : base.s, 0.88 + 1.85 * gap)
  for (const f of [1, 0.65, 0.33, 0.12, 0]) {
    const end = base.s + dir * span * f,
      run = Math.abs(end - base.s)
    const steps = Math.ceil((run + gap) / 0.035) + 1
    const path = [p]
    for (let i = 1; i <= steps; i++) {
      const t = i / steps,
        q = line.at(lerp(base.s, end, t)),
        k = 1 - ease(t)
      const point = { x: q.x + k * (p.x - base.x), z: q.z + k * (p.z - base.z) }
      if (!visible(path.at(-1), point)) break
      path.push(point)
    }
    if (path.length === steps + 1) {
      const curve = timed(path)
      const len = Math.max(curve.total, run)
      return { len, end, point: (d) => curve.at((d * curve.total) / len) }
    }
  }
  const curve = timed(round(detour(p, base)))
  return { len: curve.total, end: base.s, point: curve.at }
}
export function forkWalker(mode, canStep = clear, frame, stops = defaultStops) {
  const tracks = [route(mode, false, frame), route(mode, true, frame)]
  let side = 0,
    s = 0,
    p = tracks[0].at(0),
    flight = null,
    link = null,
    free = false
  const start = () => dist(p, stops[0]) < 0.045
  function choose(right) {
    if (!start() || flight) return
    side = Number(right)
    s = 0
    link = null
  }
  function nearest() {
    let score = Infinity,
      best
    const candidates = mode === 'B' ? [side] : [side, 1 - side]
    for (const id of candidates) {
      const track = tracks[id]
      for (const q of track.samples) {
        const d = dist(p, q) + (id === side ? 0 : 0.33) + (id === side ? 0.014 * Math.abs(q.s - s) : 0)
        if (d < score && visible(p, q)) {
          score = d
          best = { id, q }
        }
      }
    }
    if (!best) {
      const q = tracks[side].samples.reduce((a, b) => (dist(a, p) < dist(b, p) ? a : b))
      best = { id: side, q }
    }
    return best
  }
  function join() {
    const { id, q } = nearest()
    side = id
    return { origin: p, base: q, along: 0 }
  }
  function follow(d) {
    if (!d) return
    flight = null
    if (free) {
      link ??= join()
      const c = link
      c.along += d
      const sign = c.along < 0 ? -1 : 1,
        line = tracks[side]
      const branch = (c[sign] ??= merge(c.origin, c.base, line, sign))
      const v = Math.abs(c.along)
      const inside = v < branch.len
      const t = inside ? v / branch.len : 1
      s = clamp(
        inside ? lerp(c.base.s, branch.end, t) : branch.end + sign * (v - branch.len),
        0,
        line.length,
      )
      const q = line.at(s)
      p = {
        ...q,
        ...(inside ? branch.point(v) : {}),
        a: c.origin.a + q.a - c.base.a,
        b: clamp(c.origin.b + q.b - c.base.b, -1.15, 1.15),
      }
      if (!inside) {
        free = false
        link = null
      }
    } else {
      const line = tracks[side],
        base = line.at(s)
      s = clamp(s + d, 0, line.length)
      const q = line.at(s)
      p = { ...q, a: p.a + q.a - base.a, b: clamp(p.b + q.b - base.b, -1.15, 1.15) }
    }
  }
  function step(fwd, lateral = 0) {
    if (!fwd && !lateral) return
    flight = null
    free = true
    link = null
    const n = Math.ceil(Math.hypot(fwd, lateral) / 0.037)
    const dx = (Math.sin(p.a) * fwd + Math.cos(p.a) * lateral) / n
    const dz = (Math.sin(p.a) * lateral - Math.cos(p.a) * fwd) / n
    for (let i = 0; i < n; i++) {
      if (canStep({ x: p.x + dx, z: p.z })) p.x += dx
      if (canStep({ x: p.x, z: p.z + dz })) p.z += dz
    }
    // In a circuit, crossing the other aisle is part of the return leg.
    // Preserve its direction after a short free excursion.
    if (mode === 'B' && s > 1.2 && s < tracks[side].length - 0.08) return
    if (p.z > 7 && Math.abs(p.x) > 0.16) side = Number(p.x > 0)
    if (p.x > 3 && p.z > -5.8) side = 1
    if (p.x < -1.32 && p.z > -3.8) side = 0
  }
  function finish(i) {
    p = { ...stops[i] }
    flight = null
    link = null
    free = false
    side = i === 4 ? 1 : mode === 'B' && i === 3 ? side : 0
    s = tracks[side].samples.reduce((a, b) => (dist(a, p) <= dist(b, p) ? a : b)).s
  }
  function focus(i, instant) {
    if (instant) {
      finish(i)
      return
    }
    const target = stops[i],
      origin = p
    const line = timed(round(detour(p, target)))
    const rotation = angle(target.a - p.a)
    flight = {
      i,
      start: performance.now(),
      duration: Math.max(650, line.total * 346, Math.abs(rotation) * 1150),
      at: (t) => ({
        ...line.at(t * line.total),
        a: origin.a + t * rotation,
        b: lerp(origin.b, target.b, t),
      }),
    }
    link = null
  }
  function tick(now, camera) {
    if (flight) {
      const t = clamp((now - flight.start) / flight.duration, 0, 1)
      p = flight.at(ease(t))
      free = true
      if (t === 1) finish(flight.i)
    }
    camera.position.set(p.x, 1.63 + height(p), p.z)
    camera.rotation.set(p.b, -p.a, 0, 'YXZ')
    return !!flight
  }
  function area(current) {
    const pad = current === 0 ? -0.13 : 0.13
    if (p.z > 10.05 + pad || (p.x >= -0.38 + pad && p.z > 5.15 + pad)) return 0
    const east = current === 3 ? 0.16 : -0.16
    if (p.z < -5.8 + east || p.x > 5.49 - east || (p.z < -3.55 + east && p.x > 1.65 - east)) return 3
    if (p.x > 2.8 && p.z < 0.12 + east) return 3
    // On the return leg, the rose pendants come into view across the
    // west edge of the pool, well before the outbound category boundary.
    if (
      mode === 'B' &&
      side &&
      p.x < -1.32 &&
      p.z > (current === 1 ? -1.38 : -1.02) &&
      Math.sin(p.a) < -0.34 &&
      p.z < 5.6
    )
      return 1
    if (p.x > 0 || p.z < 5.11 || (current === 2 && p.z < 5.45)) return 2
    return 1
  }
  return {
    step,
    follow,
    focus,
    tick,
    area,
    choose,
    start,
    get right() {
      return !!side
    },
    cancel() {
      flight = null
    },
    look(dx, dy) {
      flight = null
      p.a += dx
      p.b = clamp(p.b + dy, -1.15, 1.15)
      if (link) {
        link.origin.a += dx
        link.origin.b = clamp(link.origin.b + dy, -1.15, 1.15)
      }
    },
  }
}
