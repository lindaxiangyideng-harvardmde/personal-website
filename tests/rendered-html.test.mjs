import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

async function render(path = '/') {
  const workerUrl = new URL('../dist/server/index.js', import.meta.url)
  workerUrl.searchParams.set('test', `${process.pid}-${Date.now()}-${path}`)
  const { default: worker } = await import(workerUrl.href)
  return worker.fetch(
    new Request(`http://localhost${path}`, { headers: { accept: 'text/html' } }),
    { ASSETS: { fetch: async () => new Response('Not found', { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  )
}

// This list is intentionally independent of the catalog. Changing a model slot,
// public permalink or project count should be a deliberate migration.
const exhibits = [
  ['Haven', 'haven', 'haven'],
  ['Crease', 'crease', 'crease'],
  ['ALAN', 'alan', 'alan'],
  ['MAS', 'mas', 'research'],
  ['Museum', 'museum-reorganization', 'research'],
  ['Mycelium', 'mycelium-living-facade', 'archive'],
  ['Biochar', 'biochar-metabolism', 'archive'],
  ['Proxy', 'proxy-landscape', 'archive'],
  ['Lens', 'lens-on-the-move', 'archive'],
  ['Conflict', 'conflict-light-dark', 'archive'],
  ['Intertwined', 'future-truck-stop', 'archive'],
  ['Hope', 'hope-in-gap', 'archive'],
]
const pages = [
  ...exhibits.slice(0, 5),
  ['Analytics', 'maas-profit-analyzer', 'pages'],
  ...exhibits.slice(5),
]

async function page(path) {
  const response = await render(path)
  assert.equal(response.status, 200, path)
  assert.match(response.headers.get('content-type') ?? '', /^text\/html/i)
  const html = await response.text()
  assert.match(html, /<html lang="en"/)
  assert.match(html, /name="viewport"[^>]*width=device-width/)
  assert.doesNotMatch(html, /\/Users\/|file:\/\/|\.\.\/Enfilade|__HAVEN_PAGE__|data:image\//)
  assert.doesNotMatch(html, /href="[^"]*second-world|fonts\.googleapis|fonts\.gstatic|unpkg\.com/)
  return html
}

function has(html, ...tokens) {
  for (const token of tokens) assert.ok(html.includes(token), 'Missing ' + token)
}

test('Dew is the default, with direct portraits and the control free of arrival assets', async () => {
  for (const path of [
    '/?arrival=control',
    '/?arrival=dawn',
    '/?arrival=other',
    '/?portrait=haven&arrival=compare',
  ]) {
    const html = await page(path)
    assert.doesNotMatch(html, /id="arrival|\/runtime\/arrival\.|\/garden\/arrivals\//)
  }
  for (const mode of ['dew', 'drawing', 'ink', 'compare']) {
    const html = await page('/?arrival=' + mode)
    has(
      html,
      'class="entryStill"',
      '/garden/arrivals/stills/tall.webp',
      '/garden/arrivals/stills/wide.webp',
      'id="junction"',
      'id="arrival" aria-hidden="true"',
      'data-study="' + (mode === 'compare' ? 'dew' : mode) + '"',
      '/garden/runtime/arrival.css',
      '/garden/runtime/arrival.js',
      '/garden/runtime/entry.js',
      'href="/garden/runtime/viewer.js?v=',
      'href="/garden/runtime/data/perch.glb.z" as="fetch"',
    )
    const revision = html.match(/entry\.js(\?v=[a-f0-9]{16})/)[1]
    for (const file of ['arrival.css', 'arrival.js', 'garden.css', 'viewer.js'])
      has(html, file + revision)
    assert.doesNotMatch(html, /id="(?:day|sunlight)"|data-show="dawn"/)
    assert.equal(html.includes('id="arrival-dock"'), mode === 'compare')
    assert.doesNotMatch(html, /__STUDY__/)
    assert.ok(Buffer.byteLength(html) < 100000)
  }
})

test('the loaded scene and worker match the revision advertised by the page', async () => {
  const html = await page('/?arrival=ink')
  const version = html.match(/entry\.js(\?v=[a-f0-9]{16})/)[1]
  for (const [script, dependency] of [
    ['entry', 'viewer'],
    ['arrival', 'impression'],
  ]) {
    const js = await readFile(
      new URL('../public/garden/runtime/' + script + '.js', import.meta.url),
      'utf8',
    )
    has(js, dependency + '.js' + version)
  }
})

test('each study fits its poster, animation assets and controller within the original still budget', async () => {
  async function bytes(name) {
    return (await readFile(new URL('../public/garden/' + name, import.meta.url))).length
  }
  const runtime = (await bytes('runtime/arrival.css')) + (await bytes('runtime/arrival.js'))
  const beads = await bytes('arrivals/dew.webp')
  const bay = await bytes('arrivals/stills/bay.webp')
  const jamb = await bytes('arrivals/stills/jamb.webp')
  assert.ok(runtime + bay + jamb + beads + await bytes('runtime/impression.js') <= await bytes('scene/wide.webp'))
  for (const size of ['wide', 'tall', 'tablet']) {
    const original = await bytes('scene/' + size + '.webp')
    const compressed = await bytes('arrivals/stills/' + size + '.webp')
    const proof = await bytes('runtime/impression.js')
    assert.ok(runtime + compressed + proof + beads <= original, size)
  }
})

test('entrance has an immediate responsive still, semantic navigation and local fonts', async () => {
  const html = await page('/')
  assert.doesNotMatch(html, /Move the sun|id="(?:day|sunlight)"/)
  has(
    html,
    'data-study="dew"',
    'class="entryStill"',
    '/garden/arrivals/stills/wide.webp',
    '/garden/arrivals/stills/tall.webp',
    '/garden/arrivals/stills/tablet.webp',
    'data-type="C"',
    'id="conservatory"',
    'id="junction"',
    'Rose walk',
    'East steps',
    '/garden/runtime/entry.js',
    'id="guide"',
    'href="/work"',
    'href="/resume"',
    'data-stop="1"',
    'data-stop="2"',
    'data-stop="3"',
    'id="credits"',
    'Designing AI',
    'AI Product Manager',
    '/garden/runtime/mobile.css',
    '/garden/fonts/dm-sans-latin-wght-normal.woff2',
  )
  assert.ok(Buffer.byteLength(html) < 100000, 'Keep binary payloads out of the HTML')
  assert.doesNotMatch(html, /\/garden\/media\/plates|\/garden\/media\/fold\/|\.glb\b(?!\.z)/)
})

test('project indexes list thirteen directly addressable cases and one model only', async () => {
  for (const path of ['/', '/work']) {
    const html = await page(path)
    for (const [key, slug] of pages) has(html, 'href="/work/' + slug + '"', 'data-project="' + key + '"')
    assert.doesNotMatch(html, /id="data"/)
    assert.match(html, /id="digital"[^]*?maas-profit-analyzer[^]*?id="architecture"/)
    assert.equal((html.match(/data-project="/g) ?? []).length, 13)
    has(
      html,
      'Lucas Museum of Narrative Art',
      'href="/?stand=lucas"',
      'id="physical"',
      'id="architecture"',
    )
    assert.doesNotMatch(html, /href="\/work\/lucas/)
    if (path === '/work')
      assert.doesNotMatch(
        html,
        /<canvas|(?:src|href|srcSet)="\/garden\/scene\/|\/garden\/runtime\/entry.js/,
      )
  }
})

test('preserves useful deep links and retires the game', async () => {
  for (const [old, next] of [
    ['/architecture', '/work#architecture'],
    ['/product-design', '/work#physical'],
    ['/work/second-world', '/work'],
  ]) {
    const response = await render(old)
    assert.equal(response.status, 307)
    assert.equal(
      new URL(response.headers.get('location'), 'http://localhost').href,
      'http://localhost' + next,
    )
  }
  assert.equal((await render('/work/not-a-project')).status, 404)
  has(await page('/resume'), 'mailto:', 'Résumé')
  has(await page('/about'), 'mailto:')
})

test('résumé includes the public PDF and direct contact without the old request form', async () => {
  const html = await page('/resume')
  has(html, 'mailto:linda_deng@mde.harvard.edu', 'https://lindaxiangyideng.com/',
    'href="/resume/Linda-Deng-Resume.pdf"', 'download="Linda-Deng-Resume.pdf"', 'View PDF')
  assert.doesNotMatch(html, /chatgpt\.site|tel:|please get in touch/)
  const file = await readFile(new URL('../public/resume/Linda-Deng-Resume.pdf', import.meta.url))
  assert.equal(file.subarray(0, 5).toString(), '%PDF-')
})

for (const [n, [key, slug, theme]] of pages.entries())
  test('standalone reader · ' + key, async () => {
    const path = '/work/' + slug
    const html = await page(path)
    has(
      html,
      'data-project="' + key + '"',
      'data-style="' + theme + '"',
      'data-embedded="false"',
      'rel="canonical" href="https://lindaxiangyideng.com' + path + '"',
      '<h1',
      'href="/work"',
      'href="/"',
      '/garden/runtime/reading.css',
      '/garden/runtime/detail.css',
    )
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1)
    assert.doesNotMatch(html, /(?:src|href|srcSet)="\/garden\/scene\/|\/garden\/runtime\/entry\.js/)
    has(html, 'id="following" href="/work/' + pages[(n + 1) % pages.length][1] + '"')
    if (key !== 'Analytics') {
      has(
        html,
        '/garden/media/portraits/' + key + '.webp',
        '/garden/media/portraits/' + key + '-phone.webp',
      )
      const embedded = await page(path + '?exhibit=1')
      has(embedded, 'data-embedded="true"', 'id="case"')
      assert.doesNotMatch(embedded, /<picture id="portrait"/)
    }
    const ids = {
      Haven: ['parts', 'bird', 'phone', 'signals', 'inside', 'test'],
      Crease: ['paper', 'model', 'heroFold', 'turnSheet', 'playFold', 'pilot'],
      ALAN: ['compare', 'earth', 'cloud', 'eyes', 'modes', 'results', 'method'],
      MAS: ['summary', 'design', 'rounds', 'data', 'findings'],
      Museum: ['walk', 'tour', 'walker', 'readout', 'delta'],
      Analytics: ['example', 'why'],
    }
    for (const id of ids[key] ?? ['study', 'sheet', 'next', 'viewer', 'sheets', 'size', 'shut'])
      has(html, 'id="' + id + '"')
    if (key === 'Haven')
      has(
        html,
        'preload="none"',
        '/garden/media/kitchen.webp',
        '/garden/media/bedroom.webp',
        'Aino Halonen',
        'Jiaming Jessy Li',
        'Linda Deng',
        '/garden/media/Assembly.pdf',
      )
    if (key === 'Crease')
      has(
        html,
        'Rebecca Rolland',
        'Minyoung Hwang',
        'Haoran Li',
        'Eleanor Li',
        'data-light="0"',
        'data-light="1"',
      )
    if (key === 'ALAN')
      has(
        html,
        'Alexander Bohlin',
        'data-src="/garden/nights.html"',
        'data-src="/garden/nights.html#species"',
        'Species share',
        'Dot plot',
      )
    if (key === 'MAS') has(html, '11 pairs', '22 participants', 'A.J. Tello', 'Martin', 'Tahseen')
    if (theme === 'archive') has(html, 'data-frame=', 'data-zoom', '-640.webp 640w', '-1440.webp 1440w')
    // Validate served assets independently of the in-browser optimisations.
    const paths = new Set(
      [...html.matchAll(/(?:href|src|poster|data-src)="(\/(?:garden|portfolio)\/[^"#?]+)/g)].map(
        (m) => m[1],
      ),
    )
    for (const file of paths) {
      const bytes = await readFile(new URL('../public' + file, import.meta.url))
      assert.ok(bytes.length > 0, file)
    }
  })

test('reader and scene entry points stay small and do not inline their payloads', async () => {
  for (const file of ['reader.js', 'entry.js']) {
    const source = await readFile(new URL('../public/garden/runtime/' + file, import.meta.url), 'utf8')
    assert.ok(source.length < 12000, file + ' should be a bootstrap module')
    assert.doesNotMatch(source, /data:image\/|\/Users\/|\/Downloads\//)
  }
  for (const file of [
    'effects.json',
    'spectra.json',
    'haven.glb',
    'model.gltf',
    'fern_02.bin',
    'vinca.bin',
  ]) {
    const { inflateSync } = await import('node:zlib')
    const compressed = await readFile(
      new URL('../public/garden/runtime/data/' + file + '.z', import.meta.url),
    )
    const source = await readFile(new URL('../garden/data/' + file, import.meta.url))
    assert.ok(inflateSync(compressed).equals(source), file)
    assert.ok(compressed.length < source.length, file)
  }
})

test('the first lighting pass and both display models are valid smaller assets', async () => {
  const { inflateSync } = await import('node:zlib')
  const asset = (name) => readFile('public/garden/runtime/data/' + name)
  const small = await asset('perch.glb.z')
  const detail = await asset('detail.glb.z')
  assert.ok(small.length < detail.length && detail.length < (await asset('haven.glb.z')).length)
  for (const glb of [small, detail]) {
    const bytes = inflateSync(glb)
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
    assert.equal(bytes.readUInt32LE(8), bytes.length)
    const document = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
    assert.ok(document.meshes.length >= 6)
    assert.ok(document.nodes.some((n) => n.name === 'group_elec'))
  }
  assert.equal(inflateSync(await asset('sky.bin')).length, 72 * 37 * 132)
  assert.equal(inflateSync(await asset('court.bin')).length, 24 * 25 * 44 * 3 * 4)
  assert.equal(inflateSync(await asset('court-full.bin')).length, 48 * 25 * 88 * 3 * 4)
  assert.equal(
    inflateSync(await asset('coarse.bin')).length,
    Math.ceil(inflateSync(await asset('contact.bin')).length / 12),
  )
})

test('court probes isolate indirect sunlight and warm architectural light', async () => {
  const { inflateSync } = await import('node:zlib')
  const original = inflateSync(await readFile('public/garden/scene/bounce.bin'))
  const bytes = inflateSync(await readFile('public/garden/runtime/data/court-full.bin'))
  const stride = 48 * 25 * 88 * 4
  // Check both ends of the arc in linear light, including the last grid cell.
  for (const [layer, tick] of [0.92, 1.38].entries()) {
    const base = Math.floor(tick)
    const f = tick - base
    for (const k of [0, 1507, 44032, 98956, stride / 4 - 1]) {
      for (const channel of [0, 1, 2, 3]) {
        const i = 4 * k + channel
        const a = original[i + base * stride]
        const b = original[i + (base + 1) * stride]
        const expected = channel === 3 ? a + f * (b - a) : Math.sqrt(a*a*(1-f) + b*b*f)
        assert.ok(Math.abs(bytes[i + layer * stride] - expected) <= 0.501)
      }
      const night = 2 * stride + 4 * k
      assert.equal(bytes[night + 3], 255)
      assert.ok(bytes[night] >= bytes[night + 2])
    }
  }
})
