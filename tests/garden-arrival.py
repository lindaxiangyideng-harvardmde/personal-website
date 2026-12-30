"""Measure local production entrance variants. Requires Python Playwright and Chrome.

Optional GARDEN_URL, ROUNDS=3, MBPS=10. Cold, isolated contexts. A mobile
viewport exercises the touch artwork and scene path, not iPhone hardware.
"""
import json
import os
from statistics import median
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get('GARDEN_URL', 'http://127.0.0.1:3166').rstrip('/')
assert urlparse(BASE).hostname in ('127.0.0.1', 'localhost', '::1')
ROUNDS = int(os.environ.get('ROUNDS', 3))
RATE = float(os.environ.get('MBPS', 10))
STUDIES = ['control', 'dew', 'drawing', 'ink']
ERRORS = []
READY = "document.body.matches('.garden-ready[data-bird=ready]')"
PROBE = """
performance.setResourceTimingBufferSize(550)
window.stamps = []
requestAnimationFrame(function stamp(t){
  stamps.push(t)
  if(stamps.length < 5000)requestAnimationFrame(stamp)
})
window.intervalStats=(start,end)=>{
  const times=stamps.filter(t=>t>=start&&t<=end)
  const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
  const n=gaps.length
  const ms=t=>Math.round(t*10)/10
  return {fps:ms(1000*n/(times.at(-1)-times[0])), p95:ms(gaps[Math.ceil(n*.95)-1]),
          stalls:gaps.filter(t=>t>50).length, max:ms(gaps.at(-1))}
}
"""
MEASURE = r"""()=>{
  const mark=n=>performance.getEntriesByName(n)[0]?.startTime
  const ready=mark('garden-ready')
  const assets=performance.getEntriesByType('resource').filter(x=>x.responseEnd<=ready)
  const fcp=mark('first-contentful-paint')
  const poster=assets.find(x=>/\/(tall|wide)\.webp$/.test(new URL(x.name).pathname))
  const visual=assets.filter(x=>x.name.includes('/arrivals/')&&!x.name.includes('/stills/'))
  return {paint:Math.round(fcp),poster:Math.round(poster?.responseEnd),ready:Math.round(ready),
      bytes:assets.reduce((s,r)=>s+r.encodedBodySize,performance.getEntriesByType('navigation')[0].encodedBodySize),
      art:visual.map(r=>r.name.split('/').pop()),
      viewer:assets.filter(x=>new URL(x.name).pathname.endsWith('/viewer.js')).length,
      bird:assets.filter(x=>x.name.endsWith('/perch.glb.z')).length,
      early:intervalStats(fcp,Math.min(fcp+2300,ready)), full:intervalStats(fcp,ready+120)}
}"""


def new_page(browser, phone, reduced=False):
    w, h = (390, 844) if phone else (1440, 900)
    page = browser.new_page(viewport=dict(width=w, height=h), has_touch=phone,
                            device_scale_factor=2 if phone else 1, is_mobile=phone,
                            reduced_motion='reduce' if reduced else 'no-preference')
    page.set_default_timeout(50000)
    page.on('pageerror', lambda e: ERRORS.append((page.url, str(e))))
    page.on('response', lambda r: ERRORS.append((r.url, r.status)) if r.status >= 400 else None)
    page.add_init_script(PROBE)
    return page


def cold(browser, phone, variant):
    page = new_page(browser, phone)
    if RATE:
        cdp = page.context.new_cdp_session(page)
        cdp.send('Network.enable')
        cdp.send('Network.emulateNetworkConditions', dict(
            offline=False, latency=60, downloadThroughput=RATE*125000, uploadThroughput=1500000))
    query = '?arrival=' + variant
    page.goto(BASE + '/' + query, wait_until='domcontentloaded')
    page.wait_for_function(READY)
    page.wait_for_timeout(180)
    result = page.evaluate(MEASURE)
    art = {'dew': ['dew.webp']}
    assert result['art'] == art.get(variant, []), result
    assert result['bird'] == result['viewer'] == 1, result
    if variant != 'control':
        expect(page.locator('#arrival')).to_be_hidden(timeout=6500)
    page.close()
    return result


def benchmark(browser):
    measurements = {}
    for n in range(ROUNDS):
        for phone in (True, False):
            offset = (2*n + n//2 + int(phone)) % len(STUDIES)
            for study in STUDIES[offset:] + STUDIES[:offset]:
                device = 'phone' if phone else 'desktop'
                result = cold(browser, phone, study)
                measurements.setdefault((device, study), []).append(result)
                print(n, device, study, json.dumps(result), flush=True)
    for (device, study), samples in sorted(measurements.items()):
        m = {key: median(s[key] for s in samples) for key in ['paint', 'poster', 'ready', 'bytes']}
        for group in ['early', 'full']:
            m[group] = {key: median(s[group][key] for s in samples) for key in samples[0][group]}
        print('median', device, study, json.dumps(m), flush=True)


def review(browser, phone):
    """A review replay never recreates the scene. Include the original 3D work in the frame sample."""
    page = new_page(browser, phone)
    page.goto(BASE + '/?arrival=compare', wait_until='domcontentloaded')
    page.wait_for_function("document.body.dataset.quality==='full'")
    expect(page.locator('#arrival')).to_be_hidden()
    dock = page.locator('#arrival-dock')
    expect(dock).to_be_visible()
    page.evaluate('window.initialCanvas=document.querySelector("main canvas")')
    button = lambda selector: dock.locator(selector)
    use = lambda loc: loc.tap() if phone else loc.click()
    use(button('[data-speed]'))
    expect(button('[data-speed]')).to_have_text('½×')
    expect(page.locator('#arrival')).to_have_css('animation-duration', '10.8s')
    use(button('[data-replay]'))
    expect(page.locator('#arrival')).to_be_visible()
    use(button('[data-speed]'))
    expect(page.locator('#arrival')).to_have_css('animation-duration', '5.4s')
    page.keyboard.press('Escape')
    expect(page.locator('#arrival')).to_be_hidden()
    for study in STUDIES:
        if study != 'control':
            target = button('[data-show=' + study + ']')
            use(target)
            expect(target).to_have_attribute('aria-pressed', 'true')
            expect(page.locator('#arrival')).to_have_attribute('data-study', study)
            expect(page.locator('#arrival')).to_be_visible()
        if study in ('drawing', 'dew', 'ink'):
            expect(page.locator('#arrival .proof')).to_have_attribute('data-ready', study, timeout=1800)
            # A nonempty buffer is important on WebKit, where a missing
            # transfer can otherwise leave an apparently ready blank page.
            assert page.locator('#arrival .proof canvas').evaluate_all('''layers => layers.every(c=>{
                const pixels=c.getContext('2d').getImageData(c.width/2,c.height*.28,96,96).data
                return pixels.some((x,i)=>i%4===3 && x>3)
            })''')
        if study == 'ink':
            assert page.locator('#arrival .condensation').evaluate('''c=>{
                const pixels=c.getContext('2d').getImageData(0,0,200,380).data
                return pixels.some((x,i)=>i%4===3 && x>60)
            }''')
        stats = page.evaluate("""async()=>{
          const start=performance.now()
          const duration=document.querySelector('#arrival').getAnimations()[0].effect.getTiming().duration
          await new Promise(resolve=>setTimeout(resolve,duration+40))
          return intervalStats(start,start+duration)
        }""")
        print('replay', 'phone' if phone else 'desktop', study, json.dumps(stats), flush=True)
        expect(page.locator('#arrival')).to_be_hidden()
    assert page.evaluate("""()=>window.initialCanvas===document.querySelector("main canvas")
        &&performance.getEntriesByName('garden-ready').length===1""")
    use(button('[data-show=dew]'))
    use(page.locator('.tools a[href="/work"]'))
    expect(page.locator('#arrival')).to_be_hidden()
    expect(page.locator('#guide')).to_be_visible()
    page.keyboard.press('Escape')
    use(button('[data-replay]'))
    if phone:
        use(page.locator('#junction button').last)
    else:
        page.mouse.move(900, 460)
        page.mouse.wheel(0, 420)
    expect(page.locator('#arrival')).to_be_hidden()
    expect(dock).to_be_hidden()
    page.close()


def early_input(browser, phone):
    """Hold the 3D entry script before hydration. A second tap must replace the first."""
    page = new_page(browser, phone)
    held = []
    page.route('**/runtime/entry.js?*', lambda r: held.append(r))
    with page.expect_request('**/runtime/entry.js?*'):
        page.goto(BASE + '/?arrival=compare', wait_until='domcontentloaded')
    expect(page.locator('#arrival')).to_be_visible()
    page.locator('#opening[data-listening]').wait_for()
    assert page.evaluate('!document.body.dataset.status')
    assert page.locator('#arrival-dock button').evaluate_all("""buttons=>buttons.every(b=>{
        const r=b.getBoundingClientRect()
        return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
          b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      })""")
    use = lambda loc: loc.tap() if phone else loc.click()
    use(page.locator('#junction button').first)
    expect(page.locator('#arrival')).to_be_hidden()
    expect(page.locator('#opening')).to_have_text('Opening Rose walk…')
    use(page.locator('#junction button').last)
    expect(page.locator('#opening')).to_have_text('Opening East steps…')
    expect(page.locator('#opening')).to_be_visible()
    held[0].continue_()
    page.wait_for_function(READY)
    expect(page.locator('#arrival-dock')).to_be_hidden()
    page.close()


def reduced_motion(browser):
    page = new_page(browser, True, reduced=True)
    page.goto(BASE + '/?arrival=dew', wait_until='domcontentloaded')
    expect(page.locator('#arrival')).to_be_hidden()
    page.wait_for_function(READY)
    assert page.evaluate("!performance.getEntriesByType('resource').some(r=>r.name.includes('/arrivals/')&&!r.name.includes('/stills/'))")
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel='chrome', args=['--use-angle=metal', '--enable-gpu'])
        benchmark(chrome)
        if os.environ.get('CHECKS', '1') != '0':
            reduced_motion(chrome)
            for mobile in (True, False):
                early_input(chrome, mobile)
                review(chrome, mobile)
        chrome.close()
    assert not ERRORS, ERRORS
