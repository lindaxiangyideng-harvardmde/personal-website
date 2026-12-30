// The five original indirect-light volumes are indexed by solar bearing.
// Resample the two ends of the current arc in linear radiance, then store
// the extra night irradiance separately so it can fade independently.
import { field } from '../garden/scene/field.mjs'
export function bakeCourt(source) {
  const [w, h, d] = [48, 25, 88]
  const stride = 4 * w * h * d
  if (source.length !== 5 * stride) throw Error('Unexpected source probe grid')
  const atlas = Buffer.alloc(3 * stride)
  for (const [layer, t] of [0.23, 0.345].entries()) {
    const a = Math.floor(4 * t),
      f = 4 * t - a
    for (let i = 0; i < stride; i++) {
      const u = source[a * stride + i],
        v = source[(a + 1) * stride + i]
      atlas[layer * stride + i] = Math.round(
        i % 4 === 3 ? u + (v - u) * f : Math.sqrt(u * u * (1 - f) + v * v * f),
      )
    }
  }
  function lamp(x, y, z) {
    const r = x * x + y * y + z * z
    return 1 / (1 + r * (0.45 + 0.055 * r))
  }
  const encode = (n) => Math.round(255 * Math.sqrt(Math.min(1, n / 4)))
  for (let i = 0; i < stride; i += 4) {
    const k = i / 4
    const x = field.origin[0] + ((k % w) + 0.5) * 0.3
    const y = field.origin[1] + ((Math.floor(k / w) % h) + 0.5) * 0.3
    const z = field.origin[2] + (Math.floor(k / (w * h)) + 0.5) * 0.3
    const pools =
      lamp(x + 2.79, y - 1.5, z - 4.4) +
      lamp(x - 1.1, y - 0.64, z - 1.84) +
      lamp(x + 1.1, y - 1, z + 7.12) +
      0.57 * lamp(x - 3.55, y - 0.8, z - 1.3)
    const arch =
      lamp(Math.abs(x) - 2.42, (y - 2.9) * 0.53, (z + 12.45) * 1.4) +
      0.6 * lamp(Math.abs(x) - 6.55, (y - 3) * 0.55, z - 5.2 * Math.floor((z + 2.6) / 5.2))
    const leaves =
      lamp((x - 3.9) * 0.54, (y - 5.6) * 0.85, (z - 5.8) * 0.56) +
      lamp(x + 3.55, (y - 2.55) * 0.79, (z - 4.25) * 0.65)
    const j = 2 * stride + i
    atlas[j] = encode(1.95 * pools + 1.55 * arch + 1.32 * leaves)
    atlas[j + 1] = encode(1.09 * pools + 0.95 * arch + 0.86 * leaves)
    atlas[j + 2] = encode(0.52 * pools + 0.53 * arch + 0.58 * leaves)
    atlas[j + 3] = 255
  }
  return atlas
}
