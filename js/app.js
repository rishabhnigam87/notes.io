/* NOTES.IO — user interface & app logic */
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const fd=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});

/* ---------- icons (inline SVG) ---------- */
const ICON={
home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
spark:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
notes:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
upload:'<path d="M12 16V8m0 0l-3 3m3-3l3 3"/><path d="M20 16.5A4.5 4.5 0 0 0 17.5 8 6 6 0 0 0 6 9.5 4 4 0 0 0 6.5 17.5H17"/>',
pdf:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6m0 0l-2.5-2.5M12 17l2.5-2.5"/>',
cards:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
lines:'<path d="M4 6h16M4 12h10M4 18h14"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
down:'<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/>',
copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
out:'<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9"/>',
book:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M9 7h6"/>',
eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
arrow:'<path d="M5 12h14m-5-5l5 5-5 5"/>',
back:'<path d="M15 6l-6 6 6 6"/>',next:'<path d="M9 6l6 6-6 6"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
check:'<path d="M5 12l5 5 9-10"/>'};
const ic=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[n]||''}</svg>`;
const GICON='<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';

/* ---------- state ---------- */
const fresh=()=>({notes:[],uploads:[],pdfs:[],set:{detail:'Detailed',lang:'English',theme:'auto',mode:'auto',key:''}});
let S=fresh();
const save=()=>DB.save(S);
let page='home',pending=null,authTab='up',Q='';
let G={topic:'',out:'',busy:false,notice:'',src:''};
let F={cards:[],i:0,flip:false,busy:false};
let SM={out:'',busy:false,txt:'',notice:''};
const PAGES=[['home','home','Home'],['generate','spark','Generate Notes'],['notes','notes','My Notes'],['upload','upload','Upload Notes'],['pdfs','pdf','Saved PDFs'],'Tools',['flash','cards','Flashcards'],['sum','lines','AI Summarizer'],['profile','user','Profile']];
const EX=['Photosynthesis','World War II','Machine Learning','Human Anatomy'];
const LANGS=['English','Hindi','Bengali','Tamil','Urdu','Spanish','French','German','Arabic'];

/* ---------- helpers ---------- */
function md(t){ // tiny Markdown → HTML (headings, bullets, numbered lists, **bold**, *italic*, `code`)
  let h='',l=false,o=false;const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`(.+?)`/g,'<code>$1</code>').replace(/\*(.+?)\*/g,'<i>$1</i>');
  const cl=()=>{if(l)h+='</ul>';if(o)h+='</ol>';l=o=false};
  for(const x of String(t).split('\n')){let m;
    if(m=x.match(/^(#{1,3})\s+(.*)/)){cl();h+=`<h${m[1].length}>${inl(m[2])}</h${m[1].length}>`}
    else if(m=x.match(/^\s*[-*•]\s+(.*)/)){if(o){h+='</ol>';o=false}if(!l){h+='<ul>';l=true}h+=`<li>${inl(m[1])}</li>`}
    else if(m=x.match(/^\s*\d+[.)]\s+(.*)/)){if(l){h+='</ul>';l=false}if(!o){h+='<ol>';o=true}h+=`<li>${inl(m[1])}</li>`}
    else if(x.trim()){cl();h+=`<p>${inl(x)}</p>`}else cl()}
  cl();return h}
function toast(m,a){const t=$('toast');t.innerHTML=esc(m)+(a?`<button id="ta">${esc(a.label)}</button>`:'');t.className='show';
  if(a)$('ta').onclick=()=>{a.fn();t.className=''};clearTimeout(t._t);t._t=setTimeout(()=>t.className='',a?6000:2800)}
const err=e=>toast(e&&e.message?e.message:'Something went wrong');
const first=()=>{const u=Auth.user;return u?(u.name||u.email.split('@')[0]).split(' ')[0]:''};
const initials=()=>{const u=Auth.user;if(!u)return'';return(u.name||u.email).split(/[\s@.]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()};
function menu(o){$('app').classList.toggle('open',!!o)}

/* ---------- modal ---------- */
let M=null;
function modal(html){closeModal();M=document.createElement('div');M.className='modal';M.onmousedown=e=>{if(e.target==M)closeModal()};M.innerHTML=`<div class="card">${html}</div>`;document.body.appendChild(M);return M}
function closeModal(){if(M){M.remove();M=null}}
addEventListener('keydown',e=>{if(e.key=='Escape'){closeModal();menu(0)}});
function confirmBox(msg,fn){modal(`<h2>Are you sure?</h2><p class="sub">${esc(msg)}</p><div class="row" style="justify-content:flex-end"><button class="btn g" onclick="closeModal()">Cancel</button><button class="btn" id="cy">Yes, continue</button></div>`);$('cy').onclick=()=>{closeModal();fn()}}

/* ---------- login / sign-up popup ---------- */
function authHTML(){const up=authTab=='up';return `<div class="auth">
<div class="logo" style="padding:0 0 12px"><i>${ic('book')}</i><span>Notes<b>.io</b></span></div>
<h2>${up?'Create your account':'Welcome back'}</h2><p class="sub">${up?'Sign up to generate and save your notes.':'Log in to continue to your notes.'}</p>
<button class="btn g wide" onclick="authGoogle()">${GICON} Continue with Google</button><div class="or"><span>or use email</span></div>
${up?'<input class="in" id="an" placeholder="Full name" autocomplete="name">':''}
<input class="in" id="ae" type="email" placeholder="Email address" autocomplete="email">
<input class="in" id="ap" type="password" placeholder="Password (min 6 characters)" autocomplete="${up?'new':'current'}-password" onkeydown="if(event.key=='Enter')authGo()">
<div class="err" id="aerr"></div>
<button class="btn wide" id="ab" onclick="authGo()">${up?'Create account':'Log in'}</button>
<p class="meta c" style="margin-top:14px">${up?'Already have an account? <a onclick="authTabTo(\'in\')">Log in</a>':'New here? <a onclick="authTabTo(\'up\')">Create an account</a>'}</p>
${Auth.fb?'':'<p class="meta c dm">Demo mode: accounts are saved on this device only.</p>'}</div>`}
function openAuth(tab){authTab=tab||'up';modal(authHTML());setTimeout(()=>{const e=$('an')||$('ae');e&&e.focus()},60)}
function authTabTo(t){authTab=t;M.firstChild.innerHTML=authHTML()}
async function authGo(){
  const e=$('ae').value.trim(),p=$('ap').value,n=$('an')?$('an').value.trim():'',er=$('aerr'),b=$('ab');er.textContent='';
  if(authTab=='up'&&!n)return er.textContent='Please enter your name.';
  if(!/^\S+@\S+\.\S+$/.test(e))return er.textContent='Enter a valid email address.';
  if(p.length<6)return er.textContent='Password must be at least 6 characters.';
  b.disabled=true;try{authTab=='up'?await Auth.signUp(n,e,p):await Auth.signIn(e,p)}catch(x){er.textContent=x.message;b.disabled=false}
}
async function authGoogle(){try{await Auth.google()}catch(x){$('aerr').textContent=x.message}}
// called by Auth whenever the user logs in / out
function onAuth(u){
  DB.user(u?u.uid:'guest');S=DB.load(fresh());theme();drawTop();
  if(u){closeModal();if(pending){const f=pending;pending=null;draw();f();return}}
  draw();
}
async function logout(){await Auth.signOut();go('home');toast('Logged out')}

/* ---------- navigation ---------- */
function go(p){page=p;if(location.hash.slice(1)!=p)location.hash=p;menu(0);draw();scrollTo(0,0)}
function drawNav(){
  $('nav').innerHTML=PAGES.map(p=>typeof p=='string'?`<div class="sec">${p.toUpperCase()}</div>`:`<button class="nav ${page==p[0]?'on':''}" onclick="go('${p[0]}')">${ic(p[1])}${p[2]}</button>`).join('');
  $('side').innerHTML=`<div class="sidecard"><b>Smart AI engine</b>General topics are written by the built-in AI. Complex topics and other languages use Gemini.<button onclick="go('profile')">AI settings</button></div>`;
}
function drawTop(){
  $('mbtn').innerHTML=ic('menu');$('sico').innerHTML=ic('search');
  $('acct').innerHTML=Auth.user?`<button class="avbtn" onclick="go('profile')" title="Profile"><div class="av">${esc(initials())}</div><span>${esc(first())}</span></button>`
   :`<button class="btn g sm" onclick="openAuth('in')">Log in</button><button class="btn sm" onclick="openAuth('up')">Sign up</button>`;
  document.querySelector('.logo i').innerHTML=ic('book');
}
function draw(){
  drawNav();
  const v={home:vHome,generate:vGen,notes:vNotes,upload:vUp,pdfs:vPdfs,flash:vFlash,sum:vSum,profile:vProfile}[page]||vHome;
  $('view').innerHTML=v();
}

/* ---------- generate notes ---------- */
const skeleton=()=>`<div class="sk"><div class="spin"></div><b>Writing your notes…</b></div><div class="shim" style="width:90%"></div><div class="shim" style="width:70%"></div><div class="shim" style="width:82%"></div><div class="shim" style="width:55%"></div>`;
function genBox(){return `<div class="card"><h2>Generate Notes</h2><p class="sub">Type any topic or question and get clear, structured notes in seconds.</p>
<div class="row"><input class="in" id="gt" placeholder="e.g. Photosynthesis" value="${esc(G.topic)}" onkeydown="if(event.key=='Enter')gen()"><button class="btn" id="gb" onclick="gen()" ${G.busy?'disabled':''}>${ic('spark')}Generate Notes</button></div>
<div class="row" style="margin-top:14px"><span class="meta">Try:</span>${EX.map(e=>`<span class="chip" onclick="gen('${e}')">${e}</span>`).join('')}</div></div>
<div class="card" id="go" style="${G.out||G.busy?'':'display:none'}">${G.busy?skeleton():genOut()}</div>`}
function genOut(){if(!G.out)return'';
  return `<div class="reveal">${G.notice?`<div class="banner">${esc(G.notice)}</div>`:''}
<div class="hd"><h2>${esc(G.topic)}</h2><div class="row"><button class="btn g sm" onclick="cp()">${ic('copy')}Copy</button><button class="btn sm" onclick="dl(G.topic,G.out)">${ic('down')}Download PDF</button></div></div>
<div class="meta" style="margin-bottom:6px"><span class="pill">${esc(G.src)}</span> &nbsp; ${fd(Date.now())} • ${Math.max(1,Math.round(G.out.split(/\s+/).length/200))} min read</div>
<div class="out">${md(G.out)}</div>
<div class="row" style="margin-top:18px"><button class="btn g sm" onclick="mkCards(G.out)">${ic('cards')}Make flashcards</button><button class="btn g sm" onclick="toSum(G.out)">${ic('lines')}Summarize</button></div></div>`}
function cp(){navigator.clipboard?navigator.clipboard.writeText(G.out).then(()=>toast('Copied to clipboard'),()=>toast('Copy failed')):toast('Copy not supported')}
async function gen(t){
  if(G.busy)return;const el=$('gt');const topic=(t||(el&&el.value)||'').trim();
  if(!topic)return toast('Enter a topic first');
  G.topic=topic;if(el)el.value=topic;
  if(!Auth.user){pending=()=>gen(topic);return openAuth('up')}   // login required
  G.busy=true;G.out='';G.notice='';
  const b=$('gb'),o=$('go');if(b)b.disabled=true;if(o){o.style.display='';o.innerHTML=skeleton()}
  try{
    G.out=await Engine.generate(topic,S.set);G.notice=Engine.notice;G.src=Engine.last;
    S.notes.unshift({id:uid(),title:topic,content:G.out,date:Date.now(),src:Engine.last});save();toast('Saved to My Notes');
  }catch(e){G.out='';err(e)}
  G.busy=false;const b2=$('gb'),o2=$('go');if(b2)b2.disabled=false;
  if(o2){o2.style.display=G.out?'':'none';o2.innerHTML=genOut()}
}

/* ---------- pages ---------- */
function vHome(){
  const stat=(i,n,l)=>`<div class="card stat hov"><div class="ico">${ic(i)}</div><div><b>${n}</b><small>${l}</small></div></div>`;
  return `<div class="grid"><div class="col">
<div class="card hero"><div><h1>${Auth.user?`Welcome back, <b>${esc(first())}</b>`:'Welcome to Notes<b>.io</b>'}</h1><p>Get AI-generated notes on any topic, save them as PDF, turn them into flashcards and summaries — all in one place.</p></div>
<svg class="deco" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${ICON.spark}</svg></div>
<div class="stats">${stat('notes',S.notes.length,'Notes')}${stat('upload',S.uploads.length,'Uploads')}${stat('pdf',S.pdfs.length,'PDFs')}</div>
${genBox()}</div>
<div class="col"><div class="card"><h2 style="margin-bottom:14px">Quick Actions</h2><button class="qa" onclick="go('generate')">${ic('spark')}Generate New Notes</button><button class="qa" onclick="go('upload')">${ic('upload')}Upload Notes</button><button class="qa" onclick="go('pdfs')">${ic('pdf')}View Saved PDFs</button></div>
<div class="card"><div class="hd"><h2>Your Uploads</h2><a onclick="go('upload')">View all</a></div>${S.uploads.slice(0,4).map(u=>`<div class="li" onclick="go('upload')"><div class="fi ${fcls(u.name)}">${ic('notes')}</div><div class="t"><b>${esc(u.name)}</b><small>${fd(u.date)}</small></div></div>`).join('')||`<div class="empty">${ic('upload')}No uploads yet</div>`}</div>
<div class="card"><div class="hd"><h2>Recent Notes</h2><a onclick="go('notes')">View all</a></div>${S.notes.slice(0,4).map(x=>`<div class="li" onclick="viewN('${x.id}')"><div class="fi">${ic('notes')}</div><div class="t"><b>${esc(x.title)}</b><small>${fd(x.date)}</small></div>${ic('next')}</div>`).join('')||`<div class="empty">${ic('notes')}Your generated notes appear here</div>`}</div></div></div>`}
function vGen(){return `<div class="col" style="max-width:880px">${genBox()}</div>`}
const fcls=n=>/\.pdf$/i.test(n)?'pdf':/\.docx?$/i.test(n)?'doc':'';
const byId=(k,id)=>S[k].find(x=>x.id==id);

function vNotes(){
  const l=S.notes.filter(n=>(n.title+n.content).toLowerCase().includes(Q.toLowerCase()));
  return `<div class="hd"><h2>My Notes ${Q?`<small>— results for “${esc(Q)}”</small>`:''}</h2><button class="btn sm" onclick="go('generate')">${ic('spark')}New note</button></div>
${l.length?`<div class="nts">${l.map(n=>`<div class="card hov"><b>${esc(n.title)}</b><div class="meta">${fd(n.date)} • ${esc(n.src||'')}</div><p>${esc(n.content.replace(/[#*`]/g,'').replace(/\s+/g,' ').slice(0,120))}…</p>
<div class="row"><button class="btn sm" onclick="viewN('${n.id}')">${ic('eye')}Open</button><button class="btn g sm" onclick="dlN('${n.id}')">${ic('pdf')}PDF</button><button class="btn g sm d" onclick="del('notes','${n.id}')" aria-label="Delete">${ic('trash')}</button></div></div>`).join('')}</div>`
:`<div class="card empty">${ic('notes')}${Q?'No notes match your search.':'No notes yet. Generate your first one!'}<br><br>${Q?'':`<button class="btn sm" onclick="go('generate')">Generate notes</button>`}</div>`}`}
function viewN(id){const n=byId('notes',id);if(!n)return;
  modal(`<div class="hd"><h2>${esc(n.title)}</h2><div class="row"><button class="btn sm" onclick="dlN('${id}')">${ic('down')}PDF</button><button class="btn g sm" onclick="closeModal()">${ic('x')}Close</button></div></div><div class="out">${md(n.content)}</div>`)}
const dlN=id=>{const n=byId('notes',id);if(n)dl(n.title,n.content)};
function del(k,id){const i=S[k].findIndex(x=>x.id==id);if(i<0)return;const[it]=S[k].splice(i,1);save();draw();
  toast('Deleted',{label:'Undo',fn:()=>{S[k].splice(i,0,it);save();draw()}})}

function vUp(){return `<div class="col" style="max-width:880px"><div class="card"><h2>Upload Notes</h2><p class="sub">Keep your own notes here. Text files (.txt, .md) can be read, summarized and turned into flashcards. PDF and Word files are stored by name only.</p>
<div class="drop" id="dz" onclick="$('fi').click()" ondragover="event.preventDefault();this.classList.add('over')" ondragleave="this.classList.remove('over')" ondrop="event.preventDefault();up(event.dataTransfer.files)">${ic('upload')}<b>Click to choose files</b><br><span class="meta">or drag and drop here</span></div>
<input type="file" id="fi" multiple accept=".txt,.md,.pdf,.docx" hidden onchange="up(this.files)"></div>
<div class="card"><h2 style="margin-bottom:14px">Your files</h2>${S.uploads.map(u=>`<div class="li" style="cursor:default"><div class="fi ${fcls(u.name)}">${ic('notes')}</div><div class="t"><b>${esc(u.name)}</b><small>${fd(u.date)} • ${(u.size/1024).toFixed(1)} KB${u.text?'':' • preview unavailable'}</small></div>
${u.text?`<button class="btn g sm" onclick="viewU('${u.id}')">${ic('eye')}</button><button class="btn g sm" onclick="toSum(byId('uploads','${u.id}').text)">Summarize</button><button class="btn g sm" onclick="mkCards(byId('uploads','${u.id}').text)">Cards</button>`:''}
<button class="btn g sm d" onclick="del('uploads','${u.id}')" aria-label="Delete">${ic('trash')}</button></div>`).join('')||`<div class="empty">${ic('upload')}Nothing uploaded yet</div>`}</div></div>`}
function up(fs){[...fs].forEach(f=>{const r={id:uid(),name:f.name,size:f.size,date:Date.now(),text:''};
  if(/\.(txt|md)$/i.test(f.name)){const rd=new FileReader();rd.onload=()=>{r.text=String(rd.result).slice(0,60000);S.uploads.unshift(r);save();draw()};rd.readAsText(f)}
  else{S.uploads.unshift(r);save();draw()}});toast(`${fs.length} file${fs.length>1?'s':''} uploaded`)}
function viewU(id){const u=byId('uploads',id);modal(`<div class="hd"><h2>${esc(u.name)}</h2><button class="btn g sm" onclick="closeModal()">${ic('x')}Close</button></div><div style="white-space:pre-wrap">${esc(u.text)}</div>`)}

function vPdfs(){return `<div class="hd"><h2>Saved PDFs</h2></div><div class="card">${S.pdfs.map(p=>`<div class="li" style="cursor:default"><div class="fi pdf">${ic('pdf')}</div><div class="t"><b>${esc(p.title)}.pdf</b><small>${fd(p.date)}</small></div><button class="btn sm" onclick="const p=byId('pdfs','${p.id}');dl(p.title,p.content)">${ic('down')}Download</button><button class="btn g sm d" onclick="del('pdfs','${p.id}')" aria-label="Delete">${ic('trash')}</button></div>`).join('')||`<div class="empty">${ic('pdf')}No PDFs yet — download any note as PDF and it shows up here</div>`}</div>`}

/* summarizer */
function toSum(t){SM.txt=t;SM.out='';SM.notice='';go('sum')}
function vSum(){return `<div class="col" style="max-width:880px"><div class="card"><h2>AI Summarizer</h2><p class="sub">Paste any text and get a clear summary in seconds.</p>
<textarea class="in" id="st" placeholder="Paste your text here…">${esc(SM.txt)}</textarea>
<div class="row" style="margin-top:14px"><select class="in" id="sl" style="flex:0 0 auto;min-width:180px"><option>Short (3 bullets)</option><option selected>Medium paragraph</option><option>Detailed outline</option></select><button class="btn" id="sb" onclick="sum()">${ic('lines')}Summarize</button></div></div>
<div class="card" id="so" style="${SM.out?'':'display:none'}">${sumOut()}</div></div>`}
const sumOut=()=>SM.out?`<div class="reveal">${SM.notice?`<div class="banner">${esc(SM.notice)}</div>`:''}<div class="hd"><h2>Summary</h2><span class="pill">${esc(Engine.last)}</span></div><div class="out">${md(SM.out)}</div></div>`:'';
async function sum(){
  const t=$('st').value.trim();if(!t)return toast('Paste some text first');SM.txt=t;
  if(!Auth.user){pending=sum;return openAuth('up')}
  const b=$('sb'),o=$('so');b.disabled=true;o.style.display='';o.innerHTML=skeleton();
  try{SM.out=await Engine.summarize(t,$('sl').value,S.set);SM.notice=Engine.notice}catch(e){SM.out='';err(e)}
  b.disabled=false;o.style.display=SM.out?'':'none';o.innerHTML=sumOut();
}

/* flashcards */
async function mkCards(text){
  if(!Auth.user){pending=()=>mkCards(text);return openAuth('up')}
  F.busy=true;F.cards=[];go('flash');
  try{F.cards=await Engine.cards(text,S.set);F.i=0;F.flip=false;if(Engine.notice)toast(Engine.notice)}catch(e){err(e)}
  F.busy=false;draw();
}
function vFlash(){const c=F.cards[F.i];
  return `<div class="col" style="max-width:720px"><div class="card"><h2>Flashcards</h2><p class="sub">Create a deck from a topic or one of your notes, then tap a card to flip it.</p>
<div class="row"><input class="in" id="ft" placeholder="Topic, e.g. Photosynthesis" onkeydown="if(event.key=='Enter')fcTopic()"><button class="btn" onclick="fcTopic()" ${F.busy?'disabled':''}>${ic('cards')}${F.busy?'Creating…':'Create cards'}</button></div>
${S.notes.length?`<div class="row" style="margin-top:10px"><select class="in" id="fn" onchange="if(this.value)mkCards(byId('notes',this.value).content)"><option value="">…or choose one of your notes</option>${S.notes.map(n=>`<option value="${n.id}">${esc(n.title)}</option>`).join('')}</select></div>`:''}
${c?`<div class="fc ${F.flip?'f':''}" onclick="F.flip=!F.flip;this.classList.toggle('f')"><div><p>${esc(c.q)}</p><p>${esc(c.a)}</p></div></div>
<div class="row" style="justify-content:space-between"><button class="btn g sm" onclick="fn(-1)">${ic('back')}Prev</button><span class="meta">Card ${F.i+1} of ${F.cards.length}</span><button class="btn g sm" onclick="fn(1)">Next${ic('next')}</button></div>`
:`<div class="empty">${F.busy?`<div class="spin" style="margin:0 auto 10px"></div>Creating your flashcards…`:`${ic('cards')}No cards yet`}</div>`}</div></div>`}
function fn(d){F.i=(F.i+d+F.cards.length)%F.cards.length;F.flip=false;draw()}
function fcTopic(){const t=$('ft').value.trim();if(!t)return toast('Enter a topic');mkCards('Topic: '+t)}

/* profile & settings */
const seg=(k,opts,cur)=>`<div class="seg">${opts.map(([v,l])=>`<button class="${v==cur?'on':''}" onclick="setS('${k}','${v}')">${l}</button>`).join('')}</div>`;
function setS(k,v){S.set[k]=v;save();if(k=='theme')theme();draw()}
function theme(){const t=S.set.theme;t=='auto'?document.documentElement.removeAttribute('data-theme'):document.documentElement.setAttribute('data-theme',t)}
function vProfile(){
  const u=Auth.user,s=S.set;
  const MD={auto:'Smart (recommended): the built-in AI writes general topics; Gemini handles complex topics and other languages.',builtin:'Built-in only: free and works without any setup, but English and general topics only.',external:'Gemini only: every request goes to Gemini. Needs a key or Netlify setup.'};
  return `<div class="grid2"><div class="col">
<div class="card"><div class="row" style="gap:16px;margin-bottom:6px"><div class="av" style="width:56px;height:56px;font-size:20px">${esc(initials()||'?')}</div><div><h2 style="margin:0">${u?esc(u.name||first()):'You’re not logged in'}</h2><div class="meta">${u?esc(u.email):'Log in to generate notes'}</div></div></div>
${u?`<div class="row" style="margin-top:14px"><button class="btn g sm" onclick="logout()">${ic('out')}Log out</button></div>`:`<div class="row" style="margin-top:14px"><button class="btn" onclick="openAuth('in')">Log in</button><button class="btn g" onclick="openAuth('up')">Sign up</button></div>`}</div>
<div class="card"><h2>Appearance</h2><p class="sub">Choose how Notes.io looks.</p>${seg('theme',[['auto','System'],['light','Light'],['dark','Dark']],s.theme)}</div>
<div class="card"><h2>Backup &amp; restore</h2><p class="sub">Your notes live in this browser. Download a backup file (.json) to keep them safe or move them to another device, and restore it any time. Your API key is never included.</p>
<div class="row"><button class="btn g sm" onclick="DB.exportJSON()">${ic('down')}Download backup</button><button class="btn g sm" onclick="$('imp').click()">${ic('upload')}Restore backup</button><button class="btn g sm d" onclick="clearAll()">${ic('trash')}Delete all my data</button></div>
<input type="file" id="imp" accept=".json" hidden onchange="DB.importJSON(this.files[0],ok=>{if(ok){S=fresh();S=DB.load(S);draw();toast('Backup restored')}else toast('That file isn’t a valid backup')})"></div></div>
<div class="col"><div class="card"><h2>Note preferences</h2><p class="sub">Applied to every note you generate.</p>
<div class="fld"><label>Detail level</label>${seg('detail',[['Brief','Brief'],['Detailed','Detailed'],['In-depth','In-depth']],s.detail)}<p class="meta">Brief ≈ 3 short sections • Detailed ≈ 6 sections • In-depth ≈ 9 sections with more points.</p></div>
<div class="fld"><label>Language</label><select class="in" style="width:100%" onchange="setS('lang',this.value)">${LANGS.map(x=>`<option ${x==s.lang?'selected':''}>${x}</option>`).join('')}</select><p class="meta">English works with every engine. Other languages need Gemini.</p></div></div>
<div class="card"><h2>AI engine</h2><p class="sub">Who writes your notes.</p>${seg('mode',[['auto','Smart'],['builtin','Built-in'],['external','Gemini']],s.mode)}<p class="meta" style="margin-top:10px">${MD[s.mode]}</p></div>
<div class="card"><h2>Gemini connection</h2><p class="sub">Gemini is Google’s AI model. An API key is like a password that lets this app use it for you.</p>
<div class="fld"><label>Gemini API key</label><input class="in" style="width:100%" type="password" placeholder="Paste your key (starts with AIza…)" value="${esc(s.key||'')}" onchange="S.set.key=this.value.trim();save();draw()"><p class="meta">Free to create at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>. Stored only in this browser. Not needed if the site owner set it on Netlify.</p></div>
<button class="btn g sm" id="tb" onclick="testG()">${ic('check')}Test connection</button></div></div></div>`}
async function testG(){const b=$('tb');b.disabled=true;try{await Engine.ext('Reply with the single word OK',S.set);toast('Gemini is connected ✓')}catch(e){err(e)}b.disabled=false}
function clearAll(){confirmBox('This permanently deletes all your notes, uploads and saved PDFs from this browser.',()=>{S.notes=[];S.uploads=[];S.pdfs=[];save();draw();toast('All data deleted')})}

/* ---------- PDF ---------- */
const SUB='₀₁₂₃₄₅₆₇₈₉';
const pdfSafe=s=>String(s).replace(/[₀-₉]/g,c=>SUB.indexOf(c)).replace(/→/g,'->').replace(/←/g,'<-');
function pdfBlob(title,content){
  const J=window.jspdf;if(!J)throw Error('PDF library failed to load. Check your internet connection.');
  const d=new J.jsPDF({unit:'pt',format:'a4'}),W=495;let y=64;
  const line=(t,sz,b,col)=>{d.setFont('helvetica',b?'bold':'normal');d.setFontSize(sz);d.setTextColor(...(col||[30,41,59]));for(const p of d.splitTextToSize(t,W)){if(y>780){d.addPage();y=64}d.text(p,50,y);y+=sz*1.5}};
  line(pdfSafe(title),22,1,[79,70,229]);line('Created '+fd(Date.now())+'  •  Notes.io',9,0,[100,116,139]);y+=10;
  for(const x of content.split('\n')){const c=pdfSafe(x.replace(/\*\*/g,'').replace(/`/g,'').replace(/^\*(.*)\*$/,'$1'));
    if(!c.trim()){y+=5;continue}const h=c.match(/^#+\s+(.*)/);if(h){y+=8;line(h[1],14,1)}else line(c.replace(/^\s*[-*]\s+/,'•  '),11,0)}
  const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setFontSize(9);d.setTextColor(148,163,184);d.text(`Notes.io — page ${i} of ${n}`,50,820)}
  return d.output('blob');
}
// languages like Hindi can't be drawn by the PDF library → use the browser's print dialog ("Save as PDF")
function printDoc(title,content){const w=window.open('','_blank');if(!w)return toast('Allow pop-ups to save as PDF');
  w.document.write(`<title>${esc(title)}</title><body style="font-family:system-ui,sans-serif;max-width:720px;margin:30px auto;line-height:1.6;padding:0 16px"><h1>${esc(title)}</h1>${md(content)}`);w.document.close();w.focus();setTimeout(()=>w.print(),400)}
async function dl(title,content){
  try{
    if(/[^\u0000-\u00FF\u2013\u2014\u2018-\u201D\u2022\u2026]/.test(pdfSafe(title+content))){printDoc(title,content);toast('Choose “Save as PDF” in the print window')}
    else{saveBlob(pdfBlob(title,content),title.replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'_')+'.pdf');toast('PDF downloaded')}
    if(!S.pdfs.some(p=>p.title===title&&p.content===content)){S.pdfs.unshift({id:uid(),title,content,date:Date.now()});save()}
  }catch(e){err(e)}
}

/* ---------- start ---------- */
$('q').addEventListener('input',e=>{Q=e.target.value;if(page!='notes')go('notes');else draw()});
{const h=location.hash.slice(1);if(PAGES.some(p=>p[0]==h))page=h}
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(h!=page&&PAGES.some(p=>p[0]==h)){page=h;draw()}});
drawTop();draw();
Auth.init(onAuth);   // loads the saved login (or Firebase) and then draws the app for that user
