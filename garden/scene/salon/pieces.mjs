import { fetchBird } from '../resources.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { haven } from '../product/haven.js'

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
const materials = {}
export function mat(c) {
  if (c.isMaterial) return c
  return (materials[c] ??= new T.MeshStandardMaterial({
    color: c,
    roughness: 0.39,
    metalness: c === gold ? 0.68 : 0.03,
    side: T.DoubleSide,
  }))
}
const gold = 0xc69655
function mesh(g, geo, c, x, y, z) {
  const m = new T.Mesh(geo, mat(c))
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return m
}
export function box(g, c, x, y, z, w, h, d, r = 0.009) {
  return mesh(g, new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z)
}
export async function bird(parent, bytes = fetchBird()) {
  bytes = await bytes
  const glb = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, '')
  const bird = new T.Group(),
    shellObj = group(bird)
  shellObj.add(glb.scene)
  const h = haven({ shellObj, bird, frameChanged: () => {} })
  shellObj.rotation.y = -0.79
  h.step({ t: 0, dt: 0, motion: false, x: 0, room: 0, hover: false })
  bird.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = o.receiveShadow = true
    const m = o.material
    if (!m.vertexColors || m.userData.salon) return
    m.userData.salon = true
    if (m.map) {
      m.color.setHex(0xbda697)
      return
    }
    if (m.color.getHex() === 0xcea985) {
      const previous = m.onBeforeCompile
      m.customProgramCacheKey = () => 'salon-maple'
      m.onBeforeCompile = (shader) => {
        previous(shader)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      float g=p.y*2.8+p.z*.54+sin(p.z*.13)+.47*sin(p.z*.29+p.y*.18);
      outgoingLight*=vec3(.94,.80,.68)*(.96+.043*sin(g)+.032*sin(.42*g)+.012*sin(4.8*g));
      #include <opaque_fragment>`,
        )
      }
    }
  })
  bird.updateMatrixWorld(true)
  const b = new T.Box3()
  bird.traverseVisible((o) => {
    if (o.isMesh) b.expandByObject(o, true)
  })
  const s = Math.min(0.99 / b.getSize(new T.Vector3()).x, 0.85 / b.getSize(new T.Vector3()).y)
  bird.scale.setScalar(s)
  bird.position.copy(b.getCenter(new T.Vector3())).multiplyScalar(-s)
  bird.position.y = 0.019 - b.min.y * s
  parent.add(bird)
}
