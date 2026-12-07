// DeckTraq upload & arrange — end-to-end proof.
// Static server for the repo + a local MQTT-over-WebSocket relay standing in for broker.emqx.io
// (the public relay and the CDN are blocked from this container; CDN files are served from npm copies).
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = "/home/user/ramo-works-site", T = __dirname, F = path.join(T, "files");
const OUT = process.argv[2] || path.join(T, "shots");
fs.mkdirSync(OUT, { recursive: true });

const aedes = require("aedes")();
const wss = require("websocket-stream");
const brokerHttp = http.createServer(); wss.createServer({ server: brokerHttp }, aedes.handle);
let maxPayload = 0; aedes.on("publish", p => { if (p.payload) maxPayload = Math.max(maxPayload, p.payload.length); });
const types = { ".html": "text/html", ".js": "text/javascript", ".jpg": "image/jpeg", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml" };
const web = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});

const results = []; let n = 0;
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail }); console.log((ok ? "PASS" : "FAIL") + "  " + name + (detail ? "  — " + detail : "")); }
async function shot(page, name) { n++; const f = path.join(OUT, String(n).padStart(2, "0") + "-" + name + ".png"); await page.screenshot({ path: f }); return f; }

async function ctx(browser, size) {
  const c = await browser.newContext({ viewport: size, deviceScaleFactor: 2, colorScheme: "dark" });
  await c.addInitScript(() => { window.DECKTRAQ_BROKER = "ws://127.0.0.1:8124"; });
  await c.route("https://cdn.jsdelivr.net/npm/**", async route => {
    const rel = route.request().url().replace("https://cdn.jsdelivr.net/npm/", "").replace(/^(@?[^@/]+)@[^/]+/, "$1");
    const f = path.join(T, "node_modules", rel);
    if (fs.existsSync(f)) route.fulfill({ path: f, contentType: "text/javascript" }); else route.abort();
  });
  return c;
}

(async () => {
  await new Promise(r => web.listen(8123, r)); await new Promise(r => brokerHttp.listen(8124, r));
  const browser = await chromium.launch();
  const URL = "http://127.0.0.1:8123/demo/decktraq/";
  const errors = [];
  const phoneCtx = await ctx(browser, { width: 390, height: 844 });
  const ph = await phoneCtx.newPage(); ph.on("pageerror", e => errors.push("presenter: " + e.message));
  await ph.goto(URL);

  // 1. Upload
  await ph.click("#btnMyDeck");
  await ph.waitForSelector("#myDeckView.on");
  await shot(ph, "my-slides-empty");
  await ph.setInputFiles("#mdFile", ["acme-deck.pdf", "acme-extra.pptx", "office-photo.png", "book-your-visit.jpg"].map(f => path.join(F, f)));
  await ph.waitForFunction(() => /^Added/.test(document.getElementById("mdStatus").textContent), null, { timeout: 30000 });
  const titles = await ph.$$eval(".mdtitle", e => e.map(x => x.textContent));
  check("Add slides: PDF(3) + PPTX(2) + 2 pictures = 7 slides in order", titles.length === 7, titles.join(" | "));
  check("PDF page titles read from the page text", titles[0] === "Welcome to Acme Dental" && titles[1] === "Our Pricing Plans");
  check("PowerPoint slide titles read", titles[3] === "Insurance We Accept" && titles[4] === "Emergency Visits");
  const tags = await ph.$$eval(".mdtag b", e => e.map(x => x.textContent));
  check("Tags auto-suggested from slide titles", tags[1] === "our, pricing".replace("our, ", "") + ", plans" || tags[1].includes("pricing"), tags.join(" | "));
  await ph.evaluate(() => window.scrollTo(0, 0));
  await shot(ph, "added-7-slides");
  await ph.evaluate(() => window.scrollTo(0, 420));
  await shot(ph, "arrange-grid");

  // 2. Drag to reorder: slide 7 ("book your visit") up into slide 3's spot (both on screen, as a person would)
  await ph.evaluate(() => { document.querySelector(".mdcard:nth-child(3)").scrollIntoView({ block: "start" }); window.scrollBy(0, -60); });
  await ph.waitForTimeout(200);
  const cards = await ph.$$(".mdcard .mdthumb");
  const last = await cards[6].boundingBox(), target = await cards[2].boundingBox();
  await ph.mouse.move(last.x + last.width / 2, last.y + last.height / 2); await ph.mouse.down();
  await ph.mouse.move(last.x + last.width / 2, last.y + last.height / 2 - 12, { steps: 6 });
  await ph.mouse.move(target.x + 20, target.y + target.height / 2, { steps: 25 }); await ph.waitForTimeout(250);
  await ph.mouse.up(); await ph.waitForTimeout(400);
  const t2 = await ph.$$eval(".mdtitle", e => e.map(x => x.textContent));
  check("Drag reorders slides (slide 7 'book your visit' -> slide 3)", t2[2] === "book your visit" && t2.length === 7, t2.join(" | "));
  await shot(ph, "after-drag");

  // 3. Delete + undo
  await ph.click(".mdcard:nth-child(2) .mddel");
  let c3 = await ph.$$eval(".mdcard", e => e.length);
  await shot(ph, "deleted-undo-toast");
  await ph.click("#mdUndo");
  const c4 = await ph.$$eval(".mdcard", e => e.length);
  check("Tap ✕ deletes, Undo brings it back", c3 === 6 && c4 === 7, `${c3} then ${c4}`);
  // delete the plain office photo for real (slide 7)
  await ph.click(".mdcard:nth-child(7) .mddel"); await ph.waitForTimeout(100);
  check("Delete keeps the rest in order", (await ph.$$eval(".mdcard", e => e.length)) === 6);

  // 4. Tag + handout on "Our Pricing Plans" (now slide 3)
  const idx = (await ph.$$eval(".mdtitle", e => e.map(x => x.textContent))).indexOf("Our Pricing Plans");
  await ph.click(`.mdcard:nth-child(${idx + 1}) .mdtag`);
  await ph.waitForSelector("#mdSheet.on");
  const sugg = await ph.$$eval("#shSug button", e => e.map(x => x.textContent));
  await ph.fill("#shTags", "pricing");
  await ph.click("#shSug button >> nth=0").catch(() => {});
  await ph.fill("#shTags", "pricing, cost");
  await ph.setInputFiles("#shDocFile", path.join(F, "price-sheet.pdf"));
  await ph.waitForSelector("#shDocDel", { timeout: 20000 });
  await shot(ph, "tag-and-handout-sheet");
  await ph.click("#shSave");
  const tagNow = await ph.$eval(`.mdcard:nth-child(${idx + 1}) .mdtag b`, e => e.textContent);
  const docNow = await ph.$eval(`.mdcard:nth-child(${idx + 1}) .mddoc`, e => e.textContent).catch(() => "");
  check("Spoken tag saved + handout attached", tagNow === "pricing, cost" && docNow.includes("price sheet"), `${tagNow} / ${docNow} / suggestions: ${sugg.join(",")}`);

  // 5. Persists across reload, and deck spaces are separate
  await ph.reload(); await ph.click("#btnMyDeck"); await ph.waitForFunction(() => document.querySelectorAll(".mdcard").length > 0);
  const t5 = await ph.$$eval(".mdtitle", e => e.map(x => x.textContent));
  check("Deck saved after reload (order kept)", t5.length === 6 && t5[2] === "book your visit", t5.join(" | "));
  await ph.click("#mdNewSpace"); await ph.fill("#mdNewName", "Riverside School"); await ph.click("#mdNewGo");
  await ph.waitForFunction(() => document.querySelectorAll(".mdcard").length === 0);
  await shot(ph, "second-deck-space-empty");
  await ph.selectOption("#mdSpace", "My deck"); await ph.waitForFunction(() => document.querySelectorAll(".mdcard").length === 6);
  check("Each deck space holds only its own slides", true, "Riverside School = 0, My deck = 6");

  // 6. Pair screen + audience, present my slides
  const scrCtx = await ctx(browser, { width: 1280, height: 720 });
  const scr = await scrCtx.newPage(); scr.on("pageerror", e => errors.push("screen: " + e.message));
  await scr.goto(URL); await scr.click("#btnDisplay");
  await scr.waitForFunction(() => /Screen ready/.test(document.getElementById("dStatus").textContent));
  const code = await scr.$eval("#roomCode", e => e.textContent);
  await ph.click("#mdPresent"); await ph.waitForSelector("#presentView.on");
  await ph.fill("#codeIn", code); await ph.click("#btnConnect");
  await ph.waitForFunction(() => /Connected/.test(document.getElementById("joinStatus").textContent));
  await scr.waitForFunction(() => document.querySelector(".stage").classList.contains("img") && document.getElementById("dImg").src.startsWith("data:image"), null, { timeout: 15000 });
  check("Room screen shows MY slide 1 as a picture after pairing", true, "code " + code);
  await shot(ph, "presenter-my-slides-connected");
  await shot(scr, "screen-my-slide-1");

  const audCtx = await ctx(browser, { width: 390, height: 844 });
  const au = await audCtx.newPage(); au.on("pageerror", e => errors.push("audience: " + e.message));
  await au.goto(URL); await au.click("#btnAudience"); await shot(au, "audience-join");
  await au.fill("#audCodeIn", code); await au.click("#btnAudJoin");
  await au.waitForFunction(() => document.getElementById("waitBox").classList.contains("hide") && document.getElementById("dImg").src.startsWith("data:image"), null, { timeout: 15000 });
  check("Audience phone joins with the room code and sees the same slide", true);

  const state = p => p.evaluate(() => ({ count: document.getElementById("dCount").textContent, img: document.getElementById("dImg").alt, doc: document.getElementById("docBox").classList.contains("on"), docImgs: document.querySelectorAll("#docPages img").length }));
  const say = async (txt) => { const m = await ph.evaluate(t => window.__decktraq.hear(t), txt); await ph.waitForTimeout(500); return m; };

  await say("next"); let s = await state(scr), a = await state(au);
  check('Voice "next" → slide 2 on screen + audience', s.count === "2 / 6" && a.count === "2 / 6", `${s.count} / ${a.count}`);
  await say("slide four"); s = await state(scr);
  check('Voice "slide four" → slide 4', s.count === "4 / 6", s.count);
  await say("let's talk about cost"); s = await state(scr);
  check('Talking about a tag word ("cost") pulls up Our Pricing Plans', s.img === "Our Pricing Plans", s.img);
  await say("show the handout"); await scr.waitForFunction(() => document.querySelectorAll("#docPages img").length === 2); await au.waitForFunction(() => document.querySelectorAll("#docPages img").length === 2);
  s = await state(scr); a = await state(au);
  check('"show the handout" opens it on the screen AND audience phones (2 pages)', s.doc && a.doc && s.docImgs === 2 && a.docImgs === 2);
  await shot(scr, "screen-handout-open"); await shot(au, "audience-handout-open"); await shot(ph, "presenter-handout-open");
  await say("close the handout"); s = await state(scr); a = await state(au);
  check('"close the handout" closes it everywhere', !s.doc && !a.doc);
  await say("highlight"); const hl = await scr.$eval("#dImg", e => e.classList.contains("hl"));
  check('"highlight" flashes the slide on screen', hl);
  await shot(scr, "screen-highlight");
  await ph.waitForTimeout(2900);
  await say("back"); s = await state(scr);
  check('Voice "back" → previous slide', s.img !== "Our Pricing Plans", s.count);
  await say("show emergency"); s = await state(scr);
  check('"show emergency" (auto tag from PowerPoint title) jumps there', s.img === "Emergency Visits", s.img);
  await shot(au, "audience-following");

  // buttons still work
  await ph.click("#btnNext"); await ph.waitForTimeout(400); s = await state(scr);
  const before = s.count; await ph.click("#btnPrev"); await ph.waitForTimeout(400); s = await state(scr);
  check("Next / Back buttons still drive the screen", before !== s.count, `${before} → ${s.count}`);
  await ph.click("#slideList button:has-text('Our Pricing Plans')"); await ph.waitForTimeout(400); s = await state(scr);
  await ph.click("#btnDoc"); await scr.waitForFunction(() => document.getElementById("docBox").classList.contains("on"));
  check("Tap 📎 Show handout button opens it on screen", true, s.img);
  await ph.click("#btnDoc"); await ph.waitForTimeout(400);
  check("Tap Close handout closes it", !(await state(scr)).doc);

  // 7. Regression: built-in demo deck
  await ph.click("#deckDemo"); await ph.waitForTimeout(500);
  const txt = await scr.evaluate(() => ({ title: document.getElementById("dTitle").textContent, img: document.querySelector(".stage").classList.contains("img") }));
  check("Switch back to the built-in demo deck → text slides return", txt.title === "Present with your voice" && !txt.img, txt.title);
  await say("show booking"); const tb = await scr.$eval("#dTitle", e => e.textContent);
  check('Demo deck regression: "show booking" → RaCaL slide', /RaCaL/.test(tb), tb);
  await shot(scr, "screen-demo-deck-regression");

  // 8. Parser checks (no false positives)
  const P = await ph.evaluate(() => [
    ["the back office handles all of the billing for our practice", window.__decktraq.match("the back office handles all of the billing for our practice")],
    ["next", window.__decktraq.match("next")],
    ["slide twelve", window.__decktraq.match("slide twelve")],
  ]);
  check("Long sentence containing 'back' does not jump back", !P[0][1] || P[0][1].cmd !== "prev", JSON.stringify(P[0][1]));
  check("Out-of-range 'slide twelve' on an 11-slide deck is ignored", !P[2][1] || P[2][1].cmd !== "jump", JSON.stringify(P[2][1]));

  check("No page errors on presenter, screen, or audience", errors.length === 0, errors.join(" ; "));
  check("Largest relay message under 300 KB", maxPayload < 300000, Math.round(maxPayload / 1024) + " KB");

  const pass = results.filter(r => r.ok).length;
  console.log(`\n${pass} pass, ${results.length - pass} fail`);
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 1));
  await browser.close(); web.close(); brokerHttp.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
