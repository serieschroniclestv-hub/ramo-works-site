import asyncio,json,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await c.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8765/demo/garrett/',wait_until='networkidle'); await pg.wait_for_timeout(800)
    R={}; ok=lambda k,v: R.__setitem__(k,v)
    await pg.screenshot(path=OUT+'/01-entry-logo.png')
    await pg.evaluate("showView('home')"); await pg.wait_for_timeout(400)
    await pg.screenshot(path=OUT+'/02-home.png')
    get=lambda sel: pg.evaluate("(document.querySelector('%s')||{}).textContent"%sel)
    ok('statTickets',await get('#statTickets')); ok('railTicketCount',await get('#railTicketCount')); ok('tabTicketCount',await get('#tabTicketCount'))
    ok('statOcc',await get('#statOcc')); ok('statOccDelta',await get('#statOccDelta')); ok('beTicketsDelta',await get('#beTicketsDelta'))
    ok('statLate',await get('#statLate')); ok('statLateAmt',await get('#statLateAmt')); ok('hero',await get('#heroCollected'))
    ok('briefing',await get('#briefingText'))
    ok('brandSvg',await pg.evaluate("document.querySelectorAll('.brand-mark svg').length"))
    ok('brandG',await pg.evaluate("[].some.call(document.querySelectorAll('.brand-mark'),function(e){return e.textContent.trim()==='G'})"))
    for sel,name in [('#statLate','late'),('#statTickets','tickets'),('#statOcc','occ')]:
      await pg.evaluate("showView('home')"); await pg.wait_for_timeout(200)
      el=await pg.query_selector(sel); card=await el.evaluate_handle("e=>e.closest('.card.stat')")
      await card.as_element().scroll_into_view_if_needed(); await card.as_element().tap(); await pg.wait_for_timeout(500)
      vis=await pg.evaluate("(function(){var v=document.querySelector('.view.on');var sh=[].filter.call(document.querySelectorAll('.sheet,.drawer,[role=dialog]'),function(e){var r=e.getBoundingClientRect();return r.height>50&&getComputedStyle(e).visibility!='hidden'&&getComputedStyle(e).display!='none'&&e.classList.contains('open')});return (v&&v.id)+' | sheets:'+sh.length+' | '+(sh[0]?sh[0].innerText.slice(0,160).replace(/\\n/g,' / '):'')})()")
      ok('tap_'+name,vis); await pg.screenshot(path=OUT+'/03-tap-%s.png'%name)
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(250)
    # data change: Priya pays, one ticket finished, a unit empties
    await pg.goto('http://localhost:8765/demo/garrett/',wait_until='networkidle'); await pg.wait_for_timeout(500)
    R['after_change']=await pg.evaluate("""(function(){tenants.forEach(function(t){if(t.id=='priya')t.status='paid'});tickets[1].status='Done';tenants=tenants.filter(function(t){return t.id!='ben'});renderStats();
      return {statOcc:document.querySelector('#statOcc').textContent,occDelta:document.querySelector('#statOccDelta').textContent,badge:document.querySelector('#railTicketCount').textContent,tiles:document.querySelector('#statTickets').textContent,briefing:document.querySelector('#briefingText').textContent}})()""")
    R['errors']=errs
    print(json.dumps(R,indent=1,ensure_ascii=False)); json.dump(R,open(OUT+'/results.json','w'),indent=1,ensure_ascii=False)
    await b.close()
asyncio.run(main())
