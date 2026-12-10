# LinkTraq phase one proof: 390x844, dark, touch taps. Run from repo root with a static server on :8765.
import sys, os
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8765"
OUT = os.path.dirname(os.path.abspath(__file__))
P = F = 0
def check(name, ok, info=""):
    global P, F
    if ok: P += 1
    else: F += 1
    print(("PASS " if ok else "FAIL ") + name + (("  " + str(info)) if info else ""))
with sync_playwright() as pw:
    b = pw.chromium.launch(**({"executable_path": os.environ["CHROME"], "args": ["--no-sandbox"]} if os.environ.get("CHROME") else {}))
    ctx = b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme="dark")
    errs = []
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    U = BASE + "/demo/linktraq/"

    # 1 visitor default: booking, auto opens after ~3s
    pg.goto(U); pg.wait_for_timeout(400)
    check("Ramo Works logo image loads", pg.evaluate("(function(i){return !!i && i.complete && i.naturalWidth>0})(document.querySelector('.rw-logo img'))"))
    check("LinkTraq mark shows", pg.locator(".lt-mark svg").count() == 1 and "LinkTraq" in pg.locator(".lt-mark").inner_text())
    check("no demo label bar", "Customer Demo" not in pg.locator("body").inner_text())
    check("preview card tag", pg.evaluate("(document.querySelector('meta[property=\"og:image\"]')||{}).content") == "https://ramoworks.com/demo/linktraq/og.jpg")
    check("default label", pg.locator("#vLabel").inner_text() == "Omar Ahmed")
    check("default destination is booking", pg.locator("#vTitle").inner_text() == "Book a call")
    check("dark background", pg.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(13, 12, 11)")
    check("countdown visible", "Opening in" in pg.locator("#vCount").inner_text())
    pg.screenshot(path=f"{OUT}/01-visitor-booking.png")
    pg.wait_for_url("**/demo/racal-ramoworks/**", timeout=6000)
    check("auto open lands on RaCaL booking", "/demo/racal-ramoworks/" in pg.url and "ref=linktraq" in pg.url, pg.url)

    # 2 owner gate: wrong code, right code
    pg.goto(U + "#owner"); pg.wait_for_timeout(300)
    check("owner gate shows", pg.locator("#gate").is_visible())
    pg.locator("#code").tap(); pg.keyboard.type("1111"); pg.locator("#gateGo").tap()
    check("wrong code refused", "didn't match" in pg.locator("#codeErr").inner_text())
    pg.locator("#code").fill(""); pg.locator("#code").type("2026"); pg.locator("#gateGo").tap(); pg.wait_for_timeout(200)
    check("right code unlocks panel", pg.locator("#owner").is_visible())
    tot1 = int(pg.locator("#tot").inner_text())
    check("first visit counted (booking=1)", pg.locator("#stats .stat").nth(0).locator("b").inner_text() == "1", tot1)

    # 3 label edit
    pg.locator("#labelIn").fill("Omar · Ramo Works")
    pg.locator("#saveLabel").tap(); pg.wait_for_timeout(200)
    check("label saved", pg.evaluate("JSON.parse(localStorage.getItem('lt_omar_label'))") == "Omar · Ramo Works")

    # 4 switch to DeckTraq
    pg.locator('.opt[data-dest="deck"]').tap(); pg.wait_for_timeout(300)
    check("switch marks DeckTraq on", pg.locator('.opt[data-dest="deck"]').get_attribute("aria-checked") == "true")
    check("only one option on", pg.locator('.opt[aria-checked="true"]').count() == 1)
    check("toast confirms", "DeckTraq" in pg.locator("#toast").inner_text())
    pg.screenshot(path=f"{OUT}/02-owner-switch-decktraq.png", full_page=True)

    # tap targets
    small = pg.evaluate("""[...document.querySelectorAll('#owner button, #owner input')].filter(e=>e.offsetParent).map(e=>[e.id||e.className,Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<44)""")
    check("owner taps all >= 44px", not small, small)

    # 5 new visitor (new tab session) gets DeckTraq with new label
    v2 = ctx.new_page(); v2.on("pageerror", lambda e: errs.append(str(e)))
    v2.goto(U); v2.wait_for_timeout(300)
    check("visitor sees new label", v2.locator("#vLabel").inner_text() == "Omar · Ramo Works")
    check("initials skip symbols (OR)", v2.locator("#initials").inner_text() == "OR", v2.locator("#initials").inner_text())
    check("visitor sees DeckTraq", v2.locator("#vTitle").inner_text() == "DeckTraq")
    v2.screenshot(path=f"{OUT}/03-visitor-decktraq.png")
    v2.locator("#vGo").tap()
    v2.wait_for_url("**/demo/decktraq/**", timeout=5000)
    check("tap Open lands on DeckTraq", "/demo/decktraq/" in v2.url, v2.url)
    v2.close()

    # 6 switch to games, visitor taps Stay, then Open
    pg.reload(); pg.wait_for_timeout(300)
    pg.locator('.opt[data-dest="games"]').tap(); pg.wait_for_timeout(200)
    swlog = pg.evaluate("window.RWA ? RWA.log.map(e=>e.event+':'+e.label) : null")
    v3 = ctx.new_page(); v3.on("pageerror", lambda e: errs.append(str(e)))
    v3.goto(U); v3.wait_for_timeout(300)
    check("visitor sees Games", v3.locator("#vTitle").inner_text() == "Play games")
    v3.locator("#vStay").tap(); v3.wait_for_timeout(3600)
    check("Stay cancels auto open", v3.url.rstrip("/").endswith("/demo/linktraq"), v3.url)
    v3.screenshot(path=f"{OUT}/04-visitor-games-stay.png")
    v3.locator("#vGo").tap(); v3.wait_for_url("**/gametraq/**", timeout=5000)
    check("tap Open lands on GameTraq", "/gametraq/" in v3.url, v3.url)
    v3.close()

    # 7 reload does not double count
    v4 = ctx.new_page(); v4.goto(U + "?stay=1"); v4.wait_for_timeout(200); v4.reload(); v4.wait_for_timeout(200)
    check("preview (stay=1) does not auto open", "/demo/linktraq/" in v4.url)
    v4.close()

    # 8 counter by destination
    pg.reload(); pg.wait_for_timeout(300)
    vals = [pg.locator("#stats .stat").nth(i).locator("b").inner_text() for i in range(3)]
    tot = pg.locator("#tot").inner_text()
    check("opens counted per destination", vals == ["1","1","2"], vals)
    check("total = sum", tot == "4", tot)
    check("today count shows", pg.locator("#today").inner_text() == "4 today", pg.locator("#today").inner_text())
    pg.screenshot(path=f"{OUT}/05-owner-opens-counter.png", full_page=True)

    # 9 analytics events recorded
    log = swlog
    check("tracker loaded with product linktraq", pg.evaluate("window.RWA && RWA.log.length>=0 && document.querySelector('script[data-product=linktraq]')!==null"))
    check("switch events tracked", log is not None and any(x.startswith("linktraq_switch:games") for x in log), log)

    # 10 lock
    pg.locator("#lock").tap(); pg.wait_for_timeout(300)
    check("lock returns to visitor view", pg.locator("#visitor").is_visible() and not pg.locator("#owner").is_visible())
    pg.goto(U + "#owner"); pg.wait_for_timeout(200)
    check("locked again needs code", pg.locator("#gate").is_visible())

    # no horizontal overflow
    check("no sideways scroll", pg.evaluate("document.documentElement.scrollWidth<=390"))
    check("no page errors", not errs, errs)
    b.close()
print(f"\n{P} pass, {F} fail")
sys.exit(1 if F else 0)
