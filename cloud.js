// Liga o app às contas do Firebase quando firebase-config.js estiver preenchido.
// Login: nome de usuário + senha. Por baixo, o Firebase precisa de um e-mail,
// então o app monta um e-mail interno a partir do nome (nenhuma mensagem é enviada).
// Dados: um documento por conta em users/{id}, com { name, c, cfg, updated }.

const config = window.FIREBASE_CONFIG;
const app = window.pokeApp;
const VERSION = '13.5.1';
const DOMAIN = '@usuarios.pokedex-tcg.app';

if (config && app) {
  init().catch(e => {
    console.error(e);
    app.authFail('Não foi possível conectar. Confira a internet e recarregue a página.');
  });
}

const MESSAGES = {
  'auth/email-already-in-use': 'Esse nome de usuário já está em uso.',
  'auth/invalid-credential': 'Usuário ou senha incorretos.',
  'auth/invalid-login-credentials': 'Usuário ou senha incorretos.',
  'auth/wrong-password': 'Usuário ou senha incorretos.',
  'auth/user-not-found': 'Usuário ou senha incorretos.',
  'auth/invalid-email': 'Usuário ou senha incorretos.',
  'auth/user-disabled': 'Essa conta foi desativada.',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos e tente de novo.',
  'auth/network-request-failed': 'Sem conexão com a internet.',
  'auth/operation-not-allowed': 'O login por usuário e senha não está ligado no Firebase.',
  'auth/admin-restricted-operation': 'A criação de novas contas está fechada.'
};
const message = e => MESSAGES[e && e.code] || 'Não deu certo. Tente de novo.';

async function init() {
  const base = `https://www.gstatic.com/firebasejs/${VERSION}/`;
  const [{initializeApp}, A, F] = await Promise.all([
    import(base + 'firebase-app.js'),
    import(base + 'firebase-auth.js'),
    import(base + 'firebase-firestore.js')
  ]);
  const fb = initializeApp(config);
  const auth = A.getAuth(fb);
  let db;
  try {
    // guarda uma cópia no aparelho: abre rápido e funciona sem internet
    db = F.initializeFirestore(fb, {localCache: F.persistentLocalCache({tabManager: F.persistentMultipleTabManager()})});
  } catch (e) {
    db = F.getFirestore(fb);
  }

  let ref = null, name = '', unsub = null, began = false, pending = null, timer = 0;

  // grava no máximo uma vez a cada 0,8 s, mesmo que marquem várias cartas seguidas
  async function flush() {
    clearTimeout(timer);
    if (!pending || !ref) return;
    const s = pending; pending = null;
    const write = F.setDoc(ref, {name, c: s.c, cfg: s.cfg, updated: F.serverTimestamp()});
    if (!navigator.onLine) app.setStatus('Sem internet: sincroniza depois', true);
    try {
      await write;
      if (!pending) app.setStatus('Salvo na nuvem');
    } catch (e) {
      console.error(e);
      app.setStatus('Não foi possível salvar', true);
    }
  }
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  addEventListener('online', () => { if (ref && !pending) app.setStatus('Salvo na nuvem'); });

  app.cloud = {
    async signIn(user, pass) {
      try { await A.signInWithEmailAndPassword(auth, user + DOMAIN, pass); }
      catch (e) { throw new Error(message(e)); }
    },
    async signUp(user, pass) {
      try { await A.createUserWithEmailAndPassword(auth, user + DOMAIN, pass); }
      catch (e) { throw new Error(message(e)); }
    },
    async signOut() {
      await flush();
      await A.signOut(auth);
    },
    save(state) {
      pending = state;
      app.setStatus('Salvando…');
      clearTimeout(timer);
      timer = setTimeout(flush, 800);
    }
  };

  A.onAuthStateChanged(auth, user => {
    if (unsub) { unsub(); unsub = null; }
    began = false; pending = null; clearTimeout(timer);
    if (!user) { ref = null; app.signedOut(); return; }
    name = (user.email || '').replace(DOMAIN, '');
    ref = F.doc(db, 'users', user.uid);
    unsub = F.onSnapshot(ref, snap => {
      // num aparelho novo, espera a resposta do servidor antes de achar que a conta está vazia
      if (!snap.exists() && snap.metadata.fromCache) return;
      if (snap.metadata.hasPendingWrites) return;
      const data = snap.exists() ? snap.data() : {};
      if (!began) { began = true; app.begin(data, {name, isNew: !snap.exists()}); }
      else if (!pending) app.remote(data);   // mudança feita em outro aparelho
    }, err => {
      console.error(err);
      app.authFail('Não foi possível ler seus dados. Recarregue a página.');
    });
  });
}
