from playwright.sync_api import sync_playwright
import json
R={}
def run(p,vw,vh,tag,full):
  b=p.chromium.launch(); c=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2,is_mobile=True,has_touch=True); pg=c.new_page(); errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
  cdp=c.new_cdp_session(pg)
  def touch(t,x,y): cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
  def bpt(x,y): return pg.evaluate(f"(()=>{{const b=document.getElementById('board');const pt=b.createSVGPoint();pt.x={x};pt.y={y};const q=pt.matrixTransform(b.getScreenCTM());return [q.x,q.y]}})()")
  def drag(sel,bx,by,shot=None):
    box=pg.locator(sel+':not(.used)').first.bounding_box(); x0=box['x']+box['width']/2; y0=box['y']+box['height']/2; x1,y1=bpt(bx,by)
    touch('touchStart',x0,y0)
    for i in range(1,13): touch('touchMove',x0+(x1-x0)*i/12,y0+(y1-y0)*i/12); pg.wait_for_timeout(16)
    if shot: pg.screenshot(path=shot)
    touch('touchEnd',0,0); pg.wait_for_timeout(500)
  slots=lambda: pg.evaluate('__gw.slots()')
  S=lambda i: {s['id']:s for s in slots()}
  pg.goto(f'http://localhost:8765/demo/bridger/gearworks/?level=1'); pg.wait_for_timeout(500)
  pg.evaluate("['stars','gwLevel'].forEach(k=>localStorage.removeItem('bsc.v1.'+k))")
  R[tag+'_scroll']=pg.evaluate('[document.documentElement.scrollHeight,innerHeight,document.documentElement.scrollWidth,innerWidth]')
  pg.screenshot(path=f'shots/gw-{tag}-L1-start.png')
  if not full: R[tag+'_errs']=errs; b.close(); return
  s=S(0)
  # wrong size on P1 -> slides back, silent
  t0=pg.evaluate('window.__bscTones||0')
  drag('.part[data-type=M]',s['P1']['x'],s['P1']['y'],shot='shots/gw-L1-dragging.png')
  R['L1_wrong_slides']=pg.evaluate('window.__gwSlides||0'); R['L1_wrong_tones']=pg.evaluate('window.__bscTones||0')-t0; R['L1_ready_after_wrong']=pg.evaluate('window.__gwReady')
  R['L1_M_back_in_tray']=pg.evaluate("!document.querySelector('.part[data-type=M]').classList.contains('used')")
  drag('.part[data-type=L]',200,60)  # empty board spot
  R['L1_emptyspot_slides']=pg.evaluate('window.__gwSlides||0')
  drag('.part[data-type=L]',s['P1']['x']+10,s['P1']['y']-8)
  R['L1_gear_snapped']=pg.evaluate("document.querySelector('.part[data-type=L]').classList.contains('used')")
  R['L1_ready_before_rod']=pg.evaluate('window.__gwReady')
  drag('.part[data-type=rod]',s['ROD']['x'],s['ROD']['y'])
  R['L1_ready']=pg.evaluate('window.__gwReady'); pg.wait_for_timeout(300); pg.screenshot(path='shots/gw-L1-ready.png')
  pg.tap('#run'); pg.wait_for_timeout(1700); pg.screenshot(path='shots/gw-L1-running.png')
  pg.wait_for_function('window.__gwT===1'); pg.wait_for_timeout(1200); pg.screenshot(path='shots/gw-L1-done.png')
  R['L1_btn']=pg.inner_text('#run'); R['L1_stars']=pg.evaluate('BSC.stars()')
  pg.tap('#run'); pg.wait_for_timeout(400); R['L2_level']=pg.evaluate('__gw.level()'); s=S(0)
  drag('.part[data-type=S]',s['P1']['x'],s['P1']['y']); R['L2_S_on_P1_rejected']=not pg.evaluate("document.querySelector('.part[data-type=S]').classList.contains('used')")
  drag('.part[data-type=M]',s['P1']['x'],s['P1']['y']); drag('.part[data-type=S]',s['P2']['x'],s['P2']['y']); drag('.part[data-type=chain]',s['CH']['x'],s['CH']['y'])
  R['L2_ready']=pg.evaluate('window.__gwReady'); pg.wait_for_timeout(300); pg.screenshot(path='shots/gw-L2-ready.png')
  pg.tap('#run'); pg.wait_for_timeout(1200); pg.screenshot(path='shots/gw-L2-running-bell.png')
  pg.wait_for_function('window.__gwT===1'); pg.wait_for_timeout(1200); pg.screenshot(path='shots/gw-L2-done.png')
  pg.tap('#run'); pg.wait_for_timeout(400); R['L3_level']=pg.evaluate('__gw.level()'); s=S(0)
  pg.screenshot(path='shots/gw-L3-start.png')
  drag('.part[data-type=L]',s['P1']['x'],s['P1']['y']); drag('.part[data-type=chain]',s['CH']['x'],s['CH']['y'])
  R['L3_ready_no_hooks']=pg.evaluate('window.__gwReady')
  drag('.part[data-type=hook]',s['H1']['x'],s['H1']['y']); drag('.part[data-type=hook]',s['H2']['x'],s['H2']['y'])
  R['L3_ready']=pg.evaluate('window.__gwReady'); pg.wait_for_timeout(300); pg.screenshot(path='shots/gw-L3-ready.png')
  # take a placed part back off then put it back
  pg.tap('#run'); pg.wait_for_timeout(1900); pg.screenshot(path='shots/gw-L3-running-screen-down.png')
  pg.wait_for_function('window.__gwT===1'); pg.wait_for_timeout(1200); pg.screenshot(path='shots/gw-L3-done.png')
  R['L3_btn']=pg.inner_text('#run'); R['stars_total']=pg.evaluate('BSC.stars()')
  # volume popover
  pg.tap('#volBtn'); pg.wait_for_timeout(200); R['vol_open']=pg.evaluate("document.getElementById('vpop').classList.contains('on')"); pg.screenshot(path='shots/gw-volume.png')
  R['timer_or_score_text']=pg.evaluate("/timer|score|lose|game over|seconds/i.test(document.body.innerText)")
  R['errs']=errs; b.close()
with sync_playwright() as p:
  run(p,390,844,'phone',True)
  run(p,820,1180,'ipad',False)
  run(p,1180,820,'ipad-land',False)
print(json.dumps(R,indent=1))
