// Google sign-in and each account's shared copy of its list, in the site's Firebase project.
//   shelves/{uid}/parts/main   { json, rev }   items, Star Wars, deletions
//   shelves/{uid}/parts/media  { json, rev }   posters, summaries and lengths found online
// The Firebase code is loaded only on devices that use sync.

const VERSION = '13.5.1';
const PARTS = ['main', 'media'];

const loadSdk = async () => {
  const url = (name) => `https://www.gstatic.com/firebasejs/${VERSION}/firebase-${name}.js`;
  const [app, auth, db] = await Promise.all(['app', 'auth', 'firestore'].map((n) => import(url(n))));
  return { ...app, ...auth, ...db };
};

export function createCloud(config, load = loadSdk) {
  let ready = null; // loading, shared by all callers
  let revs = '';    // the last version this device read or wrote

  function prepare() {
    ready ??= load().then((sdk) => {
      const app = sdk.initializeApp(config);
      return { sdk, auth: sdk.getAuth(app), db: sdk.getFirestore(app) };
    }).catch((err) => { ready = null; throw Object.assign(new Error('Firebase did not load'), { code: 'unavailable', cause: err }); });
    return ready;
  }
  const person = (u) => (u ? { uid: u.uid, name: u.email || u.displayName || '' } : null);
  const refs = ({ sdk, db }, uid) => PARTS.map((p) => sdk.doc(db, 'shelves', uid, 'parts', p));
  const revOf = (snaps) => snaps.map((s) => (s.exists() ? s.data().rev : '')).join('|');

  return {
    available: Boolean(config),
    prepare,
    /** Whoever is still signed in from last time, or null. */
    async restore() {
      const { auth } = await prepare();
      await auth.authStateReady();
      return person(auth.currentUser);
    },
    /** Opens Google's window. Call straight from a click, after prepare(), or the browser blocks it. */
    async signIn() {
      const { sdk, auth } = await prepare();
      const provider = new sdk.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      return person((await sdk.signInWithPopup(auth, provider)).user);
    },
    /** Google's window again, for the same account: Firebase asks for it before an account is deleted. Call straight from a click. */
    async confirmUser() {
      const { sdk, auth } = await prepare();
      if (!auth.currentUser) throw Object.assign(new Error('signed out'), { code: 'unauthenticated' });
      const provider = new sdk.GoogleAuthProvider();
      provider.setCustomParameters({ login_hint: auth.currentUser.email ?? '' });
      await sdk.reauthenticateWithPopup(auth.currentUser, provider);
    },
    /** Deletes the shared list and then the account. */
    async erase(uid) {
      const fb = await prepare();
      if (fb.auth.currentUser?.uid !== uid) throw Object.assign(new Error('signed out'), { code: 'unauthenticated' });
      await fb.sdk.runTransaction(fb.db, async (t) => { refs(fb, uid).forEach((d) => t.delete(d)); });
      await fb.sdk.deleteUser(fb.auth.currentUser);
    },
    async signOut() { const { sdk, auth } = await prepare(); await sdk.signOut(auth); },

    /** Atomic read → `change(raw or null)` → write. `change` returns the new state, or null to leave it; it may run again. */
    async transact(uid, change) {
      const fb = await prepare();
      const docs = refs(fb, uid);
      let next = '';
      await fb.sdk.runTransaction(fb.db, async (t) => {
        const snaps = await Promise.all(docs.map((d) => t.get(d)));
        next = revOf(snaps);
        const [main, media] = snaps.map((s) => (s.exists() ? JSON.parse(s.data().json) : null));
        const state = change(main ? { ...main, media: media ?? {} } : null);
        if (!state) return;
        const { media: newMedia, ...newMain } = state;
        const rev = crypto.randomUUID();
        const written = snaps.map((s, i) => {
          const json = JSON.stringify(i ? newMedia : newMain);
          if (s.exists() && s.data().json === json) return s.data().rev;
          t.set(docs[i], { json, rev });
          return rev;
        });
        next = written.join('|');
      });
      revs = next;
    },

    /** Calls `onChange` when another device wrote something. Returns a function that stops listening. */
    async watch(uid, onChange, onError) {
      const fb = await prepare();
      const seen = PARTS.map(() => null);
      const stops = refs(fb, uid).map((d, i) => fb.sdk.onSnapshot(d, (s) => {
        if (s.metadata.fromCache) return;
        seen[i] = s.exists() ? s.data().rev : '';
        if (!seen.includes(null) && seen.join('|') !== revs) onChange();
      }, onError));
      return () => stops.forEach((stop) => stop());
    },
  };
}
