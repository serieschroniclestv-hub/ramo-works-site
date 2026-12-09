import sys,subprocess,time,json,os,tempfile,urllib.request
from datetime import datetime,timezone,timedelta
from playwright.sync_api import sync_playwright
repo=sys.argv[1]; shots=sys.argv[2]
D=tempfile.mkdtemp(); KEY='bbbkey-0123456789abcdef'
env=dict(os.environ,PORT='8799',DATA_DIR=D,RW_REPORT_KEY='master-0123456789abcdef',RW_SITE_KEYS='bbb='+KEY,ALLOWED_ORIGINS='http://localhost:8770')
col=subprocess.Popen(['node','server.js'],cwd=repo+'/services/rw-analytics',env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
web=subprocess.Popen([sys.executable,'-m','http.server','8770','-d',repo],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
def post(evs):
  req=urllib.request.Request('http://localhost:8799/collect',data=json.dumps({'v':1,'events':evs}).encode(),headers={'Content-Type':'text/plain'}); return json.load(urllib.request.urlopen(req))
now=datetime.now(timezone.utc)
def ev(prod,event,label='',ref='',sess='s',days=0,sec=None):
  e={'ts':(now-timedelta(days=days)).isoformat().replace('+00:00','Z'),'product':prod,'page':'/demo/%s/'%prod,'event':event,'label':label,'ref':ref,'session':sess}
  if sec is not None: e['seconds']=sec
  return e
seed=[ev('bbb','pageview','BBB','ken','a',1.5),ev('bbb','click','Register','ken','a',1.5),ev('bbb','click','Register','ken','a',1.5),ev('bbb','time',sess='a',days=1.5,sec=90,ref='ken'),
      ev('bbb','pageview','BBB','','b',1),ev('bbb','click','December calendar','','b',1),ev('bbb','click','<img src=x onerror=alert(1)>','','b',1),
      ev('bbb','pageview','BBB','ditmar','c',0),ev('bbb','click','Register','ditmar','c',0),
      ev('gametraq','pageview','GT','shalu','g',0),ev('gametraq','click','Play Snake','shalu','g',0),ev('racal','pageview','R','jamal','r',0)]
print('seeded',post(seed))
res=[]
def truth(days=30):
  since=(now-timedelta(days=days)).replace(hour=0,minute=0,second=0,microsecond=0).isoformat().replace('+00:00','Z') if days else ''
  req=urllib.request.Request('http://localhost:8799/site/bbb.json'+('?since='+since if since else ''),headers={'x-site-key':KEY}); return json.load(urllib.request.urlopen(req))['summary']
def shown(pg): return tuple(pg.inner_text(x) for x in ['#laViews','#laClicks','#laVisits'])
def want(t): return (f"{t['pageviews']:,}",f"{t['clicks']:,}",f"{t['sessions']:,}")
def chk(name,ok,extra=''): res.append(ok); print(('PASS ' if ok else 'FAIL ')+name+(' — '+str(extra) if extra else ''))
with sync_playwright() as p:
  b=p.chromium.launch()
  ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,color_scheme='dark')
  state={'down':False}
  def fwd(route):
    if state['down']: return route.abort()
    u=route.request.url.replace('https://rw-analytics.onrender.com','http://localhost:8799')
    r=route.fetch(url=u); route.fulfill(response=r)
  ctx.route('https://rw-analytics.onrender.com/**',fwd)
  ctx.route('https://fonts.**/**',lambda r: r.fulfill(status=204))
  pg=ctx.new_page(); errs=[]; dialogs=[]
  pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('dialog',lambda d:(dialogs.append(d.message),d.dismiss()))
  pg.goto('http://localhost:8770/demo/bbb/'); pg.wait_for_timeout(800)
  pg.locator('[data-view-btn="signin"]').first.tap(); pg.wait_for_timeout(400)
  pg.fill('#siUser','ken.chia'); pw=pg.locator('#signinForm input[type=password]')
  if pw.count(): pw.first.fill('demo')
  pg.locator('#signinForm button[type=submit]').tap(); pg.wait_for_timeout(600)
  chk('signed in, portal shows',pg.locator('#portalApp').is_visible())
  tab=pg.locator('[data-ptab="dashboard"]'); tab.scroll_into_view_if_needed(); tab.tap(); pg.wait_for_timeout(800)
  chk('no key: dated snapshot first paint',pg.inner_text('#laBadge').lower().startswith('snapshot') and 'dec 7' in pg.inner_text('#laBadge').lower() and pg.inner_text('#laViews')=='10', pg.inner_text('#laBadge'))
  chk('no key: key form shows',pg.locator('#laKeyForm').is_visible())
  pg.screenshot(path=shots+'/bbb-1-no-key.png')
  pg.fill('#laKey','wrong-key-0123456789'); pg.locator('#laKeyForm button').tap(); pg.wait_for_timeout(1200)
  chk('wrong key refused, not faked',pg.inner_text('#laBadge').lower()=='key not accepted' and pg.inner_text('#laViews')=='10',pg.inner_text('#laNote'))
  pg.fill('#laKey',KEY); pg.locator('#laKeyForm button').tap(); pg.wait_for_timeout(1500)
  chk('right key: Live badge',pg.inner_text('#laBadge').lower()=='live',pg.inner_text('#laStamp'))
  v=(pg.inner_text('#laViews'),pg.inner_text('#laClicks'),pg.inner_text('#laVisits'),pg.inner_text('#laTime'))
  t=truth(); chk('screen = server BBB-only answer',v[:3]==want(t),(v,want(t)))
  chk('seeded BBB numbers are in it (>=3 views, >=5 taps)',t['pageviews']>=3 and t['clicks']>=5)
  body=pg.inner_text('#liveAna')
  chk('no other customer data (Snake, shalu, jamal)',not any(x in body for x in ['Play Snake','shalu','jamal']))
  chk('top tap is Register (3)','Register' in pg.inner_text('#laTop').split('\n')[0] and '3 taps' in pg.inner_text('#laTop'),pg.inner_text('#laTop')[:80])
  chk('by-link split shows ?ref=ken and ?ref=ditmar and direct',all(x in pg.inner_text('#laRefs') for x in ['?ref=ken','?ref=ditmar','Direct']))
  chk('chart bars = server days with visits',pg.locator('#laChart i:not(.zero)').count()==len([d for d in t['byDay'] if t['byDay'][d]]),(pg.locator('#laChart i:not(.zero)').count(),t['byDay']))
  chk('why text written',len(pg.inner_text('#laWhy'))>40,pg.inner_text('#laWhy')[:120])
  h=pg.evaluate("[...document.querySelectorAll('#liveAna .la-actions button, #liveAna .la-range button')].map(b=>Math.round(b.getBoundingClientRect().height))")
  chk('buttons 44px tall',h and all(x>=44 for x in h),h)
  chk('script-like tap label shows as text, no dialog','<img src=x' in body and not dialogs)
  pg.screenshot(path=shots+'/bbb-2-live.png',full_page=False)
  pg.locator('#liveAna').screenshot(path=shots+'/bbb-3-live-card.png')
  # real-time: a new visit arrives, Run report picks it up
  post([ev('bbb','pageview','BBB','omar','d',0),ev('bbb','click','Register','omar','d',0)])
  before=v; pg.locator('#laRun').tap(); pg.wait_for_timeout(1200)
  chk('Run report pulls the new visit live',shown(pg)==want(truth()) and int(shown(pg)[0])>int(before[0]),(before,shown(pg)))
  # re-open tab re-pulls
  post([ev('bbb','pageview','BBB','','e',0)])
  pg.locator('[data-ptab="members"]').tap(); pg.wait_for_timeout(300); pg.locator('[data-ptab="dashboard"]').tap(); pg.wait_for_timeout(1200)
  chk('re-opening the tab pulls fresh',shown(pg)==want(truth()),shown(pg))
  pg.locator('[data-la-range="7"]').tap(); pg.wait_for_timeout(1000)
  chk('7-day range works',pg.inner_text('#laBadge').lower()=='live' and 'last 7 days' in pg.inner_text('#laStamp'))
  pg.evaluate("window.print=function(){}; BBB_liveAnalytics.print()"); pg.emulate_media(media='print'); pg.wait_for_timeout(300)
  pg.pdf(path=shots+'/bbb-4-print.pdf',format='Letter',print_background=True)
  import subprocess as sp
  pages=int([l for l in sp.run(['pdfinfo',shots+'/bbb-4-print.pdf'],capture_output=True,text=True).stdout.split('\n') if l.startswith('Pages')][0].split()[-1])
  txt=sp.run(['pdftotext',shots+'/bbb-4-print.pdf','-'],capture_output=True,text=True).stdout
  chk('print: 1 page, report only',pages==1 and 'VISITS PER DAY' in txt.upper() and 'Run report' not in txt and 'Request a change' not in txt,(pages,txt[:120].replace('\n',' | ')))
  pg.emulate_media(media='screen'); pg.evaluate("BBB_liveAnalytics.donePrint()")
  chk('after print the page is back to normal',pg.locator('#portalApp').is_visible() and pg.locator('#laPrintBox').count()==0)
  # server down after live: keeps last live numbers, says so
  last=shown(pg); state['down']=True; pg.locator('#laRun').tap(); pg.wait_for_timeout(1200)
  chk('server down after live: keeps last numbers, says so',shown(pg)==last and 'Could not refresh' in pg.inner_text('#laNote'))
  state['down']=False
  # key survives reload
  pg.reload(); pg.wait_for_timeout(800)
  chk('tap targets 44px+',all(pg.evaluate("[...document.querySelectorAll('#liveAna button:not(.la-link)')].map(b=>b.getBoundingClientRect().height)")) ,'') if False else None
  pg2=ctx.new_page(); pg2.on('pageerror',lambda e: errs.append(str(e)))
  # fresh page, collector unreachable, no live yet
  state['down']=True
  pg2.goto('http://localhost:8770/demo/bbb/'); pg2.wait_for_timeout(600)
  pg2.evaluate("BBB_liveAnalytics.run()"); pg2.wait_for_timeout(1200)
  chk('server down, never loaded: labeled offline snapshot',pg2.inner_text('#laBadge').lower()=='offline · snapshot' and 'Dec 7' in pg2.inner_text('#laStamp'),pg2.inner_text('#laBadge'))
  state['down']=False
  pg2.evaluate("BBB_switchTab('dashboard')"); pg2.wait_for_timeout(1200)
  chk('key remembered on this phone',pg2.inner_text('#laBadge').lower()=='live')
  sw=pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"); chk('no sideways scroll',sw)
  # print layout
  b2=p.chromium.launch(); pp=b2.new_page(); pp.on('pageerror',lambda e: errs.append(str(e)))
  b2.close()
  chk('no page errors',not errs,errs[:3])
  b.close()
col.terminate(); web.terminate()
print('TOTAL',sum(1 for r in res if r),'/',len(res))
