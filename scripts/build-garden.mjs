import { createHash } from 'node:crypto'
import { compactAssets } from './compact-garden.mjs'
import { deflateSync } from 'node:zlib'
import { build } from 'esbuild'
import { readdir, rm, readFile, writeFile, mkdir } from 'node:fs/promises'

// Separate browser modules let the static reader work without the 3D runtime.
// Three.js is shared by the garden, Crease paper study and both ALAN views.
const outdir = 'public/garden/runtime'
const shared = {
  outdir,
  bundle: true,
  target: 'es2022',
  minify: true,
  legalComments: 'eof',
  logLevel: 'warning',
  charset: 'utf8',
}
await rm(outdir, { recursive: true, force: true })
await Promise.all([
  build({
    ...shared,
    format: 'iife',
    entryPoints: { arrival: 'garden/arrival.js', impression: 'garden/impression.js' },
  }),
  build({
    ...shared,
    format: 'esm',
    splitting: true,
    chunkNames: 'chunks/[name]-[hash]',
    entryPoints: {
      entry: 'garden/entry.js',
      viewer: 'garden/scene/viewer.js',
      reader: 'garden/reader.js',
      nights: 'garden/studies/nights.js',
    },
  }),
  build({
    ...shared,
    supported: { nesting: false },
    external: ['/garden/*', '/portfolio/*'],
    entryPoints: (await readdir('garden/styles'))
      .filter((file) => file.endsWith('.css'))
      .map((file) => 'garden/styles/' + file),
  }),
])

// The host does not always compress GLBs and standalone data responses.
// Keep the source files lossless and the wire format identical in local and worker builds.
const dataDir = outdir + '/data'
await mkdir(dataDir, { recursive: true })
await Promise.all(
  ['haven.glb', 'model.gltf', 'fern_02.bin', 'vinca.bin', 'effects.json', 'spectra.json'].map(
    async (file) => {
      const bytes = await readFile('garden/data/' + file)
      await writeFile(dataDir + '/' + file + '.z', deflateSync(bytes, { level: 9 }))
    },
  ),
)

await compactAssets(dataDir)

// The preview server caches unversioned files for an hour. Keep HTML hints,
// dynamic imports and the worker on the same revision across local rebuilds.
const files = [
  'entry.js',
  'viewer.js',
  'arrival.js',
  'impression.js',
  'garden.css',
  'mobile.css',
  'catalog.css',
  'arrival.css',
]
const digest = createHash('sha256')
for (const file of files) digest.update(await readFile(outdir + '/' + file))
const revision = '?v=' + digest.digest('hex').slice(0, 16)
for (const [file, dependency] of [
  ['entry.js', './viewer.js'],
  ['arrival.js', '/garden/runtime/impression.js'],
]) {
  const path = outdir + '/' + file
  const js = await readFile(path, 'utf8')
  if (!js.includes(dependency)) throw Error('Missing garden dependency ' + dependency)
  await writeFile(path, js.replaceAll(dependency, dependency + revision))
}
await writeFile('garden/runtime-version.json', JSON.stringify({ revision }))
