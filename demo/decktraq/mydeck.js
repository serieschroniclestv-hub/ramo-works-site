/* DeckTraq — "My slides": upload, arrange, tag, attach handouts.
   Demo build: each deck space is saved in this browser (IndexedDB).
   Every file is turned into slide pictures so the screen and audience
   phones only ever have to show an image. */
(function(){
const CDN = window.DECKTRAQ_CDN || "https://cdn.jsdelivr.net/npm/";
const LIBS = {
  pdf: CDN + "pdfjs-dist@3.11.174/build/pdf.min.js",
  pdfWorker: CDN + "pdfjs-dist@3.11.174/build/pdf.worker.min.js",
  zip: CDN + "jszip@3.10.1/dist/jszip.min.js",
  sortable: CDN + "sortablejs@1.15.6/Sortable.min.js"
};
const MAX_B64 = 280000;          // keep each slide picture small enough for the relay
const SLIDE_W = 1600, SLIDE_H = 900;
const MAX_DOC_PAGES = 12;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---------- script loader ---------- */
const loaded = {};
function need(url){
  if(!loaded[url]) loaded[url] = new Promise((res, rej)=>{
    const s = document.createElement("script"); s.src = url; s.onload = res;
    s.onerror = ()=>{ delete loaded[url]; rej(new Error("Could not load a helper — check the internet and try again.")); };
    document.head.appendChild(s);
  });
  return loaded[url];
}

/* ---------- storage (IndexedDB, one record per deck space) ---------- */
let dbp = null;
function db(){
  if(!dbp) dbp = new Promise((res, rej)=>{
    const r = indexedDB.open("decktraq", 1);
    r.onupgradeneeded = ()=> r.result.createObjectStore("spaces", {keyPath:"name"});
    r.onsuccess = ()=> res(r.result); r.onerror = ()=> rej(r.error);
  });
  return dbp;
}
async function tx(mode, fn){
  const d = await db();
  return new Promise((res, rej)=>{
    const t = d.transaction("spaces", mode); const st = t.objectStore("spaces");
    const out = fn(st); t.oncomplete = ()=> res(out instanceof IDBRequest ? out.result : out);
    t.onerror = ()=> rej(t.error);
  });
}
const getSpace = name => tx("readonly", st => st.get(name));
const putSpace = sp => { sp.updated = Date.now(); return tx("readwrite", st => { st.put(sp); }); };
const listSpaces = () => tx("readonly", st => st.getAllKeys());
const currentName = () => localStorage.getItem("decktraq.space") || "My deck";

let space = null;   // {name, slides:[{id,title,tags,img,docs:[{name,tag,pages}]}]}
async function loadSpace(name){
  name = name || currentName();
  space = (await getSpace(name)) || {name, slides:[]};
  localStorage.setItem("decktraq.space", name);
  return space;
}
const save = () => putSpace(space);

/* ---------- tag suggestions ---------- */
const STOP = new Set("a an the and or but of to in on for with at by from as is are was were be been it its this that these those our your my we you they i he she them his her their what how why who when where which all any can will just not no yes do does did so than then there here into about over under up out more most very also new page slide slides untitled image img photo copy final draft".split(" "));
function suggestTags(title){
  const words = String(title||"").toLowerCase().replace(/[^a-z0-9 ]/g," ").split(/\s+/).filter(w => w.length>=3 && !STOP.has(w) && !/^\d+$/.test(w));
  const out = [];
  words.forEach(w => { if(!out.includes(w)) out.push(w); });
  return out.slice(0, 4);
}

/* ---------- picture helpers ---------- */
function canvasToData(c){
  let q = 0.82, url = c.toDataURL("image/jpeg", q);
  while(url.length > MAX_B64 && q > 0.45){ q -= 0.1; url = c.toDataURL("image/jpeg", q); }
  while(url.length > MAX_B64 && c.width > 640){
    const s = document.createElement("canvas"); s.width = Math.round(c.width*0.75); s.height = Math.round(c.height*0.75);
    s.getContext("2d").drawImage(c, 0, 0, s.width, s.height); c = s; url = c.toDataURL("image/jpeg", 0.6);
  }
  return url;
}
function loadImg(src){
  return new Promise((res, rej)=>{ const im = new Image(); im.onload = ()=> res(im); im.onerror = ()=> rej(new Error("bad image")); im.src = src; });
}
function fitCanvas(w, h, maxW, maxH){
  const k = Math.min(1, maxW/w, maxH/h);
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w*k)); c.height = Math.max(1, Math.round(h*k));
  return c;
}
async function imageFileToData(file){
  const url = URL.createObjectURL(file);
  try{
    const im = await loadImg(url);
    const c = fitCanvas(im.naturalWidth, im.naturalHeight, SLIDE_W, 1200);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0,0,c.width,c.height);
    g.drawImage(im, 0, 0, c.width, c.height);
    return canvasToData(c);
  } finally { URL.revokeObjectURL(url); }
}
const cleanName = n => n.replace(/\.[^.]+$/, "").replace(/[_\-]+/g, " ").replace(/\s+/g, " ").trim();

/* ---------- PDF → one slide per page ---------- */
async function pdfPages(file, maxPages, onPage){
  await need(LIBS.pdf);
  const pdfjs = window.pdfjsLib; pdfjs.GlobalWorkerOptions.workerSrc = LIBS.pdfWorker;
  const doc = await pdfjs.getDocument({data: await file.arrayBuffer()}).promise;
  const n = Math.min(doc.numPages, maxPages || 200);
  const out = [];
  for(let p=1; p<=n; p++){
    const page = await doc.getPage(p);
    const v1 = page.getViewport({scale:1});
    const scale = Math.min(SLIDE_W / v1.width, 1200 / v1.height);
    const vp = page.getViewport({scale});
    const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0,0,c.width,c.height);
    await page.render({canvasContext:g, viewport:vp}).promise;
    let title = "";
    try{
      const tc = await page.getTextContent();
      const items = tc.items.filter(it => it.str && it.str.trim());
      if(items.length){
        const size = it => Math.abs(it.transform[3]) || Math.abs(it.transform[0]);
        const big = Math.max(...items.map(size));
        title = items.filter(it => size(it) >= big*0.9).map(it => it.str.trim()).join(" ").replace(/\s+/g," ").slice(0, 90);
      }
    }catch(e){}
    out.push({img: canvasToData(c), title});
    onPage && onPage(p, n);
  }
  return {pages: out, total: doc.numPages};
}

/* ---------- PowerPoint → one slide per slide (words + main picture) ---------- */
function relMap(xmlText, baseDir){
  const map = {};
  const d = new DOMParser().parseFromString(xmlText, "application/xml");
  Array.from(d.getElementsByTagName("Relationship")).forEach(r => {
    let t = r.getAttribute("Target") || "";
    if(r.getAttribute("TargetMode") === "External") return;
    const parts = (t.startsWith("/") ? t.slice(1) : baseDir + t).split("/");
    const st = []; parts.forEach(p => { if(p === "..") st.pop(); else if(p && p !== ".") st.push(p); });
    map[r.getAttribute("Id")] = st.join("/");
  });
  return map;
}
const byLocal = (el, name) => Array.from(el.getElementsByTagName("*")).filter(e => e.localName === name);
function wrap(g, text, maxW){
  const words = text.split(/\s+/), lines = []; let line = "";
  words.forEach(w => { const t = line ? line + " " + w : w; if(g.measureText(t).width > maxW && line){ lines.push(line); line = w; } else line = t; });
  if(line) lines.push(line); return lines;
}
async function drawTextSlide(title, bullets, picUrl){
  const c = document.createElement("canvas"); c.width = SLIDE_W; c.height = SLIDE_H;
  const g = c.getContext("2d");
  g.fillStyle = "#0b1f3a"; g.fillRect(0,0,SLIDE_W,SLIDE_H);
  g.fillStyle = "#ff7a1a"; g.fillRect(90, 90, 120, 10);
  let textW = SLIDE_W - 180;
  if(picUrl){
    try{
      const im = await loadImg(picUrl);
      const bw = 620, bh = 680, k = Math.min(bw/im.naturalWidth, bh/im.naturalHeight);
      const w = im.naturalWidth*k, h = im.naturalHeight*k;
      g.drawImage(im, SLIDE_W - 90 - bw + (bw-w)/2, (SLIDE_H-h)/2, w, h);
      textW = SLIDE_W - 180 - bw - 50;
    }catch(e){}
  }
  g.fillStyle = "#f4f6fb"; g.font = "800 76px -apple-system, Segoe UI, Roboto, Arial, sans-serif"; g.textBaseline = "top";
  let y = 140;
  wrap(g, title || "Untitled slide", textW).slice(0,3).forEach(l => { g.fillText(l, 90, y); y += 88; });
  y += 30; g.font = "400 40px -apple-system, Segoe UI, Roboto, Arial, sans-serif";
  for(const b of bullets){
    if(y > SLIDE_H - 80) break;
    const ls = wrap(g, b, textW - 50).slice(0, 3);
    g.fillStyle = "#ff7a1a"; g.fillRect(90, y+14, 18, 18);
    g.fillStyle = "#dbe5f5"; ls.forEach(l => { if(y < SLIDE_H - 60){ g.fillText(l, 140, y); y += 52; } }); y += 14;
  }
  return canvasToData(c);
}
async function pptxSlides(file, onPage){
  await need(LIBS.zip);
  const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
  const presXml = await zip.file("ppt/presentation.xml").async("text");
  const presRels = relMap(await zip.file("ppt/_rels/presentation.xml.rels").async("text"), "ppt/");
  const pres = new DOMParser().parseFromString(presXml, "application/xml");
  const order = byLocal(pres, "sldId").map(s => presRels[s.getAttribute("r:id") || s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id")]).filter(Boolean);
  const out = [];
  for(let i=0; i<order.length; i++){
    const path = order[i], f = zip.file(path); if(!f) continue;
    const xml = new DOMParser().parseFromString(await f.async("text"), "application/xml");
    const relsPath = path.replace(/slides\/(slide\d+\.xml)$/, "slides/_rels/$1.rels");
    const rels = zip.file(relsPath) ? relMap(await zip.file(relsPath).async("text"), path.replace(/[^/]+$/, "")) : {};
    let title = ""; const bullets = [];
    byLocal(xml, "sp").forEach(sp => {
      const ph = byLocal(sp, "ph")[0]; const isTitle = ph && /title/i.test(ph.getAttribute("type") || "");
      const paras = byLocal(sp, "p").filter(p => p.namespaceURI && p.namespaceURI.includes("drawingml"))
        .map(p => byLocal(p, "t").map(t => t.textContent).join("").trim()).filter(Boolean);
      if(isTitle && !title) title = paras.join(" ");
      else bullets.push(...paras);
    });
    if(!title && bullets.length) title = bullets.shift();
    let pic = null, picSize = 0;
    for(const blip of byLocal(xml, "blip")){
      const id = blip.getAttribute("r:embed") || blip.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","embed");
      const mf = id && rels[id] && zip.file(rels[id]);
      if(!mf || !/\.(png|jpe?g|gif|bmp|webp)$/i.test(rels[id])) continue;
      const data = await mf.async("uint8array");
      if(data.length > picSize){ picSize = data.length; pic = {data, type: /png$/i.test(rels[id]) ? "image/png" : "image/jpeg"}; }
    }
    let picUrl = null; if(pic) picUrl = URL.createObjectURL(new Blob([pic.data], {type: pic.type}));
    const img = await drawTextSlide(title, bullets, picUrl);
    if(picUrl) URL.revokeObjectURL(picUrl);
    out.push({img, title});
    onPage && onPage(i+1, order.length);
  }
  return out;
}

/* ---------- add files ---------- */
let busy = false;
const uid = () => Math.random().toString(36).slice(2, 10);
function status(msg, bad){ const s = $("mdStatus"); s.textContent = msg; s.classList.toggle("bad", !!bad); }
async function addFiles(files){
  if(busy || !files.length) return; busy = true; $("mdAdd").disabled = true;
  let added = 0, pptx = false; const problems = [];
  try{
    for(const file of files){
      const name = file.name || "file", low = name.toLowerCase();
      try{
        let got = [];
        if(low.endsWith(".pdf") || file.type === "application/pdf"){
          status("Reading " + name + "…");
          got = (await pdfPages(file, 200, (p,n)=> status("Reading " + name + " — page " + p + " of " + n + "…"))).pages;
        } else if(low.endsWith(".pptx")){
          pptx = true; status("Reading " + name + "…");
          got = await pptxSlides(file, (p,n)=> status("Reading " + name + " — slide " + p + " of " + n + "…"));
        } else if(low.endsWith(".ppt") || low.endsWith(".key")){
          problems.push(name + ": save it as .pptx or PDF first"); continue;
        } else if(file.type.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|heic)$/i.test(low)){
          got = [{img: await imageFileToData(file), title: cleanName(name)}];
        } else { problems.push(name + ": not a slide file"); continue; }
        got.forEach(s => {
          const title = (s.title || "").trim() || cleanName(name);
          space.slides.push({id: uid(), title, tags: suggestTags(title).slice(0, 2), img: s.img, docs: []});
        });
        added += got.length;
        await save(); renderGrid();
      }catch(e){ console.error(e); problems.push(name + ": " + (e.message && e.message.startsWith("Could not load") ? e.message : "could not be read")); }
    }
  } finally { busy = false; $("mdAdd").disabled = false; }
  let msg = added ? "Added " + added + " slide" + (added===1?"":"s") + ". Drag to reorder, tap a tag to change what you say." : "No slides added.";
  if(pptx && added) msg += " PowerPoint brings in the words and main picture — for the exact look, save it as PDF and add that.";
  if(problems.length) msg += " Skipped: " + problems.join("; ") + ".";
  status(msg, !added && problems.length);
}

/* ---------- arrange grid ---------- */
let sortable = null, undo = null;
function renderGrid(){
  const g = $("mdGrid");
  $("mdCount").textContent = space.slides.length ? space.slides.length + " slide" + (space.slides.length===1?"":"s") : "";
  $("mdEmpty").style.display = space.slides.length ? "none" : "";
  $("mdPresent").disabled = !space.slides.length;
  g.innerHTML = space.slides.map((s,i) => `
    <div class="mdcard" data-id="${s.id}">
      <div class="mdthumb"><img src="${s.img}" alt="Slide ${i+1}"><span class="mdnum">${i+1}</span>
        <button class="mddel" data-act="del" aria-label="Delete slide ${i+1}">✕</button></div>
      <div class="mdmeta">
        <div class="mdtitle">${esc(s.title)}</div>
        <button class="mdtag" data-act="tag">🎙️ Say: <b>${s.tags.length ? esc(s.tags.join(", ")) : "tap to set"}</b></button>
        ${s.docs.length ? `<div class="mddoc">📎 ${esc(s.docs[0].name)}</div>` : ""}
      </div>
    </div>`).join("");
  g.querySelectorAll("[data-act]").forEach(b => b.onclick = ev => {
    ev.stopPropagation();
    const id = b.closest(".mdcard").dataset.id;
    if(b.dataset.act === "del") delSlide(id); else openSheet(id);
  });
  if(window.Sortable){
    if(sortable) sortable.destroy();
    sortable = window.Sortable.create(g, {animation:150, forceFallback:true, fallbackTolerance:4, delay:180, delayOnTouchOnly:true, filter:".mddel,.mdtag", preventOnFilter:false,
      ghostClass:"mdghost", onEnd: ()=>{
        const ids = Array.from(g.children).map(c => c.dataset.id);
        space.slides.sort((a,b) => ids.indexOf(a.id) - ids.indexOf(b.id));
        save(); renderGrid();
      }});
  }
}
function delSlide(id){
  const i = space.slides.findIndex(s => s.id === id); if(i < 0) return;
  const [gone] = space.slides.splice(i, 1); undo = {slide: gone, at: i};
  save(); renderGrid();
  const t = $("mdToast"); t.innerHTML = "Slide " + (i+1) + " deleted. <button id='mdUndo'>Undo</button>"; t.classList.add("on");
  $("mdUndo").onclick = ()=>{ if(undo){ space.slides.splice(undo.at, 0, undo.slide); undo = null; save(); renderGrid(); } t.classList.remove("on"); };
  clearTimeout(delSlide.tm); delSlide.tm = setTimeout(()=> t.classList.remove("on"), 6000);
}

/* ---------- slide sheet: spoken tag + handout ---------- */
let sheetId = null;
function openSheet(id){
  const s = space.slides.find(x => x.id === id); if(!s) return; sheetId = id;
  const n = space.slides.indexOf(s) + 1;
  $("shTitle").textContent = "Slide " + n + " — " + s.title;
  $("shImg").src = s.img;
  $("shTags").value = s.tags.join(", ");
  const sug = suggestTags(s.title).filter(t => !s.tags.includes(t));
  $("shSug").innerHTML = sug.length ? sug.map(t => `<button class="pill" data-t="${esc(t)}">+ ${esc(t)}</button>`).join("") : "<span class='muted'>No more words in the title — type your own.</span>";
  $("shSug").querySelectorAll("button").forEach(b => b.onclick = ()=>{
    const cur = $("shTags").value.split(",").map(x=>x.trim()).filter(Boolean);
    if(!cur.includes(b.dataset.t)) cur.push(b.dataset.t);
    $("shTags").value = cur.join(", "); b.remove();
  });
  renderSheetDoc(s);
  $("mdSheet").classList.add("on");
  setTimeout(()=> $("shTags").focus(), 50);
}
function renderSheetDoc(s){
  const d = s.docs[0];
  $("shDoc").innerHTML = d
    ? `<p>📎 <b>${esc(d.name)}</b> (${d.pages.length} page${d.pages.length===1?"":"s"}). Say <b>"show the ${esc(d.tag)}"</b> on this slide and it opens on the screen and audience phones.</p>
       <button class="btn ghost" id="shDocDel">Remove handout</button>`
    : `<p>Attach a handout — a PDF or picture. Say <b>"show the handout"</b> and it opens on the screen and audience phones.</p>
       <button class="btn ghost" id="shDocAdd">📎 Attach a handout</button>`;
  if(d) $("shDocDel").onclick = ()=>{ s.docs = []; save(); renderSheetDoc(s); };
  else $("shDocAdd").onclick = ()=> $("shDocFile").click();
}
async function attachDoc(file){
  const s = space.slides.find(x => x.id === sheetId); if(!s || !file) return;
  const low = file.name.toLowerCase();
  $("shDoc").innerHTML = "<p>Reading " + esc(file.name) + "…</p>";
  try{
    let pages;
    if(low.endsWith(".pdf") || file.type === "application/pdf") pages = (await pdfPages(file, MAX_DOC_PAGES)).pages.map(p => p.img);
    else if(file.type.startsWith("image/")) pages = [await imageFileToData(file)];
    else throw new Error("Handouts can be a PDF or a picture.");
    s.docs = [{name: cleanName(file.name), tag: "handout", pages}];
    await save();
  }catch(e){ alert(e.message || "Could not read that file."); }
  renderSheetDoc(s); renderGrid();
}
function closeSheet(saveIt){
  const s = space.slides.find(x => x.id === sheetId);
  if(saveIt && s){
    s.tags = $("shTags").value.toLowerCase().split(",").map(x => x.replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim()).filter(Boolean);
    save(); renderGrid();
  }
  $("mdSheet").classList.remove("on"); sheetId = null;
}

/* ---------- deck spaces ---------- */
async function renderSpaces(){
  const names = await listSpaces();
  if(!names.includes(space.name)) names.unshift(space.name);
  $("mdSpace").innerHTML = names.map(n => `<option ${n===space.name?"selected":""}>${esc(n)}</option>`).join("");
}
async function switchSpace(name){ await loadSpace(name); await save(); await renderSpaces(); renderGrid(); status(""); }

/* ---------- public API used by index.html ---------- */
async function open(){
  await loadSpace();
  await renderSpaces(); renderGrid();
  need(LIBS.sortable).then(renderGrid).catch(()=>{});
}
async function deckForPresenting(){
  await loadSpace();
  return space.slides.map(s => ({kicker:"", title:s.title, body:"", points:[], tags:s.tags, img:s.img, docs:s.docs}));
}
window.MyDeck = {open, deckForPresenting, suggestTags, spaceName: currentName};

/* ---------- wiring ---------- */
document.addEventListener("DOMContentLoaded", ()=>{
  $("mdAdd").onclick = ()=> $("mdFile").click();
  $("mdFile").onchange = e => { const f = Array.from(e.target.files || []); e.target.value = ""; addFiles(f); };
  $("shDocFile").onchange = e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; attachDoc(f); };
  $("shSave").onclick = ()=> closeSheet(true);
  $("shCancel").onclick = ()=> closeSheet(false);
  $("mdSpace").onchange = e => switchSpace(e.target.value);
  $("mdNewSpace").onclick = ()=>{ $("mdNewRow").style.display = "flex"; $("mdNewName").focus(); };
  $("mdNewGo").onclick = ()=>{ const n = $("mdNewName").value.trim(); if(!n) return; $("mdNewName").value = ""; $("mdNewRow").style.display = "none"; switchSpace(n.slice(0, 40)); };
});
})();
