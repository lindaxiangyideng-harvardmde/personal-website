"""Compare two local builds, alternating their order. Requires Playwright and Chrome."""
import json
import sys
from playwright.sync_api import sync_playwright

ports = [int(arg) for arg in sys.argv[1:]] or [3166]
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', args=['--use-angle=metal', '--enable-gpu'])
    for row in range(3):
        for phone in (False, True):
            for port in (ports if (row + phone) % 2 == 0 else ports[::-1]):
                page = browser.new_page(
                    viewport=dict(width=390, height=844) if phone else dict(width=1440, height=900),
                    device_scale_factor=2 if phone else 1, has_touch=phone, is_mobile=phone)
                errors = []
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.add_init_script("""window.stamps = []
                    requestAnimationFrame(function tick(t){ stamps.push(t); requestAnimationFrame(tick) })""")
                page.goto(f'http://127.0.0.1:{port}/', wait_until='domcontentloaded')
                page.wait_for_function("document.body.classList.contains('garden-ready')", timeout=60000)
                page.wait_for_timeout(5600)
                walk = page.locator('#junction button').first
                walk.tap() if phone else walk.click()
                page.evaluate('window.begin = performance.now()')
                page.wait_for_timeout(1900)
                page.keyboard.down('ArrowUp')
                page.wait_for_timeout(2100)
                page.keyboard.up('ArrowUp')
                result = page.evaluate("""()=>{
                    const mark = n => Math.round(performance.getEntriesByName('garden-'+n)[0]?.startTime || 0)
                    const ready = mark('ready')
                    function sample(a,b) {
                        const frames = stamps.filter(t => t>=a && t<b)
                        const all = [a,...frames,b]
                        return {
                            fps: +(frames.length*1000/(b-a)).toFixed(1),
                            longestMs: Math.round(Math.max(...all.slice(1).map((t,i)=>t-all[i])))
                        }
                    }
                    return {built:mark('built'), ready, detail:mark('detailed') || null,
                            entry:sample(ready,ready+5000), walk:sample(begin,begin+3900)}
                }""")
                print(json.dumps(dict(port=port, phone=phone, row=row, **result)), flush=True)
                page.close()
                assert not errors, errors
    browser.close()
