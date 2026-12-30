import * as T from 'three'
import { group, box } from './pieces.mjs'
import { sculpture } from './crease/rig.mjs'

export function mountPaper(parent) {
  const stand = group(parent, 0, 0.31, 0.16)
  const sheet = group(stand)
  const pose = sculpture(sheet, true)
  box(parent, 0xbf884e, 0, 0.12, 0.16, 0.02, 0.22, 0.02)
  box(parent, 0x996235, 0, 0.029, 0.16, 0.19, 0.025, 0.12)
  const smooth = T.MathUtils.smootherstep
  return (t, k, dusk) => {
    const f = smooth(t, 0.1, 0.85)
    sheet.scale.setScalar(0.17 + 0.029 * f)
    sheet.rotation.order = 'YXZ'
    sheet.rotation.y = -0.54 - 0.39 * k * smooth(t, 0.73, 1)
    sheet.rotation.x = 1.18 - 0.74 * f
    sheet.position.set(0.054 * f, 0.19 - 0.215 * f, 0.025)
    pose(t, k, dusk)
  }
}

export function thumbnails(objects) {
  // Render once from the same exhibit geometry, without the pedestal or gallery.
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(220, 150, false)
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-0.78, 0.78, 0.532, -0.532, 0.01, 10)
  scene.add(new T.HemisphereLight(0xfff3de, 0xffe6cd, 1.72))
  const light = new T.DirectionalLight(0xffebcb, 2.4)
  light.position.set(-2, 3, 4)
  scene.add(light)
  cam.position.set(0, 0.62, 3)
  cam.lookAt(0, 0.45, 0)
  const images = objects.map((o) => {
    const parent = o.parent
    scene.add(o)
    renderer.render(scene, cam)
    parent.add(o)
    return renderer.domElement.toDataURL()
  })
  renderer.dispose()
  renderer.forceContextLoss()
  return images
}
