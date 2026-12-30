// Local mounts, metres. The last pair gives the half extents for walking.
export const mounts = [
  [-3.22, 4.23, 33, 0.29, 0.49, 0.26],
  [3.54, -1.41, 0, 0.79, 0.42, 0.27],
  [-2.72, -4.55, 90, 0.28, 0.84, 0.27],
  [4.56, -4.16, -90, 0.27, 0.84, 0.27],
]
// Same footprint, with independent sight lines for each direction of travel.
// Index from the west gate even on the reverse traverse.
const west = [
  0,
  -0.26,
  -0.15,
  0.25,
  0.35,
  0.19,
  -0.09,
  -0.13,
  -0.41,
  -0.62,
  0.84,
  1.96,
  1.29,
  0.59,
  0.32,
  0.48,
  1.42,
  3.35,
  3.89,
  3.99,
  3.21,
  3.69,
  4.51,
  5.2,
  5.28,
  4.39,
  3.58,
  3.66,
  3.97,
  4.84,
  5.83,
  6.17,
  6.24,
  2 * Math.PI,
]
const east = [
  0, -0.08, 0.02, 0.32, 0.3, -0.26, -2.08, -2.55, -2.68, -2.56, -2.53, -2.56, -3.49, -2.98, -1.34, -0.28,
  -0.61, -0.68, -0.48, -1.07, -0.76, -0.41, 0.07, 0.71, 0.32, 0.02, 0, -0.04, -0.31, -0.37, 0.07, 0.51,
  0.36, 0,
]
const down = [
  0.047, 0.04, 0.02, 0.01, 0.015, 0.01, -0.05, -0.08, -0.13, -0.19, -0.16, -0.17, -0.13, -0.16, -0.27,
  -0.25, -0.21, -0.26, -0.31, -0.31, -0.28, -0.25, -0.16, -0.12, -0.08, -0.08, -0.09, -0.08, -0.1, -0.07,
  -0.08, -0.078, -0.04, 0.047,
]
export function frame(keys, right) {
  if (keys.length !== west.length) throw Error('Circuit changed')
  return keys.map(([x, z], j) => {
    const k = right ? keys.length - 1 - j : j
    const pitch = right
      ? ({
          6: 0.03,
          7: 0.01,
          11: -0.18,
          16: -0.19,
          18: -0.12,
          19: -0.23,
          20: -0.35,
          21: -0.32,
          24: -0.15,
          25: -0.09,
          26: 0.01,
          27: 0.06,
          28: 0.03,
          31: -0.12,
        }[k] ?? down[k])
      : down[k]
    return [x, z, (right ? east : west)[k], pitch]
  })
}
export function distance(x, z, [X, Z, a, , w, d]) {
  const s = Math.sin((a * Math.PI) / 180),
    c = Math.cos((a * Math.PI) / 180)
  return Math.hypot(
    Math.max(0, Math.abs((x - X) * c - (z - Z) * s) - w),
    Math.max(0, Math.abs((x - X) * s + (z - Z) * c) - d),
  )
}
