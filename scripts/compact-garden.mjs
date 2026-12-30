import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { inflateSync, deflateSync } from 'node:zlib'
import { MeshoptSimplifier, MeshoptDecoder } from 'meshoptimizer'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import sharp from 'sharp'
import { Vector3 } from 'three'
import { bakeCourt } from './garden-probes.mjs'
import { field } from '../garden/scene/field.mjs'

// Box filter the baked fields in world space. Three separate times of day
// share a 3D texture. A texel must never borrow a value from the next hour.
function shrink(src, [w, h, d], steps, channels) {
  const [sx, sy, sz] = steps
  if (w % sx || h % sy || d % sz || src.length !== w * h * d * channels)
    throw Error('Unexpected irradiance dimensions')
  const count = sx * sy * sz
  const output = Buffer.alloc(src.length / count)
  let i = 0
  for (let z = 0; z < d; z += sz)
    for (let y = 0; y < h; y += sy)
      for (let x = 0; x < w; x += sx) {
        for (let c = 0; c < channels; c++) {
          let sum = 0
          for (let az = z; az < z + sz; az++)
            for (let ay = y; ay < y + sy; ay++)
              for (let ax = x; ax < x + sx; ax++) {
                sum += src[((az * h + ay) * w + ax) * channels + c]
              }
          output[i++] = Math.round(sum / count)
        }
      }
  return output
}

// Only the closed, seated model appears in the gallery. Keep the reference
// GLB intact for desktop and retain the original, full assembly sequence.
const budgets = { shell_head: 6500, shell_body: 5100, nest_lid: 3600, nest_base: 4200 }
const surfaceNames = new Set([...Object.keys(budgets), 'shell_wing', 'co_sticker'])
async function compactBird(fine = false) {
  await Promise.all([MeshoptSimplifier.ready, MeshoptDecoder.ready])
  const src = await readFile('garden/data/haven.glb')
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene } = await loader.parseAsync(
    src.buffer.slice(src.byteOffset, src.byteOffset + src.length),
    '',
  )
  scene.updateMatrixWorld(true)
  const nodes = [],
    meshes = [],
    accessors = [],
    bufferViews = [],
    blocks = [],
    roots = []
  let length = 0
  const used = new Set()
  function bufferView(bytes, stride) {
    const spec = { buffer: 0, byteOffset: length, byteLength: bytes.length }
    if (stride) spec.byteStride = stride
    const padding = Buffer.alloc((4 - (bytes.length % 4)) % 4)
    blocks.push(bytes, padding)
    length += bytes.length + padding.length
    return bufferViews.push(spec) - 1
  }
  for (const root of scene.children) {
    const node = { name: root.name }
    roots.push(nodes.push(node) - 1)
    // Keep even the empty assembly anchor to preserve the exhibition pivots.
    root.traverse((o) => {
      if (!o.isMesh || !surfaceNames.has(o.parent.name)) return
      const name = o.parent.name
      used.add(name)
      const g = o.geometry
      // GLTFLoader may return normalized integer attributes. Bake the world
      // transform once, retaining CAD seam coordinates for the lighting shader.
      const pos = new Float32Array(g.attributes.position.count * 3)
      const pt = new Vector3()
      for (let i = 0; i < pos.length / 3; i++)
        pt.fromBufferAttribute(g.attributes.position, i)
          .applyMatrix4(o.matrixWorld)
          .toArray(pos, 3 * i)
      let indices = Uint32Array.from(g.index.array)
      if (budgets[name]) {
        const [reduced] = MeshoptSimplifier.simplify(
          indices,
          pos,
          3,
          budgets[name] * (fine ? 6 : 3),
          fine ? 0.00032 : 0.0008,
        )
        indices = reduced
      }
      const [remap, count] = MeshoptSimplifier.compactMesh(indices)
      if (!count || count >= 65536) throw Error('Invalid display geometry for ' + name)
      // GLB vertex record: xyz floats, signed normalized normal and padding.
      const blob = Buffer.alloc(count * 16)
      const min = [Infinity, Infinity, Infinity],
        max = [-Infinity, -Infinity, -Infinity]
      for (let i = 0; i < remap.length; i++) {
        const j = remap[i]
        if (j >= count) continue
        pt.fromBufferAttribute(g.attributes.normal, i).transformDirection(o.matrixWorld)
        for (let k = 0; k < 3; k++) {
          const v = pos[3 * i + k]
          min[k] = Math.min(min[k], v)
          max[k] = Math.max(max[k], v)
          blob.writeFloatLE(v, j * 16 + k * 4)
          blob.writeInt8(Math.round(127 * pt.getComponent(k)), j * 16 + 12 + k)
        }
      }
      const data = bufferView(blob, 16)
      const attributes = {
        POSITION:
          accessors.push({ bufferView: data, componentType: 5126, type: 'VEC3', count, min, max }) - 1,
        NORMAL:
          accessors.push({
            bufferView: data,
            byteOffset: 12,
            componentType: 5120,
            normalized: true,
            type: 'VEC3',
            count,
          }) - 1,
      }
      const triangles = bufferView(Buffer.from(Uint16Array.from(indices).buffer))
      const faces =
        accessors.push({
          bufferView: triangles,
          componentType: 5123,
          type: 'SCALAR',
          count: indices.length,
        }) - 1
      const mesh = meshes.push({ primitives: [{ attributes, indices: faces }] }) - 1
      node.children ??= []
      node.children.push(nodes.push({ name, mesh }) - 1)
    })
  }
  if (used.size !== surfaceNames.size) throw Error('Incomplete HAVEN exterior')
  const ext = ['KHR_mesh_quantization']
  const doc = {
    asset: { version: '2.0' },
    extensionsUsed: ext,
    extensionsRequired: ext,
    scene: 0,
    scenes: [{ nodes: roots }],
    nodes,
    meshes,
    accessors,
    bufferViews,
    buffers: [{ byteLength: length }],
  }
  const str = JSON.stringify(doc)
  const json = Buffer.from(str.padEnd(Math.ceil(str.length / 4) * 4))
  const header = Buffer.alloc(20)
  header.write('glTF')
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(28 + json.length + length, 8)
  header.writeUInt32LE(json.length, 12)
  header.write('JSON', 16)
  const bin = Buffer.alloc(8)
  bin.writeUInt32LE(length)
  bin.write('BIN', 4)
  return Buffer.concat([header, json, bin, ...blocks])
}

export async function compactAssets(dir) {
  const fieldBytes = async (key) => inflateSync(await readFile('public/garden/scene/' + key + '.bin'))
  const write = (name, bytes) => writeFile(dir + '/' + name, deflateSync(bytes, { level: 6 }))
  const [sky, bounce, contact, bird, fineBird] = await Promise.all([
    fieldBytes('sky'),
    fieldBytes('bounce'),
    fieldBytes('contact'),
    compactBird(),
    compactBird(true),
  ])
  // One byte per local cluster, for the first few frames only.
  const coarse = Buffer.alloc(Math.ceil(contact.length / 12))
  for (let i = 0; i < coarse.length; i++) {
    const samples = contact.subarray(i * 12, i * 12 + 12)
    coarse[i] = Math.min(255, Math.round(samples.reduce((a, b) => a + b, 0) / (samples.length * 8)) * 8)
  }
  const tinySky = shrink(sky, field.cells, [2, 2, 2], 1)
  const court = bakeCourt(bounce)
  const tinyBounce = shrink(court, [48, 25, 88 * 3], [2, 1, 2], 4)
  // Quantise bounce components for preview without changing channel scales.
  for (let i = 0; i < tinyBounce.length; i++)
    tinyBounce[i] = Math.min(255, Math.round(tinyBounce[i] / 8) * 8)
  const posterDir = dir + '/maps'
  await mkdir(posterDir, { recursive: true })
  const sources = 'public/garden/scene/'
  const images = (await readdir(sources + 'small')).filter((f) => f.endsWith('.webp')).sort()
  await Promise.all(
    images.map(async (name) => {
      const width = /bellagio|varenna|night/.test(name) ? 960 : /alpha/.test(name) ? 512 : 384
      await sharp(sources + name)
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: /alpha/.test(name) ? 86 : 76 })
        .toFile(posterDir + '/' + name)
    }),
  )
  // Quantise only the indirect vertex attenuation. Preserve the original
  // ordering of every leaf and contact shadow, including all plant beds.
  for (let i = 0; i < contact.length; i++) contact[i] = Math.round(contact[i] / 17) * 17
  await Promise.all([
    write('sky.bin', tinySky),
    write('court.bin', tinyBounce),
    write('court-full.bin', court),
    write('coarse.bin', coarse),
    write('detail.glb.z', fineBird),
    write('contact.bin', contact),
    write('perch.glb.z', bird),
  ])
}
