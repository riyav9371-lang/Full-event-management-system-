/* ===== Helpers ===== */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const CATS = ['Technical', 'Cultural', 'Sports', 'Workshop', 'Seminar'];
const ADMIN_PASSWORD = 'admin123';

/* ===== Data (LocalStorage) ===== */
const seed = [
  {id:'e1',title:'CodeStorm Hackathon',category:'Technical',date:'2027-01-18',time:'10:00',venue:'Main Auditorium',seats:100,desc:'A 6-hour coding sprint. Build, test and pitch a working project.'},
  {id:'e2',title:'Rangmanch Cultural Night',category:'Cultural',date:'2027-01-25',time:'17:30',venue:'Open Air Theatre',seats:250,desc:'Dance, music and drama performances by student clubs.'},
  {id:'e3',title:'Inter-College Cricket Cup',category:'Sports',date:'2027-02-02',time:'08:00',venue:'College Ground',seats:60,desc:'Knockout T10 cricket tournament. Teams of 11.'},
  {id:'e4',title:'Web Dev Workshop',category:'Workshop',date:'2027-02-08',time:'11:00',venue:'Lab 3',seats:40,desc:'Hands-on HTML, CSS and JavaScript workshop for beginners.'},
  {id:'e5',title:'AI in Careers Seminar',category:'Seminar',date:'2027-02-15',time:'14:00',venue:'Seminar Hall B',seats:120,desc:'Industry speakers on how AI is changing jobs and skills.'}
];
let events = load('ee_events', null);
if (!events) { events = seed; save('ee_events', events); }
let regs = load('ee_regs', []);
let isAdmin = sessionStorage.getItem('ee_admin') === '1';
let tab = 'dash';

const used = id => regs.filter(r => r.eventId === id && r.status !== 'Rejected').length;
const left = e => e.seats - used(e.id);
const title = id => (events.find(e => e.id === id) || {title: '(deleted event)'}).title;
const fmt = d => new Date(d + 'T00:00').toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'});
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2400); };
const openModal = h => { $('#modal').innerHTML = `<div class="box"><button class="x" data-a="close">✕</button>${h}</div>`; $('#modal').classList.add('open'); };
const closeModal = () => $('#modal').classList.remove('open');
const saveAll = () => { save('ee_events', events); save('ee_regs', regs); };

/* ===== Views ===== */
function showView(v) {
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('active', s.id === v));
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  ({home: renderHome, events: renderEvents, my: renderMy, admin: renderAdmin})[v]();
  window.scrollTo(0, 0);
}

const card = e => { const l = left(e); return `<article class="card"><span class="tag">${esc(e.category)}</span><h3>${esc(e.title)}</h3>
<p class="meta">📅 ${fmt(e.date)}, ${esc(e.time)}<br>📍 ${esc(e.venue)}</p>
<div class="seats ${l <= 0 ? 'full' : ''}">${l > 0 ? l + ' seats left' : 'Sold out'}</div>
<div class="row"><button class="btn ghost" data-a="view" data-id="${e.id}">Details</button><button class="btn" data-a="reg" data-id="${e.id}" ${l <= 0 ? 'disabled' : ''}>Register</button></div></article>`; };

function renderHome() {
  const seats = events.reduce((a, e) => a + Math.max(left(e), 0), 0);
  $('#homeStats').innerHTML = [[events.length, 'Events live'], [regs.length, 'Registrations'], [seats, 'Seats open']].map(s => `<div class="stat"><b>${s[0]}</b><span>${s[1]}</span></div>`).join('');
  const up = [...events].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  $('#featured').innerHTML = up.map(card).join('') || '<div class="empty">No events yet.</div>';
}

function renderEvents() {
  const sel = $('#cat');
  if (!sel.options.length) sel.innerHTML = '<option value="">All categories</option>' + CATS.map(c => `<option>${c}</option>`).join('');
  const q = $('#q').value.toLowerCase(), c = sel.value, a = $('#avail').value;
  const list = events.filter(e => (!q || (e.title + e.venue + e.desc).toLowerCase().includes(q)) && (!c || e.category === c) && (a !== 'open' || left(e) > 0))
    .sort((x, y) => x.date.localeCompare(y.date));
  $('#eventList').innerHTML = list.map(card).join('') || '<div class="empty">No events match. Try a different search or filter.</div>';
}

function renderMy() {
  const email = $('#myEmail').value.trim().toLowerCase();
  if (!email) { $('#myEmail').value = localStorage.getItem('ee_email') || ''; if (!$('#myEmail').value) { $('#myList').innerHTML = '<div class="empty">Enter your email to see your tickets and their status.</div>'; return; } }
  const e2 = $('#myEmail').value.trim().toLowerCase();
  const mine = regs.filter(r => r.email.toLowerCase() === e2);
  $('#myList').innerHTML = mine.map(r => { const ev = events.find(x => x.id === r.eventId);
    return `<div class="ticket"><div><b>${esc(title(r.eventId))}</b><div class="meta">${ev ? fmt(ev.date) + ', ' + esc(ev.venue) : ''}<br>Ticket: ${r.id} · ${esc(r.name)}</div></div>
    <div class="row"><span class="badge ${r.status}">${r.status}</span><button class="btn bad sm" data-a="cancel" data-id="${r.id}">Cancel</button></div></div>`; }).join('')
    || '<div class="empty">No registrations found for this email. Register for an event first.</div>';
}

/* ===== Modals ===== */
function details(id) {
  const e = events.find(x => x.id === id), l = left(e);
  openModal(`<span class="tag">${esc(e.category)}</span><h2>${esc(e.title)}</h2>
  <p class="meta">📅 ${fmt(e.date)}, ${esc(e.time)}<br>📍 ${esc(e.venue)}<br>🎟 ${l > 0 ? l + ' of ' + e.seats + ' seats left' : 'Sold out'}</p>
  <p style="margin:14px 0">${esc(e.desc)}</p>
  <button class="btn" data-a="reg" data-id="${id}" ${l <= 0 ? 'disabled' : ''}>Register now</button>`);
}
function regForm(id) {
  openModal(`<h2>Register: ${esc(title(id))}</h2><form id="regForm"><input type="hidden" name="eventId" value="${id}">
  <label>Full name</label><input name="name" required><label>Email</label><input name="email" type="email" required value="${esc(localStorage.getItem('ee_email') || '')}">
  <label>Phone</label><input name="phone" pattern="[0-9]{10}" title="10 digit number" required><br><button class="btn">Confirm registration</button></form>`);
}
function eventForm(id) {
  const e = events.find(x => x.id === id) || {title:'', category:CATS[0], date:'', time:'', venue:'', seats:50, desc:''};
  openModal(`<h2>${id ? 'Edit' : 'Add'} event</h2><form id="eventForm"><input type="hidden" name="id" value="${id || ''}">
  <label>Title</label><input name="title" required value="${esc(e.title)}">
  <label>Category</label><select name="category">${CATS.map(c => `<option ${c === e.category ? 'selected' : ''}>${c}</option>`).join('')}</select>
  <label>Date</label><input name="date" type="date" required value="${e.date}"><label>Time</label><input name="time" type="time" required value="${e.time}">
  <label>Venue</label><input name="venue" required value="${esc(e.venue)}"><label>Total seats</label><input name="seats" type="number" min="1" required value="${e.seats}">
  <label>Description</label><textarea name="desc" rows="3" required>${esc(e.desc)}</textarea><br><button class="btn">Save event</button></form>`);
}

/* ===== Admin ===== */
function renderAdmin() {
  const b = $('#adminBody');
  if (!isAdmin) { b.innerHTML = `<form id="loginForm" class="panel narrow"><h3>Admin login</h3><p class="muted">Demo password: admin123</p><input type="password" name="pw" placeholder="Password" required><button class="btn">Login</button></form>`; return; }
  const tabs = [['dash', 'Dashboard'], ['ev', 'Manage events'], ['reg', 'Registrations'], ['ppl', 'Participants']];
  let h = `<div class="tabs">${tabs.map(t => `<button class="${tab === t[0] ? 'on' : ''}" data-a="tab" data-id="${t[0]}">${t[1]}</button>`).join('')}<button class="btn ghost right" data-a="logout">Logout</button></div>`;
  const cnt = s => regs.filter(r => r.status === s).length;
  if (tab === 'dash') {
    h += `<div class="stats">${[[events.length, 'Events'], [regs.length, 'Registrations'], [cnt('Pending'), 'Pending'], [cnt('Approved'), 'Approved'], [cnt('Rejected'), 'Rejected']].map(s => `<div class="stat"><b>${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div>
    <h3 class="h">Seats filled per event</h3><div class="panel">${events.map(e => `<div>${esc(e.title)} <span class="muted">(${used(e.id)}/${e.seats})</span><div class="bar"><i style="width:${Math.min(100, used(e.id) / e.seats * 100)}%"></i></div></div>`).join('') || '<span class="muted">No events.</span>'}</div>`;
  }
  if (tab === 'ev') {
    h += `<button class="btn" data-a="newev" style="margin-bottom:14px">+ Add event</button><div class="wrap"><table><tr><th>Title</th><th>Category</th><th>Date</th><th>Seats</th><th>Actions</th></tr>${events.map(e => `<tr><td>${esc(e.title)}</td><td>${esc(e.category)}</td><td>${fmt(e.date)}</td><td>${used(e.id)}/${e.seats}</td><td><button class="btn ghost sm" data-a="edit" data-id="${e.id}">Edit</button> <button class="btn bad sm" data-a="del" data-id="${e.id}">Delete</button></td></tr>`).join('')}</table></div>`;
  }
  if (tab === 'reg') {
    h += `<button class="btn ghost" data-a="csv" style="margin-bottom:14px">Download CSV</button><div class="wrap"><table><tr><th>Ticket</th><th>Event</th><th>Name</th><th>Email</th><th>Status</th><th>Actions</th></tr>${regs.map(r => `<tr><td>${r.id}</td><td>${esc(title(r.eventId))}</td><td>${esc(r.name)}</td><td>${esc(r.email)}</td><td><span class="badge ${r.status}">${r.status}</span></td><td><button class="btn sm" data-a="approve" data-id="${r.id}">Approve</button> <button class="btn ghost sm" data-a="reject" data-id="${r.id}">Reject</button> <button class="btn bad sm" data-a="delreg" data-id="${r.id}">Delete</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">No registrations yet.</td></tr>'}</table></div>`;
  }
  if (tab === 'ppl') {
    const m = {}; regs.forEach(r => { const k = r.email.toLowerCase(); (m[k] = m[k] || {name: r.name, email: r.email, phone: r.phone, ev: []}).ev.push(title(r.eventId)); });
    h += `<div class="wrap"><table><tr><th>Name</th><th>Email</th><th>Phone</th><th>Events</th></tr>${Object.values(m).map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.email)}</td><td>${esc(p.phone)}</td><td>${esc(p.ev.join(', '))}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">No participants yet.</td></tr>'}</table></div>`;
  }
  b.innerHTML = h;
}

/* ===== Event listeners (all clicks and forms handled here) ===== */
document.addEventListener('click', ev => {
  const v = ev.target.closest('[data-view]'); if (v) return showView(v.dataset.view);
  if (ev.target.id === 'modal') return closeModal();
  const t = ev.target.closest('[data-a]'); if (!t) return;
  const a = t.dataset.a, id = t.dataset.id;
  if (a === 'close') closeModal();
  else if (a === 'view') details(id);
  else if (a === 'reg') regForm(id);
  else if (a === 'cancel') { if (confirm('Cancel this registration?')) { regs = regs.filter(r => r.id !== id); saveAll(); renderMy(); toast('Registration cancelled'); } }
  else if (a === 'tab') { tab = id; renderAdmin(); }
  else if (a === 'logout') { isAdmin = false; sessionStorage.removeItem('ee_admin'); renderAdmin(); }
  else if (a === 'newev') eventForm();
  else if (a === 'edit') eventForm(id);
  else if (a === 'del') { if (confirm('Delete this event and its registrations?')) { events = events.filter(e => e.id !== id); regs = regs.filter(r => r.eventId !== id); saveAll(); renderAdmin(); toast('Event deleted'); } }
  else if (a === 'approve' || a === 'reject') { const r = regs.find(x => x.id === id), e = events.find(x => x.id === r.eventId);
    if (a === 'approve' && r.status === 'Rejected' && e && left(e) <= 0) return toast('No seats left to approve');
    r.status = a === 'approve' ? 'Approved' : 'Rejected'; saveAll(); renderAdmin(); toast('Marked ' + r.status); }
  else if (a === 'delreg') { regs = regs.filter(r => r.id !== id); saveAll(); renderAdmin(); toast('Registration deleted'); }
  else if (a === 'csv') {
    const rows = [['Ticket','Event','Name','Email','Phone','Status'], ...regs.map(r => [r.id, title(r.eventId), r.name, r.email, r.phone, r.status])];
    const url = URL.createObjectURL(new Blob([rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n')], {type: 'text/csv'}));
    Object.assign(document.createElement('a'), {href: url, download: 'registrations.csv'}).click();
  }
});

document.addEventListener('submit', ev => {
  ev.preventDefault();
  const f = ev.target, d = Object.fromEntries(new FormData(f));
  if (f.id === 'regForm') {
    const e = events.find(x => x.id === d.eventId);
    if (left(e) <= 0) return toast('Sorry, this event is full');
    if (regs.some(r => r.eventId === d.eventId && r.email.toLowerCase() === d.email.toLowerCase())) return toast('This email is already registered');
    regs.push({id: 'EE-' + Math.random().toString(36).slice(2, 7).toUpperCase(), eventId: d.eventId, name: d.name.trim(), email: d.email.trim(), phone: d.phone, status: 'Pending'});
    saveAll(); localStorage.setItem('ee_email', d.email.trim()); closeModal(); toast('Registered! Status: Pending approval');
    $('#myEmail').value = d.email.trim(); showView('my');
  } else if (f.id === 'myForm') renderMy();
  else if (f.id === 'loginForm') {
    if (d.pw === ADMIN_PASSWORD) { isAdmin = true; sessionStorage.setItem('ee_admin', '1'); renderAdmin(); } else toast('Wrong password');
  } else if (f.id === 'eventForm') {
    d.seats = +d.seats;
    if (d.id) Object.assign(events.find(e => e.id === d.id), d); else { d.id = 'e' + Date.now(); events.push(d); }
    saveAll(); closeModal(); renderAdmin(); toast('Event saved');
  }
});
['q', 'cat', 'avail'].forEach(i => $('#' + i).addEventListener('input', renderEvents));
showView('home');