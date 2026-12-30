"""Local browser checks. Set GARDEN_URL for another local build or GARDEN_SHOTS for screenshots."""
from pathlib import Path
import os
import re
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get('GARDEN_URL', 'http://127.0.0.1:3166').rstrip('/')
assert urlparse(BASE).hostname in ('127.0.0.1', 'localhost', '::1')
OUT = os.environ.get("GARDEN_SHOTS")
if OUT:
    Path(OUT).mkdir(parents=True, exist_ok=True)


def shot(page, name):
    if OUT:
        page.screenshot(path=str(Path(OUT) / (name + ".jpg")), quality=92)


def close_enough(page, selector):
    page.locator(selector).first.evaluate("""el=>el.scrollIntoView({block:'center',behavior:'instant'})""")
    page.wait_for_timeout(150)


def change(page, selector, value):
    page.locator(selector).evaluate("""(input,n)=>{
      input.value=n
      input.dispatchEvent(new Event('input',{bubbles:true}))
    }""", value)


def page_in(browser, width, height, touch=False, motion='no-preference'):
    page = browser.new_page(viewport={'width': width, 'height': height}, has_touch=touch,
                            is_mobile=touch, device_scale_factor=2 if touch else 1, reduced_motion=motion)
    page.set_default_timeout(12000)
    page.on('pageerror', lambda error: errors.append((page.url, str(error)[:250])))
    page.on('response', lambda response: errors.append((response.url, response.status)) if response.status >= 400 else None)
    page.on('console', lambda msg: errors.append((msg.location.get('url'),msg.text[:180]))
            if msg.type == 'error' and 'favicon' not in msg.location.get('url','') else None)
    return page


def inspect_garden(browser, width, height, touch):
    page = page_in(browser, width, height, touch)
    page.goto(BASE + '/', wait_until='domcontentloaded')
    page.wait_for_function('document.body.matches(".garden-ready[data-bird=ready]")',timeout=45000)
    page.wait_for_timeout(300)
    print(width, page.evaluate("""()=>({ready:Math.round(performance.getEntriesByName("garden-ready")[0].startTime),
        paint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        bytes:[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
        .reduce((s,r)=>s+r.encodedBodySize,0)})"""),flush=True)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    shot(page, str(width)+'-garden')
    page.evaluate('window.originalCanvas=document.querySelector("main canvas")')
    use = (lambda loc: loc.tap()) if touch else (lambda loc: loc.click())
    use(page.locator('.tools > a[href="/work"]'))
    use(page.locator('#guide [data-project=Haven]'))
    frame = page.frame_locator('#haven-page iframe')
    expect(frame.locator('h1')).to_have_text('Haven')
    page.wait_for_timeout(1100)
    shot(page, str(width)+'-haven')
    use(frame.locator('#following'))
    expect(frame.locator('h1')).to_have_text('Crease')
    use(frame.locator('#flatten'))
    expect(frame.locator('#heroFold')).to_have_value('0')
    shot(page,str(width)+'-flat')
    use(frame.locator('header .list'))
    expect(page.locator('#guide')).to_be_visible()
    use(page.locator('#guide [data-project=ALAN]'))
    expect(frame.locator('h1')).to_have_text('ALAN')
    page.go_back()
    expect(page.locator('#haven-page')).to_have_count(0)
    page.go_forward()
    expect(frame.locator('h1')).to_have_text('ALAN')
    use(frame.locator('header .garden').last)
    expect(page.locator('#haven-page')).to_have_count(0)
    expect(page).to_have_url(BASE+'/')
    assert page.evaluate('window.originalCanvas===document.querySelector("main canvas")')
    use(page.locator('#steps [data-stop="2"]'))
    page.wait_for_timeout(2200)
    use(page.locator('.view-category').nth(1))
    use(page.locator('#category-menu>button').nth(1))
    expect(frame.locator('#case')).to_have_attribute('data-project','MAS')
    expect(frame.locator('#case')).to_have_attribute('data-reader-ready','true')
    page.keyboard.press('Escape')
    expect(page.locator('#haven-page')).to_have_count(0)
    expect(page.locator('#salon')).to_be_visible()
    use(page.locator('#play'))
    expect(page.locator('#play')).to_have_text('Play')
    page.close()


def inspect_pages(browser, w, h, touch):
    page = page_in(browser,w,h,touch)
    page.goto(BASE+'/work')
    items = page.locator('[data-project]').evaluate_all('links=>links.map(a=>[a.dataset.project,a.pathname])')
    assert len(items)==13
    for key, path in items:
        print(w,key,flush=True)
        page.goto(BASE+path,wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('[data-garden-runtime]')")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(200)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(key,w)
        expect(page.locator('#case')).to_have_attribute('data-project',key)
        marker = str(w)+'-'+key
        shot(page,marker+'-intro')
        assert page.locator('#case header').evaluate('el=>el.getBoundingClientRect().width<=innerWidth')
        page.evaluate("window.scrollTo({top:innerHeight,behavior:'instant'})")
        page.wait_for_function("parseFloat(document.querySelector('header').style.getPropertyValue('--read'))>0")
        page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
        if key=='Haven':
            assert not page.evaluate("performance.getEntriesByType('resource').some(e=>e.name.includes('/fold/72.webp'))")
            close_enough(page,'.rooms')
            shot(page,marker+'-pair')
            page.locator('.controls button').last.click()
            expect(page.locator('#bird')).to_have_attribute('src',re.compile('danger'))
            close_enough(page,'#parts')
            change(page,'.assembly input',72)
            expect(page.locator('#parts')).to_have_attribute('src',re.compile('72.webp'))
            change(page,'.assembly input',0)
            expect(page.locator('#parts')).to_have_attribute('src',re.compile('/0.webp'))
            page.locator('video').evaluate("v=>v.play()")
            page.wait_for_function("document.querySelector('video').currentTime>0.9")
            page.locator('video').evaluate("v=>v.pause()")
        elif key=='Crease':
            expect(page.locator('#gallery.visible')).to_have_count(1,timeout=35000)
            page.locator('#flatten').click()
            expect(page.locator('#heroFold')).to_have_value('0')
            shot(page,marker+'-stand')
            change(page,'.track input',900)
            page.locator('[data-light]').last.click()
            expect(page.locator('[data-light]').last).to_have_attribute('aria-pressed','true')
            close_enough(page,'#model')
            shot(page,marker+'-paper')
        elif key=='ALAN':
            close_enough(page,'.orb')
            page.locator('[data-year="100"]').click()
            expect(page.locator('.orb input')).to_have_value('100')
            change(page,'.orb input',65)
            for target in ['#compare iframe','#cloud']:
                close_enough(page,target)
                handle=page.frame_locator(target).locator('[role=slider]')
                expect(handle).to_be_visible(timeout=25000)
                previous=handle.get_attribute('aria-valuenow')
                handle.press('ArrowRight')
                assert previous!=handle.get_attribute('aria-valuenow')
                page.wait_for_timeout(370)
                shot(page,marker+('-eyes' if target=='#cloud' else '-sky'))
            before=page.locator('#peaks').inner_text()
            page.locator('.choices button').first.click()
            assert before!=page.locator('#peaks').inner_text()
            page.locator('#modes button').last.click()
            expect(page.locator('#modes button').last).to_have_attribute('aria-pressed','true')
            page.locator('#modes select').select_option(index=1)
            close_enough(page,'#results')
            page.wait_for_timeout(1050)
            shot(page,marker+'-counts')
        elif key=='MAS':
            page.locator('.rounds button').last.click()
            expect(page.locator('#screen')).to_have_attribute('src',re.compile('round3.webp'))
            assert page.locator('#data .dots').count()>0
            close_enough(page,'#data')
            shot(page,marker+'-data')
        elif key=='Museum':
            change(page,'#walk',62)
            expect(page.locator('#walk')).to_have_attribute('aria-valuetext',re.compile('62%'))
            page.locator('.chooser button').last.click()
            expect(page.locator('#delta')).to_contain_text('V 0.8')
            close_enough(page,'#readout')
            shot(page,marker+'-comparison')
        elif key=='Analytics':
            page.locator('.ledger button').last.click()
            expect(page.locator('.margin strong')).to_have_text('Unavailable')
        else:
            close_enough(page,'#study')
            prev=page.locator('#sheet').inner_text()
            page.locator('#next').click()
            expect(page.locator('#sheet')).not_to_have_text(prev)
            expect(page.locator('.images')).to_have_attribute('aria-busy','false')
            for i in range(page.locator('[data-frame]').count()):
                page.locator('[data-frame]').nth(i).evaluate("b=>b.click()")
                page.wait_for_function("""()=>document.querySelector('.images').getAttribute('aria-busy')==='false'
                 && Array.from(document.querySelectorAll('.images img')).every(img=>img.naturalWidth>0)""")
            page.locator('.images a').first.click()
            expect(page.locator('#viewer')).to_be_visible()
            page.wait_for_function("document.querySelector('#viewer img').naturalWidth>0")
            page.locator('#size').click()
            expect(page.locator('.paper')).to_have_class(re.compile('magnified'))
            page.keyboard.press('Escape')
            expect(page.locator('#viewer')).to_be_hidden()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(key,'after interaction')
    page.close()


def inspect_arrival(browser):
    # Hold a lighting file so the loading state is testable on fast machines.
    page=page_in(browser,390,844,True)
    waiting=[]
    page.route('**/runtime/data/coarse.bin',lambda route: waiting.append(route))
    page.goto(BASE+'/',wait_until='domcontentloaded')
    page.wait_for_function("document.body.dataset.status==='loading'")
    expect(page.locator('#junction button')).to_have_count(2)
    page.locator('#junction button').first.tap()
    expect(page.locator('#opening')).to_contain_text('Rose walk')
    page.locator('#junction button').last.tap()
    expect(page.locator('#opening')).to_contain_text('East steps')
    page.wait_for_function("!!performance.getEntriesByType('resource').find(r=>r.name.endsWith('perch.glb.z'))")
    assert len(waiting)==1
    shot(page,'early-path')
    waiting[0].continue_()
    page.wait_for_function("document.body.matches('.garden-ready[data-bird=ready]')",timeout=45000)
    page.wait_for_timeout(1750)
    expect(page.locator('#junction')).to_be_hidden()
    page.locator('#play').tap()
    page.evaluate("window.arrivedCanvas=document.querySelector('main canvas')")
    shot(page,'early-arrived')
    page.wait_for_function("document.body.dataset.quality==='full'",timeout=35000)
    assert page.evaluate("""()=>{
        const names=performance.getEntriesByType('resource')
        const ready=performance.getEntriesByName('garden-ready')[0].startTime
        return document.querySelector('main canvas')===window.arrivedCanvas &&
          names.some(r=>r.name.endsWith('/detail.glb.z') && r.startTime>ready) &&
          !names.some(r=>r.name.endsWith('/haven.glb.z'))
    }""")
    shot(page,'early-refined')
    page.locator('.brand').tap()
    expect(page.locator('#junction')).to_be_visible(timeout=12000)
    cdp=page.context.new_cdp_session(page)
    def touch(kind,x=0,y=0):
        points=[] if kind in ('touchEnd','touchCancel') else [{'x':x,'y':y,'id':1}]
        cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
    # Tap jitter must not send the visitor to a different path. Cancellation
    # must release the pointer so the next vertical swipe actually walks.
    touch('touchStart',115,413)
    touch('touchMove',119,410)
    touch('touchCancel')
    expect(page.locator('#junction')).to_be_visible()
    for _ in range(2):
        touch('touchStart',101,446)
        for i in range(1,11):
            touch('touchMove',101+i,446-22*i)
            page.wait_for_timeout(30)
        touch('touchEnd')
        page.wait_for_timeout(350)
    expect(page.locator('#junction')).to_be_hidden()
    expect(page.locator('body')).to_have_attribute('data-place','1')
    touch('touchStart',90,370)
    for x in range(105,226,15):
        touch('touchMove',x,370)
    touch('touchEnd')
    shot(page,'swipe-look')
    page.close()


def inspect_fallback(pw):
    b=pw.chromium.launch(channel='chrome',args=['--disable-webgl'])
    page=page_in(b,375,667,True,'reduce')
    page.goto(BASE+'/')
    expect(page.locator('body')).to_have_attribute('data-status','static')
    expect(page).to_have_url(BASE+'/')
    expect(page.locator('.entryStill img')).to_be_visible()
    expect(page.get_by_role('button',name='Retry 3D')).to_be_visible()
    page.locator('.tools a[href="/work"]').click()
    expect(page).to_have_url(BASE+'/work')
    expect(page.locator('[data-project]')).to_have_count(13)
    page.goto(BASE+'/work/crease')
    expect(page.locator('#paper img')).to_be_visible()
    page.locator('#playFold').click()
    expect(page.locator('#paper img')).to_be_visible()
    page.goto(BASE+'/work/alan')
    close_enough(page,'.orb')
    expect(page.locator('.orb img')).to_have_count(2)
    expect(page.locator('#compare img')).to_be_visible()
    page.locator('.choices button').last.click()
    b.close()


errors=[]
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--use-angle=metal','--enable-gpu'])
    try:
        for size in [(390,844,True),(1440,900,False)]:
            inspect_pages(b,*size)
            inspect_garden(b,*size)
        inspect_arrival(b)
        inspect_fallback(pw)
    finally:
        b.close()
        print('Browser errors:',errors[:5],flush=True)
assert not errors,errors[:4]
