import sys, os
from playwright.sync_api import sync_playwright

BASE, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
results = []
def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))

def fits(pg):
    return pg.evaluate("(()=>{const c=document.querySelector('#prOut .ivchart');return !c||c.scrollWidth<=c.clientWidth+1})()")

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme="dark")
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(BASE + "/demo/nicole/", wait_until="networkidle")
    pg.add_style_tag(content=".topbar{position:static!important}")
    check("no script errors on load", not errors, "; ".join(errors))
    check("no sideways scroll at 390px", pg.evaluate("document.documentElement.scrollWidth") <= 390)

    pg.locator("#projCard").scroll_into_view_if_needed()
    t = pg.inner_text("#prOut")
    check("Curry projection loads by default with PROJECTION label", "Stephen Curry" in t and "PROJECTION" in t)
    check("Curry base 25.8 through 2025–26", "PPG 25.8" in t and "through 2025–26" in t)
    check("Curry next season median 23.7, range 20.3–24.2, 3 comps", "23.7" in t and "range 20.3–24.2 · 3 comps" in t, t[:400])
    check("Curry comps are same-sport (LeBron, Taurasi, Kareem)", all(n in t for n in ["LeBron James", "Diana Taurasi", "Kareem Abdul-Jabbar"]) and "Same sport: Basketball" in t)
    check("Curry seasons left: only 2 finished hoops careers reached 17, so 5 cross-sport finished careers, median 3, range 2–6, labeled", "More pro seasons, median of 5 finished careers · range 2–6 · cross-sport" in t)
    check("confidence shown as Limited (3 comps)", "Confidence: Limited" in t)
    check("scenario guardrail present", "Read this as a scenario, not a forecast" in t)
    check("projection chart fits the phone", fits(pg))
    check("chart shows 6 actual + 3 projected bars", pg.locator("#prOut .prbar").count() == 9 and pg.locator("#prOut .prbar.proj").count() == 3)
    pg.locator("#projCard").screenshot(path=f"{OUT}/01-projection-curry.png")

    pg.select_option("#prPick", "mahomes")
    t = pg.inner_text("#prOut")
    check("Mahomes falls back to cross-sport comps and says so", "uses every real sport" in t and "8 comps" in t)
    check("Mahomes next season median 3,715 yards", "3,715" in t, t[:300])
    pg.locator("#projCard").screenshot(path=f"{OUT}/02-projection-mahomes-cross-sport.png")

    pg.select_option("#prPick", "messi")
    t = pg.inner_text("#prOut")
    check("Messi: no comps past 23 seasons, says so (no made-up number)", "No real athlete in StatTraq has played past 23 pro seasons" in t)
    pg.locator("#projCard").screenshot(path=f"{OUT}/03-projection-messi-no-comps.png")

    pg.select_option("#prPick", "brady")
    t = pg.inner_text("#prOut")
    check("Retired Brady: career complete, used as a comp", "Career complete" in t)

    pg.select_option("#prPick", "donovan")
    check("College-only sample: no pro seasons message", "No pro seasons" in pg.inner_text("#prOut"))

    pg.select_option("#prPick", "calloway")
    t = pg.inner_text("#prOut")
    check("Sample athlete projection labeled SAMPLE", "SAMPLE" in t and "invented SAMPLE career" in t)

    # Open career syncs projection
    pg.fill("#search", "caitlin")
    pg.locator("#athleteList .athlete").first.tap(); pg.wait_for_timeout(400)
    check("Opening Clark's career syncs projections", pg.input_value("#prPick") == "clark")
    t = pg.inner_text("#prOut")
    check("Clark next season median 20.9 from 4 basketball comps", "20.9" in t and "4 comps" in t, t[:300])

    h = pg.evaluate("document.getElementById('prPick').getBoundingClientRect().height")
    check("picker at least 44px tall", h >= 44, f"{h}px")

    pg.locator("#topSignIn").tap(); pg.wait_for_timeout(300)
    pg.locator("#siBtn").tap(); pg.wait_for_timeout(400)
    pg.locator(".askchip", has_text="Project Clark").tap(); pg.wait_for_timeout(500)
    out = pg.inner_text("#portalAskOut")
    check("Portal chip answers Clark projection", "Caitlin Clark — career projection" in out and "PROJECTION, not a prediction" in out, out[:250])
    pg.fill("#portalAskInput", "Forecast LeBron next season"); pg.locator("#portalAskBtn").tap(); pg.wait_for_timeout(400)
    out = pg.inner_text("#portalAskOut")
    check("Portal typed 'Forecast LeBron' answers with low confidence across sports", "LeBron James — career projection" in out and "across sports" in out and "confidence low" in out, out[:250])
    pg.locator("#portalAsk").screenshot(path=f"{OUT}/04-portal-projection-ask.png")
    check("no script errors after all taps", not errors, "; ".join(errors))
    b.close()

passed = sum(1 for r in results if r[1])
with open(f"{OUT}/results.txt", "w") as f:
    for n, ok, d in results:
        f.write(f"{'PASS' if ok else 'FAIL'}  {n}  {d}\n")
    f.write(f"\n{passed} pass, {len(results)-passed} fail\n")
print(open(f"{OUT}/results.txt").read())
