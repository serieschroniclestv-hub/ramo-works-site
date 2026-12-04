import {CLIENT_PROFILE as profile} from './profile.js';
import {api} from './api.js';
const $ = id => document.getElementById(id);
const titles = {website:'My Website', store:'My Store', numbers:'My Numbers', email:'Email', social:'Social accounts'};
const node = (tag,txt) => Object.assign(document.createElement(tag),{textContent:txt});
function button(label,fn) {const b=node('button',label);b.type='button';b.onclick=fn;return b}
function card(parent,title,body) {const el=node('article','');el.className='card';el.append(node('h2',title),node('p',body));parent.append(el);return el}
$('label').textContent='Ramo Works Customer Demo — '+profile.name;
$('greeting').textContent='Hi, '+profile.firstName+'.';
for (const id of ['website','store','numbers','email']) {
  const b=button(titles[id],()=>open(id));const arrow=node('span','↗');arrow.setAttribute('aria-hidden','true');b.append(arrow);$('tools').append(b)
}
function open(id){location.hash=id}
function connectCard(parent,id) {
  const c=api.connections().find(c=>c.id===id);
  if (!c) return;
  const el=card(parent,c.name,c.status);
  if(c.requested) el.append(node('small','Setup request saved in this browser session.'));
  else el.append(button('Set up '+c.name,()=>open('setup-'+id)));
}
function editor(parent,kind,label) {
  const form=node('form','');const input=node('textarea','');input.id='draft';input.required=true;input.maxLength=4000;
  const caption=node('label',label);caption.htmlFor=input.id;const submit=node('button','Save draft');
  form.append(caption,input,submit);form.onsubmit=e=>{e.preventDefault();if(!input.value.trim())return;api.draft(kind,input.value.trim());render()};
  parent.append(form);
  for(const d of api.drafts(kind).slice().reverse())card(parent,'Saved draft · this session',d.body);
}
function render(){
  const id=location.hash.slice(1);const setup=id.startsWith('setup-') && api.connections().find(c=>c.id===id.slice(6));
  const pg=id.startsWith('page-') && api.pages()[Number(id.slice(5))];
  const inPanel=!!(Object.hasOwn(titles,id)||setup||pg);
  $('home').hidden=inPanel;$('panel').hidden=!inPanel;
  if(!inPanel){renderThread();return}
  const p=$('detail');p.replaceChildren();$('heading').textContent=setup?'Connect '+setup.name:pg?pg.title:titles[id];
  if(setup){
    p.append(node('p','This demo saves a setup request locally. Account authorization happens separately.'));
    p.append(button(setup.requested?'View connection status':'Save setup request',()=>{api.request(setup.id);open(({analytics:'numbers',website:'website',email:'email',store:'store'})[setup.id]||'social')}));
  }else if(pg){
    const link=node('a','Open '+pg.title+' on the website');link.href=pg.url;p.append(link);editor(p,pg.url,'Draft a change to '+pg.title);
  }else if(id==='website'){
    if (profile.website) {const link=node('a','Visit '+profile.name);link.href=profile.website;p.append(link)}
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
$('back').onclick=()=>{open('chat');requestAnimationFrame(()=>$('question').focus())};
function renderThread(){
  const log=$('thread');log.replaceChildren();
  for(const m of api.thread()){
    const row=node('article','');row.className='message';row.append(node('b',m.who),node('p',m.body));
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
function send(value){
  const q=value.trim();if(!q)return;api.message('You',q);const words=q.toLowerCase();
  const pages=api.pages();const i=matchPage(pages,words);
  let body,actions;
  if(i>=0){body='Open '+pages[i].title+' to visit the exact section or draft a change.';actions=[{label:pages[i].title,id:'page-'+i}]}
  else{
    const rules=[
      [/instagram|facebook|tiktok|youtube|social/,'social','Choose an account to see its connection status.'],
      [/numbers|metrics|sales|stats|analytics|followers|revenue/,'numbers','Your accounts need connecting before I can show figures.'],
      [/website|site|homepage|home page|section|page|schedule/,'website',pages.length?'Choose a verified page to open it or draft a change.':'I don’t have a verified site map yet. You can save the page name and proposed change together.'],
      [/email|mail|message to/,'email','You can compose an email and save it here for review.'],
      [/shop|store|product/,'store','Your store needs connecting. Open its setup card here.']
    ];
    const hit=rules.find(([re])=>re.test(words));
    if(hit){body=hit[2];actions=[{id:hit[1],label:titles[hit[1]]}]}
    else{body='I can help with website changes, store setup, numbers, email drafts and social connections. Which would you like?';actions=Object.entries(titles).map(([id,label])=>({id,label}))}
  }
  api.message('Guide',body,actions);$('question').value='';renderThread();$('chat').scrollIntoView({block:'nearest'})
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
window.addEventListener('hashchange',render);render();
