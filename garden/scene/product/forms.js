import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export const tau = Math.PI * 2
export function clamp(x, a = 0, b = 1) {
  return Math.min(b, Math.max(a, x))
}
export function mix(a, b, t) {
  return a + (b - a) * t
}
export function smooth(x) {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
export const color = (c, rough = 0.55, metal = 0.06) =>
  new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal })
export const solid = (c) => new T.MeshBasicMaterial({ color: c, toneMapped: false })
export function node(parent, x = 0, y = 0, z = 0) {
  const obj = new T.Group()
  obj.position.set(x, y, z)
  parent?.add(obj)
  return obj
}
export function mesh(parent, shape, mat, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(shape, mat)
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}
export const box = (p, m, x, y, z, a, b, c, r = 0) =>
  mesh(p, r ? new RoundedBoxGeometry(a, b, c, 2, r) : new T.BoxGeometry(a, b, c), m, x, y, z)
export const cyl = (p, m, x, y, z, r, h, s = 48) =>
  mesh(p, new T.CylinderGeometry(r, r, h, s), m, x, y, z)
export const ball = (p, m, x, y, z, r) => mesh(p, new T.SphereGeometry(r, 32, 20), m, x, y, z)
export function ring(p, m, x, y, z, r, t) {
  return mesh(p, new T.TorusGeometry(r, t, 8, 64), m, x, y, z)
}
export function texture(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 1
  return map
}
export function letter(p, x, y, z, w, h, text, size, fg, bg, font = 'DM') {
  const map = texture(1024, Math.round((1024 * h) / w), (ctx, w, h) => {
    if (bg) {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)
    }
    ctx.font = '500 ' + h * size + 'px ' + font
    ctx.fillStyle = fg
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, w / 2, h * 0.52, w * 0.96)
  })
  return mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    x,
    y,
    z,
  )
}
export function stroke(p, points, mat) {
  let obj = new T.Line(new T.BufferGeometry().setFromPoints(points.map((a) => new T.Vector3(...a))), mat)
  p.add(obj)
  return obj
}
export function seed(n) {
  return () => (n = (n * 16807) % 2147483647) / 2147483647
}
export function glow(p, c, r, opacity) {
  const map = texture(96, 96, (ctx, w, h) => {
    const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
    g.addColorStop(0, 'white')
    g.addColorStop(0.25, 'rgba(255,255,255,.48)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
  const spr = new T.Sprite(
    new T.SpriteMaterial({
      color: c,
      map,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity,
    }),
  )
  p.add(spr)
  spr.scale.setScalar(r)
  return spr
}
