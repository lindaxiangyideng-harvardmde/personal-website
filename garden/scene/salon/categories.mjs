import * as T from 'three'

import { box, group } from './pieces.mjs'

// Physical text and brass edge share the plinth transform. A transparent
// button provides the keyboard target and a larger touch area.
function inscription(item, i, title) {
  const [w, h, y, z] = [
    [0.705, 0.111, -0.096, 0.648],
    [1.27, 0.198, -0.092, 0.723],
    [1.29, 0.156, -0.104, 0.398],
    [1.32, 0.156, -0.104, 0.398],
  ][i]
  const holder = group(item, 0, y, z)
  holder.rotation.x = i === 1 ? -0.39 : -0.19
  box(holder, 0xc69655, 0, 0, -0.026, w + 0.012, h + 0.013, 0.052, 0.014)
  const cv = document.createElement('canvas')
  cv.width = 1536
  cv.height = Math.round((1536 * h) / w)
  const ctx = cv.getContext('2d')
  const enamel = ctx.createLinearGradient(0, 0, 0, cv.height)
  enamel.addColorStop(0, '#294c41')
  enamel.addColorStop(1, '#0b2724')
  ctx.fillStyle = enamel
  ctx.fillRect(0, 0, cv.width, cv.height)
  ctx.strokeStyle = '#d7b579'
  ctx.lineWidth = 4
  ctx.strokeRect(11, 11, 1514, cv.height - 22)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fffaf0'
  const text = 'View ' + title.replace(' Products', '') + '  ↗'
  const px = Math.round(cv.height * 0.62)
  ctx.font = '600 ' + px + 'px DM, sans-serif'
  const fit = Math.min(1, 1390 / ctx.measureText(text).width)
  if (fit < 1) ctx.font = '600 ' + Math.floor(px * fit) + 'px DM, sans-serif'
  ctx.fillText(text, 768, cv.height * 0.525)
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false }))
  face.position.z = 0.002
  holder.add(face)
  return face
}
export function categoriesUI({ items, categories, list, openCase, preview }) {
  const dialog = document.createElement('dialog')
  dialog.id = 'category-menu'
  dialog.setAttribute('aria-labelledby', 'category-title')
  document.body.append(dialog)
  const anchors = items.map((item, i) => {
    const face = inscription(item, i, categories[i])
    const button = document.createElement('button')
    button.className = 'view-category'
    button.hidden = true
    button.textContent = 'View ' + categories[i].replace(' Products', '')
    button.setAttribute('aria-label', 'View ' + categories[i] + ' category')
    button.onclick = () => {
      dialog.innerHTML =
        '<form method="dialog"><button aria-label="Close category">×</button></form><small>Sun Garden</small><h2 id="category-title">' +
        categories[i] +
        '</h2>'
      list[i].forEach((name, j) => {
        const row = document.createElement('button')
        const detail = i <= 2
        row.innerHTML =
          '<span>' +
          name +
          '</span><small>' +
          (detail ? 'View project ↗' : 'View on stand →') +
          '</small>'
        row.onclick = () => {
          dialog.close()
          if (detail) openCase(i, j)
          else preview(i, j)
        }
        dialog.append(row)
      })
      dialog.showModal()
    }
    document.body.append(button)
    return { button, face, i }
  })
  const v = new T.Vector3(),
    normal = new T.Vector3(),
    eye = new T.Vector3()
  function place(cam, margin, span, height, portrait) {
    for (const { button, face, i } of anchors) {
      face.parent.visible = !portrait
      face.getWorldPosition(v)
      normal.set(0, 0, 1).transformDirection(face.matrixWorld)
      const front = normal.dot(eye.subVectors(cam.position, v)) > 0
      const distance = eye.length()
      v.project(cam)
      const x = margin + (span * (1 + v.x)) / 2,
        y = ((1 - v.y) * height) / 2
      button.hidden =
        portrait || !front || v.z <= 0 || v.z >= 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1
      if (button.hidden) continue
      const px = (height * cam.projectionMatrix.elements[5] * 0.5) / distance
      const { width, height: h } = face.geometry.parameters
      button.style.width = Math.max(32, px * width * items[i].scale.x) + 'px'
      button.style.height = Math.max(30, px * h * items[i].scale.x) + 'px'
      button.style.left = x + 'px'
      button.style.top = y + 'px'
    }
  }
  return { dialog, place }
}
