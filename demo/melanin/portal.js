import {CLIENT_PROFILE as profile} from './profile.js';
import {planRequest} from './guide.mjs';
import {api, askModel} from './api.js';
const $ = id => document.getElementById(id);
const titles = {website:'My Website', store:'My Store', numbers:'My Numbers', email:'Email', social:'Social accounts', requests:'Drafts and requests', news:'News', usage:'AI usage & billing'};
const supportTitles = {'support-ray':'Ray Support', 'support-mo':'Mo Sales'};
const node = (tag,txt) => Object.assign(document.createElement(tag),{textContent:txt});
function button(label,fn) {const b=node('button',label);b.type='button';b.onclick=fn;return b}
function card(parent,title,body) {const el=node('article','');el.className='card';el.append(node('h2',title),node('p',body));parent.append(el);return el}
function externalLink(label, url) {
  const link=node('a',label+' ↗');
  link.href=url;
  link.target='_blank';
  link.rel='noopener noreferrer';
  link.setAttribute('aria-label',label+' (opens in a new tab)');
  return link;
}
$('label').textContent='Ramo Works Customer Demo — '+profile.name;
$('greeting').textContent='Hi, '+profile.firstName+'.';
const supportStrip=$('support-strip');
for (const link of supportStrip.querySelectorAll('a')) {
  link.addEventListener('click',()=>{supportStrip.open=false});
}
for (const id of ['website','store','numbers','email','news','usage','requests']) {
  const b=button(titles[id],()=>open(id));const arrow=node('span','↗');arrow.setAttribute('aria-hidden','true');b.append(arrow);$('tools').append(b)
}
function open(id){const menu=$('workspace-menu');if(menu)menu.open=false;location.hash=id}
function connectCard(parent,id) {
  const c=api.connections().find(c=>c.id===id);
  if (!c) return;
  const el=card(parent,c.name,c.status);
  if(c.requested) el.append(node('small','Setup request saved in this browser session.'));
  else el.append(button('Set up '+c.name,()=>open('setup-'+id)));
  const studios={youtube:'https://studio.youtube.com/',tiktok:'https://www.tiktok.com/tiktokstudio/upload'};
  if(studios[id])el.append(externalLink('Open '+c.name+' publishing studio',studios[id]));
}
function editor(parent,kind,label,prefix='') {
  const form=node('form','');const input=node('textarea','');input.id='draft';input.required=true;input.maxLength=4000;
  const caption=node('label',label);caption.htmlFor=input.id;const submit=node('button','Save draft');
  form.append(caption,input,submit);form.onsubmit=e=>{e.preventDefault();if(!input.value.trim())return;api.draft(kind,prefix+input.value.trim());render()};
  parent.append(form);
  for(const d of api.drafts(kind).slice().reverse()){
    const saved=card(parent,'Saved draft · this session',d.body);
    if(kind==='brief') briefActions(saved,d.body);
  }
}
function briefActions(parent,text){
  const mail=node('a','Prepare email to Omar');
  mail.href='mailto:'+profile.reviewEmail+'?subject='+encodeURIComponent(profile.name+' portal request')+'&body='+encodeURIComponent(text);
  const status=node('small','');
  parent.append(mail,button('Copy draft',async()=>{
    try{await navigator.clipboard.writeText(text);status.textContent='Copied.'}
    catch{status.textContent='Select the draft text above to copy it.'}
  }),status);
}
function render(){
  const id=location.hash.slice(1);const setup=id.startsWith('setup-') && api.connections().find(c=>c.id===id.slice(6));
  const support=Object.hasOwn(supportTitles,id) ? supportTitles[id] : null;
  const pg=id.startsWith('page-') && api.pages()[Number(id.slice(5))];
  const brief=/^brief-([0-9]+)$/.exec(id);
  const index=brief ? Number(brief[1]) : -1;
  const message=api.thread()[index];
  const showBrief=message?.who==='Guide' && message.actions?.some(action=>action.id===id);
  const inPanel=!!(Object.hasOwn(titles,id)||setup||pg||showBrief||support);
  const returningToChat=!inPanel && !$('panel').hidden;
  $('home').hidden=inPanel;$('panel').hidden=!inPanel;$('back').hidden=!inPanel;
  if(!inPanel){
    renderThread();
    if(returningToChat){
      $('question').focus({preventScroll:true});
      $('chat').scrollIntoView({block:'nearest'});
    }
    return;
  }
  const p=$('detail');p.replaceChildren();$('heading').textContent=setup?'Connect '+setup.name:pg?pg.title:support||titles[id];
  if(showBrief){
    $('heading').textContent='Review your draft';
    const source=api.thread()[index-1]?.body || '';
    const proposal=message.actions.some(a=>a.label==='Edit or share this brief') ? message.body : source;
    editor(p,'brief','Edit before saving or sharing');
    p.querySelector('textarea').value=proposal;
    p.append(node('p','Save your draft to copy it or open an email to Omar. You choose when to send.'));
    if (/publishing permission/.test(message.body)) p.append(button('Open social publishing tools',()=>open('social')));
  }else if(setup){
    p.append(node('p','Account authorization requires a configured provider connection. Save the setup request here or ask Omar to connect the account.'));briefActions(p,'Please connect '+setup.name+' to the '+profile.name+' portal.');
    p.append(button(setup.requested?'View connection status':'Save setup request',()=>{api.request(setup.id);open(({analytics:'numbers',website:'website',email:'email',store:'store'})[setup.id]||'social')}));
  }else if(id==='news'){
    p.append(node('p','Public news links. Personalized live news is not connected in this preview.'));
    for(const page of api.pages().filter(x=>/news|melanin bowl/i.test(x.title))){
      card(p,page.title,'Visit the public Melanin Pickleball website for the latest information.').append(externalLink(page.title,page.url));
    }
  }else if(id==='usage'){
    p.append(node('p','Illustrative billing preview only. No real balance, subscription or payment processing.'));
    const initial=500;let balance=initial;
    const value=node('h2','');const status=node('p','');
    function show(){value.textContent='Sample credit balance: $'+(balance/100).toFixed(2);}
    p.append(value,node('p','Try adding sample credits. No card is required and no money will be charged.'));
    for(const cents of [500,1000,2500])p.append(button('Preview $'+(cents/100)+' top-up',()=>{balance+=cents;show();status.textContent='Simulated credit added; no payment processed.';}));
    p.append(button('Reset preview',()=>{balance=initial;show();status.textContent='Preview reset.'}),status);show();
    card(p,'Additional services','Website changes and AI production are quoted separately. You review the price before paying.').append(button('Create service request',()=>open('requests')));
  }else if(support){
    p.append(node('p','Save your request as a draft to review or share with Omar.'));
    editor(p,'brief','Describe your request for '+support,support+'\n\n');
  }else if(id==='requests'){
    const drafts=api.drafts('brief');
    if (!drafts.length) p.append(node('p','Ask for a caption, video or other task in chat, or start your own brief here.'));
    editor(p,'brief','New brief for Omar');
  }else if(pg){
    p.append(externalLink('Open '+pg.title+' on the website',pg.url));
    if(pg.summary)p.append(node('p',pg.summary));
    if(pg.title==='Photo gallery')for(const photo of profile.photos){
      const a=externalLink(photo.title,photo.url);
      const img=node('img','');img.alt='';img.src=photo.url;img.loading='lazy';img.style.width='100%';
      a.prepend(img);p.append(a);
    }
    editor(p,pg.url,'Draft a change to '+pg.title);
  }else if(id==='website'){
    if (profile.website) p.append(externalLink('Visit '+profile.name,profile.website));
    connectCard(p,'website');
    if(!api.pages().length)p.append(node('p','The verified website address and page list are pending. Name the page or section you want to change.'));
    api.pages().forEach((page,i)=>p.append(button(page.title,()=>open('page-'+i))));
    editor(p,'website','Website change request');
  }else if(id==='email'){
    connectCard(p,'email');editor(p,'email','Draft an email');
  }else if(id==='store'){
    connectCard(p,'store');p.append(node('p','Products and sales will appear after the store connects.'));
  }else if(id==='numbers'){
    p.append(node('p','Figures are unavailable until your accounts connect.'));connectCard(p,'analytics');connectCard(p,'store');p.append(button('Social accounts',()=>open('social')));
  }else for(const c of ['tiktok','instagram','youtube','facebook'])connectCard(p,c);
  $('heading').focus();window.scrollTo(0,0)
}
$('back').onclick=()=>open('chat');
const mediaUrls = new Map();
let pendingAttachment;
function mediaPreview(kind, url, name, controls) {
  const media = document.createElement(kind === 'video' ? 'video' : 'img');
  media.className = 'chat-media';
  if (kind === 'video') {
    media.playsInline = true;
    media.preload = 'metadata';
    media.controls = controls;
    media.setAttribute('aria-label', name);
  } else {
    media.alt = name;
  }
  media.src = url;
  return media;
}
function clearAttachment() {
  pendingAttachment = undefined;
  $('attachment').value = '';
  $('attachment-preview').replaceChildren();
  $('pending-attachment').hidden = true;
}
$('attach').onclick = () => $('attachment').click();
$('remove-attachment').onclick = () => {
  URL.revokeObjectURL(pendingAttachment.url);
  clearAttachment();
  $('attach').focus();
};
$('attachment').onchange = () => {
  const file = $('attachment').files[0];
  if (!file) return;
  $('attachment').value = '';
  const kind = file.type.startsWith('image/') ? 'photo' : file.type.startsWith('video/') ? 'video' : null;
  if (!kind || !file.size || file.size > 50 * 1024 * 1024) {
    $('voice').textContent = 'Choose a photo or video up to 50 MB.';
    return;
  }
  if (pendingAttachment) URL.revokeObjectURL(pendingAttachment.url);
  pendingAttachment = {file, kind, url: URL.createObjectURL(file)};
  const detail = kind === 'video' ? 'OpenAI receives one still frame.' : 'OpenAI receives a resized copy.';
  $('attachment-preview').replaceChildren(
    mediaPreview(kind, pendingAttachment.url, file.name, false),
    node('small', file.name + ' · ' + detail)
  );
  $('pending-attachment').hidden = false;
  $('voice').textContent = '';
};

async function attachmentImage({file, kind, url}) {
  let source;
  if (kind === 'photo') {
    source = await createImageBitmap(file);
  } else {
    source = document.createElement('video');
    source.muted = true;
    source.playsInline = true;
    source.preload = 'auto';
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Video could not load')), 5000);
      source.onloadeddata = () => { clearTimeout(timer); resolve(); };
      source.onerror = () => { clearTimeout(timer); reject(new Error('Video could not load')); };
      source.src = url;
    });
  }
  try {
    const width = source.videoWidth || source.width;
    const height = source.videoHeight || source.height;
    if (!width || !height) throw new Error('No image dimensions');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    for (const maxSide of [768, 512]) {
      const scale = Math.min(1, maxSide / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
      const image = canvas.toDataURL('image/jpeg', 0.7);
      if (image.startsWith('data:image/jpeg;base64,') && image.length <= 196000) return {kind, image};
    }
    throw new Error('Image could not be resized');
  } finally {
    if (kind === 'photo') source.close();
    else { source.removeAttribute('src'); source.load(); }
  }
}

function renderThread(){
  const log=$('thread');log.replaceChildren();
  for(const m of api.thread()){
    const row=node('article','');row.className='message';row.append(node('b',m.who),node('p',m.body));
    if (m.attachment) {
      const {kind, name} = m.attachment;
      const url = mediaUrls.get(m.attachment);
      row.append(node('small', url ? name : name + ' · Preview unavailable after reload'));
      if (url) row.append(mediaPreview(kind, url, name, true));
    }
    for(const a of m.actions||[])row.append(button(a.label,()=>open(a.id)));log.append(row)
  }
}
function matchPage(pages, query) {
  const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const words = ' ' + normalize(query) + ' ';
  let best = -1;
  let length = 0;
  pages.forEach((page, i) => {
    for (const label of [page.title, ...(page.keywords || [])]) {
      const term = normalize(label);
      if (term.length > length && words.includes(' ' + term + ' ')) {
        best = i;
        length = term.length;
      }
    }
  });
  return best;
}
let busy=false;
async function getModelReply(attachment) {
  busy = true;
  $('send').disabled = true;
  $('voice').textContent = 'Checking your question…';
  try {
    const messages = api.thread().slice(-12).map(m => ({role: m.who === 'You' ? 'user' : 'assistant', content: m.body}));
    return await askModel(messages, attachment);
  } finally {
    busy = false;
    $('send').disabled = false;
    $('voice').textContent = '';
  }
}
async function send(value){
  if(busy)return;
  const original = value.trim();
  if (!original && !pendingAttachment) return;
  let attachment;
  if (pendingAttachment) {
    const selected = pendingAttachment;
    busy = true;
    for (const id of ['send', 'attach', 'remove-attachment']) $(id).disabled = true;
    $('voice').textContent = 'Preparing your attachment…';
    try {
      attachment = await attachmentImage(selected);
    } catch {
      $('voice').textContent = 'This file could not be opened. Try a JPEG, PNG or MP4.';
      return;
    } finally {
      busy = false;
      for (const id of ['send', 'attach', 'remove-attachment']) $(id).disabled = false;
    }
    const metadata = {kind: selected.kind, name: selected.file.name};
    mediaUrls.set(metadata, selected.url);
    clearAttachment();
    api.message('You', original || (metadata.kind === 'video' ? 'What can you tell me about this video frame?' : 'What can you tell me about this photo?'), [], metadata);
  } else {
    api.message('You', original);
  }
  const q = api.thread().at(-1).body;
  const words=q.toLowerCase();
  const pages=api.pages();const i=matchPage(pages,words);
  let body,actions,asked=false;
  const plan=planRequest(q,profile,pages[i]);
  if(attachment){
    asked=true;
    if($('question').value.trim()===original)$('question').value='';
    renderThread();
    try {
      body = await getModelReply(attachment);
    } catch {
      body = 'The attachment is in this conversation. The AI service is unavailable, so the Guide could not review it.';
    }
    actions = [];
  }else if(plan){
    body=plan.status+'\n\n'+plan.draft;
    actions=[{label:'Edit or share this brief',id:'brief-'+(api.thread().length)}];
  }else if(i>=0){body=(pages[i].summary ? pages[i].summary+' ' : '')+'Open '+pages[i].title+' to visit the exact section or draft a change.';actions=[{label:pages[i].title,id:'page-'+i}]}
  else{
    const rules=[
      [/instagram|facebook|tiktok|youtube|social/,'social','Choose an account to see its connection status.'],
      [/usage|credits|top.up|billing|subscription/,'usage','Explore the sample usage and billing workflow.'],
      [/news|headlines/,'news','Open the public news links. Live personalized news is not connected yet.'],
      [/numbers|metrics|sales|stats|analytics|followers|revenue/,'numbers','Your accounts need connecting before I can show figures.'],
      [/website|site|homepage|home page|section|page|schedule/,'website',pages.length?'Choose a verified page to open it or draft a change.':'I don’t have a verified site map yet. You can save the page name and proposed change together.'],
      [/email|mail|message to/,'email','You can compose an email and save it here for review.'],
      [/shop|store|product/,'store','Your store needs connecting. Open its setup card here.']
    ];
    const hit=rules.find(([re])=>re.test(words));
    if(hit){body=hit[2];actions=[{id:hit[1],label:titles[hit[1]]},{id:'brief-'+api.thread().length,label:'Ask Omar for help'}]}
    else{
      asked=true;
      $('question').value='';renderThread();
      try{
        body=await getModelReply();
      }catch{
        body='Open-ended AI needs the private model service, which is unavailable here. I can still help with listed website pages, social captions and video briefs. You can also send this question to Omar.';
      }
      actions=[{label:'Prepare request for Omar',id:'brief-'+api.thread().length}];
    }
  }
  // Questions always go to the real model first; the offline answer above is only the fallback.
  if(!asked && /^(what|when|where|who|why|how|can (you|i|we)|could (you|i|we)|would (you|i|we)|tell me|explain|draft|write|help me|give me|is there|are there)\b/i.test(q)){
    try { body=await getModelReply(); if(i>=0&&!actions.some(a=>a.id==='page-'+i))actions.unshift({label:pages[i].title,id:'page-'+i}) }
    catch { body+='\n\n(Offline answer: the AI service is unavailable right now.)' }
  }
  api.message('Guide',body,actions);if($('question').value.trim()===q)$('question').value='';renderThread();$('chat').scrollIntoView({block:'nearest'})
}
$('chat').onsubmit=e=>{e.preventDefault();send($('question').value)};
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
let listening=false,recognition;
$('talk').onclick=()=>{
  if(!Speech){$('voice').textContent='Voice input is unavailable in this browser. Type below or use keyboard dictation.';$('question').focus();return}
  if(listening){recognition.stop();return}
  recognition=new Speech();recognition.lang='en-US';recognition.onresult=e=>{const transcript=e.results[0][0].transcript;send(transcript);$('voice').textContent='Added to this conversation.'};
  recognition.onerror=()=>{$('voice').textContent='Microphone unavailable. You can type your message.'};
  recognition.onend=()=>{listening=false;$('talk').textContent='Talk';if($('voice').textContent==='Listening…')$('voice').textContent='Listening ended.'};
  try{recognition.start();listening=true;$('talk').textContent='Stop listening';$('voice').textContent='Listening…'}catch{$('voice').textContent='Voice input could not start.'}
};
window.addEventListener('hashchange',()=>{const menu=$('workspace-menu');if(menu)menu.open=false;render()});render();
