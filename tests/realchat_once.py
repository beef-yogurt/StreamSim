# Connects to busy public channels, read-only. Prints counts and shapes, never what people wrote.
import json, urllib.request
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    page = p.chromium.launch(channel='chrome').new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto('http://localhost:8787/'); page.click('#settingsBtn'); page.click('[data-tab=connect]')
    count = "document.querySelectorAll('#chat .msg.real').length"
    for ch in ['hasanabi', 'forsen', 'zackrawrr', 'tarik', 'gaules', 'ibai']:
        page.evaluate("chatEl.innerHTML=''; chatLog.length=0")
        page.fill('#twitchChannel', 'https://www.twitch.tv/' + ch); page.click('#twitchConnect'); page.wait_for_timeout(15000)
        print('twitch', ch, '|', page.inner_text('#twitchStatus')[:60], '| real messages:', page.evaluate(count))
        page.click('#twitchConnect')
        if page.evaluate(count) > 3: break
    print('after disconnect:', page.inner_text('#twitchStatus'), '|', page.inner_text('#twitchConnect'))
    # drop the connection the way a flaky network would, and see it come back
    page.click('#twitchConnect'); page.wait_for_timeout(5000); page.evaluate('twitchWs.close()'); page.wait_for_timeout(1000)
    print('dropped:', page.inner_text('#twitchStatus')); page.wait_for_timeout(9000); print('back:', page.inner_text('#twitchStatus')[:40]); page.click('#twitchConnect')
    for ch in ['xqc', 'trainwreckstv', 'adinross', 'amouranth']:
        r = page.evaluate("ch => fetch('/api/kick?channel=' + ch).then(async r => [r.status, (await r.text()).slice(0, 160)])", ch); print('kick api', ch, r[0], 'current key from kick:', '"current":true' in r[1])
        page.evaluate("chatEl.innerHTML=''; chatLog.length=0")
        page.fill('#kickChannel', ch); page.click('#kickConnect'); page.wait_for_timeout(15000)
        n = page.evaluate(count); print('kick', ch, '|', page.inner_text('#kickStatus')[:80], '| real messages:', n)
        if page.inner_text('#kickConnect') == 'Disconnect': page.click('#kickConnect')
        if n > 3: break
    page.click('#kickConnect') if page.inner_text('#kickConnect') == 'Connect' else None
    page.wait_for_timeout(6000); page.evaluate('kickWs && kickWs.close()'); page.wait_for_timeout(800); print('kick dropped:', page.inner_text('#kickStatus')); page.wait_for_timeout(9000); print('kick back:', page.inner_text('#kickStatus')[:40]); page.click('#kickConnect')
    page.fill('#kickChannel', 'nobody-has-this-name-928374'); page.click('#kickConnect'); page.wait_for_timeout(4000); print('kick wrong name:', page.inner_text('#kickStatus'))
    page.click('details summary >> nth=0')
    page.fill('#ytVideo', 'https://www.youtube.com/watch?v=jfKfPfyJRdk'); page.fill('#ytKey', 'not-a-real-key'); page.click('#ytConnect'); page.wait_for_timeout(4000)
    print('youtube with a bad key:', page.inner_text('#ytStatus')[:140]); print('errors', errs)
