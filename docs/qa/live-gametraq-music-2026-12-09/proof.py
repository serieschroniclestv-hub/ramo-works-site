import asyncio, glob, os, sys
from playwright.async_api import async_playwright
BASE='http://127.0.0.1:8765/gametraq/play/'
INIT="""
(()=>{const A=window.Audio;window.__els=[];window.Audio=function(...a){const e=new A(...a);window.__els.push(e);return e};window.Audio.prototype=A.prototype;
const C=window.AudioContext||window.webkitAudioContext;window.__acs=[];const W=function(...a){const c=new C(...a);window.__acs.push(c);return c};W.prototype=C.prototype;window.AudioContext=W;window.webkitAudioContext=W;})();
"""
PROBE="()=>{const e=window.__els[0];return e?{src:e.src.split('/').pop(),paused:e.paused,t:e.currentTime,err:!!e.error}:null}"
res=[]
def ok(name,cond,info=''):
    res.append((name,bool(cond))); print(('PASS ' if cond else 'FAIL ')+name,info)
async def start(p,game):
    await p.goto(BASE+game+'.html'); await p.wait_for_timeout(600)
    await p.locator('button[data-act=play]').first.tap(); await p.wait_for_timeout(3500)
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=['--autoplay-policy=user-gesture-required'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme='dark')
        await ctx.add_init_script(INIT)
        errs=[]
        for g in ['memory-match','tic-tac-dmv','monument-skies','langley-launch']:
            p=await ctx.new_page(); p.on('pageerror',lambda e:errs.append(str(e)))
            await start(p,g); a=await p.evaluate(PROBE)
            ok(f'{g}: opens on Bah, Humbug and is playing', a and a['src']=='bah-humbug.mp3' and not a['paused'] and a['t']>1 and not a['err'], a)
            if g=='memory-match':
                await p.locator('.mbtn').tap(); await p.wait_for_timeout(300)
                txt=await p.locator('.sndp').inner_text()
                ok('sound panel shows Bah, Humbug + MJLYST credit','Bah, Humbug' in txt and 'MJLYST' in txt, txt.replace('\n',' | ')[:120])
                href=await p.locator('.sndp a.np-link').get_attribute('href'); tgt=await p.locator('.sndp a.np-link').get_attribute('target')
                ok('Velvet Curfew link, new tab', href and 'velvet-curfew' in href and tgt=='_blank', href)
                await p.screenshot(path=f'/home/claude/shots/01-live-memory-match-sound-panel.png')
                # roll to next track: jump to end
                await p.evaluate("()=>window.__els[0].dispatchEvent(new Event('ended'))"); await p.wait_for_timeout(2500)
                a2=await p.evaluate(PROBE); ok('December Different plays second', a2['src']=='december-different.mp3' and not a2['paused'], a2)
                await p.wait_for_timeout(500); txt=await p.locator('.sndp').inner_text()
                # Apple Music round trip: tap link (popup), pause engine like iOS, come back, KEEP PLAYING
                before=await p.evaluate(PROBE)
                async with ctx.expect_page() as pop: await p.locator('.sndp a.np-link').tap()
                np=await pop.value; await np.close()
                await p.evaluate("()=>{window.__els[0].pause();window.__acs.forEach(c=>c.suspend())}")
                await p.evaluate("()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))}")
                await p.wait_for_timeout(400)
                await p.evaluate("()=>{Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'))}")
                await p.wait_for_timeout(400)
                await p.locator('#gtSndX').tap()
                kp=p.locator('button[data-act=go]')
                if not await kp.is_visible():
                    await p.locator('.hud').tap(); await p.wait_for_timeout(300)
                await p.screenshot(path='/home/claude/shots/02-live-memory-match-back-paused.png')
                await kp.tap(); await p.wait_for_timeout(2000)
                after=await p.evaluate(PROBE); st=await p.evaluate("()=>window.__acs.map(c=>c.state)")
                ok('after Apple Music trip, KEEP PLAYING resumes the same song at its spot', after['src']==before['src'] and not after['paused'] and after['t']>=before['t'], f'{before} -> {after} ctx={st}')
                await p.screenshot(path='/home/claude/shots/03-live-memory-match-after-play.png')
            await p.close()
        # every live game page: loads, no errors
        pages=sorted(os.path.basename(x)[:-5] for x in glob.glob('/home/claude/ramo-works-site/gametraq/play/*.html') if not x.endswith('index.html'))
        before=len(errs)
        for g in pages:
            p=await ctx.new_page(); p.on('pageerror',lambda e,g=g:errs.append(g+': '+str(e)))
            await p.goto(BASE+g+'.html'); await p.wait_for_timeout(500)
            if await p.locator('button[data-act=play]').count(): await p.locator('button[data-act=play]').first.tap(); await p.wait_for_timeout(1500)
            await p.close()
        ok(f'all {len(pages)} live game pages open and start with no script errors', not errs, errs[:5])
        # MP3s served
        import urllib.request
        bad=[t for t in sorted(os.listdir('/home/claude/ramo-works-site/gametraq/play/assets/music')) if urllib.request.urlopen(BASE+'assets/music/'+t).status!=200]
        ok('all 11 MP3s return 200 on the live path', not bad and len(os.listdir('/home/claude/ramo-works-site/gametraq/play/assets/music'))==11, bad)
        await b.close()
    print(f"\n{sum(r[1] for r in res)}/{len(res)} pass")
asyncio.run(main())
