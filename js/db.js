/* DATABASE — each account gets its own JSON "database" (notes, uploads, pdfs, settings)
   stored in this browser's localStorage. Backup/restore = download/upload that JSON. */
const DB={
  key:'notesio_db_guest',
  // switch to the logged-in user's database (or 'guest')
  user(uid){
    const k='notesio_db_'+uid;
    // one-time migration of data saved by the older version of the app
    if(uid!='guest'&&!localStorage.getItem(k)){const old=localStorage.getItem('notesio_db');if(old){localStorage.setItem(k,old);localStorage.removeItem('notesio_db')}}
    this.key=k;
  },
  load(def){
    try{const r=JSON.parse(localStorage.getItem(this.key)||'null');if(r){const ds=def.set;Object.assign(def,r);def.set=Object.assign(ds,r.set)}}catch(e){}
    return def;
  },
  save(s){try{localStorage.setItem(this.key,JSON.stringify(s))}catch(e){}},
  // backup file (your API key is NOT included)
  exportJSON(){
    const d=JSON.parse(localStorage.getItem(this.key)||'{}');if(d.set)delete d.set.key;
    saveBlob(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),'notesio-backup.json');
  },
  importJSON(file,done){
    if(!file)return;const r=new FileReader();
    r.onload=()=>{try{
      const d=JSON.parse(r.result);if(!Array.isArray(d.notes))throw 0;
      const cur=JSON.parse(localStorage.getItem(this.key)||'{}');
      d.set=Object.assign({},d.set,{key:(cur.set||{}).key||''});
      localStorage.setItem(this.key,JSON.stringify(d));done(true);
    }catch(e){done(false)}};
    r.readAsText(file);
  }
};
function saveBlob(b,n){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
