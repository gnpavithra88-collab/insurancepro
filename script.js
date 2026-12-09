/* InsurancePro – script.js
   Frontend-only: all data lives in JavaScript objects saved to localStorage.
   NOTE: login is a front-end demo only (not real security). */
'use strict';

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const daysLeft = d => Math.ceil((new Date(d) - new Date(today())) / 864e5);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const badge = s => `<span class="badge b-${String(s).toLowerCase().replace(/\s+/g, '-')}">${esc(s)}</span>`;
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400); };

const TYPES = ['Life', 'Health', 'Auto', 'Home', 'Travel'];
const PSTAT = ['Active', 'Pending', 'Expired', 'Renewed', 'Cancelled'];
const CSTAT = ['Filed', 'Under Review', 'Approved', 'Settled', 'Rejected'];

/* ---------- Data store ---------- */
function seed() {
  const t = today();
  const c = ['Arun Kumar', 'Priya Sharma', 'Karthik Raja', 'Meena Iyer'].map((n, i) => ({
    id: 'c' + i, name: n, email: n.split(' ')[0].toLowerCase() + '@mail.com', phone: '98400' + (10000 + i * 1111), address: 'Chennai, Tamil Nadu'
  }));
  const a = [
    { id: 'a0', name: 'Suresh Babu', email: 'suresh@insurancepro.com', phone: '9876500001', rate: 8 },
    { id: 'a1', name: 'Divya Nair', email: 'divya@insurancepro.com', phone: '9876500002', rate: 10 }
  ];
  const p = [
    { id: 'p0', number: 'POL-1001', customerId: 'c0', type: 'Life', coverage: 1000000, premium: 3500, start: addDays(t, -300), end: addDays(t, 65), agentId: 'a0', status: 'Active' },
    { id: 'p1', number: 'POL-1002', customerId: 'c1', type: 'Health', coverage: 500000, premium: 5400, start: addDays(t, -340), end: addDays(t, 25), agentId: 'a1', status: 'Active' },
    { id: 'p2', number: 'POL-1003', customerId: 'c2', type: 'Auto', coverage: 600000, premium: 8400, start: addDays(t, -400), end: addDays(t, -10), agentId: 'a0', status: 'Active' },
    { id: 'p3', number: 'POL-1004', customerId: 'c3', type: 'Home', coverage: 2500000, premium: 10000, start: addDays(t, -5), end: addDays(t, 360), agentId: 'a1', status: 'Pending' }
  ];
  const cl = [
    { id: 'cl0', number: 'CLM-1001', policyId: 'p1', amount: 45000, date: addDays(t, -12), status: 'Under Review', description: 'Hospitalisation – 3 days' },
    { id: 'cl1', number: 'CLM-1002', policyId: 'p2', amount: 18000, date: addDays(t, -30), status: 'Settled', description: 'Minor accident repair' }
  ];
  const pay = [
    { id: 'y0', policyId: 'p0', amount: 3500, date: addDays(t, -300) },
    { id: 'y1', policyId: 'p1', amount: 5400, date: addDays(t, -340) },
    { id: 'y2', policyId: 'p2', amount: 8400, date: addDays(t, -400) }
  ];
  return { customers: c, agents: a, policies: p, claims: cl, payments: pay, notes: [], seq: { policies: 1004, claims: 1002 } };
}
let db = JSON.parse(localStorage.getItem('ip_db') || 'null') || seed();
const save = () => localStorage.setItem('ip_db', JSON.stringify(db));
const cName = id => (db.customers.find(c => c.id === id) || {}).name || '—';
const aName = id => (db.agents.find(a => a.id === id) || {}).name || '—';
const pol = id => db.policies.find(p => p.id === id);
const note = msg => { db.notes.unshift({ id: uid(), msg, date: today() }); db.notes = db.notes.slice(0, 20); };

function autoExpire() {
  db.policies.forEach(p => { if (p.end < today() && ['Active', 'Renewed'].includes(p.status)) p.status = 'Expired'; });
  save();
}

/* ---------- Entity configuration (drives tables + forms) ---------- */
const polOpts = () => db.policies.map(p => [p.id, `${p.number} – ${cName(p.customerId)}`]);
const ENT = {
  policies: {
    title: 'Policy', statuses: PSTAT,
    fields: [
      { k: 'customerId', l: 'Customer', t: 'select', opts: () => db.customers.map(c => [c.id, c.name]), req: 1 },
      { k: 'type', l: 'Policy type', t: 'select', opts: () => TYPES.map(x => [x, x]), req: 1 },
      { k: 'coverage', l: 'Coverage (₹)', t: 'number', req: 1 },
      { k: 'premium', l: 'Annual premium (₹)', t: 'number', req: 1 },
      { k: 'start', l: 'Start date', t: 'date', req: 1 },
      { k: 'end', l: 'End date', t: 'date', req: 1 },
      { k: 'agentId', l: 'Agent', t: 'select', opts: () => [['', '— None —'], ...db.agents.map(a => [a.id, a.name])] },
      { k: 'status', l: 'Status', t: 'select', opts: () => PSTAT.map(x => [x, x]), req: 1 }
    ],
    cols: [
      ['Policy #', r => esc(r.number)], ['Customer', r => esc(cName(r.customerId))], ['Type', r => esc(r.type)],
      ['Coverage', r => money(r.coverage)], ['Premium / yr', r => money(r.premium)], ['Ends', r => esc(r.end)], ['Status', r => badge(r.status)]
    ],
    extra: r => `<button class="btn small" data-act="pay" data-id="${r.id}">Pay</button>`
  },
  claims: {
    title: 'Claim', statuses: CSTAT,
    fields: [
      { k: 'policyId', l: 'Policy', t: 'select', opts: polOpts, req: 1 },
      { k: 'amount', l: 'Claim amount (₹)', t: 'number', req: 1 },
      { k: 'date', l: 'Claim date', t: 'date', req: 1 },
      { k: 'status', l: 'Status', t: 'select', opts: () => CSTAT.map(x => [x, x]), req: 1 },
      { k: 'description', l: 'Description', t: 'textarea' }
    ],
    cols: [
      ['Claim #', r => esc(r.number)], ['Policy', r => esc((pol(r.policyId) || {}).number || '—')],
      ['Customer', r => esc(cName((pol(r.policyId) || {}).customerId))], ['Amount', r => money(r.amount)], ['Date', r => esc(r.date)],
      ['Status', r => `<select class="inline" data-act="cstatus" data-id="${r.id}">${CSTAT.map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select>`]
    ]
  },
  customers: {
    title: 'Customer',
    fields: [
      { k: 'name', l: 'Full name', t: 'text', req: 1 },
      { k: 'email', l: 'Email', t: 'email', req: 1 },
      { k: 'phone', l: 'Phone', t: 'tel', req: 1 },
      { k: 'address', l: 'Address', t: 'text' }
    ],
    cols: [
      ['Name', r => esc(r.name)], ['Email', r => esc(r.email)], ['Phone', r => esc(r.phone)], ['Address', r => esc(r.address)],
      ['Policies', r => db.policies.filter(p => p.customerId === r.id).length]
    ]
  },
  agents: {
    title: 'Agent',
    fields: [
      { k: 'name', l: 'Full name', t: 'text', req: 1 },
      { k: 'email', l: 'Email', t: 'email', req: 1 },
      { k: 'phone', l: 'Phone', t: 'tel', req: 1 },
      { k: 'rate', l: 'Commission rate (%)', t: 'number', req: 1 }
    ],
    cols: [
      ['Name', r => esc(r.name)], ['Email', r => esc(r.email)], ['Phone', r => esc(r.phone)], ['Rate', r => r.rate + '%'],
      ['Policies', r => db.policies.filter(p => p.agentId === r.id).length], ['Commission earned', r => money(commission(r))]
    ]
  }
};
function commission(agent) {
  const ids = db.policies.filter(p => p.agentId === agent.id).map(p => p.id);
  const total = db.payments.filter(y => ids.includes(y.policyId)).reduce((s, y) => s + y.amount, 0);
  return Math.round(total * agent.rate / 100);
}

/* ---------- Table rendering (search + filter + actions) ---------- */
function renderTable(name) {
  const E = ENT[name], tbl = $('#tbl-' + name);
  const q = ($('#search-' + name) || { value: '' }).value.toLowerCase();
  const f = ($('#filter-' + name) || { value: '' }).value;
  const rows = db[name].filter(r => (!f || r.status === f) &&
    E.cols.map(c => c[1](r)).join(' ').replace(/<[^>]+>/g, ' ').toLowerCase().includes(q));
  const head = '<thead><tr>' + E.cols.map(c => `<th>${c[0]}</th>`).join('') + '<th>Actions</th></tr></thead>';
  const body = rows.length ? rows.map(r => '<tr>' + E.cols.map(c => `<td>${c[1](r)}</td>`).join('') +
    `<td class="actions">${E.extra ? E.extra(r) : ''}<button class="btn small" data-act="edit" data-ent="${name}" data-id="${r.id}">Edit</button>` +
    `<button class="btn small danger" data-act="del" data-ent="${name}" data-id="${r.id}">Delete</button></td></tr>`).join('')
    : `<tr><td class="empty" colspan="${E.cols.length + 1}">No ${name} found. Use the button above to add one.</td></tr>`;
  tbl.innerHTML = head + '<tbody>' + body + '</tbody>';
}
function fillFilters() {
  ['policies', 'claims'].forEach(n => {
    $('#filter-' + n).innerHTML = '<option value="">All statuses</option>' + ENT[n].statuses.map(s => `<option>${s}</option>`).join('');
  });
  $('#calcType').innerHTML = TYPES.map(t => `<option>${t}</option>`).join('');
}

/* ---------- Add / edit modal ---------- */
let editing = null; // { ent, id|null }
function openForm(ent, id) {
  const E = ENT[ent], rec = id ? db[ent].find(r => r.id === id) : {};
  editing = { ent, id };
  $('#modalTitle').textContent = (id ? 'Edit ' : 'New ') + E.title.toLowerCase();
  $('#modalFields').innerHTML = E.fields.map(f => {
    const v = rec[f.k] ?? (f.k === 'status' ? E.fields.find(x => x.k === 'status').opts()[0][0] : f.t === 'date' ? today() : '');
    const req = f.req ? 'required' : '';
    if (f.t === 'select') return `<label>${f.l}<select name="${f.k}" ${req}>${f.opts().map(o => `<option value="${esc(o[0])}" ${o[0] === v ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
    if (f.t === 'textarea') return `<label>${f.l}<textarea name="${f.k}" rows="3">${esc(v)}</textarea></label>`;
    return `<label>${f.l}<input type="${f.t}" name="${f.k}" value="${esc(v)}" ${req} ${f.t === 'number' ? 'min="0"' : ''}></label>`;
  }).join('');
  $('#modal').showModal();
}
$('#modalCancel').onclick = () => $('#modal').close();
$('#modalForm').addEventListener('submit', e => {
  e.preventDefault();
  const { ent, id } = editing, E = ENT[ent], data = Object.fromEntries(new FormData(e.target));
  E.fields.forEach(f => { if (f.t === 'number') data[f.k] = Number(data[f.k]); });
  if (ent === 'policies' && data.end <= data.start) return toast('End date must be after start date');
  if (id) Object.assign(db[ent].find(r => r.id === id), data);
  else {
    const rec = { id: uid(), ...data };
    if (db.seq[ent]) rec.number = (ent === 'policies' ? 'POL-' : 'CLM-') + (++db.seq[ent]);
    db[ent].push(rec);
  }
  save(); $('#modal').close(); toast(E.title + ' saved'); refresh();
});

/* ---------- Table actions (event delegation) ---------- */
document.addEventListener('click', e => {
  const add = e.target.closest('[data-add]');
  if (add) return openForm(add.dataset.add);
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const { act, id, ent } = b.dataset;
  if (act === 'edit') openForm(ent, id);
  if (act === 'del' && confirm('Delete this record?')) {
    db[ent] = db[ent].filter(r => r.id !== id);
    if (ent === 'customers') db.policies = db.policies.filter(p => p.customerId !== id);
    save(); toast('Deleted'); refresh();
  }
  if (act === 'pay') { // premium payment simulation
    const p = pol(id);
    if (!confirm(`Simulate payment of ${money(p.premium)} for ${p.number}?`)) return;
    db.payments.push({ id: uid(), policyId: id, amount: p.premium, date: today() });
    if (p.status === 'Pending') p.status = 'Active';
    note(`Payment of ${money(p.premium)} received for ${p.number} (${cName(p.customerId)})`);
    save(); toast('Payment recorded'); refresh();
  }
  if (act === 'renew') {
    const p = pol(id);
    p.end = addDays(p.end > today() ? p.end : today(), 365); p.status = 'Renewed';
    note(`${p.number} renewed until ${p.end} – ${cName(p.customerId)} notified`);
    save(); toast('Policy renewed'); refresh();
  }
});
document.addEventListener('change', e => {
  const s = e.target.closest('[data-act="cstatus"]');
  if (!s) return;
  const c = db.claims.find(x => x.id === s.dataset.id);
  c.status = s.value;
  note(`Customer notified: claim ${c.number} is now "${c.status}"`);
  save(); toast('Claim status updated'); refresh();
});
['policies', 'claims', 'customers', 'agents'].forEach(n => {
  $('#search-' + n).addEventListener('input', () => renderTable(n));
  const f = $('#filter-' + n); if (f) f.addEventListener('change', () => renderTable(n));
});

/* ---------- Dashboard ---------- */
function bars(obj, fmt = v => v) {
  const max = Math.max(1, ...Object.values(obj));
  return Object.entries(obj).map(([k, v]) => `<div class="bar-row"><span>${esc(k)}</span><div class="bar"><i style="width:${v / max * 100}%"></i></div><span>${fmt(v)}</span></div>`).join('');
}
function renderDashboard() {
  const revenue = db.payments.reduce((s, y) => s + y.amount, 0);
  const open = db.claims.filter(c => ['Filed', 'Under Review'].includes(c.status)).length;
  const due = db.policies.filter(p => p.status !== 'Cancelled' && daysLeft(p.end) <= 30).length;
  const S = [['Total policies', db.policies.length], ['Active policies', db.policies.filter(p => p.status === 'Active').length],
    ['Customers', db.customers.length], ['Open claims', open], ['Renewals due (30d)', due], ['Total revenue', money(revenue)]];
  $('#stats').innerHTML = S.map(s => `<div class="stat"><small>${s[0]}</small><strong>${s[1]}</strong></div>`).join('');
  $('#chartType').innerHTML = bars(Object.fromEntries(TYPES.map(t => [t, db.policies.filter(p => p.type === t).length])));
  $('#chartClaims').innerHTML = bars(Object.fromEntries(CSTAT.map(s => [s, db.claims.filter(c => c.status === s).length])));
  $('#chartRevenue').innerHTML = bars(Object.fromEntries(TYPES.map(t => [t,
    db.payments.filter(y => (pol(y.policyId) || {}).type === t).reduce((s, y) => s + y.amount, 0)])), money);
  const recent = [...db.claims].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  $('#recentClaims').innerHTML = '<table><thead><tr><th>Claim</th><th>Amount</th><th>Status</th></tr></thead><tbody>' +
    (recent.map(c => `<tr><td>${esc(c.number)}</td><td>${money(c.amount)}</td><td>${badge(c.status)}</td></tr>`).join('') || '<tr><td class="empty" colspan="3">No claims yet.</td></tr>') + '</tbody></table>';
}

/* ---------- Premium calculator ---------- */
const RATE = { Life: 3.5, Health: 9, Auto: 14, Home: 4, Travel: 8 }; // ₹ per ₹1,000 coverage per year
$('#calcForm').addEventListener('submit', e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  const cov = +d.coverage, age = +d.age, term = +d.term;
  const ageF = age < 30 ? 1 : age < 45 ? 1.15 : age < 60 ? 1.4 : 1.8;
  const riskF = { low: 0.9, medium: 1, high: 1.35 }[d.risk];
  const annual = Math.round(cov / 1000 * RATE[d.type] * ageF * riskF);
  $('#calcResult').innerHTML = `<div>${esc(d.type)} insurance · ${money(cov)} cover</div><div class="big">${money(annual)} / year</div>
    <dl><dt>Monthly</dt><dd>${money(Math.round(annual / 12))}</dd><dt>Total for ${term} yr</dt><dd>${money(annual * term)}</dd>
    <dt>Base rate</dt><dd>₹${RATE[d.type]} per ₹1,000</dd><dt>Age factor</dt><dd>×${ageF}</dd><dt>Risk factor</dt><dd>×${riskF}</dd></dl>`;
});

/* ---------- Renewals ---------- */
function renderRenewals() {
  const rows = db.policies.filter(p => p.status !== 'Cancelled' && daysLeft(p.end) <= 60).sort((a, b) => a.end.localeCompare(b.end));
  $('#tbl-renewals').innerHTML = '<thead><tr><th>Policy #</th><th>Customer</th><th>Type</th><th>Ends</th><th>Days left</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
    (rows.map(p => { const d = daysLeft(p.end);
      return `<tr><td>${esc(p.number)}</td><td>${esc(cName(p.customerId))}</td><td>${esc(p.type)}</td><td>${p.end}</td><td>${d < 0 ? 'Expired ' + (-d) + 'd ago' : d + ' days'}</td><td>${badge(p.status)}</td><td><button class="btn small primary" data-act="renew" data-id="${p.id}">Renew +1 yr</button></td></tr>`; }).join('')
      || '<tr><td class="empty" colspan="7">No renewals due in the next 60 days.</td></tr>') + '</tbody>';
}

/* ---------- Reports (CSV + PDF via print) ---------- */
function reportData(type) {
  if (type === 'claims') return { h: ['Claim #', 'Policy', 'Customer', 'Amount', 'Date', 'Status', 'Description'],
    r: db.claims.map(c => [c.number, (pol(c.policyId) || {}).number, cName((pol(c.policyId) || {}).customerId), c.amount, c.date, c.status, c.description]) };
  if (type === 'revenue') return { h: ['Date', 'Policy', 'Customer', 'Type', 'Amount'],
    r: db.payments.map(y => { const p = pol(y.policyId) || {}; return [y.date, p.number, cName(p.customerId), p.type, y.amount]; }) };
  return { h: ['Policy #', 'Customer', 'Type', 'Coverage', 'Premium', 'Start', 'End', 'Agent', 'Status'],
    r: db.policies.map(p => [p.number, cName(p.customerId), p.type, p.coverage, p.premium, p.start, p.end, aName(p.agentId), p.status]) };
}
function renderReport() {
  const { h, r } = reportData($('#reportType').value);
  $('#tbl-report').innerHTML = '<thead><tr>' + h.map(x => `<th>${x}</th>`).join('') + '</tr></thead><tbody>' +
    (r.map(row => '<tr>' + row.map(c => `<td>${esc(c)}</td>`).join('') + '</tr>').join('') || `<tr><td class="empty" colspan="${h.length}">No data.</td></tr>`) + '</tbody>';
}
$('#reportType').addEventListener('change', renderReport);
$('#csvBtn').onclick = () => {
  const type = $('#reportType').value, { h, r } = reportData(type);
  const csv = [h, ...r].map(row => row.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = `insurancepro-${type}-report.csv`; a.click(); URL.revokeObjectURL(a.href);
};
$('#pdfBtn').onclick = () => window.print();

/* ---------- Notifications ---------- */
function renderNotes() {
  const due = db.policies.filter(p => p.status !== 'Cancelled' && daysLeft(p.end) >= 0 && daysLeft(p.end) <= 30)
    .map(p => `⏰ ${p.number} (${cName(p.customerId)}) renews in ${daysLeft(p.end)} days`);
  const all = [...due, ...db.notes.map(n => `${n.msg} <small>(${n.date})</small>`)];
  $('#bellCount').textContent = all.length;
  $('#bellCount').classList.toggle('hidden', !all.length);
  $('#notePanel').innerHTML = `<div class="head"><span>Notifications</span><button class="btn small" id="clearNotes">Clear</button></div>` +
    (all.map(m => `<p>${m}</p>`).join('') || '<p>No notifications.</p>');
}
$('#bellBtn').onclick = e => { e.stopPropagation(); $('#notePanel').classList.toggle('hidden'); };
$('#notePanel').addEventListener('click', e => { e.stopPropagation(); if (e.target.id === 'clearNotes') { db.notes = []; save(); renderNotes(); } });
document.addEventListener('click', () => $('#notePanel').classList.add('hidden'));

/* ---------- Navigation, theme, sidebar ---------- */
const TITLES = { dashboard: 'Dashboard', policies: 'Policy Management', claims: 'Claims Management', customers: 'Customer Management', agents: 'Agent Management', premium: 'Premium Calculator', renewals: 'Policy Renewals', reports: 'Reports' };
function show(page) {
  $$('.page').forEach(p => p.classList.toggle('hidden', p.id !== 'page-' + page));
  $$('#nav button').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  $('#pageTitle').textContent = TITLES[page];
  sessionStorage.setItem('ip_page', page);
  closeMenu(); refresh();
}
function refresh() {
  const page = sessionStorage.getItem('ip_page') || 'dashboard';
  if (page === 'dashboard') renderDashboard();
  if (ENT[page]) renderTable(page);
  if (page === 'renewals') renderRenewals();
  if (page === 'reports') renderReport();
  renderNotes();
}
$('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.page); });
const closeMenu = () => $('#sidebar').classList.remove('open');
$('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
$('#overlay').onclick = closeMenu;

function setTheme(t) {
  document.documentElement.dataset.theme = t;
  $('#themeBtn').textContent = t === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('ip_theme', t);
}
$('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
setTheme(localStorage.getItem('ip_theme') || 'light');

/* ---------- Login / Register ---------- */
const users = () => JSON.parse(localStorage.getItem('ip_users') || 'null') || [{ name: 'Admin', email: 'admin@insurancepro.com', password: 'admin123' }];
const saveUsers = u => localStorage.setItem('ip_users', JSON.stringify(u));
function startApp(user) {
  localStorage.setItem('ip_session', user.email);
  $('#userName').textContent = user.name;
  $('#auth').classList.add('hidden'); $('#app').classList.remove('hidden');
  autoExpire(); fillFilters(); show(sessionStorage.getItem('ip_page') || 'dashboard');
}
$$('.tab').forEach(t => t.onclick = () => {
  $$('.tab').forEach(x => x.classList.toggle('active', x === t));
  $('#loginForm').classList.toggle('hidden', t.dataset.tab !== 'login');
  $('#registerForm').classList.toggle('hidden', t.dataset.tab !== 'register');
  $('#authMsg').textContent = '';
});
$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  const u = users().find(x => x.email.toLowerCase() === d.email.toLowerCase() && x.password === d.password);
  if (u) startApp(u); else $('#authMsg').textContent = 'Wrong email or password. Try admin@insurancepro.com / admin123.';
});
$('#registerForm').addEventListener('submit', e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target)), list = users();
  if (list.some(x => x.email.toLowerCase() === d.email.toLowerCase())) { $('#authMsg').textContent = 'That email is already registered. Please log in.'; return; }
  list.push(d); saveUsers(list); startApp(d);
});
$('#logoutBtn').onclick = () => {
  localStorage.removeItem('ip_session');
  $('#app').classList.add('hidden'); $('#auth').classList.remove('hidden');
};
(() => { // restore session
  const u = users().find(x => x.email === localStorage.getItem('ip_session'));
  if (u) startApp(u);
})();
