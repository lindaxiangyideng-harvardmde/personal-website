// One optical profile for the original glass texture and the smaller
// coat of droplets painted into the drawing worker. Straight alpha.
export function deposit(data, width, height, count = 3460, tracks = true, scale = 1) {
  let seed = 82641
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  const clamp = (n) => Math.max(0, Math.min(1, n))
  function paint(x, y, red, green, blue, a) {
    if (x < 0 || x >= width || y < 0 || y >= height || a <= 0) return
    const p = 4 * (x + y * width)
    const over = clamp(a),
      under = (data[p + 3] / 255) * (1 - over)
    const alpha = under + over
    data[p] = (red * over + data[p] * under) / alpha
    data[p + 1] = (green * over + data[p + 1] * under) / alpha
    data[p + 2] = (blue * over + data[p + 2] * under) / alpha
    data[p + 3] = Math.round(alpha * 255)
  }
  // A bead has a shaded upper meniscus, an inverted slice of sky below,
  // and two bright reflections from the neighbouring glass panels.
  function bead(cx, cy, r) {
    const skew = (random() - 0.5) * 0.27
    const stretch = 1 + random() * 0.23 + (r > 7 ? 0.22 : 0)
    const a = 0.62 + 0.38 * random()
    const reach = Math.ceil(r * 2 + 1)
    for (let y = Math.floor(cy) - reach; y <= cy + reach; y++) {
      for (let x = Math.floor(cx) - reach; x <= cx + reach; x++) {
        const v = (y - cy) / (stretch * r)
        const u = ((x - cx) / r + v * skew) / (1 + v * (stretch - 1) * 0.56)
        const d = Math.hypot(u, v)
        if (d > 1.36) continue
        const shade = Math.hypot(u + 0.065, v - 0.14)
        if (shade < 1.23) paint(x, y, 47, 40, 28, 0.32 * a * clamp(3.7 * (1.23 - shade)))
        const cover = clamp((1 - d) * r + 0.4) * a
        if (!cover) continue
        const surface = Math.sqrt(Math.max(0, 1 - d * d))
        const horizon = clamp(0.5 + 4.5 * (v - 0.34 + u * 0.25))
        const rim = clamp((0.57 - surface) * 2.1)
        paint(
          x,
          y,
          52 + 180 * horizon,
          64 + 173 * horizon,
          58 + 171 * horizon,
          cover * (0.3 + rim * 0.33 + horizon * 0.28),
        )
        const crescent = clamp(1 - Math.abs(d - 0.79) * 9) * clamp((v - 0.14 + u * 0.22) * 1.4)
        const pane = Math.hypot((u - 0.37) * 0.93, (v + 0.52) * 1.6 + u * 0.31)
        const flare = clamp((0.33 - pane) * 6)
        const spark = clamp(1 - 6 * Math.hypot(u - 0.1, v + 0.49))
        paint(x, y, 255, 251, 227, cover * Math.max(crescent * 0.96, flare, spark))
      }
    }
  }
  const beads = []
  for (let i = 0; i < count; i++) {
    let x = width * random(),
      y = height * random()
    // The warmer centre of the pane is already drying.
    const edge = Math.hypot((x / width - 0.51) * 1.86, (y / height - 0.49) * 1.66)
    const patch = 0.62 + 0.15 * Math.sin(y * 0.015 + x * 0.022) + 0.19 * Math.sin(y * 0.028 - x * 0.006)
    if (random() > clamp((edge - 0.25) * 1.34) * patch) continue
    const r = scale * (0.44 + Math.pow(random(), 7) * 3 + Math.pow(random(), 55) * 5)
    if (beads.some(([u, v, s]) => Math.abs(u - x) < s + r + 0.7 && Math.abs(y - v) < (s + r) * 1.25))
      continue
    beads.push([x, y, r])
    bead(x, y, r)
  }
  for (const [x, y, r] of beads) {
    for (let i = 0; i < r * 1.15; i++) {
      const a = 2 * Math.PI * random(),
        l = 2 * r + random() * 28
      bead(x + Math.cos(a) * l, y + Math.sin(a) * l, 0.32 + 0.75 * random())
    }
  }
  if (!tracks) return
  // A few slender beads have already tracked down the cold pane.
  for (const [x, y, r] of [
    [134, 398, 9.5],
    [1209, 498, 10],
    [974, 97, 6],
    [1373, 720, 7.7],
    [285, 794, 6.8],
    [423, 164, 7],
  ]) {
    const len = 9 * r
    for (let j = 0; j < len; j++) {
      const t = j / len
      const center = x + Math.sin(t * 7) * 1.06
      const radius = r * (0.32 + 0.2 * Math.cos(t * 5)) * (1 - t * 0.63)
      for (let i = -r; i < r; i++) {
        let rr = (x + i - center) / radius
        const a = clamp(1 - Math.abs(rr)) * (1 - t)
        paint(Math.round(x + i), Math.round(y - j), 235, 239, 215, a * 0.28)
        paint(
          Math.round(x + i),
          Math.round(y - j),
          59,
          62,
          46,
          clamp(1 - Math.abs(rr - 1) * 2) * (1 - t) * 0.18,
        )
      }
    }
    bead(x, y, r)
  }
}
