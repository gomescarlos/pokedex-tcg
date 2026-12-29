// Liga o app às contas do Firebase quando firebase-config.js estiver preenchido.
// Login: e-mail + senha, com "esqueci minha senha".
// Contas antigas, criadas com nome de usuário, usam um e-mail interno montado a partir do nome
// (nome + DOMAIN). Elas continuam entrando pelo nome e podem adicionar um e-mail de verdade.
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
  'auth/email-already-in-use': 'Esse e-mail já tem uma conta. Tente entrar.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/invalid-login-credentials': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/invalid-email': 'Esse e-mail não parece válido.',
  'auth/missing-email': 'Digite o e-mail.',
  'auth/requires-recent-login': 'Por segurança, saia e entre de novo na conta antes de adicionar o e-mail.',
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
  auth.languageCode = 'pt-BR';   // idioma dos e-mails de senha, quando o modelo em português estiver ativo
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

  const toEmail = id => id.includes('@') ? id : id + DOMAIN;   // nome de usuário = conta antiga
  app.cloud = {
    async signIn(id, pass) {
      try { await A.signInWithEmailAndPassword(auth, toEmail(id), pass); }
      catch (e) { throw new Error(message(e)); }
    },
    async signUp(email, pass) {
      try { await A.createUserWithEmailAndPassword(auth, email, pass); }
      catch (e) { throw new Error(message(e)); }
    },
    async resetPassword(email) {
      try { await A.sendPasswordResetEmail(auth, email); }
      catch (e) {
        // não contamos se o e-mail tem conta ou não; só erros de rede ou limite aparecem
        if (e.code === 'auth/user-not-found') return;
        throw new Error(message(e));
      }
    },
    async addEmail(email) {
      if (!auth.currentUser) throw new Error('Entre na conta de novo.');
      try { await A.verifyBeforeUpdateEmail(auth.currentUser, email); }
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
    const email = user.email || '';
    const legacy = email.endsWith(DOMAIN);
    // o nome guardado no documento tem no máximo 20 letras (regra do Firestore)
    name = (legacy ? email.slice(0, -DOMAIN.length) : email.split('@')[0]).slice(0, 20);
    ref = F.doc(db, 'users', user.uid);
    unsub = F.onSnapshot(ref, snap => {
      // num aparelho novo, espera a resposta do servidor antes de achar que a conta está vazia
      if (!snap.exists() && snap.metadata.fromCache) return;
      if (snap.metadata.hasPendingWrites) return;
      const data = snap.exists() ? snap.data() : {};
      if (!began) { began = true; app.begin(data, {name, email: legacy ? '' : email, legacy, isNew: !snap.exists()}); }
      else if (!pending) app.remote(data);   // mudança feita em outro aparelho
    }, err => {
      console.error(err);
      app.authFail('Não foi possível ler seus dados. Recarregue a página.');
    });
  });
}
