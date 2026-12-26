const CFG = window.EUPHONIC_CONFIG;
const T = CFG.theme.web;
Object.entries({
  '--bg': T.bg, '--ink': T.ink, '--muted': T.muted, '--accent': T.accent,
  '--cta': T.cta, '--cta-ink': T.ctaInk, '--line': T.line, '--surface': T.surface, '--soft': T.soft
}).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));

const $ = id => document.getElementById(id);
const modal = $('modal');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cats = CFG.categories;
const cur = CFG.fest.currency || '₹';

firebase.initializeApp(CFG.firebase);
const auth = firebase.auth();
const db = firebase.firestore();

let user = null, profile = null, events = [], passes = [];
let page = 'home', category = '', search = '';

function toast(s) {
  $('toast').textContent = s;
  $('toast').classList.remove('hide');
  clearTimeout(window.tt);
  window.tt = setTimeout(() => $('toast').classList.add('hide'), 3500);
}
const run = fn => async (...args) => { try { await fn(...args); } catch (e) { toast(e.message || 'Something went wrong'); } };
function show(label, body) { $('modalLabel').textContent = label; $('modalBody').innerHTML = body; if (!modal.open) modal.showModal(); }
const fmt = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

async function refresh() {
  user = auth.currentUser;
  const evSnap = await db.collection('events').get();
  events = evSnap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  if (user) {
    const [pDoc, passSnap] = await Promise.all([
      db.collection('profiles').doc(user.uid).get(),
      db.collection('passes').where('user_id', '==', user.uid).get()
    ]);
    profile = pDoc.exists ? pDoc.data() : null;
    passes = passSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  } else {
    profile = null;
    passes = [];
  }
  render();
}

function go(p) { page = p; category = ''; search = ''; render(); window.scrollTo(0, 0); }

function nav() {
  const links = [['home','Home'],['explore','Explore'],['schedule','Schedule'],['passes','My passes']];
  const html = links.map(([p,t]) => `<button class="${page===p?'active':''}" onclick="go('${p}')">${t}</button>`).join('');
  $('desktop').innerHTML = html;
  $('mobile').innerHTML = html;
  $('brand').textContent = CFG.fest.name;
  $('footer').textContent = CFG.fest.footer;
  document.title = `${CFG.fest.name} | College Fest`;
  $('account').textContent = user ? 'Profile' : 'Sign in';
  $('account').onclick = () => user ? go('profile') : authForm();
}

function art(e) {
  const c = cats.find(x => x.name === e.cat) || cats[0];
  return `<div class="art" style="background:linear-gradient(135deg,${c.tint},${T.bg})"><span class="symbol">${c.icon}</span></div>`;
}

function card(e) {
  return `<article class="event" tabindex="0" role="button" onclick="details('${e.id}')" onkeydown="if(event.key==='Enter')details('${e.id}')">${art(e)}<div class="eventbody"><div class="tag">${esc(e.cat)} · ${esc(e.mode)}</div><h3>${esc(e.name)}</h3><div class="meta">${fmt(e.date)} · ${esc(e.time)}</div><div class="meta">${esc(e.venue)}</div><span class="price">${e.fee ? cur + e.fee + (e.mode==='Team'?' / team':' / person') : 'Free'}</span></div></article>`;
}

function render() {
  nav();
  const m = $('main');
  if (page === 'home' || page === 'explore') {
    m.innerHTML = `${page==='home' ? `<section class="hero"><div class="eyebrow">${esc(CFG.fest.tagline)}</div><h1>Find your stage.<br>Make your moment.</h1><p>Explore competitions, grab passes, and celebrate together.</p></section>` : '<h2>Explore events</h2>'}
      <form class="search" onsubmit="event.preventDefault();filter()"><input id="query" placeholder="Search events, categories..." value="${esc(search)}" oninput="search=this.value;filter()"><button class="primary">Search</button></form>
      <div class="sectionhead"><h2>Explore categories</h2><button class="secondary" onclick="category='';search='';$('query').value='';filter()">All</button></div>
      <div class="categories">${cats.map(c => `<button class="cat" style="background:${c.tint}" onclick="choose('${c.name}')"><span>${c.icon}</span><b>${c.name}</b></button>`).join('')}</div>
      <h2 id="eventHeading">Upcoming events</h2>
      <div class="cards" id="eventList"></div>`;
    filter();
  } else if (page === 'schedule') {
    m.innerHTML = `<h2>Festival schedule</h2><div class="panel scroll"><table><tr><th>Date</th><th>Time</th><th>Event</th><th>Venue</th></tr>${events.map(e => `<tr><td>${fmt(e.date)}</td><td>${esc(e.time)}</td><td><button onclick="details('${e.id}')" style="color:var(--accent);font-weight:600">${esc(e.name)}</button></td><td>${esc(e.venue)}</td></tr>`).join('')}</table></div>`;
  } else if (page === 'profile') {
    if (!user) { authForm(); return; }
    m.innerHTML = `<h2>Participant profile</h2><div class="panel"><p>${esc(user.email)}</p><form onsubmit="event.preventDefault();run(saveProfile)(this)"><label class="field">Full name<input name="name" required value="${esc(profile?.name)}"></label><label class="field">College / Batch<input name="college" required value="${esc(profile?.college)}"></label><button class="primary">Save profile</button></form><p><button class="secondary" onclick="run(signout)()">Sign out</button></p></div>`;
  } else if (page === 'passes') {
    if (!user) {
      m.innerHTML = `<h2>My passes</h2><div class="panel"><p>Sign in to view your registered events and entry QR passes.</p><button class="primary" onclick="authForm()">Sign in</button></div>`;
      return;
    }
    m.innerHTML = `<h2>My passes</h2><div class="cards">${passes.length ? passes.map(p => {
      const ev = events.find(e => e.id === p.event_id) || {};
      return `<div class="pass"><div class="tag">${esc(p.status)}</div><h3>${esc(ev.name || p.event_name || 'Event')}</h3><p>${esc(p.person)} ${p.team ? '· ' + esc(p.team) : ''}</p><p>${fmt(ev.date)} ${ev.time ? '· ' + esc(ev.time) : ''}<br>${esc(ev.venue || '')}</p><div id="qr-${p.id}">${p.status==='confirmed' ? '' : `<p>Waiting for organiser verification.${p.utr ? ' UTR: ' + esc(p.utr) : ''}</p>`}</div><p style="font-size:12px;overflow-wrap:anywhere">${esc(p.id)}</p><p>${p.checked_in ? 'Checked in' : 'Not checked in'}</p></div>`;
    }).join('') : '<div class="empty">No passes yet.</div>'}</div>`;
    passes.filter(p => p.status === 'confirmed').forEach(p => {
      const box = document.getElementById('qr-' + p.id);
      if (box && window.QRCode) {
        const c = document.createElement('canvas');
        QRCode.toCanvas(c, 'FEST:' + p.id, { width: 160, margin: 1 });
        box.innerHTML = '';
        box.className = 'qrbox';
        box.appendChild(c);
      }
    });
  }
}

function filter() {
  const list = events.filter(e => (!category || e.cat === category) && `${e.name} ${e.cat} ${e.venue}`.toLowerCase().includes(search.toLowerCase()));
  $('eventList').innerHTML = list.length ? list.map(card).join('') : '<div class="empty">No events found.</div>';
  $('eventHeading').textContent = category ? category + ' events' : 'Upcoming events';
  document.querySelectorAll('.cat').forEach((b, i) => b.classList.toggle('selected', cats[i].name === category));
}
function choose(c) { category = category === c ? '' : c; filter(); $('eventHeading').scrollIntoView({ behavior: 'smooth' }); }

function authForm() {
  show('Sign in', `<h2>Participant login</h2><form onsubmit="event.preventDefault();run(authSubmit)(this,event.submitter.value)"><label class="field">Email<input name="email" type="email" required></label><label class="field">Password<input name="password" type="password" minlength="8" required></label><div class="actions"><button class="primary" value="signin">Sign in</button><button class="secondary" value="signup">Create account</button></div></form>`);
}
async function authSubmit(f, action) {
  const d = Object.fromEntries(new FormData(f));
  if (action === 'signup') {
    const c = await auth.createUserWithEmailAndPassword(d.email, d.password);
    await c.user.sendEmailVerification();
    toast('Verification email sent');
  } else {
    await auth.signInWithEmailAndPassword(d.email, d.password);
  }
  modal.close();
  await refresh();
  go('profile');
}
async function signout() { await auth.signOut(); await refresh(); go('home'); }
async function saveProfile(f) {
  const d = Object.fromEntries(new FormData(f));
  await db.collection('profiles').doc(user.uid).set({ name: d.name.trim(), college: d.college.trim() });
  await refresh();
  toast('Profile saved');
}

function details(id) {
  const e = events.find(x => x.id === id);
  if (!e) return;
  show(e.cat, `${art(e)}<h2>${esc(e.name)}</h2><p>${esc(e.desc)}</p><p>${fmt(e.date)} · ${esc(e.time)}<br>${esc(e.venue)} · ${esc(e.mode)}</p><p class="price">${e.fee ? cur + e.fee : 'Free'} ${e.mode==='Team'?'/ team':'/ person'}</p><button class="primary" onclick="run(begin)('${id}')">Register / get pass</button>`);
}

async function begin(id) {
  if (!user) { authForm(); return; }
  if (!profile?.name) { modal.close(); go('profile'); toast('Complete your profile first'); return; }
  const e = events.find(x => x.id === id);
  show('Registration', `<h2>${esc(e.name)}</h2><p>${esc(profile.name)}</p><form onsubmit="event.preventDefault();run(register)(this,'${id}')">${e.mode==='Team' ? '<label class="field">Team name<input name="team" required></label><label class="field">Team members<textarea name="members" required></textarea></label>' : ''}<p class="price">Total: ${cur}${e.fee}</p><button class="primary">${e.fee ? 'Continue to UPI payment' : 'Confirm free registration'}</button></form>`);
}

async function register(f, id) {
  const e = events.find(x => x.id === id);
  const d = Object.fromEntries(new FormData(f));
  const passRef = db.collection('passes').doc();
  await passRef.set({
    user_id: user.uid,
    event_id: id,
    event_name: e.name,
    person: profile.name,
    email: user.email,
    team: (d.team || '').trim(),
    members: (d.members || '').trim(),
    fee: Number(e.fee || 0),
    status: e.fee ? 'pending' : 'confirmed',
    utr: '',
    checked_in: false,
    created_at: new Date().toISOString()
  });
  if (!e.fee) {
    modal.close();
    toast('Free pass confirmed!');
    await refresh();
    go('passes');
    return;
  }
  const uri = 'upi://pay?' + new URLSearchParams({
    pa: CFG.fest.upiId,
    pn: CFG.fest.payeeName,
    am: String(e.fee),
    cu: 'INR',
    tn: passRef.id
  });
  show('UPI payment', `<h2>Pay ${cur}${e.fee}</h2><p>Ref: ${esc(passRef.id)}</p><div class="qrbox"><canvas id="upiCanvas"></canvas></div><p><a href="${esc(uri)}" style="font-weight:600">Open UPI app</a></p><p>Pay to <strong>${esc(CFG.fest.payeeName)}</strong> (${esc(CFG.fest.upiId)}). Enter your 12-digit UTR below for organiser verification.</p><form onsubmit="event.preventDefault();run(submitUtr)(this,'${passRef.id}')"><label class="field">12-digit UTR<input name="utr" inputmode="numeric" pattern="[0-9]{12}" maxlength="12" required></label><button class="primary">Submit UTR</button></form>`);
  if (window.QRCode) QRCode.toCanvas($('upiCanvas'), uri, { width: 200, margin: 1 });
}

async function submitUtr(f, passId) {
  const utr = new FormData(f).get('utr').trim();
  await db.collection('passes').doc(passId).update({ utr });
  modal.close();
  toast('UTR submitted for organiser approval');
  await refresh();
  go('passes');
}

auth.onAuthStateChanged(() => run(refresh)());
