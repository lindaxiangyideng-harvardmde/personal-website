// Vertical gate, in degrees. Identical for the live canvas and Cycles proofs.
export function fieldOfView(width, height) {
  const wide = (2 * Math.atan((0.765 * height) / width) * 180) / Math.PI
  return Math.min(119, Math.max(55, wide + (width < 620 ? 1 : 5)))
}
