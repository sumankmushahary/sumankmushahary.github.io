// Public discussions. Comments are stored in the site owner's own Firebase project; who may read or
// change what is decided by firestore.rules, not by this file.
const S = window.SITE, MAX = 3000;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const prefix = document.querySelector('script[type=module][src*="assets/comments.js"]').getAttribute('src').replace(/assets\/comments\.js.*/, '');

// ---- Real store: Firebase ----
async function firebaseStore() {
  const v = 'https://www.gstatic.com/firebasejs/13.5.1/';
  const [{ initializeApp }, A, F] = await Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore-lite.js'].map(f => import(v + f)));
  const app = initializeApp(S.firebase), auth = A.getAuth(app), db = F.getFirestore(app), col = F.collection(db, 'comments');
  if (S.emulator) { A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8080); }
  await auth.authStateReady();
  const isOwner = u => !!u && u.emailVerified && (u.email || '').toLowerCase() === S.ownerEmail && u.providerData.some(p => p.providerId === 'google.com');
  const get = async (...w) => (await F.getDocs(F.query(col, ...w, F.limit(300)))).docs.map(d => ({ id: d.id, ...d.data(), at: d.data().createdAt.toDate() }));
  const providers = { google: ['Google', () => new A.GoogleAuthProvider()], facebook: ['Facebook', () => new A.FacebookAuthProvider()] };
  return {
    user: () => auth.currentUser && { uid: auth.currentUser.uid, name: auth.currentUser.displayName || 'Visitor', owner: isOwner(auth.currentUser) },
    logins: S.providers.map(p => ({ label: 'Sign in with ' + providers[p][0], run: async () => { await A.signInWithPopup(auth, providers[p][1]()); } })),
    logout: () => A.signOut(auth),
    onUser: f => A.onAuthStateChanged(auth, f),
    async list(thread) {
      const own = auth.currentUser;
      const sets = await Promise.all([get(F.where('thread', '==', thread), F.where('status', '==', 'approved')),
        own ? get(F.where('thread', '==', thread), F.where('uid', '==', own.uid)) : []]);
      return [...new Map(sets.flat().map(c => [c.id, c])).values()];
    },
    async add(thread, parent, text) {
      const u = auth.currentUser, owner = isOwner(u);
      const token = (await u.getIdTokenResult()).claims;
      await F.addDoc(col, { thread, parent, text, uid: u.uid, name: token.name || 'Visitor', author: owner, status: owner || !S.approveFirst ? 'approved' : 'pending', createdAt: F.serverTimestamp() });
    },
    pending: () => get(F.where('status', '==', 'pending')),
    approve: id => F.updateDoc(F.doc(col, id), { status: 'approved' }),
    remove: id => F.deleteDoc(F.doc(col, id))
  };
}

// ---- Preview store: used only in the draft; keeps comments in this browser ----
function previewStore() {
  let mem = [];
  const load = () => { try { return JSON.parse(localStorage.getItem('previewComments')) || []; } catch { return mem; } };
  const save = l => { mem = l; try { localStorage.setItem('previewComments', JSON.stringify(l)); } catch { /* memory only */ } };
  let user = null; const subs = [];
  const set = u => { user = u; subs.forEach(f => f()); };
  return {
    preview: true, user: () => user, onUser: f => subs.push(f),
    logins: [{ label: 'Try it as a visitor', run: async () => set({ uid: 'visitor', name: 'Preview visitor', owner: false }) }],
    logout: async () => set(null),
    list: async t => load().filter(c => c.thread === t && (c.status === 'approved' || user)).map(c => ({ ...c, at: new Date(c.at) })),
    add: async (thread, parent, text) => save([...load(), { id: 'p' + Date.now(), thread, parent, text, uid: 'visitor', name: 'Preview visitor', author: false, status: S.approveFirst ? 'pending' : 'approved', at: Date.now() }]),
    pending: async () => load().filter(c => c.status === 'pending').map(c => ({ ...c, at: new Date(c.at) })),
    approve: async id => save(load().map(c => c.id === id ? { ...c, status: 'approved' } : c)),
    remove: async id => save(load().filter(c => c.id !== id))
  };
}

let storeP;
const getStore = () => storeP ||= S.firebase ? firebaseStore() : Promise.resolve(previewStore());
const banner = here => el('p', { className: 'disc-banner' }, 'Draft preview: public comments are not connected yet. Anything you post here stays in this browser. ',
  !here && S.approveFirst && el('a', { href: prefix + 'moderate.html', textContent: 'Open the approval page' }));
const problem = e => /popup-closed|cancelled-popup/.test(e?.code || '') ? '' : /popup-blocked/.test(e?.code || '') ? 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.'
  : 'That didn’t work. Check your connection and try again. If you opened this page inside another app, open it in your normal browser.';
const head = c => el('div', { className: 'c-head' }, el('b', { textContent: c.name }), c.author && el('span', { className: 'c-badge', textContent: 'Author' }),
  c.status === 'pending' && el('span', { className: 'c-badge wait', textContent: 'Waiting for approval' }), ' ' + c.at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }));

async function mount(section) {
  const thread = section.dataset.thread, box = section.querySelector('.disc-app');
  if (!S.firebase && !S.preview) { box.replaceChildren(el('p', { className: 'disc-note', textContent: 'Comments will open here soon.' })); return; }
  box.replaceChildren(el('p', { className: 'disc-note', textContent: 'Loading comments…' }));
  let store; try { store = await getStore(); } catch { box.replaceChildren(el('p', { className: 'c-err', textContent: 'Comments could not be loaded. Please try again later.' })); storeP = null; return; }
  const listBox = el('div'), foot = el('div'), err = el('p', { className: 'c-err', role: 'alert' });
  const run = async (btn, f) => { err.textContent = ''; btn.disabled = true; try { await f(); return true; } catch (e) { err.textContent = problem(e); return false; } finally { btn.disabled = false; } };

  const form = (parent, label, done) => {
    const id = `t-${thread}-${parent || 'new'}`, ta = el('textarea', { id, maxLength: MAX, required: true });
    const send = el('button', { type: 'submit', textContent: parent ? 'Post reply' : 'Post comment' });
    const f = el('form', {}, el('label', { htmlFor: id, textContent: label }), ta, el('div', { className: 'c-row' }, send));
    f.onsubmit = async e => { e.preventDefault(); const t = ta.value.trim(); if (!t) return; if (await run(send, () => store.add(thread, parent, t))) { ta.value = ''; done?.(); await draw(); } };
    return f;
  };
  const item = (c, all) => {
    const u = store.user(), row = el('div', { className: 'c-row' }), li = el('li', { className: 'c' }, head(c), el('p', { className: 'c-text', textContent: c.text }), row);
    if (u && !c.parentShown && c.status === 'approved') {
      const b = el('button', { type: 'button', className: 'plain', textContent: 'Reply' }); row.append(b);
      b.onclick = () => { if (li.querySelector(':scope > form')) return; const f = form(c.id, `Reply to ${c.name}`); row.after(f); f.querySelector('textarea').focus(); };
    }
    if (u && (u.owner || c.uid === u.uid)) {
      const b = el('button', { type: 'button', className: 'plain', textContent: 'Delete' }); let sure = false; row.append(b);
      b.onclick = async () => { if (!sure) { sure = true; b.textContent = 'Delete for good?'; return; } if (await run(b, () => store.remove(c.id))) draw(); };
    }
    const kids = all.filter(x => x.parent === c.id);
    if (kids.length) li.append(el('ul', { className: 'c-replies' }, ...kids.map(x => item({ ...x, parentShown: true }, []))));
    return li;
  };
  async function draw() {
    let all; try { all = (await store.list(thread)).sort((a, b) => a.at - b.at); } catch { listBox.replaceChildren(el('p', { className: 'c-err', textContent: 'Comments could not be loaded. Please try again later.' })); return; }
    const ids = new Set(all.filter(c => !c.parent).map(c => c.id)), top = all.filter(c => !ids.has(c.parent));
    listBox.replaceChildren(top.length ? el('ul', { className: 'c-list' }, ...top.map(c => item(c, all))) : el('p', { className: 'disc-note', textContent: 'No comments yet. Be the first to start the discussion.' }));
  }
  const drawFoot = () => {
    const u = store.user();
    if (u) {
      const out = el('button', { type: 'button', className: 'plain', textContent: 'Sign out' }); out.onclick = () => run(out, store.logout);
      const f = form('', 'Add a comment'); f.lastChild.append(el('span', { className: 'disc-note', textContent: `Signed in as ${u.name}` }), out);
      foot.replaceChildren(f, el('p', { className: 'disc-note', textContent: u.owner ? 'You can delete any comment.' : `Your name and comment are shown publicly${S.approveFirst ? ' once approved' : ''}. Your email address is not shown.` }));
    } else {
      foot.replaceChildren(el('div', { className: 'c-row' }, ...store.logins.map(l => { const b = el('button', { type: 'button', textContent: l.label }); b.onclick = () => run(b, l.run); return b; })),
        el('p', { className: 'disc-note', textContent: 'Anyone can read. Sign in to comment.' }));
    }
  };
  box.replaceChildren(...[store.preview && banner(), listBox, foot, err].filter(Boolean));
  let last = store.user()?.uid; drawFoot(); await draw();
  store.onUser(() => { const now = store.user()?.uid; if (now === last) return; last = now; drawFoot(); draw(); });
}

async function moderate(box) {
  if (!S.firebase && !S.preview) { box.append(el('p', { textContent: 'Comments are not connected yet.' })); return; }
  let store; try { store = await getStore(); } catch { box.append(el('p', { className: 'c-err', textContent: 'Could not connect. Please reload the page.' })); return; }
  const draw = async () => {
    const u = store.user(), out = store.preview ? [banner(true)] : [];
    if (!store.preview && !u?.owner) {
      out.push(el('p', { textContent: u ? 'This account can’t approve comments. Sign in with the site owner’s Google account.' : 'Sign in with your Google account to approve comments.' }));
      const b = el('button', { type: 'button', textContent: u ? 'Sign out' : 'Sign in with Google' }), e = el('p', { className: 'c-err' });
      b.onclick = async () => { try { await (u ? store.logout() : store.logins[0].run()); } catch (x) { e.textContent = problem(x); } }; out.push(b, e);
    } else {
      let list = null; try { list = (await store.pending()).sort((a, b) => a.at - b.at); } catch { out.push(el('p', { className: 'c-err', textContent: 'Could not load comments. Please reload the page.' })); }
      if (list && !list.length) out.push(el('p', { textContent: 'Nothing is waiting for approval.' }));
      for (const c of list || []) {
        const t = S.threads[c.thread], yes = el('button', { type: 'button', textContent: 'Approve' }), no = el('button', { type: 'button', className: 'plain', textContent: 'Delete' }), e = el('p', { className: 'c-err' });
        const act = f => async () => { yes.disabled = no.disabled = true; try { await f(c.id); await draw(); } catch { yes.disabled = no.disabled = false; e.textContent = 'That didn’t work. Please try again.'; } };
        yes.onclick = act(store.approve); no.onclick = act(store.remove);
        out.push(el('div', { className: 'c' }, head(c), el('p', { className: 'disc-note' }, 'On ', t ? el('a', { href: prefix + t.href, textContent: t.title }) : 'an unknown page', c.parent && ' (reply)'),
          el('p', { className: 'c-text', textContent: c.text }), el('div', { className: 'c-row' }, yes, no), e));
      }
    }
    box.replaceChildren(...out);
  };
  await draw(); let last = store.user()?.uid;
  store.onUser(() => { const now = store.user()?.uid; if (now !== last) { last = now; draw(); } });
}

const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); mount(e.target); } }), { rootMargin: '300px' });
document.querySelectorAll('.disc').forEach(s => seen.observe(s));
const m = document.getElementById('moderate'); if (m) moderate(m);
