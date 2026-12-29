"""Refresh every picture in the README from the app itself.

GitHub runs this after each push that changes the app (.github/workflows/pictures.yml).
By hand:  pip install playwright pillow  then  python3 tools/update_pictures.py
Needs Node and Google Chrome.
"""
import base64, io, os, re, subprocess, sys, time, urllib.request
from PIL import Image
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(__file__))
import make_images

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DOCS = os.path.join(ROOT, 'docs')
PORT = '18790'
URL = f'http://localhost:{PORT}'
THEMES = ['twitch', 'youtube', 'kick', 'midnight', 'sunset']


def shot(target, **kw):
    return Image.open(io.BytesIO(target.screenshot(animations='disabled', **kw))).convert('RGB')


def save(im, name):
    im.save(os.path.join(DOCS, name), optimize=True)
    print(name)


def capture():
    env = {**os.environ, 'STREAMSIM_WEB_PORT': PORT, 'STREAMSIM_RTMP_PORT': '19390', 'STREAMSIM_WEB_BIND': '127.0.0.1'}
    server = subprocess.Popen(['node', os.path.join(ROOT, 'server.js')], env=env, stdout=subprocess.DEVNULL)
    try:
        for _ in range(50):
            try: urllib.request.urlopen(URL + '/api/status'); break
            except OSError: time.sleep(0.2)
        with sync_playwright() as p:
            browser = p.chromium.launch(channel='chrome')
            ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, timezone_id='America/New_York')
            # GitHub stats and update text change on their own; keep them out of pictures
            ctx.route('https://**', lambda r: r.abort())
            # Same first screen everywhere, whether or not this machine has ffmpeg
            ctx.route('**/api/status', lambda r: r.fulfill(json={'ingest': 'waiting', 'rtmp': 'rtmp://localhost:1935/live'}))
            page = ctx.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(URL)
            page.wait_for_timeout(1500)
            save(shot(page), 'start.png')
            page.click('#smartInvite')
            page.wait_for_timeout(300)
            save(shot(page).crop((0, 45, 1080, 520)), 'smart-setup.png')
            page.keyboard.press('Escape')

            page.evaluate('setTarget(1200)')
            token = page.evaluate("fetch('/api/control-token').then((r) => r.json()).then((d) => d.token)")
            phone, dock = ctx.new_page(), ctx.new_page()
            phone.set_viewport_size({'width': 390, 'height': 800})
            phone.goto(URL + '/mobile.html?token=' + token)
            dock.set_viewport_size({'width': 420, 'height': 800})
            dock.goto(URL + '/dock.html')
            overlay = ctx.new_page()
            overlay.set_viewport_size({'width': 420, 'height': 675})
            overlay.goto(URL + '/overlay.html')
            page.bring_to_front()
            page.click('[data-src=demo]')
            page.fill('#streamTitle', 'boss attempts until we win or cry')
            page.evaluate('document.activeElement.blur()')
            page.wait_for_function("demoPhase === 'fight' && S.stats.msgs > 50", timeout=90000)
            page.wait_for_timeout(2500)
            # Alerts sit over the scene title, so wait them out
            page.evaluate("alertQueue.length = 0; $('#alertBox').hidden = true")
            save(shot(page), 'screenshot.png')
            page.click('#moreBtn')
            save(shot(page).crop((0, 100, 1080, 900)), 'controls.png')
            page.keyboard.press('Escape')

            # The overlay on top of the scene it would sit on in OBS
            pixels = page.evaluate("$('#demoCanvas').toDataURL('image/png').split(',')[1]")
            scene = Image.open(io.BytesIO(base64.b64decode(pixels))).convert('RGB').resize((1200, 675))
            overlay.evaluate("document.documentElement.style.background = 'transparent'")
            chat = Image.open(io.BytesIO(overlay.screenshot(omit_background=True, animations='disabled'))).convert('RGBA')
            scene.paste(chat, (1200 - 420, 0), chat)
            save(scene, 'overlay.png')

            sheet = Image.new('RGB', (890, 860), (52, 50, 62))
            sheet.paste(shot(phone), (30, 30)); sheet.paste(shot(dock), (440, 30))
            save(sheet, 'remotes.png')
            page.bring_to_front()

            frames = []
            for _ in range(14):
                frames.append(shot(page).resize((900, 562)))
                page.wait_for_timeout(450)
            # Max coverage keeps small bright areas (buttons, names) true; one palette avoids flicker
            palette = frames[-1].quantize(256, method=Image.Quantize.MAXCOVERAGE)
            frames = [f.quantize(palette=palette, dither=Image.Dither.NONE) for f in frames]
            frames[0].save(os.path.join(DOCS, 'demo.gif'), save_all=True, append_images=frames[1:], duration=600, loop=0, optimize=True)
            print('demo.gif')

            # one large, the others two by two beside it
            sheet = Image.new('RGB', (1936, 600), (40, 40, 46))
            for i, theme in enumerate(THEMES):
                page.evaluate(f"applyTheme('{theme}')")
                page.wait_for_timeout(700)
                size, at = ((960, 600), (0, 0)) if i == 0 else ((480, 296), (968 + (i - 1) % 2 * 488, (i - 1) // 2 * 304))
                sheet.paste(shot(page).resize(size), at)
            save(sheet, 'themes.png')
            browser.close()
            if errors: raise SystemExit('page errors: ' + '; '.join(errors[:3]))
    finally:
        server.terminate()


def update_readme():
    version = make_images.app_version()
    path = os.path.join(ROOT, 'README.md')
    text = open(path, encoding='utf8').read()
    digits = version.replace('.', '')
    text = re.sub(r'!\[New in v[\d.]+\]\(docs/v\d+\.png', f'![New in v{version}](docs/v{digits}.png', text)
    # ?v= makes GitHub fetch the new picture instead of its cached one
    text = re.sub(r'(docs/[\w-]+\.(?:png|gif))\?v=\w+', rf'\1?v={digits}-{int(time.time())}', text)
    open(path, 'w', encoding='utf8').write(text)


if __name__ == '__main__':
    capture()
    make_images.main()
    update_readme()
