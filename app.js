'use strict';
/* ฝึกข้อสอบภาค ข. — single-page app, data stays in localStorage */
const KEYS = ['ก', 'ข', 'ค', 'ง'];
const STORE = 'exb.v1';
const PASS = 0.6;
let DATA = null, Q = {}, SHEETS = [];
let S = load();
let timerId = null;

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    if (s && s.history) return Object.assign(defaults(), s);
  } catch (e) {}
  return defaults();
}
function defaults() {
  return { history: [], qstat: {}, wrong: {}, settings: { shuffle: true, examN: 100, examMin: 120 }, session: null };
}
function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pct = (c, t) => (t ? Math.round((c / t) * 100) : 0);
const fmtTime = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const fmtDate = (t) => new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });

/* ---------- boot ---------- */
fetch('questions.json', { cache: 'no-cache' })
  .then((r) => r.json())
  .then((d) => {
    DATA = d;
    for (const q of d.questions) Q[q.id] = q;
    const m = new Map();
    for (const q of d.questions) {
      if (!m.has(q.sheet)) m.set(q.sheet, { sheet: q.sheet, title: q.sheet_title, ids: [], topics: new Map() });
      const s = m.get(q.sheet);
      s.ids.push(q.id);
      if (q.topic) s.topics.set(q.topic, (s.topics.get(q.topic) || 0) + 1);
    }
    SHEETS = [...m.values()].sort((a, b) => a.sheet - b.sheet);
    // drop stats for questions that no longer exist
    for (const id of Object.keys(S.wrong)) if (!Q[id]) delete S.wrong[id];
    if (S.session && S.session.ids.some((id) => !Q[id])) S.session = null;
    window.addEventListener('hashchange', route);
    route();
  })
  .catch(() => { $('#app').innerHTML = '<div class="card empty">โหลดข้อสอบไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง</div>'; });

document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-go]');
  if (g) { e.preventDefault(); go(g.dataset.go); }
});

function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }

function route() {
  stopTimer();
  closeModal();
  $('#topright').innerHTML = '';
  const h = location.hash.slice(1) || 'home';
  const [name, arg] = h.split('/');
  const views = { home, topics, exam: examSetup, quiz, result, review, history, wrong: wrongView };
  (views[name] || home)(arg);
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
  $('#app').innerHTML = `
    <section class="card hero">
      <h1>ฝึกข้อสอบภาค ข.</h1>
      <div class="small">นักทรัพยากรบุคคลปฏิบัติการ กรมสรรพสามิต · ข้อสอบแนว ${DATA.questions.length} ข้อ จาก ${SHEETS.length} ชีท</div>
      <div class="stats">
        <div class="stat"><b>${seen}/${DATA.questions.length}</b><span>ข้อที่เคยทำ</span></div>
        <div class="stat"><b>${best === null ? '–' : best + '%'}</b><span>สอบเสมือนสูงสุด</span></div>
        <div class="stat"><b>${nWrong}</b><span>ข้อที่ต้องทวน</span></div>
      </div>
    </section>
    ${sess ? `<div class="card spread"><div><b>ทำค้างไว้:</b> ${esc(sess.title)}<div class="small muted">ตอบแล้ว ${Object.keys(sess.answers).length}/${sess.ids.length} ข้อ</div></div>
      <div class="row"><button class="btn ghost" id="discard">ทิ้ง</button><button class="btn pri" data-go="quiz">ทำต่อ</button></div></div>` : ''}
    <div class="modes">
      <button class="mode" data-go="exam"><span class="ic">⏱️</span><span><b>สอบเสมือนจริง</b><span>สุ่ม ${S.settings.examN} ข้อ เฉลี่ยทุกชีท จับเวลา ดูเฉลยตอนส่ง</span></span></button>
      <button class="mode" data-go="topics"><span class="ic">📚</span><span><b>ฝึกตามหัวข้อ</b><span>เลือกชีทหรือเรื่องย่อย เฉลยทันทีทีละข้อ</span></span></button>
      <button class="mode" data-go="wrong"><span class="ic">🔁</span><span><b>ทวนข้อที่ผิด</b><span>${nWrong ? nWrong + ' ข้อรอทวน' : 'ยังไม่มีข้อผิด'} · ตอบถูกแล้วออกจากรายการ</span></span></button>
      <button class="mode" data-go="history"><span class="ic">📈</span><span><b>ประวัติคะแนน</b><span>${H.length} ครั้ง · ความแม่นแยกตามชีท</span></span></button>
    </div>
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
    <button class="topic" data-sheet="all"><span><b>ทุกชีทรวมกัน</b><div class="meta">${DATA.questions.length} ข้อ</div></span><span>›</span></button>
    ${SHEETS.map((s) => {
      const a = accFor(s.ids), done = s.ids.filter((id) => S.qstat[id]).length;
      return `<button class="topic" data-sheet="${s.sheet}"><span style="flex:1"><b>ชีท ${s.sheet} · ${esc(s.title)}</b>
        <div class="meta">${s.ids.length} ข้อ · ทำแล้ว ${done} · ${a.t ? 'ถูก ' + pct(a.c, a.t) + '%' : 'ยังไม่เคยทำ'}</div>
        <div class="bar"><i style="width:${pct(done, s.ids.length)}%"></i></div></span><span>›</span></button>`;
    }).join('')}`;
  document.querySelectorAll('[data-sheet]').forEach((b) => (b.onclick = () => topicModal(b.dataset.sheet)));
}
function topicModal(sheet) {
  const s = sheet === 'all' ? null : SHEETS.find((x) => String(x.sheet) === sheet);
  const pool = s ? s.ids : DATA.questions.map((q) => q.id);
  const subs = s ? [...s.topics.entries()] : [];
  openModal(`<h2 style="margin-top:0">${s ? 'ชีท ' + s.sheet + ' · ' + esc(s.title) : 'ทุกชีทรวมกัน'}</h2>
    ${subs.length > 1 ? `<label class="small muted">เรื่อง</label><select id="sub" class="btn block" style="justify-content:flex-start;font-weight:400"><option value="">ทุกเรื่องในชีทนี้ (${pool.length})</option>
      ${subs.map(([t, n]) => `<option value="${esc(t)}">${esc(t)} (${n})</option>`).join('')}</select>` : ''}
    <label class="small muted" style="display:block;margin-top:10px">จำนวนข้อ</label>
    <select id="cnt" class="btn block" style="justify-content:flex-start;font-weight:400"><option value="0">ทั้งหมด</option><option value="10">10 ข้อ</option><option value="20">20 ข้อ</option><option value="30">30 ข้อ</option></select>
    <label class="opt"><input type="checkbox" id="unseen"> เฉพาะข้อที่ยังไม่เคยทำ</label>
    <label class="opt"><input type="checkbox" id="rnd" checked> สุ่มลำดับข้อ</label>
    <label class="opt"><input type="checkbox" id="shuf" ${S.settings.shuffle ? 'checked' : ''}> สลับลำดับตัวเลือก ก ข ค ง</label>
    <div class="row end" style="margin-top:8px"><button class="btn ghost" id="mx">ยกเลิก</button><button class="btn pri" id="mgo">เริ่มทำ</button></div>`);
  $('#mx').onclick = closeModal;
  $('#mgo').onclick = () => {
    const sub = $('#sub') ? $('#sub').value : '';
    let ids = pool.filter((id) => !sub || Q[id].topic === sub);
    if ($('#unseen').checked) ids = ids.filter((id) => !S.qstat[id]);
    if (!ids.length) { alert('ไม่มีข้อที่ตรงเงื่อนไข'); return; }
    if ($('#rnd').checked) ids = shuffle(ids);
    const n = +$('#cnt').value; if (n) ids = ids.slice(0, n);
    S.settings.shuffle = $('#shuf').checked;
    const title = (s ? 'ชีท ' + s.sheet : 'ทุกชีท') + (sub ? ' · ' + sub : '');
    startSession('topic', title, ids, { instant: true });
  };
}

/* ---------- wrong bank ---------- */
function wrongView() {
  const ids = Object.keys(S.wrong).filter((id) => Q[id]);
  if (!ids.length) {
    $('#app').innerHTML = `<h1>ทวนข้อที่ผิด</h1><div class="card empty">ยังไม่มีข้อที่ทำผิด 🎉<br>ข้อที่ตอบผิดจากทุกโหมดจะมารวมที่นี่</div><button class="btn block" data-go="home">กลับหน้าแรก</button>`;
    return;
  }
  const bySheet = SHEETS.map((s) => ({ s, n: s.ids.filter((id) => S.wrong[id]).length })).filter((x) => x.n);
  $('#app').innerHTML = `<h1>ทวนข้อที่ผิด</h1><p class="muted small">มี ${ids.length} ข้อ ตอบถูกในหน้านี้แล้วข้อนั้นจะออกจากรายการ</p>
    <button class="topic" data-w="all"><span><b>ทวนทั้งหมด</b><div class="meta">${ids.length} ข้อ สุ่มลำดับ</div></span><span>›</span></button>
    ${bySheet.map(({ s, n }) => `<button class="topic" data-w="${s.sheet}"><span><b>ชีท ${s.sheet} · ${esc(s.title)}</b><div class="meta">${n} ข้อ</div></span><span>›</span></button>`).join('')}`;
  document.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => {
    const w = b.dataset.w;
    const pick = shuffle(ids.filter((id) => w === 'all' || String(Q[id].sheet) === w));
    startSession('wrong', 'ทวนข้อที่ผิด' + (w === 'all' ? '' : ' · ชีท ' + w), pick, { instant: true });
  }));
}

/* ---------- mock exam ---------- */
function examSetup() {
  const st = S.settings;
  $('#app').innerHTML = `<h1>สอบเสมือนจริง</h1>
    <div class="card">
      <p class="small muted" style="margin-top:0">สุ่มข้อจากทุกชีทตามสัดส่วนจำนวนข้อของแต่ละชีท ทำได้ทุกข้อแล้วกดส่ง จึงจะเห็นคะแนนและเฉลย หมดเวลาระบบส่งให้เอง</p>
      <label class="small muted">จำนวนข้อ</label>
      <select id="n" class="btn block" style="justify-content:flex-start;font-weight:400">${[50, 100, 150].map((n) => `<option value="${n}" ${n === st.examN ? 'selected' : ''}>${n} ข้อ</option>`).join('')}</select>
      <label class="small muted" style="display:block;margin-top:10px">เวลา</label>
      <select id="m" class="btn block" style="justify-content:flex-start;font-weight:400">${[[60, '1 ชั่วโมง'], [90, '1 ชั่วโมง 30 นาที'], [120, '2 ชั่วโมง'], [150, '2 ชั่วโมง 30 นาที'], [0, 'ไม่จับเวลา']].map(([v, l]) => `<option value="${v}" ${v === st.examMin ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <label class="opt"><input type="checkbox" id="shuf" ${st.shuffle ? 'checked' : ''}> สลับลำดับตัวเลือก ก ข ค ง</label>
      <p class="small muted">เกณฑ์ผ่านภาค ข. ร้อยละ 60</p>
      <button class="btn acc block" id="go">เริ่มสอบ</button>
    </div>`;
  $('#go').onclick = () => {
    st.examN = +$('#n').value; st.examMin = +$('#m').value; st.shuffle = $('#shuf').checked;
    const ids = stratified(Math.min(st.examN, DATA.questions.length));
    startSession('exam', `สอบเสมือนจริง ${ids.length} ข้อ`, ids, { instant: false, minutes: st.examMin });
  };
}
function stratified(n) {
  const total = DATA.questions.length;
  const parts = SHEETS.map((s) => { const exact = (n * s.ids.length) / total; return { s, k: Math.floor(exact), r: exact % 1 }; });
  let left = n - parts.reduce((a, p) => a + p.k, 0);
  parts.slice().sort((a, b) => b.r - a.r).forEach((p) => { if (left > 0 && p.k < p.s.ids.length) { p.k++; left--; } });
  // grouped by sheet, like a printed exam; shuffled inside each sheet
  return parts.flatMap((p) => shuffle(p.s.ids).slice(0, p.k));
}

/* ---------- session ---------- */
function startSession(mode, title, ids, o) {
  const order = {};
  for (const id of ids) order[id] = S.settings.shuffle ? shuffle(KEYS) : KEYS.slice();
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
    return `<button class="choice ${cls}" data-c="${orig}" ${locked ? 'disabled' : ''}><span class="k">${KEYS[k]}</span><span>${esc(q.choices[orig])}</span></button>`;
  }).join('');

  const answered = Object.keys(ss.answers).length;
  $('#app').innerHTML = `
    <div class="qhead"><span>ข้อ ${i + 1} / ${ss.ids.length}</span><span class="pill">ชีท ${q.sheet}${q.topic ? ' · ' + esc(q.topic) : ''}</span></div>
    <div class="bar" style="margin-bottom:14px"><i style="width:${pct(ss.instant ? i + (locked ? 1 : 0) : answered, ss.ids.length)}%;background:var(--pri-2)"></i></div>
    <div class="card">
      <div class="qtext">${esc(q.question)}</div>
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
  return esc(text).replace(/(^|[\s·(\/,])([กขคง])\.(?=[\s,)]|$)/g, (m, pre, L) => pre + disp[L] + '.');
}
function explainHtml(q, perm, picked) {
  const ok = picked === q.answer;
  const letter = KEYS[perm.indexOf(q.answer)];
  return `<div class="explain">${picked === undefined ? '<b class="bad">ไม่ได้ตอบ</b>' : ok ? '<b class="ok">✓ ถูกต้อง</b>' : '<b class="bad">✗ ยังไม่ถูก</b>'}
    · ตอบ <b>${letter}. ${esc(q.choices[q.answer])}</b>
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
      return `<div class="card"><div class="qhead"><span>ข้อ ${r.k + 1}</span><span class="pill">ชีท ${r.q.sheet}${r.q.topic ? ' · ' + esc(r.q.topic) : ''}</span></div>
        <div class="qtext" style="font-size:16px">${esc(r.q.question)}</div>
        <div class="choices">${perm.map((orig, j) => `<div class="choice ${orig === r.q.answer ? 'right' : orig === r.a ? 'wrong' : ''}"><span class="k">${KEYS[j]}</span><span>${esc(r.q.choices[orig])}</span></div>`).join('')}</div>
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
      ${SHEETS.map((s) => { const a = accFor(s.ids); const done = s.ids.filter((id) => S.qstat[id]).length;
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
