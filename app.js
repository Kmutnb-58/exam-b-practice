"use strict";
/* ฝึกข้อสอบภาค ข. — สมาชิกและเนื้อหาอยู่ใน Supabase, ความคืบหน้าเก็บในเครื่อง */
const KEYS = ['ก', 'ข', 'ค', 'ง', 'จ'];
const COURSE_NAMES = {
  'exam-b': 'ภาค ข. นักทรัพยากรบุคคล กรมสรรพสามิต',
  'stou-40101': 'มสธ. 40101 ความรู้เบื้องต้นเกี่ยวกับกฎหมายทั่วไป',
  'stou-41215': 'มสธ. 41215 กฎหมายแพ่ง (ละเมิด / ทรัพย์)',
  'stou-41216': 'มสธ. 41216 กฎหมายอาญา',
  'law-codes': 'ตัวบทกฎหมาย ป.อ. / ป.พ.พ. (ฝึกจำ)',
  english: 'ภาษาอังกฤษพื้นฐาน',
};
const courseName = (c) => COURSE_NAMES[c] || c;
const PASS = 0.6;
let DATA = { questions: [], note: '' }, Q = {}, SHEETS = [];
let ME = null, PROFILE = null, ACCESS = [];
let STORE = 'exb.v1';
let S = defaults();
let timerId = null;
const CFG = window.EXB_CONFIG || {};
const sb = CFG.url && CFG.key && window.supabase ? window.supabase.createClient(CFG.url, CFG.key) : null;

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    if (s && s.history) return Object.assign(defaults(), s, { read: s.read || {} });
  } catch (e) {}
  return defaults();
}
function defaults() {
  return { history: [], qstat: {}, wrong: {}, read: {}, settings: { shuffle: true, examN: 100, examMin: 120 }, session: null };
}
function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pct = (c, t) => (t ? Math.round((c / t) * 100) : 0);
const fmtTime = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const fmtDate = (t) => new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const fmtDay = (t) => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
const daysLeft = (t) => Math.ceil((new Date(t) - Date.now()) / 86400000);

/* ---------- boot ---------- */
let routed = false;
async function boot() {
  if (!sb) { $('#app').innerHTML = '<div class="card empty">ยังไม่ได้ตั้งค่าการเชื่อมต่อหลังบ้าน (config.js)</div>'; return; }
  const { data } = await sb.auth.getSession();
  await enter(data.session);
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'PASSWORD_RECOVERY') { location.hash = 'newpass'; return; }
    if (ev === 'SIGNED_IN' && (!ME || ME.id !== session.user.id)) enter(session);
    if (ev === 'SIGNED_OUT') enter(null);
  });
}
async function enter(session) {
  ME = session ? session.user : null;
  if (!ME) { PROFILE = null; ACCESS = []; SHEETS = []; DATA = { questions: [], note: '' }; Q = {}; renderTop(); return startRouting(); }
  $('#app').innerHTML = '<p class="loading">กำลังโหลดข้อมูลสมาชิก…</p>';
  STORE = 'exb.v1.' + ME.id; S = load();
  try {
    const [p, a, sh, qz] = await Promise.all([
      sb.from('profiles').select('*').eq('id', ME.id).maybeSingle(),
      sb.from('access').select('sheet,expires_at').eq('user_id', ME.id),
      sb.from('sheets').select('*').order('ord'),
      sb.from('content').select('sheet,data').eq('kind', 'quiz'),
    ]);
    for (const r of [p, a, sh, qz]) if (r.error) throw r.error;
    PROFILE = p.data || { full_name: '', is_admin: false };
    ACCESS = a.data || [];
    const now = Date.now();
    const isAdmin = !!PROFILE.is_admin;
    const quiz = {};
    for (const row of qz.data) quiz[row.sheet] = row.data;
    DATA = { questions: [], note: '' }; Q = {};
    SHEETS = (sh.data || []).map((x) => {
      const acc = ACCESS.find((r) => r.sheet === x.sheet);
      const allowed = isAdmin || (acc && new Date(acc.expires_at) > now);
      const s = { sheet: x.sheet, title: x.title, course: x.course || 'exam-b', qcount: x.qcount, nsec: x.sections, allowed, expires: acc ? acc.expires_at : null, ids: [], topics: new Map() };
      const qd = quiz[x.sheet];
      if (allowed && qd) {
        if (qd.note && !DATA.note) DATA.note = qd.note;
        for (const q of qd.questions) {
          q.sheet = String(q.sheet);
          Q[q.id] = q; DATA.questions.push(q); s.ids.push(q.id);
          if (q.topic) s.topics.set(q.topic, (s.topics.get(q.topic) || 0) + 1);
        }
      }
      return s;
    });
    for (const id of Object.keys(S.wrong)) if (!Q[id]) delete S.wrong[id];
    if (S.session && S.session.ids.some((id) => !Q[id])) S.session = null;
  } catch (e) {
    $('#app').innerHTML = `<div class="card empty">โหลดข้อมูลไม่สำเร็จ<br><span class="small">${esc(e.message || e)}</span><br><button class="btn" onclick="location.reload()">ลองใหม่</button></div>`;
    return;
  }
  renderTop();
  startRouting();
}
function startRouting() {
  if (!routed) { window.addEventListener('hashchange', route); routed = true; }
  route();
}
const quizSheets = (c) => SHEETS.filter((s) => s.ids.length && (!c || s.course === c));
const sheetOf = (id) => SHEETS.find((x) => String(x.sheet) === String(id));
function short(s) {
  if (!s) return '';
  if (s.sheet === 'plan') return 'แผนอ่าน';
  if (s.course === 'exam-b') return 'ชีท ' + s.sheet;
  const id = String(s.sheet); const n = (id.match(/(\d+)$/) || [])[1] || '';
  if (s.course === 'law-codes') return ({ 'code-pa': 'ป.อ. 59–87', 'code-pa2': 'ป.อ. ภาคความผิด', 'code-civ': 'ป.พ.พ. ละเมิด' })[id] || id;
  if (s.course === 'english') return id === 'eng-test' ? 'อังกฤษ วัดระดับ' : 'อังกฤษ บทที่ ' + n;
  const code = s.course.split('-')[1] || s.course;
  return /-sum$/.test(id) ? code + ' สรุปท้ายเล่ม' : code + ' หน่วย ' + n;
}
function lab(s) { if (s.sheet === 'plan') return '🗓 ' + esc(s.title); if (s.course === 'exam-b') return 'ชีท ' + esc(s.sheet) + ' · ' + esc(s.title); return esc(s.title); }
const courses = (list) => [...new Set(list.map((s) => s.course))];
function grouped(list, render) {
  const cs = courses(list);
  return cs.map((c) => (cs.length > 1 || c !== 'exam-b' ? `<h3 class="grp">${esc(courseName(c))}</h3>` : '') + list.filter((s) => s.course === c).map(render).join('')).join('');
}
const isAdmin = () => !!(PROFILE && PROFILE.is_admin);
boot();

document.addEventListener('click', (e) => {
  const sp = e.target.closest('[data-say]');
  if (sp && 'speechSynthesis' in window) {
    e.preventDefault(); speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(sp.dataset.say); u.lang = 'en-US'; u.rate = 0.9; speechSynthesis.speak(u); return;
  }
  const g = e.target.closest('[data-go]');
  if (g) { e.preventDefault(); go(g.dataset.go); }
});

function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }

function route() {
  stopTimer();
  closeModal();
  $('#topright').innerHTML = '';
  const h = location.hash.slice(1) || 'home';
  const [name, arg, arg2] = h.split('/');
  if (name === 'newpass') return newPassView();
  if (!ME) return authView(name === 'register' ? 'register' : 'login');
  if (name === 'admin' && !isAdmin()) return go('home');
  const views = { home, read: readView, cards: cardsView, topics, exam: examSetup, quiz, result, review, history, wrong: wrongView, admin: adminView, account: accountView };
  (views[name] || home)(arg, arg2);
  window.scrollTo(0, 0);
}

/* ---------- home ---------- */
function home() {
  const H = S.history;
  const exams = H.filter((h) => h.mode === 'exam');
  const best = exams.length ? Math.max(...exams.map((h) => pct(h.score, h.total))) : null;
  const seen = Object.keys(S.qstat).length;
  const nWrong = Object.keys(S.wrong).length;
  const sess = S.session && !S.session.done ? S.session : null;
  const allowed = SHEETS.filter((x) => x.allowed);
  if (!allowed.length && !isAdmin()) return pendingView();
  $('#app').innerHTML = `
    <section class="card hero">
      <h1>${courses(SHEETS.filter((s) => s.allowed)).length > 1 ? 'ห้องฝึกข้อสอบ' : 'ฝึกข้อสอบภาค ข.'}</h1>
      <div class="small">สวัสดี ${esc(PROFILE.full_name || ME.email)} · ข้อสอบแนวที่เปิดได้ ${DATA.questions.length} ข้อ จาก ${quizSheets().length} ชีท</div>
      <div class="stats">
        <div class="stat"><b>${Math.min(seen, DATA.questions.length)}/${DATA.questions.length}</b><span>ข้อที่เคยทำ</span></div>
        <div class="stat"><b>${best === null ? '–' : best + '%'}</b><span>สอบเสมือนสูงสุด</span></div>
        <div class="stat"><b>${nWrong}</b><span>ข้อที่ต้องทวน</span></div>
      </div>
    </section>
    ${sess ? `<div class="card spread"><div><b>ทำค้างไว้:</b> ${esc(sess.title)}<div class="small muted">ตอบแล้ว ${Object.keys(sess.answers).length}/${sess.ids.length} ข้อ</div></div>
      <div class="row"><button class="btn ghost" id="discard">ทิ้ง</button><button class="btn pri" data-go="quiz">ทำต่อ</button></div></div>` : ''}
    ${isAdmin() && !SHEETS.length ? `<div class="card"><b>ยังไม่มีเนื้อหาในระบบ</b><p class="small muted">ไปที่ จัดการสมาชิก › เนื้อหาและ PDF เพื่อนำเข้าไฟล์ content-pack.json</p><button class="btn pri" data-go="admin/content">นำเข้าเนื้อหา</button></div>` : ''}
    <div class="modes">
      <button class="mode" data-go="read"><span class="ic">📖</span><span><b>อ่านเนื้อหา</b><span>ชีทสรุปแบ่งตามหัวข้อ · เปิดได้ ${allowed.length}/${SHEETS.length} ชุด ${readCount() ? '· อ่านแล้ว ' + readCount() + ' หัวข้อ' : ''}</span></span></button>
      <button class="mode" data-go="exam"><span class="ic">⏱️</span><span><b>สอบเสมือนจริง</b><span>สุ่ม ${S.settings.examN} ข้อ เฉลี่ยทุกชีท จับเวลา ดูเฉลยตอนส่ง</span></span></button>
      <button class="mode" data-go="topics"><span class="ic">📚</span><span><b>ฝึกตามหัวข้อ</b><span>เลือกชีทหรือเรื่องย่อย เฉลยทันทีทีละข้อ</span></span></button>
      <button class="mode" data-go="wrong"><span class="ic">🔁</span><span><b>ทวนข้อที่ผิด</b><span>${nWrong ? nWrong + ' ข้อรอทวน' : 'ยังไม่มีข้อผิด'} · ตอบถูกแล้วออกจากรายการ</span></span></button>
      <button class="mode" data-go="history"><span class="ic">📈</span><span><b>ประวัติคะแนน</b><span>${H.length} ครั้ง · ความแม่นแยกตามชีท</span></span></button>
    </div>
    ${isAdmin() ? `<button class="mode" data-go="admin" style="margin-top:10px"><span class="ic">🛡️</span><span><b>จัดการสมาชิก (แอดมิน)</b><span>อนุมัติ เลือกชีท ตั้งจำนวนวัน · นำเข้าเนื้อหา</span></span></button>` : ''}
    ${accessSummary()}
    <p class="notice">${esc(DATA.note || 'ข้อสอบแนวแต่งขึ้นเพื่อฝึก ไม่ใช่ข้อสอบจริง')}<br>คะแนนและข้อที่ผิดเก็บไว้ในเครื่องนี้เท่านั้น</p>`;
  const d = $('#discard');
  if (d) d.onclick = () => { if (confirm('ทิ้งชุดที่ทำค้างไว้?')) { S.session = null; save(); home(); } };
}

/* ---------- topic practice ---------- */
function accFor(ids) {
  let c = 0, t = 0;
  for (const id of ids) { const s = S.qstat[id]; if (s) { c += s.c; t += s.c + s.w; } }
  return { c, t };
}
function topics() {
  $('#app').innerHTML = `<h1>ฝึกตามหัวข้อ</h1><p class="muted small">แตะชีทเพื่อเลือกเรื่องย่อยและจำนวนข้อ</p>
    ${courses(quizSheets()).filter((c) => quizSheets(c).length > 1).map((c) => `<button class="topic" data-sheet="all:${c}"><span><b>รวมทุกชุดที่เปิดได้${courses(quizSheets()).length > 1 ? ' · ' + esc(courseName(c)) : ''}</b><div class="meta">${quizSheets(c).reduce((a, s) => a + s.ids.length, 0)} ข้อ</div></span><span>›</span></button>`).join('')}
    ${grouped(SHEETS.filter((s) => s.qcount), (s) => {
      if (!s.ids.length) return lockedRow(s);
      const a = accFor(s.ids), done = s.ids.filter((id) => S.qstat[id]).length;
      return `<button class="topic" data-sheet="${s.sheet}"><span style="flex:1"><b>${lab(s)}</b>
        <div class="meta">${s.ids.length} ข้อ · ทำแล้ว ${done} · ${a.t ? 'ถูก ' + pct(a.c, a.t) + '%' : 'ยังไม่เคยทำ'}</div>
        <div class="bar"><i style="width:${pct(done, s.ids.length)}%"></i></div></span><span>›</span></button>`;
    })}`;
  document.querySelectorAll('button[data-sheet]').forEach((b) => (b.onclick = () => topicModal(b.dataset.sheet)));
}
function topicModal(sheet, preset) {
  const allC = sheet.startsWith('all:') ? sheet.slice(4) : null;
  const s = allC ? null : sheetOf(sheet);
  const pool = s ? s.ids : quizSheets(allC).flatMap((x) => x.ids);
  const subs = s ? [...s.topics.entries()] : [];
  openModal(`<h2 style="margin-top:0">${s ? lab(s) : 'รวมทุกชุด · ' + esc(courseName(allC))}</h2>
    ${subs.length > 1 ? `<label class="small muted">เรื่อง</label><select id="sub" class="btn block" style="justify-content:flex-start;font-weight:400"><option value="">ทุกเรื่องในชุดนี้ (${pool.length})</option>
      ${subs.map(([t, n]) => `<option value="${esc(t)}">${esc(t)} (${n})</option>`).join('')}</select>` : ''}
    <label class="small muted" style="display:block;margin-top:10px">จำนวนข้อ</label>
    <select id="cnt" class="btn block" style="justify-content:flex-start;font-weight:400"><option value="0">ทั้งหมด</option><option value="10">10 ข้อ</option><option value="20">20 ข้อ</option><option value="30">30 ข้อ</option></select>
    <label class="opt"><input type="checkbox" id="unseen"> เฉพาะข้อที่ยังไม่เคยทำ</label>
    <label class="opt"><input type="checkbox" id="rnd" checked> สุ่มลำดับข้อ</label>
    <label class="opt"><input type="checkbox" id="shuf" ${S.settings.shuffle ? 'checked' : ''}> สลับลำดับตัวเลือก</label>
    <div class="row end" style="margin-top:8px"><button class="btn ghost" id="mx">ยกเลิก</button><button class="btn pri" id="mgo">เริ่มทำ</button></div>`);
  if (preset && $('#sub')) $('#sub').value = preset;
  $('#mx').onclick = closeModal;
  $('#mgo').onclick = () => {
    const sub = $('#sub') ? $('#sub').value : '';
    let ids = pool.filter((id) => !sub || Q[id].topic === sub);
    if ($('#unseen').checked) ids = ids.filter((id) => !S.qstat[id]);
    if (!ids.length) { alert('ไม่มีข้อที่ตรงเงื่อนไข'); return; }
    if ($('#rnd').checked) ids = shuffle(ids);
    const n = +$('#cnt').value; if (n) ids = ids.slice(0, n);
    S.settings.shuffle = $('#shuf').checked;
    const title = (s ? short(s) : 'รวมทุกชุด ' + courseName(allC)) + (sub ? ' · ' + sub : '');
    startSession('topic', title, ids, { instant: true });
  };
}

/* ---------- reading ---------- */
const readCache = {};
function readCount() { return Object.keys(S.read || {}).length; }
function loadSheet(id) {
  if (readCache[id]) return Promise.resolve(readCache[id]);
  return sb.from('content').select('data').eq('id', 'read-' + id).maybeSingle().then(({ data, error }) => {
    if (error || !data) throw error || new Error('ไม่มีสิทธิ์หรือยังไม่ได้นำเข้าเนื้อหา');
    return (readCache[id] = data.data);
  });
}
const stripTitle = (t) => t.replace(/\s*[🔴🟠🟢].*$/u, '').trim();
function badges(t) {
  return [...t.matchAll(/[🔴🟠🟢]/gu)].map((m) => m[0]).join('') ;
}
function readSheets() { return SHEETS.filter((s) => s.nsec || s.sheet === 'plan'); }
function readView(id, sec) {
  if (!id) return readHome();
  const sh = readSheets().find((x) => String(x.sheet) === id);
  if (!sh || !sh.allowed) return go('read');
  $('#app').innerHTML = '<p class="loading">กำลังโหลดเนื้อหา…</p>';
  loadSheet(id).then((d) => (sec === undefined ? readToc(sh, d) : readSection(sh, d, +sec)))
    .catch(() => { $('#app').innerHTML = '<div class="card empty">โหลดเนื้อหาไม่สำเร็จ ลองใหม่อีกครั้ง</div>'; });
}
function readHome() {
  $('#app').innerHTML = `<h1>อ่านเนื้อหา</h1><p class="muted small">ชีทสรุปจัดทำ 17 ธ.ค. 2569 · 🔴 ต้องจำแม่น · 🟠 ควรรู้ · 🟢 อ่านผ่าน</p>
    ${grouped(readSheets(), (s) => {
      if (!s.allowed) return lockedRow(s);
      const done = Object.keys(S.read).filter((k) => k.startsWith(s.sheet + ':')).length;
      return `<button class="topic" data-go="read/${s.sheet}"><span style="flex:1"><b>${lab(s)}</b>
        <div class="meta">${done ? 'อ่านแล้ว ' + done + ' หัวข้อ' : 'ยังไม่ได้อ่าน'}${s.ids.length ? ' · ข้อสอบ ' + s.ids.length + ' ข้อ' : ''}</div></span><span>›</span></button>`;
    })}
    ${SHEETS.filter((x) => x.course === 'exam-b' && x.sheet !== 'plan').every((x) => x.allowed) ? `<button class="btn block" data-pdf="all.pdf">⬇︎ ดาวน์โหลด PDF ชีทรวมเล่ม</button>` : ''}`;
  bindPdf();
}
function readToc(sh, d) {
  const n = d.sections.length;
  $('#app').innerHTML = `<div class="crumb"><a href="#read">อ่านเนื้อหา</a></div>
    ${d.css ? `<style>${d.css}</style>` : ''}<article class="reader">${d.intro}</article>
    ${sh.ids.length ? `<div class="row" style="margin:12px 0"><button class="btn acc" id="prac" style="flex:1">✍️ ฝึกข้อสอบชุดนี้ (${sh.ids.length} ข้อ)</button>
      ${sh.course === 'exam-b' ? `<button class="btn" data-pdf="sheet-${sh.sheet}.pdf">PDF</button>` : ''}</div>` : sh.course !== 'exam-b' ? '' :
      `<div class="row" style="margin:12px 0"><button class="btn block" data-pdf="sheet-${sh.sheet}.pdf">⬇︎ PDF</button></div>`}
    ${d.pdf || (d.cards && d.cards.length) ? `<div class="row" style="margin:0 0 12px">${d.cards && d.cards.length ? `<button class="btn" style="flex:1" data-go="cards/${sh.sheet}">🃏 แฟลชการ์ด (${d.cards.length})</button>` : ''}${d.pdf && sh.course !== 'exam-b' ? `<button class="btn" style="flex:1" data-pdf="${esc(d.pdf)}">📄 ชีท PDF</button>` : ''}</div>` : ''}
    <h2>สารบัญ</h2>
    ${d.sections.map((s, i) => `<button class="topic toc" data-go="read/${sh.sheet}/${i}"><span style="flex:1">
      <span class="tnum">${esc(s.num || i + 1)}</span> ${esc(stripTitle(s.title))} <span class="small">${badges(s.title)}</span>
      ${S.read[sh.sheet + ':' + i] ? '<span class="pill ok">อ่านแล้ว</span>' : ''}</span><span>›</span></button>`).join('')}
    <p class="small muted">${n} หัวข้อ · ข้อสอบแนวท้ายชีทอยู่ในโหมดฝึกข้อสอบ</p>`;
  if ($('#prac')) $('#prac').onclick = () => topicModal(String(sh.sheet));
  bindPdf();
}
function readSection(sh, d, i) {
  const s = d.sections[i];
  if (!s) return go('read/' + sh.sheet);
  S.read[sh.sheet + ':' + i] = Date.now(); save();
  const base = stripTitle(s.title);
  const match = [...(sh.topics ? sh.topics.keys() : [])].find((t) => t === base || base.startsWith(t) || t.startsWith(base));
  const last = i === d.sections.length - 1;
  $('#app').innerHTML = `<div class="crumb"><a href="#read">อ่านเนื้อหา</a> › <a href="#read/${sh.sheet}">${short(sh)}</a></div>
    ${d.css ? `<style>${d.css}</style>` : ''}${/class="red"/.test(s.html) ? `<button class="btn block" id="hide" style="margin-bottom:10px">🙈 ซ่อนคำแดง (ท่องจำ แตะคำเพื่อดู)</button>` : ''}
    <article class="reader" id="art"><h2 class="sec">${s.num ? `<span class="tnum">${esc(s.num)}</span> ` : ''}${esc(s.title)}</h2>${s.html}</article>
    ${match ? `<button class="btn acc block" id="prac" style="margin-top:14px">✍️ ฝึกข้อสอบเรื่องนี้ (${sh.topics.get(match)} ข้อ)</button>` : ''}
    <nav class="navbar"><div class="in">
      <button class="btn" ${i === 0 ? 'disabled' : `data-go="read/${sh.sheet}/${i - 1}"`}>‹ ก่อนหน้า</button>
      <button class="btn ghost" data-go="read/${sh.sheet}" style="flex:.6">สารบัญ</button>
      ${last ? (sh.ids.length ? `<button class="btn acc" id="prac2">ทำข้อสอบชุดนี้</button>` : `<button class="btn pri" data-go="read">จบ ✓</button>`)
        : `<button class="btn pri" data-go="read/${sh.sheet}/${i + 1}">ถัดไป ›</button>`}
    </div></nav>`;
  if ($('#prac')) $('#prac').onclick = () => topicModal(String(sh.sheet), match);
  if ($('#prac2')) $('#prac2').onclick = () => topicModal(String(sh.sheet));
  if ($('#hide')) $('#hide').onclick = () => {
    const on = $('#art').classList.toggle('drill');
    $('#hide').textContent = on ? '👁 แสดงคำแดงทั้งหมด' : '🙈 ซ่อนคำแดง (ท่องจำ แตะคำเพื่อดู)';
    document.querySelectorAll('#art b.red').forEach((b) => b.classList.remove('peek'));
  };
  $('#art').onclick = (e) => { const r = e.target.closest('b.red'); if (r && $('#art').classList.contains('drill')) r.classList.toggle('peek'); };
  bindPdf();
}

/* ---------- flashcards ---------- */
function cardsView(id) {
  const sh = readSheets().find((x) => String(x.sheet) === id);
  if (!sh || !sh.allowed) return go('read');
  $('#app').innerHTML = '<p class="loading">กำลังโหลด…</p>';
  loadSheet(id).then((d) => {
    const all = (d.cards || []).map((c, i) => ({ ...c, i }));
    if (!all.length) return go('read/' + id);
    S.cards = S.cards || {};
    const key = (c) => id + ':' + c.i;
    let deck = shuffle(all.filter((c) => S.cards[key(c)] !== 'ok'));
    if (!deck.length) deck = shuffle(all.slice());
    let k = 0, flip = false;
    const nl = (t) => esc(t).replace(/\n/g, '<br>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    const draw = () => {
      const known = all.filter((c) => S.cards[key(c)] === 'ok').length;
      if (k >= deck.length) {
        $('#app').innerHTML = `<div class="crumb"><a href="#read">อ่านเนื้อหา</a> › <a href="#read/${id}">${short(sh)}</a></div>
          <div class="card empty">จบชุดนี้แล้ว 🎉<br>จำได้ ${known} / ${all.length} ใบ</div>
          <button class="btn pri block" id="again">ทบทวนใบที่ยังไม่แม่น</button>
          <button class="btn block" id="reset" style="margin-top:8px">เริ่มใหม่ทั้งหมด</button>`;
        $('#again').onclick = () => { deck = shuffle(all.filter((c) => S.cards[key(c)] !== 'ok')); if (!deck.length) deck = shuffle(all.slice()); k = 0; flip = false; draw(); };
        $('#reset').onclick = () => { all.forEach((c) => delete S.cards[key(c)]); save(); deck = shuffle(all.slice()); k = 0; flip = false; draw(); };
        return;
      }
      const c = deck[k];
      $('#app').innerHTML = `<div class="crumb"><a href="#read">อ่านเนื้อหา</a> › <a href="#read/${id}">${short(sh)}</a> › แฟลชการ์ด</div>
        <p class="small muted">ใบที่ ${k + 1} / ${deck.length} · จำได้แล้ว ${known} / ${all.length}</p>
        <button class="fcard ${flip ? 'back' : ''}" id="fc">${flip ? `<div class="small muted">${nl(c.f)}</div><div class="fb">${nl(c.b)}</div>` : `<div class="ff">${nl(c.f)}</div><div class="small muted">แตะเพื่อดูคำตอบ</div>`}</button>
        ${c.say ? `<button class="btn block" data-say="${esc(c.say)}" style="margin-top:8px">🔊 ฟังเสียง</button>` : ''}
        <nav class="navbar"><div class="in">
          <button class="btn" id="no" style="flex:1">ยังไม่แม่น</button>
          <button class="btn pri" id="yes" style="flex:1">จำได้ ✓</button>
        </div></nav>`;
      $('#fc').onclick = () => { flip = !flip; draw(); };
      $('#no').onclick = () => { S.cards[key(c)] = 'no'; save(); deck.push(c); k++; flip = false; draw(); };
      $('#yes').onclick = () => { S.cards[key(c)] = 'ok'; save(); k++; flip = false; draw(); };
    };
    draw();
  }).catch(() => { $('#app').innerHTML = '<div class="card empty">โหลดไม่สำเร็จ</div>'; });
}


/* ---------- wrong bank ---------- */
function wrongView() {
  const ids = Object.keys(S.wrong).filter((id) => Q[id]);
  if (!ids.length) {
    $('#app').innerHTML = `<h1>ทวนข้อที่ผิด</h1><div class="card empty">ยังไม่มีข้อที่ทำผิด 🎉<br>ข้อที่ตอบผิดจากทุกโหมดจะมารวมที่นี่</div><button class="btn block" data-go="home">กลับหน้าแรก</button>`;
    return;
  }
  const bySheet = quizSheets().map((s) => ({ s, n: s.ids.filter((id) => S.wrong[id]).length })).filter((x) => x.n);
  $('#app').innerHTML = `<h1>ทวนข้อที่ผิด</h1><p class="muted small">มี ${ids.length} ข้อ ตอบถูกในหน้านี้แล้วข้อนั้นจะออกจากรายการ</p>
    <button class="topic" data-w="all"><span><b>ทวนทั้งหมด</b><div class="meta">${ids.length} ข้อ สุ่มลำดับ</div></span><span>›</span></button>
    ${bySheet.map(({ s, n }) => `<button class="topic" data-w="${s.sheet}"><span><b>${lab(s)}</b><div class="meta">${n} ข้อ</div></span><span>›</span></button>`).join('')}`;
  document.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => {
    const w = b.dataset.w;
    const pick = shuffle(ids.filter((id) => w === 'all' || String(Q[id].sheet) === w));
    startSession('wrong', 'ทวนข้อที่ผิด' + (w === 'all' ? '' : ' · ' + short(sheetOf(w))), pick, { instant: true });
  }));
}

/* ---------- mock exam ---------- */
function examSetup() {
  const st = S.settings;
  $('#app').innerHTML = `<h1>สอบเสมือนจริง</h1>
    <div class="card">
      ${courses(quizSheets()).length > 1 ? `<label class="small muted">วิชา</label><select id="c" class="btn block" style="justify-content:flex-start;font-weight:400;margin-bottom:10px">${courses(quizSheets()).map((c) => `<option value="${esc(c)}" ${c === st.examC ? 'selected' : ''}>${esc(courseName(c))}</option>`).join('')}</select>` : ''}
      <p class="small muted" style="margin-top:0">สุ่มข้อจากทุกชุดตามสัดส่วนจำนวนข้อของแต่ละชุด ทำได้ทุกข้อแล้วกดส่ง จึงจะเห็นคะแนนและเฉลย หมดเวลาระบบส่งให้เอง</p>
      <label class="small muted">จำนวนข้อ</label>
      <select id="n" class="btn block" style="justify-content:flex-start;font-weight:400">${[20, 50, 100, 150].map((n) => `<option value="${n}" ${n === st.examN ? 'selected' : ''}>${n} ข้อ</option>`).join('')}</select>
      <label class="small muted" style="display:block;margin-top:10px">เวลา</label>
      <select id="m" class="btn block" style="justify-content:flex-start;font-weight:400">${[[60, '1 ชั่วโมง'], [90, '1 ชั่วโมง 30 นาที'], [120, '2 ชั่วโมง'], [150, '2 ชั่วโมง 30 นาที'], [0, 'ไม่จับเวลา']].map(([v, l]) => `<option value="${v}" ${v === st.examMin ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <label class="opt"><input type="checkbox" id="shuf" ${st.shuffle ? 'checked' : ''}> สลับลำดับตัวเลือก</label>
      <p class="small muted">เกณฑ์ผ่านร้อยละ 60 · ถ้าข้อในวิชามีไม่ถึงจำนวนที่เลือก จะใช้เท่าที่มี</p>
      <button class="btn acc block" id="go">เริ่มสอบ</button>
    </div>`;
  $('#go').onclick = () => {
    st.examN = +$('#n').value; st.examMin = +$('#m').value; st.shuffle = $('#shuf').checked;
    const c = $('#c') ? $('#c').value : courses(quizSheets())[0];
    st.examC = c;
    const ids = stratified(st.examN, c);
    const cn = courses(quizSheets()).length > 1 ? ' · ' + courseName(c) : '';
    startSession('exam', `สอบเสมือนจริง ${ids.length} ข้อ${cn}`, ids, { instant: false, minutes: st.examMin });
  };
}
function stratified(n, c) {
  const list = quizSheets(c);
  const total = list.reduce((a, s) => a + s.ids.length, 0);
  n = Math.min(n, total);
  const parts = list.map((s) => { const exact = (n * s.ids.length) / total; return { s, k: Math.floor(exact), r: exact % 1 }; });
  let left = n - parts.reduce((a, p) => a + p.k, 0);
  parts.slice().sort((a, b) => b.r - a.r).forEach((p) => { if (left > 0 && p.k < p.s.ids.length) { p.k++; left--; } });
  // grouped by sheet, like a printed exam; shuffled inside each sheet
  return parts.flatMap((p) => shuffle(p.s.ids).slice(0, p.k));
}

/* ---------- session ---------- */
function startSession(mode, title, ids, o) {
  const order = {};
  for (const id of ids) { const ks = KEYS.filter((k) => k in Q[id].choices); order[id] = S.settings.shuffle ? shuffle(ks) : ks; }
  S.session = { mode, title, ids, order, answers: {}, flags: {}, cur: 0, instant: !!o.instant, start: Date.now(),
    deadline: o.minutes ? Date.now() + o.minutes * 60000 : null, done: false };
  save();
  go('quiz');
}

function quiz() {
  const ss = S.session;
  if (!ss || ss.done) return go('home');
  const i = ss.cur, id = ss.ids[i], q = Q[id], perm = ss.order[id];
  const picked = ss.answers[i];
  const locked = ss.instant && picked !== undefined;
  const correct = q.answer;
  if (ss.deadline) startTimer();
  else if (!ss.instant) $('#topright').innerHTML = `<span class="timer">${fmtTime(Date.now() - ss.start)}</span>`;

  const choiceHtml = perm.map((orig, k) => {
    let cls = '';
    if (locked) { if (orig === correct) cls = 'right'; else if (orig === picked) cls = 'wrong'; }
    else if (orig === picked) cls = 'sel';
    return `<button class="choice ${cls}" data-c="${orig}" ${locked ? 'disabled' : ''}><span class="k">${KEYS[k]}</span><span>${fmt(q.choices[orig])}</span></button>`;
  }).join('');

  const answered = Object.keys(ss.answers).length;
  $('#app').innerHTML = `
    <div class="qhead"><span>ข้อ ${i + 1} / ${ss.ids.length}</span><span class="pill">${esc(short(sheetOf(q.sheet)))}${q.topic ? ' · ' + esc(q.topic) : ''}</span></div>
    <div class="bar" style="margin-bottom:14px"><i style="width:${pct(ss.instant ? i + (locked ? 1 : 0) : answered, ss.ids.length)}%;background:var(--pri-2)"></i></div>
    <div class="card">
      <div class="qtext">${fmt(q.question)}</div>
      <div class="choices">${choiceHtml}</div>
      ${locked ? explainHtml(q, perm, picked) : ''}
    </div>
    <div class="row spread">
      ${ss.instant ? `<span class="small muted">${esc(ss.title)}</span>` : `<button class="btn ghost flagbtn ${ss.flags[i] ? 'on' : ''}" id="flag">⚑ ${ss.flags[i] ? 'ทำเครื่องหมายแล้ว' : 'ทำเครื่องหมายไว้ทวน'}</button>`}
      ${ss.instant ? `<button class="btn ghost" id="quit">จบชุดนี้</button>` : `<button class="btn ghost" id="grid">☷ ข้อทั้งหมด</button>`}
    </div>
    <nav class="navbar"><div class="in">
      <button class="btn" id="prev" ${i === 0 ? 'disabled' : ''}>‹ ก่อนหน้า</button>
      ${i < ss.ids.length - 1
        ? `<button class="btn pri" id="next" ${ss.instant && !locked ? 'disabled' : ''}>ถัดไป ›</button>`
        : `<button class="btn acc" id="finish" ${ss.instant && !locked ? 'disabled' : ''}>${ss.instant ? 'ดูสรุป' : 'ส่งคำตอบ'}</button>`}
    </div></nav>`;

  document.querySelectorAll('.choice:not([disabled])').forEach((b) => (b.onclick = () => choose(b.dataset.c)));
  $('#prev').onclick = () => move(-1);
  if ($('#next')) $('#next').onclick = () => move(1);
  if ($('#finish')) $('#finish').onclick = () => (ss.instant ? finish() : confirmSubmit());
  if ($('#flag')) $('#flag').onclick = () => { ss.flags[i] = !ss.flags[i]; if (!ss.flags[i]) delete ss.flags[i]; save(); quiz(); };
  if ($('#grid')) $('#grid').onclick = gridModal;
  if ($('#quit')) $('#quit').onclick = finish;
}

function choose(orig) {
  const ss = S.session, i = ss.cur;
  ss.answers[i] = orig;
  if (ss.instant) {
    const id = ss.ids[i];
    record(id, orig === Q[id].answer, ss.mode);
  }
  save();
  quiz();
  if (ss.instant) { const e = document.querySelector('.explain'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
}
function move(d) {
  const ss = S.session;
  ss.cur = Math.min(ss.ids.length - 1, Math.max(0, ss.cur + d));
  save(); quiz(); window.scrollTo(0, 0);
}
function record(id, ok, mode) {
  const s = S.qstat[id] || (S.qstat[id] = { c: 0, w: 0 });
  if (ok) s.c++; else s.w++;
  s.last = ok;
  if (!ok) S.wrong[id] = true;
  else if (mode === 'wrong') delete S.wrong[id];
}

/* letter references in explanations follow the shuffled order */
function remap(text, perm) {
  const disp = {}; perm.forEach((orig, k) => (disp[orig] = KEYS[k]));
  return fmt(text).replace(/(^|[\s·(\/,])([กขคงจ])\.(?=[\s,)]|$)/g, (m, pre, L) => pre + disp[L] + '.');
}
function explainHtml(q, perm, picked) {
  const ok = picked === q.answer;
  const letter = KEYS[perm.indexOf(q.answer)];
  return `<div class="explain">${picked === undefined ? '<b class="bad">ไม่ได้ตอบ</b>' : ok ? '<b class="ok">✓ ถูกต้อง</b>' : '<b class="bad">✗ ยังไม่ถูก</b>'}
    · ตอบ <b>${letter}. ${fmt(q.choices[q.answer])}</b>
    ${q.explanation ? `<div>${remap(q.explanation, perm)}</div>` : ''}
    ${q.reference ? `<div class="ref">อ้างอิง: ${esc(q.reference)}</div>` : ''}</div>`;
}

function gridModal() {
  const ss = S.session;
  openModal(`<div class="spread"><h2 style="margin:0">ข้อทั้งหมด</h2><button class="btn ghost" id="mx">ปิด</button></div>
    <div class="legend"><span><i style="background:var(--pri-2)"></i>ตอบแล้ว</span><span><i style="background:var(--card);border:1px solid var(--line)"></i>ยังไม่ตอบ</span><span><i style="background:var(--flag);border-radius:50%"></i>ทำเครื่องหมาย</span></div>
    <div class="grid">${ss.ids.map((_, k) => `<button class="cell ${ss.answers[k] !== undefined ? 'ans' : ''} ${ss.flags[k] ? 'flag' : ''} ${k === ss.cur ? 'cur' : ''}" data-j="${k}">${k + 1}</button>`).join('')}</div>
    <p class="small muted">ตอบแล้ว ${Object.keys(ss.answers).length}/${ss.ids.length} ข้อ</p>
    <button class="btn acc block" id="sub">ส่งคำตอบ</button>`);
  $('#mx').onclick = closeModal;
  $('#sub').onclick = confirmSubmit;
  document.querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => { ss.cur = +b.dataset.j; save(); closeModal(); quiz(); window.scrollTo(0, 0); }));
}
function confirmSubmit() {
  const ss = S.session;
  const left = ss.ids.length - Object.keys(ss.answers).length;
  const fl = Object.keys(ss.flags).length;
  openModal(`<h2 style="margin-top:0">ส่งคำตอบ?</h2>
    <p>${left ? `ยังไม่ได้ตอบ <b>${left}</b> ข้อ` : 'ตอบครบทุกข้อแล้ว'}${fl ? ` · ทำเครื่องหมายไว้ ${fl} ข้อ` : ''}</p>
    <p class="small muted">ส่งแล้วแก้ไม่ได้</p>
    <div class="row end"><button class="btn ghost" id="mx">กลับไปทำต่อ</button><button class="btn acc" id="ok">ส่งเลย</button></div>`);
  $('#mx').onclick = closeModal;
  $('#ok').onclick = finish;
}

function finish() {
  const ss = S.session;
  if (!ss || ss.done) return;
  stopTimer();
  if (!ss.instant) ss.ids.forEach((id, k) => { if (ss.answers[k] !== undefined) record(id, ss.answers[k] === Q[id].answer, ss.mode); else { record(id, false, ss.mode); } });
  const by = {};
  let score = 0, attempted = 0;
  ss.ids.forEach((id, k) => {
    const a = ss.answers[k]; const sh = Q[id].sheet;
    if (ss.instant && a === undefined) return; // practice: only count what was attempted
    attempted++;
    by[sh] = by[sh] || [0, 0]; by[sh][1]++;
    if (a === Q[id].answer) { score++; by[sh][0]++; }
  });
  ss.done = true; ss.end = Date.now();
  if (attempted) S.history.unshift({ t: ss.end, mode: ss.mode, title: ss.title, score, total: attempted, dur: ss.end - ss.start, by });
  S.history = S.history.slice(0, 200);
  S.last = ss;
  S.session = null;
  save();
  go('result');
}

/* ---------- result / review ---------- */
function result() {
  const ss = S.last; const h = S.history[0];
  if (!ss || !h || h.t !== ss.end) return go('home');
  const p = pct(h.score, h.total);
  const isExam = ss.mode === 'exam';
  $('#app').innerHTML = `
    <div class="card score">
      <div class="muted small">${esc(ss.title)}</div>
      <div class="big">${h.score}<span class="muted" style="font-size:24px">/${h.total}</span></div>
      <div class="pct">${p}% · ใช้เวลา ${fmtTime(h.dur)}</div>
      ${isExam ? `<p class="${p >= PASS * 100 ? 'pass' : 'fail'}">${p >= PASS * 100 ? 'ผ่านเกณฑ์ร้อยละ 60' : 'ยังไม่ถึงเกณฑ์ร้อยละ 60 (ต้องได้ ' + Math.ceil(h.total * PASS) + ' ข้อ)'}</p>` : ''}
    </div>
    <div class="card"><b>แยกตามชีท</b>
      <table><tr><th>ชีท</th><th class="num">ถูก</th><th class="num">%</th></tr>
      ${Object.entries(h.by).sort((a, b) => a[0] - b[0]).map(([sh, [c, t]]) => {
        const s = SHEETS.find((x) => String(x.sheet) === sh);
        return `<tr><td>${sh}. ${esc(s ? s.title : '')}</td><td class="num">${c}/${t}</td><td class="num ${pct(c, t) >= 60 ? 'pass' : 'fail'}">${pct(c, t)}%</td></tr>`;
      }).join('')}</table></div>
    <div class="row">
      <button class="btn pri" data-go="review/wrong" style="flex:1">ดูข้อที่ผิด (${h.total - h.score})</button>
      <button class="btn" data-go="review/all" style="flex:1">ดูเฉลยทุกข้อ</button>
    </div>
    <div class="row" style="margin-top:8px"><button class="btn ghost block" data-go="home">กลับหน้าแรก</button></div>`;
}
function review(filter) {
  const ss = S.last;
  if (!ss) return go('home');
  filter = filter || 'all';
  const rows = ss.ids.map((id, k) => ({ id, k, q: Q[id], a: ss.answers[k] }))
    .filter((r) => !(ss.instant && r.a === undefined))
    .filter((r) => filter === 'all' || (filter === 'wrong' && r.a !== r.q.answer) || (filter === 'flag' && ss.flags[r.k]));
  const tab = (f, l) => `<button class="btn ${filter === f ? 'pri' : 'ghost'}" data-go="review/${f}">${l}</button>`;
  $('#app').innerHTML = `<h1>เฉลย</h1>
    <div class="row" style="margin-bottom:12px">${tab('all', 'ทุกข้อ')}${tab('wrong', 'ข้อที่ผิด')}${Object.keys(ss.flags).length ? tab('flag', 'ที่ทำเครื่องหมาย') : ''}</div>
    ${rows.length ? rows.map((r) => {
      const perm = ss.order[r.id];
      return `<div class="card"><div class="qhead"><span>ข้อ ${r.k + 1}</span><span class="pill">${esc(short(sheetOf(r.q.sheet)))}${r.q.topic ? ' · ' + esc(r.q.topic) : ''}</span></div>
        <div class="qtext" style="font-size:16px">${fmt(r.q.question)}</div>
        <div class="choices">${perm.map((orig, j) => `<div class="choice ${orig === r.q.answer ? 'right' : orig === r.a ? 'wrong' : ''}"><span class="k">${KEYS[j]}</span><span>${fmt(r.q.choices[orig])}</span></div>`).join('')}</div>
        ${explainHtml(r.q, perm, r.a)}</div>`;
    }).join('') : '<div class="card empty">ไม่มีข้อในหมวดนี้</div>'}
    <div class="row"><button class="btn block" data-go="result">‹ กลับไปหน้าคะแนน</button></div>`;
}

/* ---------- history ---------- */
function history() {
  const H = S.history;
  const label = { exam: 'สอบเสมือน', topic: 'ฝึกหัวข้อ', wrong: 'ทวนข้อผิด' };
  $('#app').innerHTML = `<h1>ประวัติคะแนน</h1>
    <div class="card"><b>ความแม่นสะสมแยกตามชีท</b>
      <table><tr><th>ชีท</th><th class="num">ทำแล้ว</th><th class="num">ถูก</th></tr>
      ${quizSheets().map((s) => { const a = accFor(s.ids); const done = s.ids.filter((id) => S.qstat[id]).length;
        return `<tr><td>${s.sheet}. ${esc(s.title)}</td><td class="num">${done}/${s.ids.length}</td><td class="num ${a.t ? (pct(a.c, a.t) >= 60 ? 'pass' : 'fail') : ''}">${a.t ? pct(a.c, a.t) + '%' : '–'}</td></tr>`; }).join('')}
      </table></div>
    <div class="card"><b>ครั้งที่ทำ</b>
      ${H.length ? `<table><tr><th>วันที่</th><th>ชุด</th><th class="num">คะแนน</th></tr>
        ${H.map((h) => `<tr><td class="small">${fmtDate(h.t)}</td><td class="small">${label[h.mode] || ''}<div class="muted">${esc(h.title || '')}</div></td><td class="num"><b>${h.score}/${h.total}</b><div class="small muted">${pct(h.score, h.total)}%</div></td></tr>`).join('')}</table>`
        : '<div class="empty">ยังไม่มีประวัติ</div>'}
    </div>
    <div class="row"><button class="btn ghost" id="exp">สำรองข้อมูล</button><button class="btn ghost" id="imp">นำเข้าข้อมูล</button><button class="btn ghost" id="reset" style="color:var(--bad)">ล้างข้อมูลทั้งหมด</button></div>
    <input type="file" id="file" accept="application/json" hidden>`;
  $('#reset').onclick = () => { if (confirm('ล้างคะแนน ประวัติ และข้อที่ผิดทั้งหมดในเครื่องนี้?')) { S = defaults(); save(); history(); } };
  $('#exp').onclick = () => {
    const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'exam-b-progress.json'; a.click();
  };
  $('#imp').onclick = () => $('#file').click();
  $('#file').onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then((t) => { const d = JSON.parse(t); if (!d.history) throw 0; S = Object.assign(defaults(), d); save(); history(); })
      .catch(() => alert('ไฟล์ไม่ถูกต้อง'));
  };
}

/* ---------- membership ---------- */
function renderTop() {
  const u = $('#usr'); if (!u) return;
  if (!ME) { u.innerHTML = ''; return; }
  const n = (PROFILE && PROFILE.full_name) || ME.email || '?';
  u.innerHTML = `<button class="avatar" data-go="account" aria-label="บัญชีของฉัน">${esc(n.trim().charAt(0).toUpperCase())}</button>`;
}
function accessText(s) {
  if (isAdmin()) return 'แอดมิน เปิดได้ทุกชุด';
  if (!s.expires) return 'ยังไม่ได้รับสิทธิ์';
  const d = daysLeft(s.expires);
  return d > 0 ? `ใช้ได้ถึง ${fmtDay(s.expires)} (เหลือ ${d} วัน)` : `หมดอายุเมื่อ ${fmtDay(s.expires)}`;
}
function lockedRow(s) {
  return `<div class="topic locked"><span style="flex:1"><b>🔒 ${lab(s)}</b>
    <div class="meta">${esc(accessText(s))} · ติดต่อแอดมินเพื่อขอเปิด</div></span></div>`;
}
function accessSummary() {
  if (isAdmin()) return '';
  const act = SHEETS.filter((s) => s.allowed && s.expires);
  if (!act.length) return '';
  const soon = act.reduce((a, b) => (new Date(a.expires) < new Date(b.expires) ? a : b));
  return `<p class="notice">สิทธิ์ใช้งานใกล้หมดที่สุด: ${esc(short(soon))} ${esc(accessText(soon))} · <a href="#account">ดูทั้งหมด</a></p>`;
}
function pendingView() {
  const expired = SHEETS.some((s) => s.expires);
  $('#app').innerHTML = `<section class="card hero"><h1>${expired ? 'สิทธิ์ใช้งานหมดอายุ' : 'รอแอดมินอนุมัติ'}</h1>
      <div class="small">สวัสดี ${esc(PROFILE.full_name || ME.email)} ${expired ? 'สิทธิ์ของคุณหมดอายุแล้ว ติดต่อแอดมินเพื่อต่ออายุ' : 'สมัครสมาชิกเรียบร้อย เมื่อแอดมินอนุมัติแล้ว เนื้อหาและข้อสอบจะเปิดให้ทันที'}</div></section>
    <div class="card"><b>เนื้อหาในระบบ</b>
      ${grouped(SHEETS, (s) => `<div class="spread small" style="padding:6px 0;border-bottom:1px solid var(--line)"><span>${lab(s)}</span><span class="muted">${s.qcount ? s.qcount + ' ข้อ' : ''}</span></div>`) || '<p class="muted small">ยังไม่มีเนื้อหา</p>'}
    </div>
    <button class="btn block" onclick="location.reload()">ตรวจสถานะอีกครั้ง</button>`;
}
function bindPdf() {
  document.querySelectorAll('[data-pdf]').forEach((b) => (b.onclick = async () => {
    const w = window.open('', '_blank');
    if (w) w.document.write('<p style="font-family:sans-serif;padding:20px">กำลังเปิด PDF…</p>');
    const { data, error } = await sb.storage.from('pdf').createSignedUrl(b.dataset.pdf, 600);
    if (error || !data) { if (w) w.close(); alert('เปิด PDF ไม่ได้ (ไม่มีสิทธิ์ หรือแอดมินยังไม่ได้อัปโหลดไฟล์)'); return; }
    if (w) w.location.href = data.signedUrl; else location.href = data.signedUrl;
  }));
}

/* ---------- auth screens ---------- */
function authView(mode) {
  $('#app').innerHTML = `
    <section class="card hero"><h1>ฝึกภาค ข. นักทรัพยากรบุคคล</h1>
      <div class="small">อ่านชีทสรุป ฝึกข้อสอบแนวพร้อมเฉลย สอบเสมือนจริงจับเวลา สำหรับสมาชิกที่ได้รับอนุมัติ</div></section>
    <div class="card">
      <div class="row tabs"><button class="btn ${mode === 'login' ? 'pri' : 'ghost'}" data-go="login" style="flex:1">เข้าสู่ระบบ</button><button class="btn ${mode === 'register' ? 'pri' : 'ghost'}" data-go="register" style="flex:1">สมัครสมาชิก</button></div>
      <form id="f" autocomplete="on">
        ${mode === 'register' ? `<label class="fld">ชื่อ-นามสกุล<input name="full_name" required autocomplete="name"></label>
          <label class="fld">เบอร์โทร<input name="phone" type="tel" required autocomplete="tel" inputmode="tel"></label>` : ''}
        <label class="fld">อีเมล<input name="email" type="email" required autocomplete="email"></label>
        <label class="fld">รหัสผ่าน<input name="password" type="password" required minlength="6" autocomplete="${mode === 'register' ? 'new-password' : 'current-password'}"></label>
        <p id="msg" class="small"></p>
        <button class="btn acc block" type="submit">${mode === 'register' ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</button>
      </form>
      ${mode === 'login' ? '<p class="small" style="text-align:center"><a href="#" id="forgot">ลืมรหัสผ่าน</a></p>' : '<p class="small muted">สมัครแล้วรอแอดมินอนุมัติก่อนจึงจะเปิดเนื้อหาได้</p>'}
    </div>`;
  const msg = (t, bad) => { $('#msg').textContent = t; $('#msg').className = 'small ' + (bad ? 'fail' : 'pass'); };
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      if (mode === 'register') {
        const { data, error } = await sb.auth.signUp({ email: f.email.trim(), password: f.password,
          options: { data: { full_name: f.full_name.trim(), phone: f.phone.trim() }, emailRedirectTo: location.origin + location.pathname } });
        if (error) throw error;
        if (!data.session) msg('สมัครเรียบร้อย กรุณากดลิงก์ยืนยันในอีเมล แล้วกลับมาเข้าสู่ระบบ');
        else location.hash = 'home';
      } else {
        const { error } = await sb.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
        if (error) throw error;
        location.hash = 'home';
      }
    } catch (err) { msg(thaiErr(err), true); }
    btn.disabled = false;
  };
  const fg = $('#forgot');
  if (fg) fg.onclick = async (e) => {
    e.preventDefault();
    const email = $('#f').email.value.trim();
    if (!email) return msg('กรอกอีเมลก่อน แล้วกดลืมรหัสผ่านอีกครั้ง', true);
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    msg(error ? thaiErr(error) : 'ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลแล้ว', !!error);
  };
}
function thaiErr(e) {
  const m = (e && e.message) || String(e);
  if (/Invalid login/i.test(m)) return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
  if (/already registered/i.test(m)) return 'อีเมลนี้สมัครไว้แล้ว ลองเข้าสู่ระบบ';
  if (/Email not confirmed/i.test(m)) return 'ยังไม่ได้ยืนยันอีเมล กรุณากดลิงก์ในอีเมลก่อน';
  if (/Password should be/i.test(m)) return 'รหัสผ่านต้องยาวอย่างน้อย 6 ตัวอักษร';
  if (/rate limit/i.test(m)) return 'ส่งคำขอถี่เกินไป รอสักครู่แล้วลองใหม่';
  return m;
}
function newPassView() {
  $('#app').innerHTML = `<h1>ตั้งรหัสผ่านใหม่</h1><div class="card"><form id="f">
    <label class="fld">รหัสผ่านใหม่<input name="p" type="password" minlength="6" required autocomplete="new-password"></label>
    <p id="msg" class="small"></p><button class="btn acc block">บันทึก</button></form></div>`;
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await sb.auth.updateUser({ password: e.target.p.value });
    $('#msg').textContent = error ? thaiErr(error) : 'เปลี่ยนรหัสผ่านแล้ว';
    if (!error) setTimeout(() => (location.hash = 'home'), 800);
  };
}
function accountView() {
  $('#app').innerHTML = `<h1>บัญชีของฉัน</h1>
    <div class="card"><b>${esc(PROFILE.full_name || '')}</b><div class="small muted">${esc(ME.email)}${PROFILE.phone ? ' · ' + esc(PROFILE.phone) : ''}</div>
      ${isAdmin() ? '<span class="pill ok" style="margin:6px 0 0">แอดมิน</span>' : ''}</div>
    <div class="card"><b>สิทธิ์การใช้งาน</b>
      ${grouped(SHEETS, (s) => `<div class="spread small" style="padding:7px 0;border-bottom:1px solid var(--line)"><span>${s.allowed ? '✅' : '🔒'} ${lab(s)}</span><span class="muted" style="text-align:right">${esc(accessText(s))}</span></div>`)}
    </div>
    <button class="btn block" id="out">ออกจากระบบ</button>`;
  $('#out').onclick = async () => { await sb.auth.signOut(); location.hash = 'login'; };
}

/* ---------- admin ---------- */
const ADMIN_TABS = (cur) => `<div class="row" style="margin-bottom:12px"><button class="btn ${cur === 'users' ? 'pri' : 'ghost'}" data-go="admin">สมาชิก</button><button class="btn ${cur === 'content' ? 'pri' : 'ghost'}" data-go="admin/content">เนื้อหาและ PDF</button></div>`;
async function adminView(tab) {
  if (tab === 'content') return adminContent();
  $('#app').innerHTML = `<h1>จัดการสมาชิก</h1>${ADMIN_TABS('users')}<p class="loading">กำลังโหลด…</p>`;
  const [p, a] = await Promise.all([sb.from('profiles').select('*').order('created_at', { ascending: false }), sb.from('access').select('*')]);
  if (p.error || a.error) { $('#app').innerHTML += `<div class="card empty">${esc((p.error || a.error).message)}</div>`; return; }
  const now = Date.now();
  const users = p.data.map((u) => {
    const acc = a.data.filter((r) => r.user_id === u.id);
    const active = acc.filter((r) => new Date(r.expires_at) > now);
    const st = u.is_admin ? 'admin' : active.length ? 'active' : acc.length ? 'expired' : 'pending';
    return { u, acc, active, st };
  });
  const order = { pending: 0, expired: 1, active: 2, admin: 3 };
  users.sort((x, y) => order[x.st] - order[y.st]);
  const label = { pending: ['รออนุมัติ', 'warn'], expired: ['หมดอายุ', 'fail'], active: ['ใช้งานอยู่', 'pass'], admin: ['แอดมิน', 'muted'] };
  const cnt = (k) => users.filter((x) => x.st === k).length;
  $('#app').innerHTML = `<h1>จัดการสมาชิก</h1>${ADMIN_TABS('users')}
    <p class="small muted">ทั้งหมด ${users.length} คน · รออนุมัติ ${cnt('pending')} · ใช้งานอยู่ ${cnt('active')} · หมดอายุ ${cnt('expired')}</p>
    <input id="q" class="search" placeholder="ค้นหาชื่อ อีเมล หรือเบอร์โทร">
    <div id="ul">${users.map((x, i) => {
      const until = x.active.length ? x.active.reduce((m, r) => (r.expires_at > m ? r.expires_at : m), x.active[0].expires_at) : null;
      return `<button class="topic urow" data-i="${i}" data-s="${esc(((x.u.full_name || '') + ' ' + (x.u.email || '') + ' ' + (x.u.phone || '')).toLowerCase())}"><span style="flex:1">
        <b>${esc(x.u.full_name || '(ไม่ระบุชื่อ)')}</b> <span class="pill st-${x.st}">${label[x.st][0]}</span>
        <div class="meta">${esc(x.u.email || '')}${x.u.phone ? ' · ' + esc(x.u.phone) : ''}</div>
        <div class="meta">สมัคร ${fmtDay(x.u.created_at)}${x.active.length ? ` · เปิด ${x.active.length} ชุด ถึง ${fmtDay(until)}` : ''}</div></span><span>›</span></button>`;
    }).join('') || '<div class="card empty">ยังไม่มีสมาชิก</div>'}</div>`;
  $('#q').oninput = (e) => { const t = e.target.value.trim().toLowerCase(); document.querySelectorAll('.urow').forEach((b) => (b.style.display = !t || b.dataset.s.includes(t) ? '' : 'none')); };
  document.querySelectorAll('.urow').forEach((b) => (b.onclick = () => grantModal(users[+b.dataset.i])));
}
function grantModal(x) {
  const now = Date.now();
  const has = (sh) => x.acc.find((r) => r.sheet === sh);
  openModal(`<h2 style="margin-top:0">${esc(x.u.full_name || x.u.email)}</h2>
    <p class="small muted" style="margin-top:-6px">${esc(x.u.email || '')}${x.u.phone ? ' · <a href="tel:' + esc(x.u.phone) + '">' + esc(x.u.phone) + '</a>' : ''}</p>
    ${x.u.is_admin ? '<p class="small">บัญชีนี้เป็นแอดมิน เปิดได้ทุกชุดอยู่แล้ว</p>' : ''}
    <div class="spread"><b>เลือกชุดที่ให้เปิด</b><button class="btn ghost" id="all" style="min-height:34px;padding:4px 10px">เลือกทั้งหมด</button></div>
    ${courses(SHEETS).map((c) => `<div class="spread grp"><b>${esc(courseName(c))}</b><button class="btn ghost allc" data-c="${esc(c)}" style="min-height:32px;padding:2px 10px">เลือกทั้งวิชา</button></div>` + SHEETS.filter((s) => s.course === c).map((s) => { const r = has(s.sheet); const on = r && new Date(r.expires_at) > now;
      return `<label class="opt"><input type="checkbox" class="gs" data-c="${esc(s.course)}" value="${esc(s.sheet)}" ${on ? 'checked' : ''}><span style="flex:1">${lab(s)}
        <div class="small muted">${r ? (on ? 'ถึง ' : 'หมดเมื่อ ') + fmtDay(r.expires_at) : 'ยังไม่เคยเปิด'}</div></span></label>`; }).join('')).join('')}
    <b>ใช้ได้กี่วัน (นับจากวันนี้)</b>
    <div class="row" style="margin:6px 0">${[7, 30, 60, 90, 180, 365].map((d) => `<button class="btn ghost dd" data-d="${d}" style="min-height:36px;padding:4px 12px">${d}</button>`).join('')}</div>
    <input id="days" type="number" min="1" max="3650" value="30" class="search" inputmode="numeric">
    <p class="small muted" id="till"></p>
    <p id="gmsg" class="small"></p>
    <div class="row end"><button class="btn ghost" id="mx">ปิด</button><button class="btn pri" id="save">บันทึกสิทธิ์</button></div>
    <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
    <div class="row"><button class="btn ghost" id="revoke" style="color:var(--bad)">ปิดสิทธิ์ทั้งหมด</button>
      ${x.u.id !== ME.id ? `<button class="btn ghost" id="mkadmin">${x.u.is_admin ? 'ถอนสิทธิ์แอดมิน' : 'ตั้งเป็นแอดมิน'}</button>` : ''}</div>`);
  const upd = () => { const d = +$('#days').value || 0; $('#till').textContent = d > 0 ? 'หมดอายุวันที่ ' + fmtDay(Date.now() + d * 86400000) : ''; };
  upd(); $('#days').oninput = upd;
  document.querySelectorAll('.dd').forEach((b) => (b.onclick = () => { $('#days').value = b.dataset.d; upd(); }));
  $('#all').onclick = () => document.querySelectorAll('.gs').forEach((c) => (c.checked = true));
  document.querySelectorAll('.allc').forEach((b) => (b.onclick = () => document.querySelectorAll('.gs[data-c="' + b.dataset.c + '"]').forEach((c) => (c.checked = true))));
  $('#mx').onclick = closeModal;
  const done = (err) => { if (err) { $('#gmsg').textContent = err.message; $('#gmsg').className = 'small fail'; return; } closeModal(); adminView(); };
  $('#save').onclick = async () => {
    const days = +$('#days').value;
    if (!(days > 0)) { $('#gmsg').textContent = 'ใส่จำนวนวันก่อน'; return; }
    const exp = new Date(Date.now() + days * 86400000).toISOString();
    const on = [...document.querySelectorAll('.gs')].filter((c) => c.checked).map((c) => c.value);
    const off = SHEETS.map((s) => s.sheet).filter((s) => !on.includes(s) && has(s));
    $('#save').disabled = true;
    if (on.length) { const { error } = await sb.from('access').upsert(on.map((sheet) => ({ user_id: x.u.id, sheet, expires_at: exp, granted_at: new Date().toISOString() }))); if (error) return done(error); }
    if (off.length) { const { error } = await sb.from('access').delete().eq('user_id', x.u.id).in('sheet', off); if (error) return done(error); }
    done();
  };
  $('#revoke').onclick = async () => { if (!confirm('ปิดสิทธิ์ทุกชุดของสมาชิกคนนี้?')) return; const { error } = await sb.from('access').delete().eq('user_id', x.u.id); done(error); };
  if ($('#mkadmin')) $('#mkadmin').onclick = async () => {
    if (!confirm(x.u.is_admin ? 'ถอนสิทธิ์แอดมินของคนนี้?' : 'ให้คนนี้เป็นแอดมิน (จัดการสมาชิกและเนื้อหาได้ทั้งหมด)?')) return;
    const { error } = await sb.from('profiles').update({ is_admin: !x.u.is_admin }).eq('id', x.u.id); done(error);
  };
}
async function adminContent() {
  $('#app').innerHTML = `<h1>เนื้อหาและ PDF</h1>${ADMIN_TABS('content')}
    <div class="card"><b>ชุดเนื้อหาในระบบ</b>
      ${grouped(SHEETS, (s) => `<div class="spread small" style="padding:6px 0;border-bottom:1px solid var(--line)"><span>${lab(s)}</span><span class="muted">${s.qcount} ข้อ · ${s.nsec} หัวข้อ</span></div>`) || '<p class="small muted">ยังไม่มี นำเข้าไฟล์เนื้อหาด้านล่าง</p>'}
    </div>
    <div class="card"><b>1. นำเข้าเนื้อหาและข้อสอบ</b>
      <p class="small muted">เลือกไฟล์ชุดเนื้อหา <code>.json</code> (เลือกหลายไฟล์พร้อมกันได้) ระบบจะเพิ่มหรือแทนที่ชุดเดิมที่ชื่อตรงกัน</p>
      <input type="file" id="pack" accept=".json,application/json" multiple><p id="pmsg" class="small"></p></div>
    <div class="card"><b>2. อัปโหลด PDF</b>
      <p class="small muted">เลือกได้หลายไฟล์พร้อมกัน ชื่อไฟล์ต้องเป็น <code>sheet-1.pdf</code> … <code>sheet-7.pdf</code>, <code>sheet-plan.pdf</code> และ <code>all.pdf</code> (รวมเล่ม เปิดได้เฉพาะคนที่ได้สิทธิ์ครบทุกชีท)</p>
      <input type="file" id="pdfs" accept="application/pdf" multiple><p id="fmsg" class="small"></p>
      <div id="flist" class="small muted"></div></div>`;
  listPdfs();
  $('#pack').onchange = async (e) => {
    const files = [...e.target.files]; if (!files.length) return;
    const m = $('#pmsg'); m.textContent = 'กำลังนำเข้า…'; m.className = 'small';
    let ns = 0, nc = 0;
    try {
      for (const f of files) {
        const pack = JSON.parse(await f.text());
        if (!pack.sheets || !pack.content) throw new Error(f.name + ' ไม่ใช่ชุดเนื้อหาของแอปนี้');
        let r = await sb.from('sheets').upsert(pack.sheets); if (r.error) throw r.error;
        ns += pack.sheets.length;
        for (const c of pack.content) {
          m.textContent = `${f.name}: กำลังนำเข้า ${c.id}… (${++nc})`;
          r = await sb.from('content').upsert({ ...c, updated_at: new Date().toISOString() }); if (r.error) throw new Error(c.id + ': ' + r.error.message);
        }
      }
      m.textContent = `นำเข้าแล้ว ${ns} ชุด ${nc} ส่วน กำลังโหลดใหม่…`; m.className = 'small pass';
      setTimeout(() => location.reload(), 1200);
    } catch (err) { m.textContent = 'ผิดพลาด: ' + (err.message || err); m.className = 'small fail'; }
  };
  $('#pdfs').onchange = async (e) => {
    const m = $('#fmsg'); const files = [...e.target.files];
    for (const f of files) {
      if (!/^(sheet-[a-z0-9-]+|all)\.pdf$/.test(f.name)) { m.innerHTML += `<div class="fail">ข้าม ${esc(f.name)} (ชื่อไฟล์ไม่ตรงรูปแบบ)</div>`; continue; }
      m.innerHTML += `<div>กำลังอัปโหลด ${esc(f.name)}…</div>`;
      const { error } = await sb.storage.from('pdf').upload(f.name, f, { upsert: true, contentType: 'application/pdf' });
      m.innerHTML += error ? `<div class="fail">${esc(f.name)}: ${esc(error.message)}</div>` : `<div class="pass">✓ ${esc(f.name)}</div>`;
    }
    listPdfs();
  };
}
async function listPdfs() {
  const { data, error } = await sb.storage.from('pdf').list('', { limit: 100 });
  const el = $('#flist'); if (!el) return;
  el.innerHTML = error ? esc(error.message) : data.length ? 'ไฟล์ในระบบ: ' + data.map((f) => esc(f.name)).join(', ') : 'ยังไม่มีไฟล์ PDF';
}

/* ---------- timer & modal ---------- */
function startTimer() {
  stopTimer();
  const tick = () => {
    const ss = S.session; if (!ss || !ss.deadline) return stopTimer();
    const left = ss.deadline - Date.now();
    $('#topright').innerHTML = `<span class="timer ${left < 5 * 60000 ? 'low' : ''}">⏱ ${fmtTime(left)}</span>`;
    if (left <= 0) { stopTimer(); closeModal(); alert('หมดเวลา ระบบส่งคำตอบให้แล้ว'); finish(); }
  };
  tick(); timerId = setInterval(tick, 1000);
}
function stopTimer() { if (timerId) clearInterval(timerId); timerId = null; }
function openModal(html) {
  closeModal();
  const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.id = 'modal';
  bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  bg.addEventListener('click', (e) => { if (e.target === bg) closeModal(); });
  document.body.appendChild(bg);
}
function closeModal() { const m = $('#modal'); if (m) m.remove(); }

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
