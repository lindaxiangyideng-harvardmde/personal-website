import { lakeside } from './lake.js'
import * as T from 'three'
import { applyTexture } from './resources.js'
import { applyPlants } from './nursery.mjs'

export function prepareBay(model) {
  const maps = new Map()
  let sunPosition
  function image(name, color = false) {
    if (maps.has(name)) return maps.get(name)
    const t = applyTexture(new T.Texture(), name)
    t.flipY = false
    t.anisotropy = 4
    t.wrapS = T.RepeatWrapping
    if (name !== 'vista.jpg') t.wrapT = T.RepeatWrapping
    if (color) t.colorSpace = T.SRGBColorSpace
    maps.set(name, t)
    return t
  }
  applyPlants(model.root)
  for (const mesh of model.root.children) {
    if (mesh.material?.transparent && mesh.name.endsWith('/Glass')) {
      mesh.material.opacity = 0.037
      mesh.material.side = T.FrontSide
    }
    if (!mesh.name.startsWith('Rose walk/') && !mesh.name.startsWith('Atelier/')) continue
    const name = mesh.name.split('/')[1],
      m = mesh.material
    if (name === 'Vista') {
      sunPosition = lakeside(m, image)
      continue
    }
    if (mesh.userData.exterior) {
      m.emissive.setRGB(0.026, 0.037, 0.012)
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          'outgoingLight=outgoingLight*.91+vec3(.013,.025,.024);\n#include <opaque_fragment>',
        )
      }
      continue
    }
    if (mesh.userData.finish) {
      const [key, , scale, strength] = mesh.userData.finish
      m.map = image(key + '.jpg', true)
      m.normalMap = image(key + '-n.jpg')
      m.normalScale.set(scale, -scale)
      m.roughnessMap = image(key + '-r.jpg')
      if (key === 'bole') {
        m.color.set(0xcebeac)
        m.normalScale.set(1.18, -1.18)
      }
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
      vec3 unpainted=diffuseColor.rgb;
      #include <map_fragment>
      diffuseColor.rgb=mix(unpainted,diffuseColor.rgb,${strength});`,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `
      float roughnessFactor=roughness+.28*(texture2D(roughnessMap,vRoughnessMapUv).g-.5);`,
          )
      }
      m.customProgramCacheKey = () => 'finish-' + strength
      continue
    }
    if (mesh.userData.species) {
      m.onBeforeCompile = (s) =>
        (s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
    // Use the shadowed directional irradiance. No transmitted glow in deep shade.
    vec3 thinDir=directionalLights[0].direction;
    float through=smoothstep(-.08,.93,-dot(normal,thinDir));
    float forwardScatter=pow(max(0.,dot(-geometryViewDir,thinDir)),4.);
    vec3 veinColor=pow(max(diffuseColor.rgb,vec3(0.)),vec3(.79))*vec3(1.23,1.05,.54);
    vec3 transmitted=directLight.color*veinColor*through*(.192+.186*forwardScatter);
    outgoingLight=outgoingLight*.87+transmitted+veinColor*.032;
    #include <opaque_fragment>`,
        ))
    } else if (
      [
        'Porcelain',
        'Apricot',
        'BlushTip',
        'Heart',
        'Cream',
        'Peach',
        'Coral',
        'Blossom',
        'PetalLight',
        'PetalPink',
        'PetalDeep',
        'Milk',
      ].includes(name)
    ) {
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        float softness=max(0.,-dot(normal,directionalLights[0].direction));
        outgoingLight+=diffuseColor.rgb*directLight.color*(softness*.102);
        #include <opaque_fragment>`,
        )
      }
      m.emissive.copy(m.color).multiplyScalar(0.046)
      m.roughness = 0.47
    }
  }
  return { sunPosition, image }
}
