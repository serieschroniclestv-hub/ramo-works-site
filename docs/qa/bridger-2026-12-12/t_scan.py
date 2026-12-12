from playwright.sync_api import sync_playwright
import json
R={}
def launch(p,vid,extra=None):
  args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']
  if vid: args.append('--use-file-for-fake-video-capture=/home/claude/t/'+vid)
  ctx=p.chromium.launch_persistent_context('/home/claude/t/prof',viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,args=args)
  return ctx
def page(ctx,q=''):
  pg=ctx.new_page(); errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
  pg.goto('http://localhost:8765/demo/bridger/scanner/'+q); pg.wait_for_function('window.__bscReady')
  pg.mouse.click(5,300)  # unlock audio like a first tap
  return pg,errs
st=lambda pg: pg.evaluate('document.body.dataset.state')
def noscroll(pg): return pg.evaluate('[document.documentElement.scrollHeight,innerHeight]')
with sync_playwright() as p:
  # reset storage except keys
  ctx=launch(p,'good.y4m'); pg,errs=page(ctx,'?wait=4')
  pg.evaluate("['log','stars','members','volume'].forEach(k=>localStorage.removeItem('bsc.v1.'+k))"); pg.reload(); pg.wait_for_function('window.__bscReady'); pg.mouse.click(5,300)
  pg.wait_for_timeout(600); R['1_scan_state']=st(pg); pg.screenshot(path='shots/01-door-scanning.png')
  pg.wait_for_function("document.body.dataset.state==='review'",timeout=15000)
  pg.wait_for_timeout(700); R['2_autodetected']=st(pg); R['2_scanned']=pg.evaluate('window.__bscLastScan')[:20]; R['2_name']=pg.inner_text('#rName'); R['2_check']=pg.inner_text('#rCheck'); R['2_lamp']=pg.evaluate("getComputedStyle(document.getElementById('lamp')).getPropertyValue('--lamp')")
  pg.screenshot(path='shots/02-badge-autodetected-review.png'); R['2_scroll']=noscroll(pg)
  pg.wait_for_function("document.body.dataset.state==='wait'",timeout=8000); pg.wait_for_timeout(700); R['3_wait']=st(pg); pg.screenshot(path='shots/03-please-wait-after-timeout.png')
  t0=pg.evaluate('window.__bscTones||0')
  pg.tap('#v-wait [data-act=clear]'); pg.wait_for_timeout(1200); R['4_state']=st(pg); R['4_stars']=pg.inner_text('#starCount'); R['4_msg']=pg.inner_text('#cMsg'); R['4_chime_tones']=pg.evaluate('window.__bscTones||0')-t0
  pg.screenshot(path='shots/04-cleared-star.png')
  # rescans after cooldown -> should be OUT now
  pg.wait_for_function("document.body.dataset.state==='review'",timeout=15000); R['5_dir']=pg.inner_text('#rDir')
  pg.tap('#bNot'); pg.wait_for_timeout(700); R['5_state']=st(pg); pg.screenshot(path='shots/05-not-cleared.png')
  pg.wait_for_function("document.body.dataset.state==='review'",timeout=15000)
  pg.tap('#bClear'); pg.wait_for_timeout(300); R['5b_stars']=pg.inner_text('#starCount')
  R['errs1']=errs; ctx.close()

  ctx=launch(p,'bad.y4m'); pg,errs=page(ctx)
  pg.wait_for_function("document.body.dataset.state==='wrong'",timeout=15000)
  pg.wait_for_timeout(500); R['6_wrong']=st(pg); R['6_tone']=pg.evaluate('window.__bscLastTone'); pg.screenshot(path='shots/06-wrong-badge-low-tone.png')
  # volume 0 -> no tone
  pg.evaluate("BSC.setVol(0)"); t0=pg.evaluate('window.__bscTones'); pg.wait_for_function("document.body.dataset.state==='scan'",timeout=8000)
  pg.wait_for_function("document.body.dataset.state==='wrong'",timeout=15000); R['7_muted_tones_added']=pg.evaluate('window.__bscTones')-t0
  pg.evaluate("BSC.setVol(0.6)")
  # grown up panel by real 2s hold
  box=pg.locator('#grown').bounding_box(); cdp=ctx.new_cdp_session(pg); cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+24,'y':box['y']+24}]}); pg.wait_for_timeout(2300); cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  pg.wait_for_timeout(300); R['8_panel_open']=pg.evaluate("document.getElementById('sheet').classList.contains('on')")
  R['8_red']=pg.inner_text('#redCount'); pg.screenshot(path='shots/07-julie-panel-red-lights.png')
  pg.locator('#members .sbtn').first.tap(); pg.wait_for_timeout(300); pg.screenshot(path='shots/08-badge-made-before-visit.png')
  R['8_badge_code']=pg.evaluate("document.getElementById('badgebox').dataset.code")[:30]
  R['errs2']=errs; ctx.close()

  # no camera -> manual fallback
  b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True); pg=c.new_page(); errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('http://localhost:8765/demo/bridger/scanner/'); pg.wait_for_function('window.__bscReady'); pg.wait_for_timeout(800)
  R['9_nocam_state']=st(pg); pg.screenshot(path='shots/09-no-camera-manual-fallback.png')
  pg.locator('#mGrid .tile').nth(2).tap(); pg.wait_for_timeout(300); R['9_manual_check']=pg.inner_text('#rCheck'); R['9_state']=st(pg)
  R['errs3']=errs; b.close()
  b=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']); c=b.new_context(viewport={'width':820,'height':1180},device_scale_factor=2,is_mobile=True,has_touch=True); pg=c.new_page()
  pg.goto('http://localhost:8765/demo/bridger/scanner/'); pg.wait_for_function('window.__bscReady'); pg.wait_for_timeout(900); pg.screenshot(path='shots/10-ipad-door.png'); R['ipad_scroll']=noscroll(pg)
  pg.goto('http://localhost:8765/demo/bridger/'); pg.wait_for_timeout(500); pg.screenshot(path='shots/11-ipad-compartment.png'); b.close()
  b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True); pg=c.new_page()
  pg.goto('http://localhost:8765/demo/bridger/'); pg.wait_for_timeout(500); pg.screenshot(path='shots/00-compartment-hub.png'); R['hub_scroll']=noscroll(pg); b.close()
print(json.dumps(R,indent=1))
