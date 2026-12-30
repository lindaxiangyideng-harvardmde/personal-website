import * as T from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { frame as circuit } from '../loop/route.mjs'
export const stops = [
  [0, 11.65, 0, 0.047],
  [-2.02, 6.82, -0.292, -0.043],
  [0.05, 4.86, 0.33, -0.29],
  [-0.78, -4.41, -0.624, -0.14],
  [3.86, 2.46, -0.138, 0.066],
].map(([x, z, a, b]) => ({ x, z, a, b }))
export function frame(keys, right) {
  return circuit(keys, right).map(([x, z, a, b], j) => {
    const k = right ? keys.length - j - 1 : j
    const yaw = right
      ? {
          6: -2.01,
          7: -2.87,
          8: -2.72,
          9: -2.81,
          10: -2.97,
          11: -2.32,
          12: -1.23,
          13: -0.66,
          14: -0.54,
          15: -0.43,
          16: -0.65,
          25: -0.26,
          26: -0.15,
          27: -0.05,
          28: 0,
          29: 0.17,
          30: 0.24,
          31: 0.18,
        }
      : {
          5: 0.31,
          6: -0.25,
          7: -0.41,
          8: 0.21,
          9: 0.33,
          10: 0.18,
          11: 0.45,
          12: 0.62,
          13: 0.24,
          14: 0.02,
          15: 0.31,
          16: 1.12,
          26: 4.46,
          27: 4.24,
        }
    if (k === 6) {
      x = -2.02
      z = 6.82
    }
    if (k === 7) x = -1.68
    if (k === 8) x = -1.23
    if (k === 12 || k === 13) z = -5.91
    return [x, z, yaw[k] ?? a, k >= 11 && k <= 15 ? -0.17 : b]
  })
}
const fade = (v, a, b) => T.MathUtils.smoothstep(v, a, b)
export function warp(x, z) {
  const t = T.MathUtils.clamp((0.45 - z) / 3.8, 0, 1)
  const k =
    fade(x, -2.5, -1.08) * (1 - fade(x, 2.68, 2.92)) * fade(z, -5.84, -3.55) * (1 - fade(z, 0.65, 2.45))
  const u = T.MathUtils.clamp((x + 0.94) / 3.48, 0, 1)
  return [
    x + k * ((1 - u) * (0.94 - 0.56 * t) + u * (-0.12 - 0.94 * t * t) + 0.28 * Math.sin(t * Math.PI)),
    z + k * (0.4 - 1.32 * t + 0.34 * u * t),
  ]
}
export function shape(root, water) {
  const tess = new TessellateModifier(0.36, 8)
  root.traverse((o) => {
    if (!o.isMesh || !/^(Ground|Rose walk|Atelier)\//.test(o.name)) return
    let geo = o.geometry
    if (
      geo.attributes.position.count < 95000 &&
      /Shell|Fillet|Travertine|Paving|Recess|Oxide|Satin|Blue|Honey|Ivory|Earth/.test(o.name)
    )
      geo = o.geometry = tess.modify(geo)
    const p = geo.attributes.position
    for (let j = 0; j < p.count; j++) {
      let x = p.getX(j),
        y = p.getY(j),
        z = p.getZ(j)
      if (y < 0.114 && x > -2.5 && x < 2.92 && z > -5.84 && z < 2.45) {
        const [X, Z] = warp(x, z)
        p.setXYZ(j, X, y, Z)
      }
      if (!o.name.startsWith('Atelier/') && y < 2.4 && x < -2.79 && x > -5.2 && z > -2.8 && z < 7.1) {
        const d = fade(-x, 2.79, 3.04) * (1 - fade(-x, 4.6, 5.2)) * (1 - fade(y, 1.45, 2.4))
        p.setX(
          j,
          x +
            d *
              (0.72 * Math.exp(-(((z - 0.7) / 2.65) ** 2)) -
                0.24 * Math.exp(-(((z - 5.8) / 1.15) ** 2))),
        )
      }
      if (!o.name.startsWith('Atelier/') && x > 2.71 && x < 4.96 && z < -1.23 && z > -6 && y < 2.5) {
        p.setX(j, x - 0.93 * fade(-z, 1.23, 5.84) * (1 - fade(y, 1.35, 2.5)) * (1 - fade(x, 4.2, 4.96)))
      }
    }
    geo.computeBoundingSphere()
  })
  const geo = (water.geometry = new T.PlaneGeometry(3.36, 3.68, 32, 56))
  const p = geo.attributes.position
  for (let j = 0; j < p.count; j++) {
    const [x, z] = warp(0.8 + p.getX(j), -1.45 - p.getY(j))
    p.setXY(j, x - 0.8, -1.45 - z)
  }
  geo.computeBoundingSphere()
}
