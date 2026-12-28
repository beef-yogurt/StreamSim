# Finds a live Kick channel and counts messages. Never prints what people wrote.
import json, subprocess
from playwright.sync_api import sync_playwright
def get(u):
    return subprocess.run(['node','-e',"fetch(process.argv[1],{headers:{'User-Agent':'StreamSim (local simulated audience)',Accept:'application/json'}}).then(async r=>console.log(await r.text())).catch(e=>console.log('{}'))",u],capture_output=True,text=True).stdout
live=[]
for u in ['https://kick.com/stream/livestreams/en?page=1&limit=20&sort=desc','https://web.kick.com/api/v1/livestreams?limit=20&sort=viewer_count_desc','https://kick.com/stream/featured-livestreams/en?page=1']:
    t=get(u)
    try: d=json.loads(t)
    except Exception: print('kick list not json'); continue
    def walk(x):
        if isinstance(x,dict):
            c=x.get('channel')
            if isinstance(c,dict) and c.get('slug'): live.append(c['slug'])
            for v in x.values(): walk(v)
        elif isinstance(x,list):
            for v in x: walk(v)
    walk(d); print('kick live found',len(live))
    if live: break
with sync_playwright() as p:
    page = p.chromium.launch(channel='chrome').new_context().new_page(); errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto('http://localhost:8787/'); page.click('#settingsBtn'); page.click('[data-tab=connect]')
    ov = page.context.new_page(); ov.goto('http://localhost:8787/overlay.html'); page.bring_to_front()
    for ch in list(dict.fromkeys(live))[:6]:
        page.fill('#kickChannel', 'https://kick.com/'+ch); page.click('#kickConnect'); page.wait_for_timeout(20000)
        n=page.evaluate("document.querySelectorAll('#chat .msg.real').length"); raw=page.evaluate("[...document.querySelectorAll('#chat .msg.real')].some(m=>m.textContent.includes('[emote:'))")
        print('kick live channel | synced:', 'Synced' in page.inner_text('#kickStatus'), '| real messages:', n, '| raw emote codes:', raw, '| in overlay:', ov.locator('.msg.real').count())
        page.click('#kickConnect')
        if n>3: break
    print('errors',errs)
