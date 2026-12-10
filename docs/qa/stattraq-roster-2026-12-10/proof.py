import sys, json, os
from playwright.sync_api import sync_playwright
URL, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
res = []
def ok(n, c, d=""):
    res.append((n, bool(c), d)); print(("PASS " if c else "FAIL ") + n + (" :: " + str(d) if d else ""))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme="dark")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(900)
    sy = pg.evaluate("scrollY"); ok("page opens at the top (strip and search in view)", sy == 0, sy)
    pg.screenshot(path=OUT + "/01-top-of-page.png")
    # Omar's five flagged items
    txt = pg.evaluate("document.body.innerText")
    ok("1. no 'Customer Demo' label bar", "Customer Demo" not in txt)
    ok("1. no 'Nicole' misspelling in visible text", "Nicole" not in txt)
    all_text = pg.evaluate("""(()=>{document.querySelectorAll('.hidden').forEach(e=>e.dataset.wasHidden=1);document.querySelectorAll('.hidden').forEach(e=>e.classList.remove('hidden'));
      const t=document.body.innerText+' '+[...document.querySelectorAll('input,textarea')].map(i=>i.placeholder).join(' ')+' '+[...document.querySelectorAll('option')].map(o=>o.textContent).join(' ');
      document.querySelectorAll('[data-was-hidden]').forEach(e=>{e.classList.add('hidden');delete e.dataset.wasHidden});return t})()""")
    ok("2. zero SAMPLE hits anywhere (copy, badges, placeholders, options, hidden panels)", "sample" not in all_text.lower(), [w for w in all_text.split() if "sample" in w.lower()][:5])
    st = pg.evaluate("(()=>{const s=document.getElementById('strip').getBoundingClientRect();const a=document.querySelector('.appbar').getBoundingClientRect();const w=document.querySelector('.wrap').getBoundingClientRect();return [s.top,a.bottom,w.top,s.bottom]})()")
    ok("3. Ray Support / Mo Sales strip at the top, above the content", st[0] <= st[1] + 2 and st[3] <= st[2] + 2, st)
    ok("3. no generic faces, no RaSupport", "RaSupport" not in pg.content() and pg.locator("#strip img").count() == 0)
    ok("4. filters are pickers, no button rows", pg.locator("#pkLevel").count() and pg.locator("#pkSport").count() and pg.locator("#levelPills,#sportPills").count() == 0)
    # labels + sources
    rows = pg.locator("#athleteList .athlete").count()
    lab = pg.locator("#athleteList .athlete .acc").count()
    src = pg.locator("#athleteList .athlete .srcline").count()
    ok("every athlete row carries an accuracy label and a source line", rows >= 10 and rows == lab == src, (rows, lab, src))
    ok("roster count line shows real athletes by label", "real athletes" in pg.inner_text("#rosterCount"), pg.inner_text("#rosterCount"))
    sports = pg.evaluate("[...document.querySelectorAll('#pkSport option')].map(o=>o.textContent)")
    ok("sport picker built from the roster", sports[0] == "All sports" and len(sports) >= 5, sports)
    pg.locator("#athleteList .athlete").first.tap(); pg.wait_for_timeout(300)
    ok("career view shows label and source under the name", pg.locator("#cName .acc").count() == 1 and "Source:" in pg.inner_text("#cMeta"), pg.inner_text("#cMeta")[:90])
    pg.evaluate("document.getElementById('careerCard').scrollIntoView()")
    pg.screenshot(path=OUT + "/02-career-label-source.png")
    w = pg.evaluate("document.documentElement.scrollWidth")
    ok("no sideways drift at 390", w <= 390, w)
    # roster drop-in validation (in memory only, nothing written)
    r = pg.evaluate("""(()=>{const n=ATHLETES.length;
      const good={id:'__t1',name:'Loader Test',sport:'Tennis',source:'Test source',tier:'sourced',cols:['W','L','Titles'],seasons:[['ATP','2020',30,40,20,10,1]]};
      const nodenom={id:'__t4',name:'No Denominator',sport:'Tennis',source:'x',tier:'sourced',cols:['W','L','T'],seasons:[['ATP','2020',30,null,20,10,1]]};
      const nosrc={id:'__t2',name:'No Source',sport:'Tennis',tier:'sourced',cols:['W','L','T'],seasons:[['ATP','2020',1,null,1,0,0]]};
      const notier={id:'__t3',name:'No Label',sport:'Tennis',source:'x',cols:['W','L','T'],seasons:[['ATP','2020',1,null,1,0,0]]};
      const dup={id:'curry',name:'Dup',sport:'Basketball',source:'x',tier:'sourced',cols:['a','b','c'],seasons:[['NBA','2020',1,null,1,1,1]]};
      const out=addRoster([good,nosrc,notier,dup,nodenom]);const ok1=ATHLETES.length===n+1;buildSportPicker();
      const hasTennis=[...document.querySelectorAll('#pkSport option')].some(o=>o.textContent==='Tennis');
      ATHLETES.splice(ATHLETES.findIndex(a=>a.id==='__t1'),1);buildSportPicker();return [out.added,out.skipped,ok1,hasTennis,ATHLETES.length===n]})()""")
    ok("roster drop-in adds a labeled, sourced record and skips unlabeled, unsourced, duplicate and no-season-length ones", r == [1, 4, True, True, True], r)
    ok("roster.json absent today: page still loads the 10 real athletes", pg.evaluate("ROSTER_STATUS.loaded") is False and rows == 10)
    ok("no page errors", not errs, errs[:3])
    b.close()
n = sum(1 for x in res if x[1]); print(f"\nRESULT {n} of {len(res)} pass")
json.dump([{"check":a,"pass":c,"detail":str(d)} for a,c,d in res], open(OUT + "/results.json", "w"), indent=1)
