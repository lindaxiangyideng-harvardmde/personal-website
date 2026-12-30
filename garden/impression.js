import { deposit } from './dew.mjs'
// A single exposure from the same camera as the scene. All neighbourhood
// operations are done off the UI thread at the moment of entry or replay.
const clamp = (n) => Math.max(0, Math.min(1, n))
function ramp(n) {
  n = clamp(n)
  return n * n * (3 - 2 * n)
}

// Separable tent, constant time per sample regardless of pen width.
function soften(input, w, h, r) {
  const tmp = new Float32Array(w * h),
    out = new Float32Array(w * h)
  const f = 1 / (2 * r + 1)
  function scan(a, b, n, rows, step, stride) {
    for (let row = 0; row < rows; row++) {
      let p = row * stride
      let sum = a[p] * (r + 1)
      for (let i = 1; i <= r; i++) sum += a[p + i * step]
      for (let i = 0; i < n; i++) {
        b[p + i * step] = sum * f
        sum += a[p + Math.min(n - 1, i + r + 1) * step] - a[p + Math.max(0, i - r) * step]
      }
    }
  }
  scan(input, tmp, w, h, 1, w)
  scan(tmp, out, h, w, w, 1)
  return out
}
function etch(pix, L, w, h, sketch) {
  const small = soften(L, w, h, 1)
  const mid = soften(small, w, h, 2)
  const broad = soften(mid, w, h, 7)
  // Thin the contact lines across the dominant gradient. Without this
  // pass a dark rail against sky becomes a solid black ribbon.
  const grad = new Float32Array(w * h)
  for (let i = w + 1; i < w * h - w - 1; i++) {
    grad[i] = Math.hypot(small[i + 1] - small[i - 1], small[i + w] - small[i - w])
  }
  const wash = new ImageData(w, h),
    ink = new ImageData(w, h)
  const a = wash.data,
    b = ink.data
  const portrait = w / h <= 1.1
  const cx = portrait ? 0.5 : 0.666
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x,
        k = i * 4,
        u = x / w,
        v = y / h
      // Strong edges receive graphite on the shaded side only. Retain
      // hairline mullions and brass profiles without outlining both sides.
      const dx = small[i + 1] - small[i - 1],
        dy = small[i + w] - small[i - w]
      const d = Math.abs(dx) > Math.abs(dy) ? 1 : w
      const e = grad[i],
        left = grad[i - d],
        right = grad[i + d]
      // Tangential persistence distinguishes long stone joints from the
      // much shorter, interrupted contours within blossom and foliage.
      const t = d === 1 ? w : 1
      const run = Math.min(grad[i - t], grad[i + t]) / (e + 9)
      const smoothEdge = clamp(run * 1.25) * clamp(1 - Math.abs(small[i - t] - small[i + t]) / (e + 26))
      const broadEdge = clamp(
        ((Math.abs(mid[i + 1] - mid[i - 1]) + Math.abs(mid[i + w] - mid[i - w])) / (e + 5)) * 1.5,
      )
      const line = clamp(0.58 * smoothEdge + 0.56 * broadEdge)
      const ridge = clamp(
        0.45 + ((e - (left + right) * 0.5) / (e + 1)) * 1.8 - (Math.abs(left - right) / (e + 1)) * 0.42,
      )
      const silhouette = clamp((e - 6) / 41) * ridge
      const fine = clamp((small[i] - L[i] - 4) / 54)
      const shadow = clamp((broad[i] - mid[i] - 9) / 66)
      const recess = clamp(1 - Math.hypot((u - cx) * (portrait ? 3.9 : 5.6), (v - 0.51) * 6))
      const plant = clamp((pix[k + 1] - pix[k + 2] - 10) / 40) * clamp((pix[k + 1] - pix[k] + 25) / 35)
      const blue = clamp((pix[k + 2] - pix[k] - 2) / 54)
      const rose = clamp((pix[k] - pix[k + 1] - 26) / 48) * clamp((pix[k + 2] - pix[k + 1] + 17) / 35)
      const depth = (1 - 0.16 * recess) * (1 - 0.24 * plant)
      const grain = (((x * 131 + y * 421) ^ (x * 73 + y * y)) & 63) / 64
      const tone = clamp((227 - mid[i]) / 180)
      const hatch = clamp((tone - 0.24) * 1.7) * ((x + 2 * y) % 10 < 1 ? 1 : 0)
      const weight = depth * ((0.26 + 0.62 * line) * silhouette + 0.11 * shadow + 0.17 * fine)
      const detail = depth * (0.36 * fine + 0.08 * shadow + 0.2 * tone + 0.2 * hatch + 0.038 * grain)
      const brass = clamp((pix[k] - pix[k + 2] - 20) / 100)
      a[k] = 125 + brass * 50 - plant * 54 - blue * 53 + rose * 50
      a[k + 1] = 100 + brass * 21 + plant * 10 + blue * 28 - rose * 19
      a[k + 2] = 70 + blue * 91 + rose * 23
      a[k + 3] = 255 * clamp(detail + 0.13 * blue + 0.26 * rose + 0.13 * plant)
      b[k] = 55 + brass * 53 + recess * 25
      b[k + 1] = 44 + brass * 19 + recess * 24
      b[k + 2] = 35 + recess * 40
      if (sketch) {
        // Softer secondary pencil beside the load-bearing strokes. Vary
        // pressure along the tangent, retaining a clean, continuous core.
        const axis = d === 1 ? y : x
        const pressure = 0.96 + 0.09 * Math.sin(axis * 0.077) + 0.13 * (grain - 0.5)
        const form = clamp((e - 3) / 29) * (0.26 + 0.74 * line)
        const graphite =
          pressure * (weight * 1.32 + form * 0.26 + fine * 0.19) * (1 - 0.23 * Math.max(plant, rose))
        const cross = (x * 2 - y + 2 * h) % 13 === 0 && tone > 0.56 ? 0.095 : 0
        b[k] = 49 + brass * 21
        b[k + 1] = 42 + brass * 10
        b[k + 2] = 34 + recess * 12
        b[k + 3] = 255 * clamp(graphite + depth * (0.18 * hatch + cross + 0.09 * shadow + 0.052 * tone))
      } else b[k + 3] = 255 * clamp(weight)
    }
  return [wash, ink]
}

function sunlight(pix, L, w, h) {
  const light = new ImageData(w, h),
    a = light.data,
    mist = new ImageData(w, h),
    b = mist.data
  const windowLight = new Float32Array(w * h)
  const wide = w > 1.1 * h
  // The skylight itself is the source. Only openings in the roof and
  // gaps in the canopy carry light down through the mist.
  for (let i = 0; i < L.length; i++) windowLight[i] = ramp((L[i] - 157) / 82)
  const penumbra = soften(windowLight, w, h, 3)
  const halo = soften(soften(windowLight, w, h, 9), w, h, 10)
  const sunwell = soften(halo, w, h, Math.round(Math.min(w, h) * 0.056))
  const rays = new Float32Array(w * h)
  for (let y = 1; y < h; y++)
    for (let x = 0; x < w - 1; x++) {
      const i = y * w + x
      const prev = rays[i - w] * 0.31 + rays[i - w + 1] * 0.69
      const roof = ramp((0.46 - y / h) * 6)
      rays[i] = prev + (windowLight[i] - prev) * roof * 0.057 - prev * 0.0012
    }
  const shafts = soften(rays, w, h, 2)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        k = 4 * i,
        u = x / w,
        v = y / h
      const falloff = ramp(1 - ((u - 0.91 + (0.69 * (v - 0.11) * h) / w) / (wide ? 0.32 : 0.75)) ** 2)
      const aperture = wide ? ramp((u - 0.34) * 24) : 1
      const ambient = halo[i] * 0.28 + penumbra[i] * 0.34 + windowLight[i] * 0.38
      const scatter = shafts[i] * ramp((0.81 - v) * 3) * falloff
      const glow = falloff * (0.45 * halo[i] + 0.55 * sunwell[i]) * ramp((0.47 - v) * 4.5)
      const veil = clamp(1 - (u - 0.92 + (0.69 * (v - 0.12) * h) / w) ** 2 / (wide ? 0.024 : 0.075))
      const gap = veil * glow * ramp((0.39 - v) * 5)
      b[k] = 255
      b[k + 1] = 217 + glow * 32 + gap * 10
      b[k + 2] = 150 + 88 * glow + gap * 42
      b[k + 3] =
        255 * aperture * clamp(0.7 * scatter + 0.62 * glow + 0.87 * gap) * (0.61 + 0.39 * penumbra[i])
      const floor = ramp((v - 0.54) * 5) * ramp((1 - v) * 4)
      const weight = (0.46 + 0.54 * falloff) * ambient
      const strength = (0.55 * weight + 0.23 * floor * windowLight[i]) * aperture
      a[k] = 255
      a[k + 1] = 219 + 31 * windowLight[i]
      a[k + 2] = 150 + 70 * windowLight[i]
      a[k + 3] = 255 * strength * ramp(L[i] / 122)
    }
  return [light, mist]
}
self.onmessage = ({ data: { frame, mode, live } }) => {
  const { width: w, height: h, data: pix } = frame
  const L = new Float32Array(w * h)
  for (let i = 0; i < L.length; i++)
    L[i] = 0.26 * pix[i * 4] + 0.65 * pix[i * 4 + 1] + 0.09 * pix[i * 4 + 2]
  const output = mode === 'dew' ? sunlight(pix, L, w, h) : etch(pix, L, w, h, mode === 'ink')
  if (live && mode === 'dew') output.push(frame)
  if (mode === 'ink') {
    // Only the cold edges carry beads. A smaller plate saves work and
    // avoids a separate texture request or another lighting pass.
    const portrait = w / h <= 1.1
    const glass = new ImageData(portrait ? 720 : 1100, portrait ? 1120 : 910)
    deposit(glass.data, glass.width, glass.height, portrait ? 1420 : 2020, false, portrait ? 1.65 : 1.5)
    output.push(glass)
  }
  self.postMessage(
    output,
    output.map((layer) => layer.data.buffer),
  )
}
