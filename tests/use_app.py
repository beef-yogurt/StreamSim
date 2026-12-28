"""Uses a running StreamSim in Edge the way a person would. Needs FFMPEG."""
import os, subprocess
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    page = p.chromium.launch(channel='msedge').new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://localhost:8787/')
    page.click('[data-src=demo]')
    page.wait_for_function("document.querySelectorAll('#chat .msg').length > 15", timeout=60000)
    assert page.inner_text('#liveBadge') == '● LIVE', 'demo is not live'
    page.click('[data-moment=bigplay]')
    page.fill('#streamerInput', 'hello chat'); page.press('#streamerInput', 'Enter')
    page.click('#settingsBtn'); page.click('[data-tab=look]'); page.click('[data-theme=kick]'); page.click('#closeSettings')
    page.click('#endStreamBtn'); page.click('#recapClose')
    print('demo, chat, settings and recap work')
    page.click('[data-src=rtmp]')
    push = subprocess.Popen([os.environ['FFMPEG'], '-loglevel', 'error', '-re', '-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=30',
        '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-g', '30', '-t', '60', '-f', 'flv', 'rtmp://localhost:1935/live/stream'])
    page.wait_for_function("document.querySelector('#liveBadge').textContent.includes('LIVE') && document.querySelector('#stage').videoWidth === 1280", timeout=45000)
    print('OBS stream shows in the app')
    push.kill()
    assert not errors, errors
