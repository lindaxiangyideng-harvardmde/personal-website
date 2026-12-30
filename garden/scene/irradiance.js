import * as T from 'three'
import { vertices } from './contacts.js'
import { field } from './field.mjs'
import { data, fullLight, queueDetail } from './resources.js'

// Irradiance attenuation only affects ambient terms, never the sun or its shadows.
function ambientVolume() {
  const { cells, origin, pitch } = field
  function volume(bytes, dims, red = false) {
    const expected = dims.reduce((a, b) => a * b, red ? 1 : 4)
    if (bytes.length !== expected) throw Error('Unexpected lighting dimensions')
    const map = new T.Data3DTexture(bytes, ...dims)
    if (red) map.format = T.RedFormat
    map.minFilter = map.magFilter = T.LinearFilter
    map.needsUpdate = true
    return map
  }
  const uniforms = {
    ambientField: {
      value: volume(
        data.sky,
        cells.map((n) => n / 2),
        true,
      ),
    },
    gridStart: { value: new T.Vector3(...origin) },
    gridScale: { value: new T.Vector3(...cells).multiplyScalar(pitch) },
    sunTime: { value: 0.24 },
    bounceField: { value: volume(data.court, [24, 25, 44 * 3]) },
  }
  for (const [name, uniform, size] of [
    ['sky', uniforms.ambientField, cells],
    ['court', uniforms.bounceField, [48, 25, 88 * 3]],
  ]) {
    queueDetail(async () => {
      const buffer = await fullLight(name)
      const fine = volume(new Uint8Array(buffer), size, name === 'sky')
      return () => {
        uniform.value.dispose()
        uniform.value = fine
      }
    }, 3)
  }
  return uniforms
}

// Reuse the pond's reflection pass. The shallow recess is only 39mm below the
// polished slabs. Lift sample coordinates and exclude the slab during the pass.
function reflectedFloor(root, water) {
  const target = water.getRenderTarget()
  const tex = target.texture
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  const transform = new T.Matrix4(),
    inverse = new T.Matrix4()
  const render = water.onBeforeRender
  const omit = root.children.filter(
    (o) =>
      o.userData.finish?.[0] === 'marble' || /^Ground\/(Paving|Travertine|Inlay|Walk)$/.test(o.name),
  )
  // The previous reflection already contains a world-to-texture projection.
  // Reuse it between small camera steps; never reuse it across a cut.
  const eye = new T.Vector3(), gaze = new T.Quaternion()
  let reflectedAt = -Infinity
  water.renderOrder = -10
  water.onBeforeRender = function (...args) {
    const camera = args[2]
    const now = performance.now()
    const distance = eye.distanceToSquared(camera.position)
    const turn = 1 - Math.abs(gaze.dot(camera.quaternion))
    const moving = distance > 0.000001 || turn > 0.000001
    if (now - reflectedAt < (moving ? 53 : 116) && distance < 0.0225 && turn < 0.00045) return
    reflectedAt = now
    eye.copy(camera.position)
    gaze.copy(camera.quaternion)
    const state = omit.map((o) => o.visible)
    for (const o of omit) o.visible = false
    try {
      render.apply(this, args)
      inverse.copy(water.matrixWorld).invert()
      transform.copy(water.material.uniforms.textureMatrix.value).multiply(inverse)
    } finally {
      omit.forEach((o, i) => (o.visible = state[i]))
    }
  }
  return { floorImage: { value: tex }, floorProject: { value: transform } }
}
// Vertex order is identical to the short-path baker. Joining by object name
// keeps unbaked additions independent of the atlas.
function applyContacts(root) {
  const pending = []
  for (const obj of root.children) {
    const span = vertices[obj.name]
    if (!span || obj.geometry.attributes.position.count !== span[1]) continue
    const a = new T.BufferAttribute(new Uint8Array(span[1]).fill(255), 1, true)
    obj.geometry.setAttribute('leafOcclusion', a)
    pending.push([a, ...span])
  }
  function apply(samples) {
    for (const [a, start, count] of pending) {
      a.array.set(samples.subarray(start, start + count))
      a.needsUpdate = true
    }
  }
  apply(data.contact)
  queueDetail(async () => {
    const samples = new Uint8Array(await fullLight('contact'))
    return () => apply(samples)
  }, 1)
}
export function lightBay(root, water, night) {
  applyContacts(root)
  const sky = ambientVolume(),
    planar = reflectedFloor(root, water)
  const patched = new Set()
  for (const mesh of root.children) {
    if (!mesh.castShadow || !mesh.isMesh || !mesh.material.isMeshStandardMaterial) continue
    if (patched.has(mesh.material)) continue
    patched.add(mesh.material)
    const m = mesh.material,
      key = m.customProgramCacheKey(),
      patch = m.onBeforeCompile
    const polished = mesh.userData.finish?.[0] === 'marble'
    const leaves = !!mesh.userData.species
    const contact = !!mesh.geometry.attributes.leafOcclusion
    m.customProgramCacheKey = () => key + '-sky-' + polished + '-' + leaves + '-' + contact
    m.onBeforeCompile = (s, renderer) => {
      patch.call(m, s, renderer)
      Object.assign(s.uniforms, sky, {night})
      if (polished) Object.assign(s.uniforms, planar)
      s.vertexShader =
        (contact ? 'attribute float leafOcclusion;' : '') +
        'varying float nearField; varying vec3 bWorld;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
      bWorld=(modelMatrix*vec4(position,1.)).xyz; nearField=${contact ? 'leafOcclusion' : '1.'};`,
        )
      s.fragmentShader =
        `
      varying float nearField; varying vec3 bWorld;
      uniform highp sampler3D ambientField;
      uniform vec3 gridStart;
      uniform highp sampler3D bounceField;
      uniform float sunTime, night;
      vec4 indirectAt(vec3 worldPos, float phase) {
        vec3 halfCell = vec3(.5,.5,1.5)/vec3(textureSize(bounceField,0));
        vec3 c=clamp((worldPos-gridStart)/vec3(14.4,7.5,26.4),halfCell,1.-halfCell);
        vec4 b=texture(bounceField,vec3(c.xy,(c.z+phase)/3.));
        return vec4(b.rgb*b.rgb,2.*b.a-1.);
      }

      uniform vec3 gridScale;
      ${polished ? 'uniform sampler2D floorImage;uniform mat4 floorProject;' : ''}
    ` +
        s.fragmentShader
          .replace(
            '#include <aomap_fragment>',
            `#include <aomap_fragment>
      vec3 bNormal=inverseTransformDirection(normal,viewMatrix);
      vec3 probe=(bWorld+bNormal*${leaves ? '.034' : '.057'}-gridStart)/gridScale;
      float openSky=texture(ambientField,probe).r;
      float exposure=mix(.24,1.04,smoothstep(.05,.97,openSky));
      reflectedLight.indirectDiffuse*=exposure*mix(vec3(1.09,.97,.81),vec3(1.),openSky);
      reflectedLight.indirectSpecular*=mix(.19,1.,openSky);
      float tick=clamp((sunTime-.23)/.115,0.,1.);
      vec3 bPos=bWorld+bNormal*.135;
      vec4 bounce=mix(indirectAt(bPos,0.),indirectAt(bPos,1.),tick);
      bounce.rgb*=.128;
      float facing=clamp(1.+1.65*bNormal.y*bounce.a,.1,1.85);
      float visibility=smoothstep(.06,.9,openSky)*.70+.25;
      reflectedLight.indirectDiffuse+=material.diffuseColor*bounce.rgb*directionalLights[0].color*facing*visibility;
      float contactLight=mix(.43,1.07,smoothstep(.14,1.,nearField));
      reflectedLight.indirectDiffuse*=contactLight;
      reflectedLight.indirectSpecular*=contactLight;

    `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
     ${
       polished
         ? `
      vec4 reflected=floorProject*vec4(bWorld.x,-.03,bWorld.z,1.);
      vec2 uvPlane=reflected.xy/reflected.w;
      float edge=min(min(uvPlane.x,1.-uvPlane.x),min(uvPlane.y,1.-uvPlane.y));
      float ndotv=clamp(dot(geometryNormal,geometryViewDir),0.,1.);
      float grazing=.096+.63*pow(1.-ndotv,3.15);
      float weight=grazing*smoothstep(0.,.04,edge)*smoothstep(.97,1.,bNormal.y);
      vec3 sheen=textureLod(floorImage,uvPlane+bNormal.xz*.016,clamp(roughnessFactor*7.,.9,3.7)).rgb;
      outgoingLight=mix(outgoingLight,min(sheen,vec3(4.5)),weight);
     `
         : ''
     }
     // Low amber pools on the adjacent stone, fixed to the exhibits.
     if(night>0.){
       vec3 glow=4.*indirectAt(bWorld,2.).rgb;
       outgoingLight+=night*diffuseColor.rgb*glow*contactLight;
     }
     #include <opaque_fragment>`,
          )
    }
  }
  return sky.sunTime
}
