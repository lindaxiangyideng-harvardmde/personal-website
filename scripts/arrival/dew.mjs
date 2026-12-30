import sharp from 'sharp'
import { deposit } from '../../garden/dew.mjs'

export async function makeDew(directory) {
  const width = 1440,
    height = 1080
  const data = Buffer.alloc(width * height * 4)
  deposit(data, width, height)
  return sharp(data, { raw: { width, height, channels: 4 } })
    .webp({ quality: 56, alphaQuality: 38, effort: 6 })
    .toFile(directory + '/dew.webp')
}
