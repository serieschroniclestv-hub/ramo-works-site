import sys, json, os
from playwright.sync_api import sync_playwright

BASE = sys.argv[1]
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)
results = []
def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme="dark")
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(BASE + "/demo/nicole/", wait_until="networkidle")
    SHOT = lambda: pg.add_style_tag(content=".topbar{position:static!important}")
    check("no script errors on load", not errors, "; ".join(errors))
    sw = pg.evaluate("document.documentElement.scrollWidth")
    check("no sideways scroll at 390px", sw <= 390, f"scrollWidth={sw}")

    # Default athlete (Curry) loads into injury view
    SHOT()
    pg.locator("#injuryCard").scroll_into_view_if_needed()
    txt = pg.inner_text("#ivOut")
    check("Curry shows in injury view on load", "Stephen Curry" in txt)
    # Curry: 2011-12 26/66 (40 missed), 2019-20 5/65 (60 missed) flagged
    check("Curry 2011–12 listed 26 of 66, 40 missed", "2011–12\t26 of 66\t40" in txt, "")
    check("Curry 2019–20 listed 5 of 65, 60 missed", "2019–20\t5 of 65\t60" in txt)
    check("Curry 2017–18 (51 of 82) shown as cause not recorded", "2017–18\t51 of 82\t31\tCause not recorded" in txt)
    check("Curry 2025–26 (43 of 82) shown as cause not recorded", "2025–26\t43 of 82\t39\tCause not recorded" in txt)
    check("Curry recovery line for 2019–20 -> 2020–21", "came back in 2020–21 playing 63 of 72 games" in txt)
    check("guardrail text present", "A missed game is not proof of an injury" in txt)
    # timeline bars fit the card (no overflow)
    ov = pg.evaluate("(()=>{const c=document.querySelector('.ivchart');return c.scrollWidth<=c.clientWidth+1})()")
    check("availability timeline fits phone width (all seasons visible)", ov)
    nb = pg.locator(".ivchart .ivbar").count()
    check("Curry timeline has 20 season bars", nb == 20, f"bars={nb}")
    pg.locator("#injuryCard").screenshot(path=f"{OUT}/01-injury-curry.png")

    # Long career: Brady fits without scroll
    pg.select_option("#ivPick", "brady")
    ov = pg.evaluate("(()=>{const c=document.querySelector('.ivchart');return c.scrollWidth<=c.clientWidth+1})()")
    txt = pg.inner_text("#ivOut")
    check("Brady 25 seasons fit with no hidden seasons", ov and pg.locator('.ivchart .ivbar').count() == 25)
    check("Brady 2000 backup year is NOT called an injury", "2000\t1 of 16\t15\tCause not recorded" in txt)
    check("Brady 2008 flagged injury", "2008\t1 of 16\t15\tINJURY" in txt)
    pg.locator("#injuryCard").screenshot(path=f"{OUT}/02-injury-brady.png")

    # Sample athlete labeled
    pg.select_option("#ivPick", "calloway")
    txt = pg.inner_text("#ivOut")
    check("Sample athlete labeled SAMPLE + INJURY · SAMPLE", "SAMPLE" in txt and "INJURY · SAMPLE" in txt and "invented SAMPLE career" in txt)
    pg.locator("#injuryCard").screenshot(path=f"{OUT}/03-injury-sample.png")

    # Opening a career syncs the injury view
    pg.fill("#search", "taurasi")
    pg.locator("#athleteList .athlete").first.tap()
    pg.wait_for_timeout(400)
    check("Opening Taurasi career syncs injury view", "Diana Taurasi" in pg.inner_text("#ivOut") and pg.input_value("#ivPick") == "taurasi")

    # Picker is thumb-sized
    h = pg.evaluate("document.getElementById('ivPick').getBoundingClientRect().height")
    check("athlete picker at least 44px tall", h >= 44, f"{h}px")

    # Portal ask
    pg.locator("#topSignIn").tap(); pg.wait_for_timeout(300)
    pg.locator("#siBtn").tap(); pg.wait_for_timeout(400)
    pg.locator(".askchip", has_text="Curry's injury history").tap()
    pg.wait_for_timeout(500)
    out = pg.inner_text("#portalAskOut")
    check("Portal chip 'Curry's injury history' answers", "Stephen Curry — injury intelligence" in out and "2 seasons marked injury-shortened" in out, out[:200])
    check("Portal opened injury view on Curry", pg.input_value("#ivPick") == "curry")
    pg.locator("#portalAsk").screenshot(path=f"{OUT}/04-portal-injury-ask.png")
    check("no script errors after all taps", not errors, "; ".join(errors))
    b.close()

passed = sum(1 for r in results if r[1])
with open(f"{OUT}/results.txt", "w") as f:
    for n, ok, d in results:
        f.write(f"{'PASS' if ok else 'FAIL'}  {n}  {d}\n")
    f.write(f"\n{passed} pass, {len(results)-passed} fail\n")
print(open(f"{OUT}/results.txt").read())
