// Shared by the stonework and the walker. The eye follows the pitch line.
export const stair = { nose: 1.58, tread: 0.32, rise: 0.125, count: 6, left: 2.91, right: 5.38 }
export function elevation(x, z) {
  const { nose, tread, rise, count, left } = stair
  if (x < left || z < -1.22) return 0
  return rise * Math.min(count, Math.max(0, (nose - z) / tread + 0.5))
}
// A removable return flight in the gap beyond the outermost arch.
export const exit = { left: 5.48, right: 6.79, lip: -1.21 }
export function belvedere({ box, band, add, T }, through = false) {
  const { nose, tread, rise, count, left, right } = stair
  const mid = (left + right) / 2,
    w = right - left,
    top = count * rise
  function rod(k, x, y, z, X, Y, Z, r) {
    const a = new T.Vector3(x, y, z),
      b = new T.Vector3(X, Y, Z),
      delta = b.clone().sub(a)
    const g = new T.CylinderGeometry(r, r, delta.length(), 12)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize()))
    add(k, g, ...a.lerp(b, 0.5).toArray())
  }
  // Full-depth risers, recessed shadow line and projecting bullnose.
  for (let i = 0; i < count; i++) {
    const z = nose - i * tread,
      y = (i + 1) * rise
    box('StairFace', mid, (y - 0.046) / 2, z - tread / 2, w + 0.2, y - 0.046, tread, 0.004)
    box('Recess', mid, y - 0.052, z, w - 0.18, 0.011, 0.009)
    box('Cutstone', mid, y - 0.023, z - tread / 2 + 0.01, w + 0.24, 0.046, tread + 0.019, 0.009)
    box('Satin', mid, y + 0.001, z - 0.032, w - 0.23, 0.002, 0.009)
  }
  const rear = -1.21,
    front = nose - count * tread,
    edge = 6.79
  function slab(l, r, b, f) {
    box('Limestone', (l + r) / 2, (top - 0.07) / 2, (b + f) / 2, r - l, top - 0.07, f - b, 0.006)
    box('Cutstone', (l + r) / 2, top - 0.035, (b + f) / 2, r - l, 0.07, f - b, 0.008)
  }
  slab(left - 0.1, right + 0.1, rear, front)
  slab(right + 0.1, edge, rear, 0.88)
  function rail(x, z, X, Z) {
    const n = Math.ceil(Math.hypot(x - X, z - Z) / 0.15)
    for (let j = 0; j <= n; j++) {
      const a = x + ((X - x) * j) / n,
        b = z + ((Z - z) * j) / n
      rod('Oxide', a, top, b, a, top + 0.88, b, j % n === 0 ? 0.025 : 0.009)
    }
    for (const h of [0.11, 0.76, 0.88])
      rod(h === 0.88 ? 'Satin' : 'Oxide', x, top + h, z, X, top + h, Z, h === 0.88 ? 0.024 : 0.013)
  }
  rail(left, -1.14, through ? exit.left + 0.045 : edge - 0.07, -1.14)
  if (through) {
    const x = (edge + exit.left) / 2,
      width = edge - exit.left
    for (let i = 1; i < count; i++) {
      const y = top - i * rise,
        z = rear - (i - 0.5) * tread
      box('StairFace', x, (y - 0.045) / 2, z, width, y - 0.045, tread, 0.004)
      box('Cutstone', x, y - 0.023, z - 0.009, width + 0.025, 0.046, tread + 0.017, 0.008)
      box('Satin', x, y + 0.001, z - tread * 0.38, width - 0.13, 0.002, 0.009)
    }
    for (const a of [exit.left + 0.045, edge - 0.07]) {
      for (let i = 0; i <= count; i++) {
        const z = rear + 0.07 - i * tread,
          y = top - i * rise
        rod('Oxide', a, y, z, a, y + 0.88, z, 0.018)
      }
      for (const h of [0.21, 0.88])
        rod(
          h === 0.88 ? 'Satin' : 'Oxide',
          a,
          top + h,
          rear + 0.07,
          a,
          h,
          rear + 0.07 - count * tread,
          0.021,
        )
    }
  }
  rail(edge - 0.07, -1.14, edge - 0.07, 0.8)
  rail(right + 0.04, 0.8, edge - 0.07, 0.8)
  rail(right + 0.04, front, right + 0.04, 0.8)
  for (const x of [left, right]) {
    for (const [z, y] of [
      [nose - 0.12, rise],
      [front + 0.13, top],
      [-1.14, top],
    ]) {
      box('Limestone', x, y + 0.227, z, 0.156, 0.49, 0.168, 0.009)
      box('Cutstone', x, y + 0.49, z, 0.197, 0.054, 0.206, 0.008)
      box('Cutstone', x, y + 0.032, z, 0.196, 0.085, 0.208, 0.008)
      rod('Oxide', x, y + 0.5, z, x, y + 2.02, z, 0.031)
      for (const h of [0.54, 0.88, 1.98]) rod('Satin', x, y + h - 0.028, z, x, y + h + 0.028, z, 0.043)
    }
    for (const h of [0.17, 0.89, 2.02]) {
      const k = h === 0.89 ? 'Satin' : 'Oxide'
      rod(k, x, rise + h, nose - 0.12, x, top + h, front + 0.13, 0.022)
      if (x === left || h > 1) rod(k, x, top + h, front + 0.13, x, top + h, -1.14, 0.022)
    }
    for (let i = 1; i < count - 1; i++) {
      const t = i / (count - 1),
        z = nose - 0.12 - (nose - 0.12 - front - 0.13) * t,
        y = rise * (1 + i)
      rod('Oxide', x, y, z, x, y + 0.89, z, 0.012)
    }
  }
  for (const [z, y] of [
    [nose - 0.12, rise],
    [front + 0.13, top],
    [-1.14, top],
  ]) {
    band('Oxide', mid, y + 2.02, z, w / 2 - 0.025, 1.04, 0.05, 0.064, 1, 0, 0)
    band('Satin', mid, y + 2.02, z + 0.033, w / 2 - 0.015, 1.05, 0.012, 0.004, 1, 0, 0)
  }
}
