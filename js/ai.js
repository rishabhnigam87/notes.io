/* AI ENGINE — decides who writes your notes.
   • Built-in AI  : offline knowledge (data/knowledge.json) + Wikipedia engine + local summarizer. Free, English only.
   • Gemini (LLM) : Google's external AI. Used for complex topics and non-English languages.
                    Called either with your own key (Profile page) or through the Netlify backend (/api/generate). */

// How much the built-in AI writes for each "detail level"; `words` guides Gemini
const LV={
  Brief:{sec:3,b:2,s:1,intro:2,tk:3,words:'about 250 words'},
  Detailed:{sec:6,b:3,s:3,intro:3,tk:5,words:'about 600 words'},
  'In-depth':{sec:9,b:5,s:5,intro:5,tk:6,words:'about 1200 words, thorough, with examples'}
};
const NOGEM='Gemini isn’t connected yet. Open Profile → Gemini connection and paste your API key (or deploy on Netlify with GEMINI_API_KEY set).';

const Engine={
  last:'Built-in AI',notice:'',kb:null,
  lv(set){return LV[set.detail]||LV.Detailed},
  async loadKB(){if(!this.kb){try{this.kb=await(await fetch('data/knowledge.json')).json()}catch(e){this.kb=[]}}return this.kb},
  // "complex" = long question or advanced vocabulary → sent to Gemini
  isComplex(t){return t.trim().split(/\s+/).length>6||/\b(advanced|quantum|theorem|proof|derive|derivation|differential|tensor|relativity|cryptograph\w*|thermodynamic\w*|eigen\w*|topology|research|graduate|in-depth|complexity|transformer|bayesian|stochastic)\b/i.test(t)},
  sents(t){return(t.replace(/\s+/g,' ').match(/[^.!?]{25,}[.!?](?=\s|$)/g)||[]).map(s=>s.trim())},

  /* ---------- notes ---------- */
  async generate(topic,set){
    this.notice='';
    const m=set.mode||'auto',L=this.lv(set),lang=set.lang||'English',nonEn=lang!='English';
    const n=topic.toLowerCase().replace(/[^\w ]/g,' ').replace(/\s+/g,' ').trim();
    const prompt=`Write study notes on: "${topic}". Language: ${lang}. Length: ${L.words}. Format in Markdown: numbered "## 1. Section" headings, short bullets, **bold** key terms, and finish with "## Key Takeaways". No preamble.`;
    const wantExt=m=='external'||(m=='auto'&&(this.isComplex(topic)||nonEn));
    if(m=='builtin'&&nonEn)this.notice=`Built-in AI writes in English only. Switch the AI engine to Smart or Gemini to get notes in ${lang}.`;
    if(wantExt){
      try{return await this.ext(prompt,set)}
      catch(e){
        if(m=='external')throw e;
        this.notice=nonEn?`Showing English — connect Gemini in Profile to get notes in ${lang}.`:'Gemini isn’t connected, so the built-in AI wrote these notes. Connect Gemini in Profile for deeper coverage of complex topics.';
      }
    }
    const kb=await this.loadKB();
    const e=kb.find(e=>e.k.some(a=>n==a||(n.split(' ').length<=4&&n.includes(a))));
    if(e){this.last='Built-in AI (offline knowledge)';return this.fmtKB(e,L)}
    try{return await this.wiki(topic,L)}
    catch(err){if(m=='builtin'||wantExt)throw err;return await this.ext(prompt,set)}
  },
  fmtKB(e,L){
    let n=1,o=`## ${n++}. Introduction\n${e.intro}\n\n`;
    for(const[h,b]of e.s.slice(0,L.sec))o+=`## ${n++}. ${h}\n`+b.slice(0,L.b).map(x=>'- '+x).join('\n')+'\n\n';
    return o+'## Key Takeaways\n'+e.take.slice(0,L.tk).map(x=>'- '+x).join('\n');
  },
  async wiki(topic,L){
    const u='https://en.wikipedia.org/w/api.php?format=json&origin=*&action=query&redirects=1&prop=extracts&explaintext=1&exsectionformat=wiki&generator=search&gsrlimit=1&gsrsearch='+encodeURIComponent(topic);
    let j;try{j=await(await fetch(u)).json()}catch(e){throw Error('Built-in AI needs an internet connection for this topic.')}
    const p=j.query&&Object.values(j.query.pages)[0];
    if(!p||!p.extract)throw Error('Built-in AI couldn’t find this topic. Try rephrasing, or use Gemini in Profile.');
    const x=p.extract.split(/\n\s*==+ *([^=\n]+?) *==+\s*\n/),skip=/^(see also|references|external links|further reading|notes|bibliography|sources|citations)/i;
    let n=1,o=`## ${n++}. Introduction\n${this.sents(x[0]).slice(0,L.intro).join(' ')||x[0].slice(0,400)}\n\n`;const tk=[];
    for(let i=1;i<x.length&&n<=L.sec+1;i+=2){
      if(skip.test(x[i]))continue;const s=this.sents(x[i+1]||'').slice(0,L.s);if(!s.length)continue;
      o+=`## ${n++}. ${x[i]}\n`+s.map(a=>'- '+a).join('\n')+'\n\n';tk.push(s[0]);
    }
    o+='## Key Takeaways\n'+(tk.length?tk:this.sents(x[0]).slice(0,3)).slice(0,L.tk).map(a=>'- '+a).join('\n')+`\n\n*Source: Wikipedia — ${p.title}*`;
    this.last='Built-in AI (Wikipedia engine)';return o;
  },

  /* ---------- external LLM (Gemini) ---------- */
  async ext(prompt,set){
    let t;
    if(set.key){   // direct call from the browser with the user's own key
      let r;try{r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':set.key},body:JSON.stringify({contents:[{parts:[{text:prompt}]}]})})}catch(e){throw Error('Couldn’t reach Gemini. Check your internet connection.')}
      const j=await r.json().catch(()=>({}));if(!r.ok)throw Error('Gemini: '+(j.error?.message||'request failed'));
      t=j.candidates?.[0]?.content?.parts?.map(p=>p.text).join('');
    }else{         // through the Netlify backend (key stays secret on the server)
      let r;try{r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt})})}catch(e){throw Error(NOGEM)}
      const j=await r.json().catch(()=>({}));if(!r.ok||!j.text)throw Error(j.error&&r.status!=404?'Gemini: '+j.error:NOGEM);
      t=j.text;
    }
    if(!t)throw Error('Gemini returned an empty answer. Try again.');
    this.last='Gemini (external AI)';return t;
  },

  /* ---------- summarizer ---------- */
  async summarize(text,style,set){
    this.notice='';const m=set.mode||'auto',nonEn=(set.lang||'English')!='English';
    if(m=='external'||(m=='auto'&&nonEn)){
      try{return await this.ext(`Summarize the text below as: ${style}. Language: ${set.lang}. Use Markdown, no preamble.\n\n${text.slice(0,30000)}`,set)}
      catch(e){if(m=='external')throw e;this.notice=`Showing English — connect Gemini in Profile to get summaries in ${set.lang}.`}
    }
    // built-in: extractive summary (picks the highest-scoring sentences by word frequency)
    const S=this.sents(text);if(!S.length)return text.slice(0,400);
    const f={};(text.toLowerCase().match(/[a-z]{4,}/g)||[]).forEach(w=>f[w]=(f[w]||0)+1);
    const sc=S.map((s,i)=>({i,s,v:(s.toLowerCase().match(/[a-z]{4,}/g)||[]).reduce((a,w)=>a+f[w],0)/Math.sqrt(s.length)}));
    const k=/Short/.test(style)?3:/Detailed/.test(style)?8:5;
    const top=sc.sort((a,b)=>b.v-a.v).slice(0,k).sort((a,b)=>a.i-b.i).map(x=>x.s);
    this.last='Built-in AI';return /Medium/.test(style)?top.join(' '):top.map(x=>'- '+x).join('\n');
  },

  /* ---------- flashcards ---------- */
  async cards(text,set){
    this.notice='';const m=set.mode||'auto',nonEn=(set.lang||'English')!='English';
    if(m=='external'||(m=='auto'&&(set.key||nonEn))){
      try{const t=await this.ext(`Create 8 flashcards from the material below. Language: ${set.lang}. Return ONLY a JSON array of {"q":"question","a":"short answer"}.\n\n${text.slice(0,20000)}`,set);return JSON.parse(t.match(/\[[\s\S]*\]/)[0])}
      catch(e){if(m=='external')throw e;if(nonEn)this.notice=`Showing English — connect Gemini in Profile for ${set.lang} flashcards.`}
    }
    if(text.startsWith('Topic: '))text=await this.generate(text.slice(7),Object.assign({},set,{mode:'builtin',lang:'English'}));
    const c=[],seen={};let h='';
    for(const l of text.split('\n')){
      const H=l.match(/^#+\s+(?:\d+\.\s*)?(.*)/);if(H){h=H[1];continue}
      const s=l.replace(/^\s*[-*]\s+|^\s*\d+[.)]\s+/,'').replace(/\*\*/g,'').trim();
      if(s.length>25&&h&&h!='Key Takeaways'&&!seen[h]){seen[h]=1;c.push({q:`What should you know about: ${h}?`,a:s})}
    }
    if(c.length<4)for(const s of this.sents(text).slice(0,8-c.length))c.push({q:`Explain: "${s.split(' ').slice(0,7).join(' ')}…"`,a:s});
    this.last='Built-in AI';return c.slice(0,8);
  }
};
