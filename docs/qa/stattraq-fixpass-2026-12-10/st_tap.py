import asyncio
from playwright.async_api import async_playwright
res=[]; out='/home/claude/shots/st'
def ok(n,c): res.append((n,bool(c)))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:150]))
    await pg.goto('http://localhost:8765/demo/nicole/'); await pg.wait_for_timeout(800)
    await pg.screenshot(path=out+'/1-terminal.png')
    W=lambda: pg.evaluate("Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)")
    ok('no sideways overflow on load ('+str(await W())+')', await W()<=390)
    ok('old button rows gone', await pg.locator('#levelPills,#sportPills').count()==0)
    # identity gate via the lookup helpers
    bad=['Patrick Ewing','Tom Seaver','Ken Griffey Jr.','James Harden','Seth Curry','Tom Hanks','Bronny James','Clark Kent','Cal Raleigh','Caitlin Brown','Steph Johnson']
    good={'Stephen Curry':'curry','Curry':'curry','steph curry':'curry','Brady':'brady','Tom Brady':'brady','Mahomes':'mahomes','LeBron':'lebron','LeBron James':'lebron','Caitlin Clark':'clark','Messi':'messi','Cal Ripken Jr.':'ripken','Kareem Abdul-Jabbar':'kareem','Ichiro':'ichiro','Taurasi':'taurasi'}
    r=await pg.evaluate("bad=>bad.map(n=>[n,(resolveAthlete(n)||{}).id||null,athleteMatches(n).map(a=>a.id)])", bad)
    ok('unknown names resolve to nobody '+str([x for x in r if x[1] or x[2]]), all(not x[1] and not x[2] for x in r))
    r=await pg.evaluate("g=>Object.keys(g).map(n=>[n,(resolveAthlete(n)||{}).id||null])", good)
    ok('real names still resolve '+str([x for x in r if x[1]!=good[x[0]]]), all(x[1]==good[x[0]] for x in r))
    # search box unknown
    await pg.fill('#search','Patrick Ewing'); await pg.wait_for_timeout(150)
    t=await pg.inner_text('#athleteList'); ok('search "Patrick Ewing" -> Not verified, no athlete', 'Not verified' in t and await pg.locator('#athleteList .athlete').count()==0)
    await pg.screenshot(path=out+'/2-notverified.png')
    await pg.fill('#search',''); await pg.wait_for_timeout(100)
    # compare unknown + compare overflow
    await pg.fill('#cmpA','Patrick Ewing'); await pg.fill('#cmpB','Tom Brady'); await pg.locator('#runCompare').tap(); await pg.wait_for_timeout(150)
    t=await pg.inner_text('#compareOut'); ok('compare Ewing -> Not verified, no Mahomes', 'Not verified' in t and 'Mahomes' not in t)
    await pg.fill('#cmpA','Tom Brady'); await pg.fill('#cmpB','Diana Taurasi'); await pg.locator('#runCompare').tap(); await pg.wait_for_timeout(200)
    ow=await pg.evaluate("(()=>{const o=document.getElementById('compareOut');let m=0;o.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(r.right>m)m=r.right});return Math.round(m)})()")
    ok(f'compare charts stay inside the phone (right edge {ow}px)', ow<=390)
    await pg.locator('#compareOut').scroll_into_view_if_needed(); await pg.screenshot(path=out+'/3-compare.png')
    # report unknown
    await pg.fill('#repInput','Patrick Ewing'); await pg.locator('#repGo').tap(); await pg.wait_for_timeout(150)
    t=await pg.inner_text('#reportsCard'); ok('report "Patrick Ewing" builds no Mahomes report', 'Mahomes' not in (await pg.inner_text('#pubReportBody') if await pg.locator('#pubReportOut:not(.hidden)').count() else ''))
    # pickers + women's
    await pg.select_option('#pkGender','W'); await pg.wait_for_timeout(100)
    names=await pg.evaluate("[...document.querySelectorAll('#athleteList .athlete strong')].map(x=>x.textContent)")
    ok("women's picker -> only women "+str(names), set(names)=={'Caitlin Clark','Diana Taurasi','Tanya Brooks','Elena Vasquez'})
    await pg.select_option('#pkGender','all'); await pg.select_option('#pkSport','Baseball'); await pg.wait_for_timeout(100)
    ok('sport picker filters', all(s=='Baseball' for s in await pg.evaluate("[...document.querySelectorAll('#athleteList .athlete .meta')].map(x=>x.textContent.split(' ')[0])")))
    await pg.select_option('#pkSport','all')
    # open a career, check numbers row and table fit
    await pg.locator('#athleteList .athlete').first.tap(); await pg.wait_for_timeout(500)
    ok('career view opens', 'hidden' not in (await pg.get_attribute('#careerCard','class')))
    ok('no sideways overflow after career ('+str(await W())+')', await W()<=390)
    await pg.screenshot(path=out+'/4-career.png')
    # menu
    await pg.evaluate("window.scrollTo(0,0)"); await pg.locator('#menuBtn').tap(); await pg.wait_for_timeout(300)
    ok('menu opens', await pg.evaluate("document.getElementById('sideNav').classList.contains('open')"))
    await pg.screenshot(path=out+'/5-menu.png')
    await pg.locator('#menuClose').tap(); await pg.wait_for_timeout(300)
    ok('X closes menu', not await pg.evaluate("document.getElementById('sideNav').classList.contains('open')"))
    await pg.locator('#menuBtn').tap(); await pg.wait_for_timeout(250); await pg.locator('#sideNav a[href="#reportsCard"]').tap(); await pg.wait_for_timeout(1600)
    ok('menu link lands on Reports, below the header', 55 < await pg.evaluate("document.getElementById('reportsCard').getBoundingClientRect().top") < 250)
    # sign in
    ok('prefill necole@', (await pg.input_value('#siEmail'))=='necole@demo.ramoworks.com')
    await pg.locator('#topSignIn').tap(); await pg.wait_for_timeout(400); await pg.locator('#siBtn').tap(); await pg.wait_for_timeout(500)
    ok('portal opens + account chip shows Necole', 'Necole' in await pg.inner_text('#acctChip'))
    chips=await pg.evaluate("[...document.querySelectorAll('#portalAsk .askchip')].map(b=>b.dataset.q)")
    fails=[]
    for q in chips:
      await pg.fill('#portalAskInput',q); await pg.locator('#portalAskBtn').tap(); await pg.wait_for_timeout(200)
      t=await pg.inner_text('#portalAskOut')
      if not t.strip() or 'not verified' in t.lower() or "isn't in" in t.lower(): fails.append((q,t[:60]))
    ok(f'all {len(chips)} portal chips still answer '+str(fails), not fails)
    await pg.fill('#portalAskInput','Compare Patrick Ewing and Tom Brady'); await pg.locator('#portalAskBtn').tap(); await pg.wait_for_timeout(200)
    t=await pg.inner_text('#portalAskOut'); ok('portal Ask "Patrick Ewing" says Not verified, no Mahomes career', 'Not verified' in t and 'Mahomes:' not in t)
    # 44px everywhere in portal + public
    small=await pg.evaluate("""[...document.querySelectorAll('button,select,a.btn-wa,a.btn-book,a.btn-home,.sidenav a')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0&&r.height<43.5&&!b.closest('.helpbody')&&b.id!=='aboutDataBtn'}).map(b=>(b.id||b.className||'')+':'+(b.textContent||'').trim().slice(0,18)+':'+Math.round(b.getBoundingClientRect().height))""")
    ok('buttons >=44px '+str(small[:6]), not small)
    ok('connect buttons 44px', await pg.evaluate("[...document.querySelectorAll('.conbtn')].every(b=>b.getBoundingClientRect().height>=44)"))
    await pg.locator('#portalCard').scroll_into_view_if_needed(); await pg.screenshot(path=out+'/6-portal.png')
    ok('footer lockup', 'No app. Just a link.' in await pg.inner_text('footer.lockup') and 'by Ramo Works' in await pg.inner_text('footer.lockup'))
    ok('no sideways overflow at end ('+str(await W())+')', await W()<=390)
    # injury + projection still render
    ok('injury + projection views render', await pg.evaluate("document.getElementById('ivOut').textContent.length>50 && document.getElementById('prOut').textContent.length>50"))
    ok('no page errors '+str(errs[:2]), not errs)
    await b.close()
asyncio.run(main())
p=sum(1 for _,c in res if c); print(f'{p} pass, {len(res)-p} fail')
for n,c in res: print('PASS' if c else 'FAIL', n)
