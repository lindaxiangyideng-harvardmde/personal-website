import * as T from 'three'
import { box } from './pieces.mjs'

const brass = new T.MeshStandardMaterial({ color: 0xc69553, metalness: 0.62, roughness: 0.32 })
const strip = new T.MeshStandardMaterial({
  color: 0xffdfa1,
  emissive: 0xffba54,
  emissiveIntensity: 1.36,
})
const stone = 0xe4d2b7
export function plinth(root, professional) {
  const layer = (m, y, w, h, d, r = 0.01) => box(root, m, 0, y, 0, w, h, d, r)
  layer(stone, -0.937, 1.04, 0.086, 0.59, 0.022)
  layer(brass, -0.885, 0.94, 0.018, 0.51)
  layer(0x173932, -0.511, 0.82, 0.73, 0.376, 0.046)
  // Paired fluted stone fins leave a recessed bronze-green central panel.
  const spread = professional ? 0.351 : 0.298
  for (const side of [-1, 1]) {
    const x = side * spread
    box(root, stone, x, -0.511, 0, 0.184, 0.728, 0.449, 0.028)
    for (let i = -2; i <= 2; i++)
      box(root, 0xf3dfbc, x + i * 0.028, -0.513, 0.224, 0.021, 0.704, 0.022, 0.01)
    box(root, brass, x - side * 0.105, -0.51, 0.19, 0.009, 0.719, 0.012)
  }
  layer(brass, -0.153, 1.22, 0.035, 0.622)
  layer(strip, -0.125, 1.352, 0.023, 0.678)
  layer(stone, -0.071, 1.466, 0.09, 0.78, 0.026)
  layer(brass, -0.022, 1.448, 0.012, 0.763, 0.005)
  layer(0xf4e5c9, -0.008, 1.39, 0.016, 0.72, 0.007)
  for (const s of [-1, 1]) box(root, brass, s * 0.64, 0.001, 0, 0.005, 0.003, 0.59, 0.001)
}
