import * as T from 'three'
import { file, applyTexture } from './resources.js'
export function clumps(mesh, placements) {
  const src = JSON.parse(new TextDecoder().decode(file('model.gltf'))),
    bin = file('fern_02.bin')
  function read(i) {
    const a = src.accessors[i],
      view = src.bufferViews[a.bufferView],
      A = a.componentType === 5123 ? Uint16Array : Float32Array
    return new A(
      bin.buffer,
      bin.byteOffset + (view.byteOffset || 0) + (a.byteOffset || 0),
      a.count * { VEC3: 3, VEC2: 2, SCALAR: 1 }[a.type],
    )
  }
  for (const [i, x, z, r, s] of placements ?? [
    [2, -3.41, 5.79, 1.1, 1.44],
    [3, -3.44, 5.39, 2.4, 1.14],
    [1, -4.39, 5.93, 1.7, 1.04],
    [0, -3.4, 4.15, 3.4, 1.48],
    [1, 3.41, 8.26, 4.1, 1.65],
    [3, 3.48, 8.8, 0.68, 1.26],
    [2, 3.04, 6.67, 1.95, 1.76],
    [0, 3.07, -1.99, 0.49, 1.75],
    [1, 2.77, -8.67, 3.45, 1.05],
    [2, 3.17, -8.73, 1.72, 1.33],
    [2, -5.75, 1.9, 2, 1.5],
    [0, -5.84, 2.81, 1, 1.46],
    [3, -5.66, 3.53, 1.72, 1.56],
    [1, -5.63, 4.87, 4.1, 2.21],
    [2, -5.61, 5.24, 3, 1.32],
    [3, -5.66, 5.97, 1.3, 1.3],
    [0, -5.57, 6.86, 2.7, 2.08],
    [1, -5.79, 7.46, 1.52, 1.31],
  ]) {
    const m = src.meshes[i].primitives[0],
      p = read(m.attributes.POSITION),
      uv = read(m.attributes.TEXCOORD_0),
      ps = []
    for (let k = 0; k < p.length; k += 3)
      ps.push(
        new T.Vector3()
          .fromArray(p, k)
          .multiplyScalar(s)
          .multiply(new T.Vector3(1, 1.36, 1))
          .applyAxisAngle(new T.Vector3(0, 1, 0), r)
          .add(new T.Vector3(x, 0.507, z)),
      )
    mesh('Fern', ps, read(m.indices), uv)
  }
}
export function applyPlants(root) {
  const maps = {}
  for (const o of root.children) {
    const key = o.userData.species
    if (!key) continue
    if (!maps[key]) {
      const load = (name) => {
        const t = applyTexture(new T.Texture(), name)
        t.flipY = false
        t.anisotropy = 4
        return t
      }
      const map = load(key + '.jpg')
      map.colorSpace = T.SRGBColorSpace
      maps[key] = {
        map,
        alphaMap: load(key + '-alpha.png'),
        alphaTest: 0.41,
        alphaToCoverage: true,
        roughness: 0.56,
      }
    }
    Object.assign(o.material, maps[key])
    o.material.shadowSide = T.DoubleSide
  }
}

// Three scanned ground-cover habits. Use DataView because 16-bit index runs
// can end between adjacent float boundaries.
export function groundCover(mesh, palette) {
  const bytes = file('vinca.bin'),
    src = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let cursor = 0
  function read(n, kind, size) {
    return Array.from({ length: n }, () => {
      const v = src[kind](cursor, true)
      cursor += size
      return v
    })
  }
  const shoots = Array.from({ length: 3 }, () => {
    const [n, k] = read(2, 'getUint32', 4)
    const pos = read(3 * n, 'getFloat32', 4),
      uv = read(2 * n, 'getFloat32', 4),
      ix = read(k, 'getUint16', 2)
    if (ix.some((i) => i >= n)) throw Error('Invalid shoot')
    return { pos, uv, ix }
  })
  if (cursor !== src.byteLength) throw Error('Incomplete shoot')
  palette.Vinca = 0xe8f4d8
  const up = new T.Vector3(0, 1, 0)
  for (const [x, z, t, size] of [
    [-4.31, 5.93, 1, 1.61],
    [-4.04, 5.96, 2, 1.28],
    [-3.77, 5.95, 0, 1.57],
    [-3.55, 5.95, 1, 1.32],
    [-3.38, 5.73, 0, 1.16],
    [-3.34, 4.38, 2, 1.48],
    [-3.34, 4.09, 0, 1.5],
    [-3.42, 3.86, 0, 1.18],
    [-5.62, 7.21, 1, 1.5],
    [-5.68, 6.93, 0, 1.28],
    [3.42, 8.95, 2, 1.46],
    [3.46, 8.63, 0, 1.53],
    [3.43, 8.35, 0, 1.3],
    [3.12, 6.79, 1, 1.33],
    [2.99, 6.57, 0, 1.18],
    [3.06, -1.54, 1, 1.38],
    [3.33, -1.46, 2, 1.42],
    [2.54, -8.69, 0, 1.2],
    [2.82, -8.67, 2, 1.38],
    [3.06, -8.68, 0, 1.33],
  ]) {
    const { pos, uv, ix } = shoots[t],
      ps = []
    for (let j = 0; j < pos.length; j += 3) {
      const v = new T.Vector3()
        .fromArray(pos, j)
        .multiplyScalar(size)
        .applyAxisAngle(up, 13 * x + 18 * z)
      v.x += Math.sign(-x) * v.y * v.y * 0.56
      v.z += v.y * v.y * (z > 5.6 ? 1.03 : 0.24)
      ps.push(v.add(new T.Vector3(x, x < -5 ? 0.51 : 0.499, z)))
    }
    mesh('Vinca', ps, ix, uv)
  }
}
