// Regenerate with node scripts/arrival/generate.mjs after a framing change.
// Keep the static artwork out of the runtime and the normal dev/build cycle.
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
import { makeDew } from './dew.mjs'

const dir = 'public/garden/arrivals'
// Keep the same crop and aspect ratio as the default still. Only the
// temporary wide plate is downsampled. The canvas never uses these files.
await mkdir(dir + '/stills', { recursive: true })
const stills = ['wide', 'tablet', 'tall'].map((name) => {
  const source = sharp('public/garden/scene/' + name + '.webp')
  if (name === 'wide') source.resize(1440)
  return source.webp({ quality: name === 'tall' ? 51 : 58, effort: 6 }).toFile(dir + '/stills/' + name + '.webp')
})
await Promise.all([...stills, makeDew(dir)])
