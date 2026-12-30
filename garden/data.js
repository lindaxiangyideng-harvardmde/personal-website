// Use native decompression on modern browsers. Older WebGL browsers share the
// JS fallback already distributed with Three.js.
export const unpack = (name) => inflateAsset('/garden/runtime/data/' + name + '.z')
export async function inflateAsset(name, priority = 'auto') {
  const response = await fetch(name, { priority })
  if (!response.ok) throw new Error('Missing garden asset ' + name)
  if (typeof DecompressionStream !== 'undefined' && response.body)
    return new Response(response.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
  const { unzlibSync } = await import('three/addons/libs/fflate.module.js')
  return unzlibSync(new Uint8Array(await response.arrayBuffer())).buffer
}
export async function observations(name) {
  return JSON.parse(new TextDecoder().decode(await unpack(name + '.json')))
}
