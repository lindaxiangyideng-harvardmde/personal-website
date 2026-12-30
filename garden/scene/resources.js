import { unpack, inflateAsset } from '../data.js'
import { vertices } from './contacts.js'

// A light first pass and a higher-detail pass share a single camera and scene.
// Only the visible exterior of the product is needed for the first render.
export const data = Object.create(null)
const root = '/garden/scene/'
const quick = '/garden/runtime/data/'
export const compact = matchMedia('(pointer: coarse),(max-width: 760px)').matches
export const file = (name) => data[name]
const images = new Map()
const refinements = []
let preparing

function imageAt(url, priority = 'auto') {
  const image = new Image()
  image.decoding = 'async'
  image.fetchPriority = priority
  image.src = url
  return image.decode().then(() => image)
}
const fullPath = (name) => root + (compact ? 'small/' : '') + name
function prepareMaps() {
  const names = ['bellagio', 'varenna', 'night']
  for (const name of ['elm', 'fern_02', 'jacaranda', 'shrub_03', 'vinca'])
    names.push(name, name + '-alpha')
  for (const name of ['stone', 'marble', 'oak', 'bole']) names.push(name, name + '-n', name + '-r')
  return Promise.all(
    names.map(async (name) => {
      const key = name + '.webp'
      const img = await imageAt(quick + 'maps/' + key).catch(() => imageAt(fullPath(key)))
      images.set(key, img)
    }),
  )
}
export function applyTexture(t, source) {
  const key = source.replace(/\.(jpg|png)$/, '.webp')
  const image = images.get(key)
  if (!image) throw Error('Unknown garden map ' + key)
  t.image = image
  t.needsUpdate = true
  // Keep the texture, uniforms and UV transform. Reallocate only its GPU storage.
  queueDetail(
    async () => {
      const next = await imageAt(fullPath(key), 'low')
      if (next.naturalWidth <= image.naturalWidth) return null
      return () => {
        t.dispose()
        t.image = next
        t.needsUpdate = true
      }
    },
    /bellagio|varenna|night/.test(key) ? 2 : 5,
    key.includes('alpha'),
  )
  return t
}
export function prepare() {
  return (preparing ??= Promise.all([
    ...['model.gltf', 'fern_02.bin', 'vinca.bin'].map(async (name) => {
      data[name] = new Uint8Array(await unpack(name))
    }),
    ...['sky', 'court', 'coarse'].map(async (key) => {
      const bytes = new Uint8Array(await inflateAsset(quick + key + '.bin'))
      if (key !== 'coarse') {
        data[key] = bytes
        return
      }
      const count = Math.max(...Object.values(vertices).map(([i, n]) => i + n))
      const contacts = (data.contact = new Uint8Array(count))
      for (let i = 0; i < count; i++) contacts[i] = bytes[Math.floor(i / 12)]
    }),
    unpack('perch.glb').then((buf) => {
      data.bird = buf
    }),
    prepareMaps(),
  ]))
}

export function fetchBird(high = false) {
  if (!high) return data.bird
  return unpack(compact ? 'detail.glb' : 'haven.glb')
}
export function fullLight(name) {
  if (name === 'court') return inflateAsset(quick + 'court-full.bin', 'low')
  const url = compact && name === 'contact' ? quick : root
  return inflateAsset(url + name + '.bin', 'low')
}
export function queueDetail(load, priority = 3, shadows = false) {
  refinements.push({ load, priority, shadows })
}

// Never interrupt a drag, a camera flight or a dissolve to upload new data.
// Once the visitor stops, commit one texture or model per idle slot.
function idle(ready) {
  return new Promise((resolve) => {
    function check() {
      if (document.hidden || !ready()) {
        setTimeout(check, 240)
        return
      }
      const commit = () => {
        if (!ready() || document.hidden) {
          check()
          return
        }
        resolve()
      }
      if (window.requestIdleCallback) requestIdleCallback(commit, { timeout: 400 })
      else requestAnimationFrame(() => setTimeout(commit, 0))
    }
    check()
  })
}
export async function refineGarden(ready, refresh) {
  const connection = navigator.connection
  const low = connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType)
  images.clear()
  for (const name of Object.keys(data)) delete data[name]
  if (low) {
    document.body.dataset.quality = 'economy'
    refinements.length = 0
    return
  }
  const jobs = refinements.splice(0).sort((a, b) => a.priority - b.priority)
  let misses = 0
  let locked = Promise.resolve()
  await new Promise((resolve) => setTimeout(resolve, 500))
  await idle(ready)
  async function worker() {
    while (jobs.length) {
      const job = jobs.shift()
      try {
        const apply = await job.load()
        if (!apply) continue
        const run = locked.then(async () => {
          await idle(ready)
          await apply()
          refresh(job.shadows)
        })
        locked = run.catch(() => {})
        await run
      } catch (error) {
        // A missing high-res file must not remove its already-rendered counterpart.
        misses++
        console.warn('Kept the first garden detail level', error)
      }
    }
  }
  await Promise.all(Array.from({ length: compact ? 2 : 3 }, worker))
  document.body.dataset.quality = misses ? 'partial' : 'full'
  performance.mark('garden-detailed')
}
