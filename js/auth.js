/* AUTHENTICATION — Google + email/password.
   1) Real mode: paste your Firebase web config below (steps in the guide). Google sign-in works, accounts live on Firebase.
   2) Demo mode (config empty): email accounts are stored only in this browser (password is hashed). Google button explains setup. */
const FIREBASE_CONFIG={apiKey:'',authDomain:'',projectId:'',appId:''};

const Auth={
  user:null,                       // {uid,name,email} or null
  fb:!!FIREBASE_CONFIG.apiKey,     // true = Firebase mode
  init(cb){this.cb=cb;if(this.fb)this.initFB();else{this.user=this.session();cb(this.user)}},

  /* ---- Firebase mode ---- */
  load(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('Could not load Firebase'));document.head.appendChild(s)})},
  async initFB(){
    try{
      const B='https://www.gstatic.com/firebasejs/10.12.2/';
      await this.load(B+'firebase-app-compat.js');await this.load(B+'firebase-auth-compat.js');
      firebase.initializeApp(FIREBASE_CONFIG);
      firebase.auth().onAuthStateChanged(u=>{this.user=u?{uid:u.uid,name:u.displayName||'',email:u.email||''}:null;this.cb(this.user)});
    }catch(e){this.fb=false;this.user=this.session();this.cb(this.user)}   // fall back to demo mode
  },
  fe(e){const m={'auth/email-already-in-use':'An account with this email already exists. Try logging in.','auth/invalid-credential':'Wrong email or password.','auth/wrong-password':'Wrong email or password.','auth/user-not-found':'No account found with this email.','auth/weak-password':'Password must be at least 6 characters.','auth/popup-closed-by-user':'Google sign-in was cancelled.','auth/too-many-requests':'Too many attempts. Try again in a few minutes.','auth/unauthorized-domain':'This website address is not authorised in Firebase (Authentication → Settings → Authorized domains).'};return Error(m[e.code]||e.message)},

  /* ---- Demo (local) mode ---- */
  users(){try{return JSON.parse(localStorage.getItem('notesio_users')||'{}')}catch(e){return{}}},
  session(){const e=localStorage.getItem('notesio_session'),u=this.users()[e];return u?{uid:u.uid,name:u.name,email:e}:null},
  async hash(p,salt){
    if(!(window.crypto&&crypto.subtle))throw Error('Login needs a secure page (https or localhost).');
    const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+p));
    return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
  },

  /* ---- Public API used by the app ---- */
  async signUp(name,email,pass){
    email=email.toLowerCase();
    if(this.fb){try{const c=await firebase.auth().createUserWithEmailAndPassword(email,pass);await c.user.updateProfile({displayName:name});this.user={uid:c.user.uid,name,email};this.cb(this.user)}catch(e){throw this.fe(e)}return}
    const us=this.users();if(us[email])throw Error('An account with this email already exists. Try logging in.');
    const salt=Math.random().toString(36).slice(2),uid='u'+Date.now().toString(36);
    us[email]={uid,name,salt,hash:await this.hash(pass,salt)};
    localStorage.setItem('notesio_users',JSON.stringify(us));localStorage.setItem('notesio_session',email);
    this.user={uid,name,email};this.cb(this.user);
  },
  async signIn(email,pass){
    email=email.toLowerCase();
    if(this.fb){try{await firebase.auth().signInWithEmailAndPassword(email,pass)}catch(e){throw this.fe(e)}return}
    const u=this.users()[email];
    if(!u||u.hash!==await this.hash(pass,u.salt))throw Error('Wrong email or password.');
    localStorage.setItem('notesio_session',email);this.user={uid:u.uid,name:u.name,email};this.cb(this.user);
  },
  async google(){
    if(!this.fb)throw Error('Google sign-in needs a one-time Firebase setup (see js/auth.js). For now, use email.');
    try{await firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider())}catch(e){throw this.fe(e)}
  },
  async signOut(){
    if(this.fb)await firebase.auth().signOut();
    else{localStorage.removeItem('notesio_session');this.user=null;this.cb(null)}
  }
};
