"use strict";
/* ฝึกข้อสอบภาค ข. — สมาชิกและเนื้อหาอยู่ใน Supabase, ความคืบหน้าเก็บในเครื่อง */
const KEYS = ['ก', 'ข', 'ค', 'ง', 'จ'];
const COURSE_NAMES = {
  'exam-b': 'ภาค ข. นักทรัพยากรบุคคล กรมสรรพสามิต',
  nitikorn: 'ภาค ข. นิติกร กรมสรรพสามิต',
  oag: 'ภาค ข. นิติกร สำนักงานอัยการสูงสุด',
  dsdw: 'ภาค ข. นักพัฒนาสังคม กรมพัฒนาสังคมและสวัสดิการ',
  cdd: 'ภาค ข. พัฒนากร กรมการพัฒนาชุมชน',
  'stou-40101': 'มสธ. 40101 ความรู้เบื้องต้นเกี่ยวกับกฎหมายทั่วไป',
  'stou-41215': 'มสธ. 41215 กฎหมายแพ่ง (ละเมิด / ทรัพย์)',
  'stou-41216': 'มสธ. 41216 กฎหมายอาญา',
  'law-codes': 'ตัวบทกฎหมาย ป.อ. / ป.พ.พ. (ฝึกจำ)',
  english: 'ภาษาอังกฤษพื้นฐาน',
};
const courseName = (c) => COURSE_NAMES[c] || c;
/* สมาชิกทั่วไปเห็นเฉพาะวิชาภาค ข. ส่วน มสธ. และวิชาพื้นฐานเห็นเฉพาะแอดมิน */
const MEMBER_COURSES = new Set(['exam-b', 'nitikorn', 'oag', 'dsdw', 'cdd']);
/* plan / combined-book entries are reading-only, not counted as a sheet */
/* โฟลเดอร์ไฟล์วิชาเรียน (เก็บใน storage bucket 'pdf' ใต้ path ด้านล่าง) เพิ่มวิชาได้ตรงนี้ */
const FILE_FOLDERS = [
  { path: 'stou', name: 'มสธ.', sub: 'มหาวิทยาลัยสุโขทัยธรรมาธิราช', kids: [
    { course: 'stou-41215', path: 'stou/41215', name: '41215 กฎหมายแพ่ง (ละเมิด / ทรัพย์)' },
    { course: 'stou-41216', path: 'stou/41216', name: '41216 กฎหมายอาญา', kids: [
      { course: 'stou-41216', path: 'stou/41216/k3', name: 'เอกสารการสอนเสริมแผน ก.3', sub: 'เอกสารการสอนเสริมแผน ก.3' },
    ] },
  ] },
];
const allFolders = (() => { const out = [], walk = (l, up) => l.forEach((n) => { out.push({ ...n, up }); walk(n.kids || [], n); }); walk(FILE_FOLDERS, null); return out; })();
const folderOf = (p) => allFolders.find((k) => k.path === p);
const foldersOf = (c) => allFolders.filter((k) => k.course === c);
const FILE_MAX = 50 * 1024 * 1024;
/* storage key ต้องเป็น ASCII เลยเก็บชื่อไฟล์ภาษาไทยแบบ base64url ไว้ในชื่อ */
const b64u = (t) => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (t) => { try { const b = atob(t.replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(b, (ch) => ch.charCodeAt(0))); } catch (e) { return t; } };
const fileKey = (path, name) => `${path}/${Date.now().toString(36)}-${b64u(name.slice(-80))}`;
const fileLabel = (key) => { const m = String(key).match(/(?:^|\/)[0-9a-z]+-([A-Za-z0-9_-]+)$/); return m ? unb64u(m[1]) : String(key).split('/').pop(); };
async function listFolder(path) {
  const { data, error } = await sb.storage.from('pdf').list(path, { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
  if (error) return { error };
  return { files: (data || []).filter((f) => f.id && f.name !== '.emptyFolderPlaceholder').map((f) => ({ key: path + '/' + f.name, name: fileLabel(f.name), size: (f.metadata && f.metadata.size) || 0 })).sort((a, b) => a.name.localeCompare(b.name, 'th', { numeric: true })) };
}
const fsize = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
async function openStored(key) {
  const w = window.open('', '_blank');
  if (w) w.document.write('<p style="font-family:sans-serif;padding:20px">กำลังเปิดไฟล์…</p>');
  const { data, error } = await sb.storage.from('pdf').createSignedUrl(key, 600);
  if (error || !data) { if (w) w.close(); alert('เปิดไฟล์ไม่ได้ (ไม่มีสิทธิ์ หรือไฟล์ถูกลบแล้ว)'); return; }
  if (w) w.location.href = data.signedUrl; else location.href = data.signedUrl;
}
const isPlan = (s) => s.sheet === 'plan' || /-(plan|book)$/.test(String(s.sheet));
const PASS = 0.6;
/* ช่องทางติดต่อแอดมิน และประกาศแถบบน (แก้ได้ตรงนี้) */
const CONTACT = { line: 'benjapon08' };
const LINE_URL = 'https://line.me/ti/p/~' + CONTACT.line;
const ANNOUNCE = { tag: 'ใหม่', text: 'เปิดฝึก ภาค ข. นิติกรปฏิบัติการ กรมสรรพสามิต', go: 'course/nitikorn', pub: 'trial', pubText: 'ลองทำข้อสอบฟรี 20 ข้อ ไม่ต้องสมัคร' };
const TRIAL_N = 20, TRIAL_MIN = 30;
let TRIAL = null;
let DATA = { questions: [], note: '' }, Q = {}, SHEETS = [];
let ME = null, PROFILE = null, ACCESS = [];
let STORE = 'exb.v1';
let S = defaults();
let timerId = null;
const CH = { open: false, busy: false, msgs: [], inbox: [], with: null, unread: 0, sub: null };   // กล่องข้อความ สมาชิก <-> แอดมิน
const CFG = window.EXB_CONFIG || {};
/* ลิงก์จากอีเมลของ Supabase พาค่ามาใน hash ต้องอ่านก่อน createClient เพราะไลบรารีจะล้าง hash ทิ้ง */
const LINK = new URLSearchParams(location.hash.slice(1));
const FROM_RECOVERY = LINK.get('type') === 'recovery' && LINK.has('access_token');
const LINK_ERROR = LINK.has('error_code') || LINK.has('error');
let settingPass = false;                                      // กำลังบันทึกรหัสใหม่ ไม่ให้ event เปลี่ยนหน้ากลางทาง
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
const FOREVER = '9999-12-31T00:00:00Z';                       // สิทธิ์ "ใช้งานได้ตลอด"
const isForever = (t) => !!t && new Date(t).getUTCFullYear() >= 9999;
const untilDay = (t) => (isForever(t) ? 'ตลอด' : fmtDay(t));
const adminOn = (p) => !!(p && p.is_admin && (!p.admin_until || new Date(p.admin_until) > Date.now()));

/* ---------- boot ---------- */
let routed = false;
async function boot() {
  if (!sb) { $('#app').innerHTML = '<div class="card empty">ยังไม่ได้ตั้งค่าการเชื่อมต่อหลังบ้าน (config.js)</div>'; return; }
  const { data } = await sb.auth.getSession();
  if (FROM_RECOVERY && data.session) location.replace('#newpass');
  else if (LINK_ERROR || FROM_RECOVERY) location.replace('#forgot/expired');
  await enter(data.session);
  sb.auth.onAuthStateChange((ev, session) => {
    if (settingPass) return;
    if (ev === 'PASSWORD_RECOVERY') { location.hash = 'newpass'; return; }
    if (ev === 'SIGNED_IN' && (!ME || ME.id !== session.user.id)) enter(session);
    if (ev === 'SIGNED_OUT') enter(null);
  });
}
async function enter(session) {
  ME = session ? session.user : null;
  chStop();
  if (!ME) { PROFILE = null; ACCESS = []; SHEETS = []; DATA = { questions: [], note: '' }; Q = {}; TRIAL = null; renderTop(); return startRouting(); }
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
    const isAdmin = adminOn(PROFILE);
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
    }).filter((s) => isAdmin || MEMBER_COURSES.has(s.course));
    for (const id of Object.keys(S.wrong)) if (!Q[id]) delete S.wrong[id];
    if (S.session && S.session.ids.some((id) => !Q[id])) S.session = null;
  } catch (e) {
    $('#app').innerHTML = `<div class="card empty">โหลดข้อมูลไม่สำเร็จ<br><span class="small">${esc(e.message || e)}</span><br><button class="btn" onclick="location.reload()">ลองใหม่</button></div>`;
    return;
  }
  renderTop();
  startRouting();
  chStart();
}
function startRouting() {
  if (!routed) { window.addEventListener('hashchange', route); routed = true; }
  route();
}
const quizSheets = (c) => SHEETS.filter((s) => s.ids.length && (!c || s.course === c));
const sheetOf = (id) => SHEETS.find((x) => String(x.sheet) === String(id));
function short(s) {
  if (!s) return '';
  if (s.sheet === 'plan' || /-plan$/.test(String(s.sheet))) return 'แผนอ่าน';
  if (/-book$/.test(String(s.sheet))) return 'รวมเล่ม';
  if (s.course === 'exam-b') return 'ชีท ' + s.sheet;
  if (s.course === 'nitikorn') return 'ชีท ' + String(s.sheet).replace(/^nk-/, '');
  if (s.course === 'oag') return 'ชีท ' + String(s.sheet).replace(/^ag-/, '');
  if (s.course === 'dsdw') return 'ชีท ' + String(s.sheet).replace(/^sd-/, '');
  if (s.course === 'cdd') return 'ชีท ' + String(s.sheet).replace(/^cd-/, '');
  const id = String(s.sheet); const n = (id.match(/(\d+)$/) || [])[1] || '';
  if (s.course === 'law-codes') return ({ 'code-pa': 'ป.อ. 59–87', 'code-pa2': 'ป.อ. ภาคความผิด', 'code-civ': 'ป.พ.พ. ละเมิด', 'code-prop': 'ป.พ.พ. ทรัพย์สิน' })[id] || id;
  if (s.course === 'english') return id === 'eng-test' ? 'อังกฤษ วัดระดับ' : 'อังกฤษ บทที่ ' + n;
  const code = s.course.split('-')[1] || s.course;
  if (id === ESSAY) return code + ' อัตนัย';
  return /-sum$/.test(id) ? code + ' สรุปท้ายเล่ม' : code + ' หน่วย ' + n;
}
function lab(s) { if (isPlan(s)) return esc(s.title); if (s.course === 'exam-b' || s.course === 'nitikorn' || s.course === 'oag' || s.course === 'dsdw' || s.course === 'cdd') return esc(short(s)) + ' · ' + esc(s.title); return esc(s.title); }
const courses = (list) => [...new Set(list.map((s) => s.course))];
function grouped(list, render) {
  const cs = courses(list);
  return cs.map((c) => (cs.length > 1 || c !== 'exam-b' ? `<h3 class="grp">${esc(courseName(c))}</h3>` : '') + list.filter((s) => s.course === c).map(render).join('')).join('');
}
const isAdmin = () => adminOn(PROFILE);
const isOwner = () => !!(PROFILE && PROFILE.is_owner);
const roleOf = (p) => (p.is_owner ? 'owner' : adminOn(p) ? 'admin' : 'member');
const ROLE = { owner: 'เจ้าของระบบ', admin: 'แอดมิน', member: 'สมาชิกทั่วไป' };
const rolePill = (p) => `<span class="pill role-${roleOf(p)}">${ROLE[roleOf(p)]}</span>`;
const adminText = (p) => 'สิทธิ์แอดมิน' + (p.admin_until ? 'ถึง ' + fmtDay(p.admin_until) : 'ตลอด');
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

// หน้าที่ปุ่มย้อนกลับด้านบนพาไป คืนค่าว่างเมื่อเป็นหน้าแรกหรือหน้านั้นมี backbar() ในตัวแล้ว
function backTo(name, arg, arg2) {
  const trial = ((name === 'quiz' ? S.session : S.last) || {}).mode === 'trial';
  if (name === 'review') return 'result';
  if (name === 'quiz' || name === 'result') return trial || !ME ? 'trial' : 'home';
  if (!ME) return ['trial', 'jobs', 'contact', 'register'].includes(name) ? 'login' : '';
  if (name === 'read' && arg) { const s = SHEETS.find((x) => String(x.sheet) === arg); return arg2 !== undefined ? 'read/' + arg : s ? 'readc/' + s.course : 'read'; }
  if (name === 'cards') return 'read/' + arg;
  if (name === 'admin') return 'account';
  if (name === 'exam' && arg && !quizSheets(arg).length) return 'course/' + arg;   // วิชาที่ยังไม่มีข้อสอบแสดงหน้ารวมที่ไม่มี backbar()
  if (['topics', 'exam', 'readc', 'files'].includes(name)) return arg ? '' : 'home';
  return ['read', 'jobs', 'wrong', 'history', 'contact', 'account'].includes(name) ? 'home' : '';
}
function renderBack(to) {
  const el = $('#backrow');
  if (!el) return;
  el.hidden = !to;
  el.innerHTML = to ? `<a href="#${to}">${ic('back', 20)}ย้อนกลับ</a>` : '';
}
function route() {
  stopTimer();
  closeModal();
  $('#topright').innerHTML = '';
  const h = location.hash.slice(1) || 'home';
  const [name, arg, arg2] = h.split('/');
  renderBack(backTo(name, arg, arg2));
  if (name === 'newpass' || name === 'reset') { renderNav('newpass'); return newPassView(name === 'reset' ? arg : null); }
  renderAnnounce();
  if (!ME) {
    renderNav(name);
    const pub = { trial: trialView, quiz, result, review, contact: contactView, forgot: forgotView, jobs: jobsView };
    if (!pub[name]) return authView(name === 'register' ? 'register' : 'login');
    if (name !== 'contact' && name !== 'forgot' && name !== 'jobs' && !TRIAL) { $('#app').innerHTML = '<p class="loading">กำลังโหลดข้อสอบทดลอง…</p>'; return loadTrial().then(() => { if (!ME) { pub[name](arg, arg2); window.scrollTo(0, 0); } }); }
    pub[name](arg, arg2); window.scrollTo(0, 0); return;
  }
  if ((name === 'admin' || name === 'files' || name === 't41216') && !isAdmin()) return go('home');
  const views = { t41216: t41216View, essay: essayView, home, cat: catView, course: courseView, readc: readHome, read: readView, cards: cardsView, topics, exam: examSetup, quiz, result, review, history, wrong: wrongView, admin: adminView, files: filesView, account: accountView, contact: contactView, jobs: jobsView, trial: () => go('exam') };
  renderNav(name);
  (views[name] || home)(arg, arg2);
  window.scrollTo(0, 0);
}

/* ---------- categories ---------- */
const COURSES = {
  'exam-b': { code: 'ภาค ข.', name: 'นักทรัพยากรบุคคลปฏิบัติการ', color: 'teal', icon: 'doc' },
  nitikorn: { code: 'ภาค ข.', name: 'นิติกรปฏิบัติการ', color: 'blue', icon: 'shield' },
  oag: { code: 'ภาค ข.', name: 'นิติกรปฏิบัติการ', color: 'navy', icon: 'shield' },
  dsdw: { code: 'ภาค ข.', name: 'นักพัฒนาสังคมปฏิบัติการ', color: 'purple', icon: 'user' },
  cdd: { code: 'ภาค ข.', name: 'นักวิชาการพัฒนาชุมชน (พัฒนากร)', color: 'teal', icon: 'user' },
  'stou-40101': { code: '40101', name: 'ความรู้เบื้องต้นเกี่ยวกับกฎหมายทั่วไป', color: 'blue', icon: 'book' },
  'stou-41215': { code: '41215', name: 'กฎหมายแพ่ง (ละเมิด / ทรัพย์)', color: 'purple', icon: 'book' },
  'stou-41216': { code: '41216', name: 'กฎหมายอาญา', color: 'navy', icon: 'book' },
  english: { code: 'ENG', name: 'ภาษาอังกฤษพื้นฐาน', color: 'blue', icon: 'book' },
  'law-codes': { code: 'ตัวบท', name: 'ป.อ. / ป.พ.พ. (ฝึกจำ)', color: 'purple', icon: 'doc' },
};
const cinfo = (c) => COURSES[c] || { code: '', name: courseName(c), color: 'navy', icon: 'book' };
/* category tree: STOU > สาขา > วิชา, สอบข้าราชการ > กระทรวง > กรม > ตำแหน่ง */
const CATS = [
  { id: 'stou', name: 'มสธ.', sub: 'มหาวิทยาลัยสุโขทัยธรรมาธิราช', color: 'blue', icon: 'cap', cta: 'เข้าห้อง', crumb: 'มสธ. (STOU)', step: 'สาขา', kids: [
    { id: 'law', name: 'สาขานิติศาสตร์', color: 'blue', icon: 'cap', courses: ['stou-40101', 'stou-41215', 'stou-41216'] },
  ] },
  { id: 'gov', name: 'สอบ ข้าราชการ', sub: 'กระทรวง / หน่วยงาน › ตำแหน่ง', color: 'teal', icon: 'bank', cta: 'เลือกตำแหน่ง', crumb: 'สอบข้าราชการ', step: 'กระทรวง / หน่วยงาน', kids: [
    { id: 'mof', name: 'กระทรวงการคลัง', color: 'teal', icon: 'bank', step: 'กรม', kids: [
      { id: 'excise', name: 'กรมสรรพสามิต', color: 'teal', icon: 'bank', step: 'ตำแหน่ง', courses: ['exam-b', 'nitikorn'] },
    ] },
    { id: 'oag', name: 'สำนักงานอัยการสูงสุด', color: 'navy', icon: 'shield', step: 'ตำแหน่ง', courses: ['oag'] },
    { id: 'msdhs', name: 'กระทรวงการพัฒนาสังคมและความมั่นคงของมนุษย์', color: 'purple', icon: 'bank', step: 'กรม', kids: [
      { id: 'dsdw', name: 'กรมพัฒนาสังคมและสวัสดิการ', color: 'purple', icon: 'bank', step: 'ตำแหน่ง', courses: ['dsdw'] },
    ] },
    { id: 'moi', name: 'กระทรวงมหาดไทย', color: 'teal', icon: 'bank', step: 'กรม', kids: [
      { id: 'cdd', name: 'กรมการพัฒนาชุมชน', color: 'teal', icon: 'bank', step: 'ตำแหน่ง', courses: ['cdd'] },
    ] },
  ] },
  { id: 'basic', name: 'วิชาพื้นฐาน', sub: 'ภาษาอังกฤษ · ตัวบทกฎหมาย (ฝึกจำ)', color: 'purple', icon: 'grid', cta: 'เริ่มเลย', courses: ['english', 'law-codes'], rest: true },
];
const IC = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  redo: '<path d="M4 4v6h6"/><path d="M20 20a8 8 0 0 0-14.9-9.9L4 10"/>',
  chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  chev: '<path d="M9 6l6 6-6 6"/>', back: '<path d="M15 6l-6 6 6 6"/>', arrow: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
  book: '<path d="M2 5c3-1.5 6-1.5 10 1 4-2.5 7-2.5 10-1v14c-3-1.5-6-1.5-10 1-4-2.5-7-2.5-10-1z"/><path d="M12 6v14"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
  bank: '<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  chat: '<path d="M21 12c0 4.4-4 8-9 8-1.4 0-2.7-.3-3.9-.8L3 20l1.3-3.9C3.5 14.9 3 13.5 3 12c0-4.4 4-8 9-8s9 3.6 9 8z"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 14l2 2 4-4"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  clip: '<path d="M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.5 2.3 2 4 2s3-.5 4-2"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  sticker: '<path d="M14 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h8l7-7V6a3 3 0 0 0-3-3z"/><path d="M14 21v-4a3 3 0 0 1 3-3h4"/><path d="M9 10h.01M13 10h.01"/>',
  mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/>',
};
const ic = (k, n = 22, sw = 2) => `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
const present = () => new Set(SHEETS.map((s) => s.course));
function nodeCourses(n) {
  const has = present();
  let cs = (n.courses || []).filter((c) => has.has(c));
  if (n.rest) { const known = new Set(); const walk = (x) => { (x.courses || []).forEach((c) => known.add(c)); (x.kids || []).forEach(walk); }; CATS.forEach(walk); cs = cs.concat([...has].filter((c) => !known.has(c))); }
  return cs;
}
const allCourses = (n) => nodeCourses(n).concat(...(n.kids || []).map(allCourses));
function findNode(path) {
  let list = CATS, node = null; const trail = [];
  for (const id of path.split('.')) { node = (list || []).find((x) => x.id === id); if (!node) return null; trail.push(node); list = node.kids; }
  return { node, trail };
}
function gcard(go, color, icon, title, sub, cta, cls = '') {
  return `<a class="gcard tone-${color} ${cls}" href="#${go}"><span class="bgic">${ic(icon, 130, 1.6)}</span><span class="icn">${ic(icon, 26)}</span>
    <span class="t">${title}</span><span class="s">${sub}</span><span class="cta">${cta}${ic('arrow', 20)}</span></a>`;
}
function cstats(c) {
  const ids = quizSheets(c).flatMap((s) => s.ids);
  const seen = ids.filter((id) => S.qstat[id]).length;
  const a = accFor(ids);
  return { n: ids.length, seen, p: pct(seen, ids.length), acc: a.t ? pct(a.c, a.t) : null, wrong: ids.filter((id) => S.wrong[id]).length };
}
function ccard(c) {
  const i = cinfo(c), st = cstats(c), sh = SHEETS.filter((s) => s.course === c), open = sh.some((s) => s.allowed);
  const units = sh.filter((s) => !isPlan(s)).length;
  return `<a class="ccard tone-${i.color}" href="#course/${esc(c)}"><span class="bgic">${ic(i.icon, 120, 1.6)}</span>
    <span class="code">${esc(i.code)}</span><span class="nm">${esc(i.name)}</span>
    <span class="mt"><span>${units} ชุด${st.n ? ' · ' + st.n + ' ข้อ' : ''}${open ? '' : ' · ยังไม่ได้รับสิทธิ์'}</span><span>${st.n ? st.p + '%' : ''}</span></span>
    <span class="wbar"><i style="width:${st.p}%"></i></span></a>`;
}
function backbar(title, back, crumb) {
  return `<div class="backbar"><a class="bk" href="#${back}" aria-label="ย้อนกลับ">${ic('back')}</a><div style="min-width:0">${crumb ? `<div class="cr">${crumb}</div>` : ''}<h1>${title}</h1></div></div>`;
}

/* ---------- home ---------- */
function home() {
  const nWrong = Object.keys(S.wrong).length;
  const sess = S.session && !S.session.done ? S.session : null;
  const allowed = SHEETS.filter((x) => x.allowed);
  if (!allowed.length && !isAdmin()) return pendingView();
  const all = DATA.questions.map((q) => q.id);
  const seen = all.filter((id) => S.qstat[id]).length, a = accFor(all);
  const name = (PROFILE.full_name || '').trim().split(/\s+/)[0];
  const cats = CATS.filter((n) => allCourses(n).length);
  const big = cats.slice(0, 2), restC = cats.slice(2);
  const nC = courses(allowed).length;
  const ed = S.settings.examDate, dl = ed ? daysLeft(ed + 'T00:00:00') : null;
  $('#app').innerHTML = `
    <section class="hero3">
      <div class="hrow"><span class="tag2"><b>ซ้อมก่อน</b><span>ได้เปรียบกว่า</span></span>
        <span class="hmeta">สวัสดี${name ? ' คุณ' + esc(name) : ''}${ed ? ' · ' + esc(S.settings.examName || 'วันสอบ') + ' ' + fmtDay(ed + 'T00:00:00') + (dl > 0 ? ' · <b>อีก ' + dl + ' วัน</b>' : '') : ''}</span></div>
      <h1 class="hxl">ซ้อมให้เหมือนสนามจริง <mark>ก่อนถึงวันสอบ</mark></h1>
      <p class="lead">ข้อสอบ <b>${all.length}</b> ข้อ · <b>${nC}</b> วิชาที่เปิดได้ · เฉลยละเอียดทุกข้อ <a href="#history" class="ul">ดูประวัติคะแนน ›</a></p>
    </section>
    <div class="split">
      <section class="pcard">
        <div class="pc-h"><b>ความคืบหน้าของคุณ</b><span class="small muted">เก็บในเครื่องนี้</span></div>
        <div class="kpis">
          <div><small>ทำแล้ว</small><b>${pct(seen, all.length)}<i>%</i></b><span>${seen}/${all.length} ข้อ</span></div>
          <div><small>ตอบถูกเฉลี่ย</small><b>${a.t ? pct(a.c, a.t) : '–'}<i>${a.t ? '%' : ''}</i></b><span>${a.t} ครั้งที่ตอบ</span></div>
          <div><small>รอทวน</small><b>${nWrong}<i> ข้อ</i></b><span>ข้อที่เคยผิด</span></div>
        </div>
        <div class="row" style="margin-top:14px">
          ${sess ? `<a class="btn pri lg grow" href="#quiz">ทำต่อ · ${Object.keys(sess.answers).length}/${sess.ids.length} ข้อ</a>` : `<a class="btn pri lg grow" href="#exam">${ic('clock', 20)}สอบจับเวลา</a>`}
          <a class="btn lg grow" href="#wrong">${ic('redo', 20)}ทวนข้อผิด</a>
        </div>
        ${sess ? `<button class="linkbtn" id="discard">ทิ้งชุดที่ทำค้าง: ${esc(sess.title)}</button>` : ''}
      </section>
      ${countdownCard()}
    </div>
    <div id="fjobs"></div>
    ${isAdmin() && !SHEETS.length ? `<div class="card"><b>ยังไม่มีเนื้อหาในระบบ</b><p class="small muted">ไปที่ จัดการสมาชิก › เนื้อหาและ PDF เพื่อนำเข้าไฟล์ content-pack.json</p><button class="btn pri" data-go="admin/content">นำเข้าเนื้อหา</button></div>` : ''}
    <h2 class="sec-h">เลือกหมวด</h2>
    ${big.length ? `<div class="cards2">${big.map((n) => gcard('cat/' + n.id, n.color, n.icon, esc(n.name), esc(catSub(n)), n.cta)).join('')}</div>` : ''}
    ${restC.map((n) => gcard('cat/' + n.id, n.color, n.icon, esc(n.name), esc(catSub(n)), n.cta, 'short')).join('')}
    ${isAdmin() ? `<div style="margin-top:12px">${gcard('admin', 'navy', 'shield', 'จัดการสมาชิก', 'อนุมัติ เลือกชีท ตั้งจำนวนวัน · นำเข้าเนื้อหา', 'เปิด', 'short')}</div>` : ''}
    ${faqBlock()}
    ${quoteBand()}`;
  bindFaq();
  const d = $('#discard');
  if (d) d.onclick = () => { if (confirm('ทิ้งชุดที่ทำค้างไว้?')) { S.session = null; save(); home(); } };
  const cd = $('#cdset');
  if (cd) cd.onclick = examDateModal;
  followCard();
}
/* exam-day countdown: date kept per user in local progress */
function countdownCard() {
  const ed = S.settings.examDate, nm = S.settings.examName || 'วันสอบของฉัน';
  const d = ed ? daysLeft(ed + 'T00:00:00') : null;
  const tip = d > 30 ? 'อ่านวันละนิด ทำวันละชุด สม่ำเสมอชนะ' : d > 7 ? 'ช่วงโค้งสุดท้าย เน้นทวนข้อที่เคยผิด' : 'สัปดาห์สุดท้าย สอบจับเวลาให้ชินมือ';
  return `<section class="dcard"><div class="eyb">นับถอยหลังวันสอบ</div>
    ${ed ? `<div class="dc-t">${esc(nm)}</div><div class="dc-d">${fmtDay(ed + 'T00:00:00')}</div>
      <button class="goldbar" id="cdset"><span><b>${d > 0 ? 'อีก ' + d + ' วัน' : d === 0 ? 'วันนี้วันสอบ!' : 'ผ่านวันสอบแล้ว'}</b><small>${d > 0 ? tip : 'แตะเพื่อตั้งวันสอบครั้งถัดไป'}</small></span>${ic('pen', 18)}</button>`
    : `<div class="dc-t">ตั้งวันสอบของคุณ</div><div class="dc-d">เห็นนับถอยหลังทุกครั้งที่เข้ามา วางแผนอ่านได้ทัน</div>
      <button class="goldbar" id="cdset"><span><b>ตั้งวันสอบ →</b><small>ใส่ชื่อการสอบและวันที่</small></span>${ic('cal', 20)}</button>`}
    <a class="dc-l" href="#contact">มีคำถามเรื่องการสอบ? ติดต่อแอดมิน</a></section>`;
}
function examDateModal() {
  openModal(`<h2 style="margin-top:0">ตั้งวันสอบ</h2>
    <label class="fld">ชื่อการสอบ<input id="edn" value="${esc(S.settings.examName || '')}" placeholder="เช่น สอบภาค ข. กรมสรรพสามิต"></label>
    <label class="fld">วันที่สอบ<input id="edd" type="date" value="${esc(S.settings.examDate || '')}"></label>
    <div class="row" style="margin-top:12px">${S.settings.examDate ? '<button class="btn ghost" id="edx" style="color:var(--bad)">ลบ</button>' : ''}<span style="flex:1"></span><button class="btn ghost" id="edc">ยกเลิก</button><button class="btn pri" id="eds">บันทึก</button></div>`);
  $('#edc').onclick = closeModal;
  if ($('#edx')) $('#edx').onclick = () => { delete S.settings.examDate; delete S.settings.examName; save(); closeModal(); home(); };
  $('#eds').onclick = () => {
    const v = $('#edd').value; if (!v) return alert('เลือกวันที่สอบก่อน');
    S.settings.examDate = v; S.settings.examName = $('#edn').value.trim(); save(); closeModal(); home();
  };
}
/* ---------- shared page blocks ---------- */
const FAQ = [
  ['สมัครแล้วใช้งานได้เมื่อไร', 'สมัครสมาชิกด้วยอีเมล แล้วแจ้งชื่อและอีเมลที่สมัครกับแอดมินทาง LINE เมื่อแอดมินอนุมัติ วิชาที่ได้รับสิทธิ์จะเปิดให้ทันที'],
  ['ลองก่อนได้ไหม', `ได้ กด "ลองฟรี" ที่หน้าแรกเพื่อทำข้อสอบตัวอย่าง ${TRIAL_N} ข้อ จับเวลา ${TRIAL_MIN} นาที ไม่ต้องสมัคร ดูคะแนนและเฉลยได้ทันที`],
  ['เป็นข้อสอบจริงหรือข้อสอบเก่าไหม', 'เป็นข้อสอบแนวที่แต่งขึ้นจากหลักสูตรและตัวบทกฎหมาย เพื่อใช้ฝึก ไม่ใช่ข้อสอบจริง ทุกข้อมีเฉลย เหตุผล และที่มาอ้างอิง'],
  ['มีอะไรให้ใช้บ้าง', 'ชีทสรุปอ่านบนมือถือและดาวน์โหลด PDF, แฟลชการ์ด, ฝึกทีละข้อเฉลยทันที, สอบจับเวลาเสมือนจริง, ทวนข้อที่เคยผิด และประวัติคะแนน'],
  ['ใช้มือถือกับคอมสลับกันได้ไหม', 'เข้าบัญชีเดียวกันได้ทุกเครื่อง ส่วนคะแนนและประวัติเก็บแยกในแต่ละเครื่อง ย้ายได้ด้วยปุ่มสำรองและนำเข้าข้อมูลในหน้าประวัติ'],
  ['ติดตั้งเป็นแอปได้ไหม', 'ได้ เปิดเว็บใน Safari หรือ Chrome แล้วเลือก "เพิ่มไปยังหน้าจอโฮม" จะได้ไอคอนเหมือนแอป'],
  ['สิทธิ์หมดอายุ หรืออยากเปิดวิชาเพิ่ม ทำอย่างไร', `ติดต่อแอดมินทาง LINE ID ${CONTACT.line} แจ้งชื่อ อีเมลที่สมัคร และวิชาที่ต้องการ`],
  ['ลืมรหัสผ่าน ทำอย่างไร', `กด "ลืมรหัสผ่าน?" ที่หน้าเข้าสู่ระบบเพื่อรับลิงก์ทางอีเมล ถ้าไม่ได้รับอีเมล แจ้งชื่อและเบอร์โทรที่สมัครกับแอดมินทาง LINE ID ${CONTACT.line} เพื่อขอลิงก์ตั้งรหัสใหม่`],
  ['เจอข้อสอบหรือเฉลยที่น่าจะผิด แจ้งได้ที่ไหน', 'แจ้งแอดมินทาง LINE พร้อมบอกชื่อชีทและเลขข้อ จะตรวจกับตัวบทและแก้ให้'],
];
function faqBlock(n) {
  const list = n ? FAQ.slice(0, n) : FAQ;
  return `<section class="faq"><h2 class="sec-c"><i></i>คำถามที่พบบ่อย</h2><div class="faq-l">${list.map(([q, a]) =>
    `<details><summary>${esc(q)}${ic('chev', 20)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>`;
}
function bindFaq() {}
function quoteBand() {
  return `<section class="band"><div class="bq">“</div><p class="bt">ไม่ต้องอ่านทั้งหมดในวันเดียว<br><span>ขอแค่ซ้อมทุกวันจนถึงวันสอบ</span></p>
    <p class="bs">ชีทสรุปและข้อสอบแนวช่วยได้เท่าที่คุณลงมือทำ ตั้งวันสอบ แบ่งอ่านทีละชีท แล้วฝึกข้อสอบให้ครบทุกชุด</p>
    <a class="btn acc" href="${ME ? '#exam' : '#trial'}">${ME ? 'เริ่มสอบจับเวลา' : 'ลองทำข้อสอบฟรี'} ${ic('arrow', 18)}</a></section>`;
}
function lineBtn(label) {
  return `<a class="btn line" href="${LINE_URL}" target="_blank" rel="noopener">${ic('chat', 20)}${label || 'แอดไลน์แอดมิน'}</a>`;
}
function contactView() {
  const who = ME ? `ชื่อ: ${(PROFILE && PROFILE.full_name) || '-'}\nอีเมลที่สมัคร: ${ME.email}\nเรื่อง: ` : 'สวัสดีครับ/ค่ะ สนใจสมัครห้องฝึกหมีน้อย\nชื่อ: \nอีเมล: \nวิชาที่สนใจ: ';
  $('#app').innerHTML = `
    <section class="hero3 sm"><span class="tag2"><b>ติดต่อ</b><span>แอดมิน</span></span>
      <h1 class="hxl">มีคำถาม? <mark>ทักแอดมินได้เลย</mark></h1>
      <p class="lead">สมัครสมาชิก ขอเปิดวิชา ต่ออายุสิทธิ์ หรือแจ้งข้อสอบที่น่าจะผิด</p></section>
    <div class="split">
      <section class="pcard">
        <div class="lineid"><span class="lg-ic">${ic('chat', 30)}</span><div><small>LINE ID</small><b>${esc(CONTACT.line)}</b></div></div>
        <div class="row" style="margin-top:14px">${lineBtn('เปิด LINE / เพิ่มเพื่อน')}<button class="btn" id="cpid">${ic('copy', 18)}คัดลอก ID</button></div>
        <p class="small muted" style="margin:12px 0 0">ถ้าปุ่มเปิด LINE ไม่ทำงาน ให้คัดลอก ID แล้วค้นหาในแอป LINE เมนูเพิ่มเพื่อน › ค้นหา › ID</p>
      </section>
      <section class="pcard">
        <b>ข้อความตัวอย่าง (คัดลอกไปส่งได้เลย)</b>
        <pre class="tmpl" id="tmpl">${esc(who)}</pre>
        <button class="btn block" id="cpmsg">${ic('copy', 18)}คัดลอกข้อความ</button>
      </section>
    </div>
    <h2 class="sec-h">ติดต่อเรื่องอะไรได้บ้าง</h2>
    <div class="cards4">
      ${[['user', 'สมัคร / ขออนุมัติ', 'สมัครในเว็บแล้วแจ้งชื่อและอีเมล'], ['book', 'ขอเปิดวิชาเพิ่ม', 'บอกรหัสหรือชื่อวิชาที่ต้องการ'], ['clock', 'ต่ออายุสิทธิ์', 'สิทธิ์ใกล้หมดหรือหมดแล้ว'], ['doc', 'แจ้งข้อสอบผิด', 'บอกชื่อชีทและเลขข้อ']]
        .map(([k, t, d]) => `<div class="mini">${ic(k, 22)}<b>${t}</b><span>${d}</span></div>`).join('')}
    </div>
    ${faqBlock()}`;
  const cp = (t, b) => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { const o = b.innerHTML; b.textContent = 'คัดลอกแล้ว ✓'; setTimeout(() => (b.innerHTML = o), 1500); }).catch(() => prompt('คัดลอกข้อความนี้', t));
  $('#cpid').onclick = (e) => cp(CONTACT.line, e.currentTarget);
  $('#cpmsg').onclick = (e) => cp($('#tmpl').textContent, e.currentTarget);
}
/* ---------- free trial (no account) ---------- */
async function loadTrial() {
  const r = await fetch('trial.json', { cache: 'no-cache' });
  const t = await r.json();
  TRIAL = t; STORE = 'exb.trial'; S = load(); Q = {};
  DATA = { questions: t.questions, note: t.note || '' };
  t.questions.forEach((q) => { q.sheet = String(q.sheet); Q[q.id] = q; });
  SHEETS = t.sheets.map((x) => ({ sheet: String(x.sheet), title: x.title, course: 'exam-b', allowed: true, ids: t.questions.filter((q) => q.sheet === String(x.sheet)).map((q) => q.id), topics: new Map() }));
}
function trialView() {
  const sess = S.session && !S.session.done ? S.session : null;
  $('#app').innerHTML = `
    <section class="hero3 sm"><span class="tag2"><b>ลองฟรี</b><span>ไม่ต้องสมัคร</span></span>
      <h1 class="hxl">ลองสอบ ${TRIAL_N} ข้อ <mark>จับเวลา ${TRIAL_MIN} นาที</mark></h1>
      <p class="lead">ข้อสอบแนวภาค ข. นักทรัพยากรบุคคล กรมสรรพสามิต สุ่มจากทุกชีท ส่งแล้วเห็นคะแนนแยกชีทพร้อมเฉลยทุกข้อ</p></section>
    <div class="split">
      <section class="pcard">
        <div class="kpis">
          <div><small>จำนวน</small><b>${TRIAL_N}<i> ข้อ</i></b><span>สุ่มจาก ${TRIAL.sheets.length} ชีท</span></div>
          <div><small>เวลา</small><b>${TRIAL_MIN}<i> นาที</i></b><span>หมดเวลาส่งอัตโนมัติ</span></div>
          <div><small>เกณฑ์</small><b>60<i>%</i></b><span>ผ่าน = ${Math.ceil(TRIAL_N * PASS)} ข้อ</span></div>
        </div>
        <button class="btn pri lg block" id="go" style="margin-top:14px">${sess ? 'ทำต่อจากที่ค้างไว้' : 'เริ่มลองสอบ'} ${ic('arrow', 18)}</button>
        <p class="small muted" style="text-align:center;margin:10px 0 0">ไม่ต้องจ่ายเงิน ไม่ต้องสมัคร · คะแนนเก็บในเครื่องนี้</p>
      </section>
      <section class="dcard"><div class="eyb">ชอบแล้วไปต่อ</div><div class="dc-t">สมัครสมาชิกเพื่อเปิดทุกชุด</div>
        <div class="dc-d">ชีทสรุปทุกบท ข้อสอบทุกชุด สอบจับเวลาเต็มรูปแบบ และทวนข้อผิด</div>
        <a class="goldbar" href="#register"><span><b>สมัครสมาชิก →</b><small>แล้วแจ้งแอดมินทาง LINE เพื่ออนุมัติ</small></span>${ic('user', 20)}</a>
        <a class="dc-l" href="#contact">ติดต่อแอดมิน (LINE ${esc(CONTACT.line)})</a></section>
    </div>
    ${faqBlock(4)}`;
  $('#go').onclick = () => {
    if (sess) return go('quiz');
    const by = {}; TRIAL.questions.forEach((q) => (by[q.sheet] = by[q.sheet] || []).push(q.id));
    const ids = shuffle(Object.values(by).flatMap((l) => shuffle(l)).slice(0, TRIAL_N));
    S.settings.shuffle = true;
    startSession('trial', `ลองฟรี ${ids.length} ข้อ`, ids, { instant: false, minutes: TRIAL_MIN });
  };
}
/* one sample question on the landing page */
function sampleCard() {
  return `<section class="pcard sample" id="sample"><b class="hd">ลองทำข้อนี้ดู</b><div class="small muted">ตัวอย่างจากข้อสอบแนวภาค ข. · ไม่นับคะแนน</div><div id="sq"><p class="loading" style="padding:16px 0">กำลังโหลด…</p></div>
    <a class="btn pri lg block" href="#trial">ลองฟรี ${TRIAL_N} ข้อ <small style="font-weight:500;opacity:.8">· ${TRIAL_MIN} นาที</small></a>
    <p class="small muted" style="text-align:center;margin:8px 0 0">ไม่ต้องสมัคร ไม่ต้องจ่ายเงิน · ทำแล้วรู้คะแนนทันที</p></section>`;
}
async function bindSample() {
  const box = $('#sq'); if (!box) return;
  try { if (!TRIAL) await loadTrial(); } catch (e) { box.innerHTML = ''; return; }
  if (!$('#sq')) return;
  const q = TRIAL.questions[Math.floor(Math.random() * TRIAL.questions.length)];
  const ks = KEYS.filter((k) => k in q.choices);
  const draw = (picked) => {
    $('#sq').innerHTML = `<div class="qtext" style="font-size:16.5px;margin:10px 0">${fmt(q.question)}</div>
      <div class="choices two">${ks.map((k, j) => `<button class="choice ${picked ? (k === q.answer ? 'right' : k === picked ? 'wrong' : '') : ''}" data-k="${k}" ${picked ? 'disabled' : ''}><span class="k">${KEYS[j]}.</span><span>${fmt(q.choices[k])}</span></button>`).join('')}</div>
      ${picked ? explainHtml(q, ks, picked) : ''}`;
    if (!picked) document.querySelectorAll('#sq .choice').forEach((b) => (b.onclick = () => draw(b.dataset.k)));
  };
  draw(null);
}
function catSub(n) {
  if (n.id === 'stou') { const k = (n.kids || []).filter((x) => allCourses(x).length); return k.map((x) => x.name).join(' · ') + ' · ' + allCourses(n).length + ' วิชา'; }
  if (n.courses && !n.kids) return nodeCourses(n).map((c) => cinfo(c).name).join(' · ');
  return n.sub || '';
}
function catView(path) {
  const f = path && findNode(path);
  if (!f) return go('home');
  const { node, trail } = f;
  const up = trail.length > 1 ? 'cat/' + path.split('.').slice(0, -1).join('.') : 'home';
  const crumb = trail.slice(0, -1).map((x) => esc(x.crumb || x.name)).join(' › ');
  const kids = (node.kids || []).filter((k) => allCourses(k).length);
  const cs = nodeCourses(node);
  const gov = trail[0].id === 'gov';
  $('#app').innerHTML = backbar(esc(trail.length === 1 && node.crumb ? node.crumb : node.name), up, crumb) +
    (gov ? `<div class="steps">${['กระทรวง', 'กรม', 'ตำแหน่ง'].map((s, i) => `<span${trail[i + 1] ? '' : ' style="background:var(--card)"'}><i>${i + 1}</i>${esc(trail[i + 1] ? trail[i + 1].name : s)}</span>`).join('')}</div>` : '') +
    (kids.length ? `<h2 class="sec-h">${esc(node.step || 'เลือก')}</h2>${kids.map((k) => gcard('cat/' + path + '.' + k.id, k.color, k.icon, esc(k.name), allCourses(k).length + (gov && !k.kids ? ' ตำแหน่ง' : ' วิชา'), 'เข้า', 'short')).join('')}` : '') +
    (cs.length ? `<h2 class="sec-h">${gov ? 'ตำแหน่งที่เปิดฝึก' : 'วิชา'}</h2>${cs.map(ccard).join('')}` : '') +
    (isAdmin() && path === 'stou.law' ? `<h2 class="sec-h">ห้องเรียนอาจารย์</h2>${gcard('t41216', 'navy', 'cap', '⚖️ ห้องเรียนอาจารย์ 41216 กฎหมายอาญา', 'แผนที่วิชา · เช็กลิสต์มาตรา · บัตรท่องจำ · โจทย์ 20 คะแนน · ตัวบท', 'เข้าห้องเรียน', 'short')}` : '') +
    (isAdmin() && folderOf(trail[0].id) ? `<h2 class="sec-h">ไฟล์วิชาเรียน</h2>${gcard(fhash(trail[0].id), 'blue', 'book', '📁 ไฟล์วิชาเรียน ' + esc(folderOf(trail[0].id).name), esc((folderOf(trail[0].id).kids || []).map((k) => k.name).join(' · ')), 'เปิดโฟลเดอร์', 'short')}` : '');
}
function courseView(c) {
  const sh = SHEETS.filter((s) => s.course === c);
  if (!c || !sh.length) return go('home');
  const i = cinfo(c), st = cstats(c);
  let trail = null;
  const walk = (list, p) => { for (const n of list) { const pp = p.concat(n); if (nodeCourses(n).includes(c)) trail = pp; if (n.kids) walk(n.kids, pp); } };
  walk(CATS, []);
  const up = trail ? 'cat/' + trail.map((n) => n.id).join('.') : 'home';
  const crumb = trail ? trail.map((n) => esc(n.crumb || n.name)).join(' › ') : '';
  const canRead = sh.some((s) => s.allowed && (s.nsec || isPlan(s))), canQuiz = quizSheets(c).length > 0;
  const title = i.code && i.code !== 'ภาค ข.' ? esc(i.code + ' ' + i.name) : esc(i.name);
  $('#app').innerHTML = backbar(title, up, crumb) + `
    <section class="cream" style="margin-top:12px">
      <div class="tiles t3">
        <div class="tile"><b>${st.p}<small>%</small></b><span>ทำแล้ว</span></div>
        <div class="tile"><b>${st.acc === null ? '–' : st.acc}<small>${st.acc === null ? '' : '%'}</small></b><span>ตอบถูก</span></div>
        <button class="tile gold" id="cw"><b>${st.wrong}</b><span>รอทวน</span></button>
      </div></section>
    ${sh.every((s) => !s.allowed) ? `<div class="card" style="margin-top:12px"><b>ยังไม่ได้รับสิทธิ์วิชานี้</b><div class="small muted">ติดต่อแอดมินเพื่อขอเปิด</div><div class="row" style="margin-top:10px">${lineBtn('ขอเปิดวิชานี้ทาง LINE')}</div></div>` : `
    <div class="cards2" style="margin-top:14px">
      ${canRead ? gcard('readc/' + c, 'teal', 'book', 'อ่าน', 'ชีทสรุป · PDF · แฟลชการ์ด', 'เปิดชีท') : ''}
      ${canQuiz ? gcard('topics/' + c, 'purple', 'pen', 'ฝึก', 'เลือกชุด เฉลยทันทีทีละข้อ', 'เลือกชุด') : ''}
    </div>
    ${canQuiz ? `<div style="margin-top:12px">${gcard('exam/' + c, 'navy', 'clock', 'สอบจับเวลา', 'สุ่มทุกชุด · จับเวลา · ดูคะแนนตอนส่ง', 'เริ่มสอบ', 'short')}</div>` : ''}`}
    ${c === 'stou-41215' && sh.some((s) => s.sheet === ESSAY && s.allowed) ? `<div style="margin-top:12px">${gcard('essay', 'blue', 'pen', 'ข้อสอบอัตนัยจำลอง', 'เขียนตอบ · ส่งงาน · เทียบธงคำตอบ · สอบจับเวลา', 'เริ่มเขียน', 'short')}</div>` : ''}
    ${c === 'stou-41216' && isAdmin() ? `<div style="margin-top:12px">${gcard('t41216', 'navy', 'cap', 'ห้องเรียนอาจารย์ 41216', 'แผนที่วิชา · เช็กลิสต์มาตรา · บัตรท่องจำ · โจทย์ 20 คะแนน · ตัวบท', 'เข้าห้องเรียน', 'short')}</div>` : ''}
    ${foldersOf(c).length && isAdmin() ? `<h2 class="sec-h">ไฟล์วิชาเรียน</h2><div id="cfiles"><p class="small muted">กำลังโหลด…</p></div>` : ''}
    <h2 class="sec-h">ชุดในวิชานี้</h2>
    ${sh.map((s, k) => urow(s, k)).join('')}`;
  if ($('#cfiles')) courseFiles(c);
  $('#cw').onclick = () => {
    const ids = shuffle(quizSheets(c).flatMap((s) => s.ids).filter((id) => S.wrong[id]));
    if (!ids.length) return alert('ยังไม่มีข้อที่ผิดในวิชานี้');
    startSession('wrong', 'ทวนข้อที่ผิด · ' + (i.code || courseName(c)), ids, { instant: true });
  };
  document.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => {
    const s = sheetOf(b.dataset.u);
    if (s.sheet === ESSAY) go('essay'); else if (s.nsec || isPlan(s)) go('read/' + s.sheet); else topicModal(String(s.sheet));
  }));
}
/* ห้องเรียนอาจารย์ 41216: โหลด t41216/content.js + view.js ครั้งแรกที่เปิด แล้วให้ view.js วาดหน้า */
let t41Loading = null;
function t41216View(tab) {
  const run = () => Promise.resolve(window.T41View(tab)).catch(() => { $('#app').innerHTML = '<div class="card empty">โหลดตัวบทไม่สำเร็จ ลองใหม่อีกครั้ง<br><button class="btn" onclick="location.reload()">ลองใหม่</button></div>'; });
  if (window.T41View) return run();
  $('#app').innerHTML = '<p class="loading">กำลังเปิดห้องเรียน…</p>';
  const add = (src) => new Promise((ok, bad) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = bad; document.body.appendChild(el); });
  t41Loading = t41Loading || add('t41216/content.js?v=1').then(() => add('t41216/view.js?v=1'));
  t41Loading.then(() => { if (location.hash.slice(1).split('/')[0] === 't41216') run(); })
    .catch(() => { t41Loading = null; $('#app').innerHTML = '<div class="card empty">เปิดห้องเรียนไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่<br><button class="btn" onclick="location.reload()">ลองใหม่</button></div>'; });
}
/* ข้อสอบอัตนัยจำลอง + ส่งงาน วิชา 41215 (#essay): โหลด essay/view.js ครั้งแรกที่เปิด โจทย์และธงอยู่ใน content (RLS) */
const ESSAY = '41215-essay';
let essayLoading = null;
function essayView(a, b) {
  const s = sheetOf(ESSAY);
  if (!s || !s.allowed) return go('home');
  const run = () => window.EssayView(a, b);
  const err = () => { essayLoading = null; $('#app').innerHTML = '<div class="card empty">เปิดข้อสอบอัตนัยไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่<br><button class="btn" onclick="location.reload()">ลองใหม่</button></div>'; };
  if (!$('#app .backbar')) $('#app').innerHTML = '<p class="loading">กำลังโหลดโจทย์…</p>';
  if (window.EssayView) return run().catch(err);
  const at = location.hash;
  essayLoading = essayLoading || new Promise((ok, bad) => { const el = document.createElement('script'); el.src = 'essay/view.js?v=1'; el.onload = ok; el.onerror = bad; document.body.appendChild(el); });
  essayLoading.then(() => { if (location.hash === at) return run(); }).catch(err);
}
/* หน้าไฟล์วิชาเรียน: #files แสดงโฟลเดอร์บนสุด, #files/<path แบบใช้ ~ แทน /> แสดงในโฟลเดอร์ */
const fhash = (p) => 'files/' + p.replace(/\//g, '~');
async function filesView(arg) {
  const p = arg ? arg.replace(/~/g, '/') : '', f = p ? folderOf(p) : null;
  if (p && !f) return go('files');
  const kids = f ? f.kids || [] : FILE_FOLDERS;
  const trail = []; for (let x = f && f.up; x; x = x.up) trail.unshift(x);
  const top = trail[0] || f, home = top && CATS.some((n) => n.id === top.path) ? 'cat/' + top.path : 'files';
  const crumb = [`<a href="#${home}">${esc(home === 'files' ? 'ไฟล์วิชาเรียน' : top.name)}</a>`].concat(trail.map((x) => `<a href="#${fhash(x.path)}">${esc(x === top && home !== 'files' ? 'ไฟล์วิชาเรียน' : x.name)}</a>`)).join(' › ');
  const leaf = f && f.course;
  $('#app').innerHTML = (f ? backbar('📂 ' + esc(f.up ? f.name : 'ไฟล์วิชาเรียน ' + f.name), f.up ? fhash(f.up.path) : home, f.up ? crumb : '') : `<h1>ไฟล์วิชาเรียน</h1><p class="muted small">ไฟล์เรียนแยกตามโฟลเดอร์ แตะโฟลเดอร์เพื่อเปิด</p>`) +
    (kids.length ? `<h2 class="sec-h">โฟลเดอร์</h2>` + kids.map((k) => gcard(fhash(k.path), 'blue', 'book', '📁 ' + esc(k.name), esc((k.sub && k.sub !== k.name && k.sub) || ((k.kids || []).length ? (k.kids || []).length + ' โฟลเดอร์' : 'ไฟล์วิชาเรียน')), 'เปิด', 'short')).join('') : '') +
    (leaf ? `${isAdmin() ? `<div class="card" style="margin-top:12px"><b>อัปโหลดไฟล์เข้าโฟลเดอร์นี้</b>
      <p class="small muted">เลือกได้หลายไฟล์พร้อมกัน ชื่อภาษาไทยได้ (PDF, รูป, Word ฯลฯ ไม่เกิน 50 MB ต่อไฟล์) บน iPhone / iPad กดเลือกไฟล์ › เลือกไฟล์ › เลือก Google Drive ทางซ้ายได้เลย</p>
      <input type="file" id="ffiles" multiple><p id="ffmsg" class="small"></p></div>` : ''}
      <h2 class="sec-h">ไฟล์ในโฟลเดอร์</h2><div id="fflist"><p class="small muted">กำลังโหลด…</p></div>` : '');
  if (!leaf) return;
  const show = async () => {
    const el = $('#fflist'); if (!el) return;
    const r = await listFolder(p);
    if (r.error) { el.innerHTML = `<p class="small fail">${esc(r.error.message)}</p>`; return; }
    el.innerHTML = r.files.length ? `<p class="small muted">${r.files.length} ไฟล์</p>` + r.files.map((x) => `<div class="topic" style="cursor:default"><button class="linkbtn" data-key="${esc(x.key)}" style="flex:1;text-align:left;padding:0"><b>${esc(x.name)}</b><div class="meta">${x.size ? fsize(x.size) : ''}</div></button>${isAdmin() ? `<button class="btn ghost" data-del="${esc(x.key)}" style="min-height:30px;padding:0 10px">ลบ</button>` : ''}</div>`).join('')
      : '<p class="small muted">ยังไม่มีไฟล์ในโฟลเดอร์นี้</p>';
    el.querySelectorAll('[data-key]').forEach((a) => (a.onclick = () => openStored(a.dataset.key)));
    el.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
      if (!confirm('ลบไฟล์ ' + fileLabel(b.dataset.del) + ' ?')) return;
      const { error } = await sb.storage.from('pdf').remove([b.dataset.del]);
      if (error) alert(error.message); show();
    }));
  };
  show();
  if ($('#ffiles')) $('#ffiles').onchange = async (e) => {
    const m = $('#ffmsg'), files = [...e.target.files]; if (!files.length) return;
    let ok = 0;
    for (const x of files) {
      if (x.size > FILE_MAX) { m.innerHTML += `<div class="fail">ข้าม ${esc(x.name)} (ใหญ่เกิน 50 MB)</div>`; continue; }
      m.innerHTML += `<div>กำลังอัปโหลด ${esc(x.name)}…</div>`;
      const { error } = await sb.storage.from('pdf').upload(fileKey(p, x.name), x, { contentType: x.type || 'application/octet-stream' });
      if (error) m.innerHTML += `<div class="fail">${esc(x.name)}: ${esc(error.message)}</div>`; else { ok++; m.innerHTML += `<div class="pass">✓ ${esc(x.name)}</div>`; }
    }
    m.innerHTML += `<div><b>เสร็จแล้ว ${ok}/${files.length} ไฟล์</b></div>`;
    e.target.value = ''; show();
  };
}
async function courseFiles(c) {
  const fs = foldersOf(c), rs = await Promise.all(fs.map((f) => listFolder(f.path))), el = $('#cfiles'); if (!el) return;
  const err = rs.find((r) => r.error);
  if (err) { el.innerHTML = `<p class="small fail">${esc(err.error.message)}</p>`; return; }
  const row = (x) => `<button class="topic" data-key="${esc(x.key)}"><span style="flex:1;text-align:left"><b>${esc(x.name)}</b><div class="meta">${x.size ? fsize(x.size) : ''}</div></span>${ic('doc', 20)}</button>`;
  el.innerHTML = rs.some((r) => r.files.length) ? fs.map((f, k) => !rs[k].files.length ? '' : (f.sub ? `<h3 class="grp">📂 ${esc(f.sub)}</h3>` : '') + rs[k].files.map(row).join('')).join('')
    : `<p class="small muted">ยังไม่มีไฟล์ในโฟลเดอร์นี้ · <a href="#${fhash(fs[0].path)}">อัปโหลดไฟล์</a></p>`;
  el.querySelectorAll('[data-key]').forEach((b) => (b.onclick = () => openStored(b.dataset.key)));
}
function urow(s, k) {
  const id = String(s.sheet), n = (id.match(/(\d+)$/) || [])[1];
  const tag = id === ESSAY ? 'เขียน' : isPlan(s) ? (/-book$/.test(id) ? 'เล่ม' : 'แผน') : /-sum$/.test(id) ? 'สรุป' : s.course === 'exam-b' ? id : n || k + 1;
  if (!s.allowed) return `<div class="urow locked"><span class="n">${esc(tag)}</span><span class="x"><b>${esc(s.title)}</b><small>${esc(accessText(s))}</small></span></div>`;
  const done = s.ids.filter((x) => S.qstat[x]).length, a = accFor(s.ids);
  const meta = s.ids.length ? `${s.ids.length} ข้อ · ${a.t ? 'ถูก ' + pct(a.c, a.t) + '%' : 'ยังไม่เคยทำ'}` : (id === ESSAY ? 'เขียนตอบ ส่งงาน และดูธงคำตอบ' : s.nsec ? s.nsec + ' หัวข้อ' : '');
  return `<button class="urow" data-u="${esc(id)}"><span class="n">${esc(tag)}</span><span class="x"><b>${esc(s.title)}</b><small>${meta}</small>${s.ids.length ? `<div class="bar"><i style="width:${pct(done, s.ids.length)}%"></i></div>` : ''}</span>${ic('chev', 20)}</button>`;
}
function renderNav(name) {
  const nav = $('#bnav'); if (nav) nav.hidden = true;
  const tn = $('#tnav'), ft = $('#sfoot'), fab = $('#fab');
  const focus = ['quiz', 'cards', 'newpass'].includes(name) || (name === 'read' && location.hash.split('/').length > 2) || (name === 'essay' && /^#essay\/(q|set)\//.test(location.hash)) || (name === 't41216' && /^#t41216\/cards\/[^/]+/.test(location.hash));
  if (ft) { ft.hidden = focus; if (!focus && !ft.innerHTML) ft.innerHTML = footHtml(); }
  if (fab) fab.hidden = focus || CH.open;
  if (focus && CH.open) chClose();
  document.body.classList.toggle('focus', focus);
  if (!tn) return;
  if (focus) { tn.innerHTML = ''; return; }
  const items = ME ? [['home', 'home', 'หน้าแรก'], ['jobs', 'bank', 'งานราชการ'], ['wrong', 'redo', 'ทวนข้อผิด'], ['history', 'chart', 'ประวัติ'], ['contact', 'chat', 'ติดต่อแอดมิน'], ['account', 'user', 'บัญชี']]
    : [['login', 'home', 'หน้าแรก'], ['trial', 'pen', 'ลองฟรี'], ['jobs', 'bank', 'งานราชการ'], ['register', 'user', 'สมัครสมาชิก'], ['contact', 'chat', 'ติดต่อแอดมิน']];
  const cur = ME ? ({ wrong: 'wrong', history: 'history', account: 'account', admin: 'account', contact: 'contact', jobs: 'jobs' }[name] || 'home')
    : ({ trial: 'trial', register: 'register', contact: 'contact', jobs: 'jobs', result: 'trial', review: 'trial' }[name] || 'login');
  tn.innerHTML = items.map(([h, k, l]) => `<a href="#${h}" class="${h === cur ? 'on' : ''}" ${h === cur ? 'aria-current="page"' : ''}>${ic(k, 18)}<span>${l}</span></a>`).join('');
}
function renderAnnounce() {
  const el = $('#announce'); if (!el) return;
  const h = location.hash.slice(1).split('/')[0];
  if (['quiz', 'cards'].includes(h) || !ANNOUNCE.text) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = ME ? `<a href="#${ANNOUNCE.go}"><b>${esc(ANNOUNCE.tag)}</b>${esc(ANNOUNCE.text)} ›</a>` : `<a href="#${ANNOUNCE.pub}"><b>ฟรี</b>${esc(ANNOUNCE.pubText)} ›</a>`;
}
function footHtml() {
  return `<div class="f-in">
    <div class="f-b"><div class="sb"><img class="logo sm" src="logo.jpg" alt=""><b>ห้องฝึก<em>หมีน้อย</em></b></div>
      <p>ชีทสรุปอ่านแทนต้นฉบับ ข้อสอบแนวพร้อมเฉลยทุกข้อ และสอบจับเวลาเสมือนจริง สำหรับสอบภาค ข.</p></div>
    <div><h4>เมนู</h4><a href="#home">หน้าแรก</a><a href="#trial">ลองฟรี ${TRIAL_N} ข้อ</a><a href="#jobs">งานราชการ</a><a href="#exam">สอบจับเวลา</a><a href="#wrong">ทวนข้อผิด</a><a href="#history">ประวัติคะแนน</a></div>
    <div><h4>ช่วยเหลือ</h4><a href="#contact">ติดต่อแอดมิน</a><a href="#register">สมัครสมาชิก</a><a href="#login">เข้าสู่ระบบ</a><a href="#account">สิทธิ์การใช้งาน</a></div>
    <div><h4>ติดต่อเรา</h4><div class="chips"><a class="chip" href="${LINE_URL}" target="_blank" rel="noopener">${ic('chat', 16)}LINE: ${esc(CONTACT.line)}</a></div>
      <p class="f-note">ข้อสอบแนวแต่งขึ้นเพื่อฝึก ไม่ใช่ข้อสอบจริง</p></div>
  </div><div class="f-c">© ${new Date().getFullYear() + 543} ห้องฝึกหมีน้อย</div>`;
}

/* ---------- งานราชการ ---------- */
const todayTH = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });   // YYYY-MM-DD
const dayDiff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
const fmtYmd = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('th-TH', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
const webUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
let jobTab = 'open', jobFilter = 'all', jobQ = '', jobOrgSel = '';
const JOB_PAGE = 10;         // จำนวนประกาศที่แสดงก่อนในแต่ละหมวด
const jobFold = new Map();   // หมวดที่ผู้ใช้กดเปิดหรือพับเอง
let FOLLOWS = null;          // Set ของ id ประกาศที่สมาชิกติดตาม, null = ยังไม่ล็อกอินหรือโหลดไม่ได้
const JOB_EXAM = { ocsc: 'ต้องผ่านภาค ก. ของ ก.พ.', either: 'ใช้ผล ก.พ. หรือภาค ก. ของหน่วยงานได้', own: 'ไม่ต้องใช้ผล ก.พ.' };
const JOB_KIND = { civil: 'ข้าราชการ', gov: 'พนักงานราชการ', temp: 'ลูกจ้าง', enterprise: 'พนักงานรัฐวิสาหกิจ', uniform: 'ทหาร ตำรวจ', other: 'อื่น ๆ' };
// หมวดในหน้ารวมแยกตามประเภทการจ้างอย่างเดียว ข้าราชการมีหัวข้อย่อยตามการใช้ผล ก.พ.
// ประกาศที่ kind เป็น other ดูชื่อประเภทใน kind_note
const JOB_CATS = [
  ['exam', 'สอบภาค ก. ของ ก.พ.', (j) => /^การสอบภาค ก/.test(j.kind_note || '')],
  ['civil', 'ข้าราชการ', (j) => j.kind === 'civil'],
  ['uniform', 'ทหาร ตำรวจ', (j) => j.kind === 'uniform'],
  ['enterprise', 'พนักงานรัฐวิสาหกิจ', (j) => j.kind === 'enterprise'],
  ['gov', 'พนักงานราชการ', (j) => j.kind === 'gov'],
  ['univ', 'พนักงานมหาวิทยาลัย', (j) => j.kind === 'other' && /มหาวิทยาลัย|^พนักงานสถาบัน/.test(j.kind_note || '')],
  ['moph', 'พนักงานกระทรวงสาธารณสุข', (j) => j.kind === 'other' && /^พนักงานกระทรวงสาธารณสุข/.test(j.kind_note || '')],
  ['temp', 'ลูกจ้างและจ้างเหมา', (j) => j.kind === 'temp'],
  ['other', 'หน่วยงานอื่นของรัฐ', () => true],
];
const JOB_EXAM_ORDER = Object.keys(JOB_EXAM);
const jobCat = (j) => JOB_CATS.find((c) => c[2](j))[0];
const JOB_GROUP = { 'วิศวกรรม': 'วุฒิวิศวกรรม', 'สายช่าง': 'สายช่าง ปวส.', 'ทุกสาขา': 'วิศวะสมัครได้ รับทุกสาขา' };
const lines = (x) => (x || '').split('\n').map((y) => y.trim()).filter(Boolean);
// บรรทัดแรกของ notes ที่ขึ้นต้นด้วย "สังกัด:" คือกระทรวงหรือกลุ่มของหน่วยงาน ไม่ใช่เงื่อนไขการสมัคร
const jobOrg = (j) => (/^สังกัด:\s*(.+)$/.exec(lines(j.notes)[0] || '') || [])[1] || '';
const jobMatch = (j) => {
  if (jobOrgSel && jobOrg(j) !== jobOrgSel) return false;
  const text = [j.agency, j.positions, j.details, j.notes, j.kind_note].join(' ').toLowerCase();
  return jobQ.toLowerCase().split(/\s+/).every((w) => text.includes(w));
};
// details เก็บบรรทัดละ 1 ตำแหน่ง: ตำแหน่ง | อัตรา | คุณสมบัติ | เงินเดือน | กลุ่ม
const jobPos = (j) => lines(j.details).map((l) => { const [name, n, qual, pay, group] = l.split('|').map((x) => x.trim()); return { name, n, qual, pay, group }; });
const jobHas = (j, ...g) => jobPos(j).some((p) => g.includes(p.group));
// ป.ตรี วิศวกรรมเครื่องกลสมัครได้: รับทางเครื่องกล รับวิศวกรรมศาสตร์ทุกทาง หรือรับทุกสาขา
const isMech = (p) => p.group === 'ทุกสาขา' || (p.group === 'วิศวกรรม' && /เครื่องกล|วิศวกรรมศาสตร์/.test(p.qual) && !/ป\.โท/.test(p.qual));
const JOB_FILTERS = [['all', 'ทั้งหมด', () => true], ['eng', 'สายวิศวกรรม', (j) => jobHas(j, ...Object.keys(JOB_GROUP))], ['mech', 'ป.ตรี วิศวะเครื่องกล', (j) => jobPos(j).some(isMech)], ['own', 'ไม่ต้องใช้ผล ก.พ.', (j) => j.exam_a === 'own']];
// ไฟล์บนเว็บหน่วยงานรัฐเรียกว่าประกาศตัวจริง ไฟล์ที่เว็บอื่นเก็บไว้เรียกว่าสำเนา
const isGovHost = (u) => { try { return /\.(go|mi|ac|or)\.th$/.test(new URL(u).hostname); } catch { return false; } };
function jobState(j, t) {
  if (!j.published) return { k: 'draft', text: 'ร่าง', cls: '' };
  if (t > j.closes) return { k: 'closed', text: 'ปิดรับสมัครแล้ว', cls: '' };
  if (t < j.opens) return { k: 'soon', text: 'เปิดรับ ' + fmtYmd(j.opens), cls: 'st-pending' };
  const n = dayDiff(j.closes, t);
  return { k: 'open', text: n === 0 ? 'ปิดรับวันนี้' : 'ปิดรับในอีก ' + n + ' วัน', cls: n <= 7 ? 'st-expired' : 'st-active' };
}
const followLabel = (on) => (on ? 'กำลังติดตาม' : 'ติดตาม');
async function loadFollows() {
  if (!ME) return null;
  const { data, error } = await sb.from('gov_job_follows').select('job_id');
  return error ? null : new Set(data.map((x) => x.job_id));
}
async function toggleFollow(id) {
  const on = !FOLLOWS.has(id), tb = sb.from('gov_job_follows');
  const { error } = await (on ? tb.insert({ job_id: id }) : tb.delete().eq('user_id', ME.id).eq('job_id', id));
  if (error && error.code !== '23505') return false;   // 23505 = ติดตามไว้แล้วจากอีกเครื่อง
  FOLLOWS[on ? 'add' : 'delete'](id);
  return true;
}
// การ์ดในหน้าแรก: ประกาศที่ติดตามและยังไม่ปิดรับ เรียงตามวันที่ต้องลงมือก่อน
async function followCard() {
  const { data, error } = await sb.from('gov_job_follows').select('gov_jobs(id,agency,opens,closes,published)');
  const box = $('#fjobs');
  if (error || !box) return;
  const t = todayTH(), due = (j) => (t < j.opens ? j.opens : j.closes);
  const js = data.map((x) => x.gov_jobs).filter((j) => j && ['open', 'soon'].includes(jobState(j, t).k)).sort((a, b) => due(a).localeCompare(due(b)));
  if (!js.length) return;
  box.innerHTML = `<section class="card"><div class="pc-h"><b>ประกาศสอบที่ติดตาม</b><a class="small" href="#jobs/follow">ดูทั้งหมด</a></div>
    <ul class="fjobs">${js.slice(0, 5).map((j) => { const st = jobState(j, t); return `<li><span>${esc(j.agency)}</span><span class="pill ${st.cls}">${esc(st.text)}</span></li>`; }).join('')}</ul></section>`;
}
function jobCard(j, t) {
  const st = jobState(j, t), src = webUrl(j.source_url), apply = webUrl(j.apply_url), ann = webUrl(j.announce_url), allPos = jobPos(j), mech = jobFilter === 'mech' && jobTab !== 'follow', pos = mech ? allPos.filter(isMech) : allPos, org = jobOrg(j), notes = lines(j.notes).slice(org ? 1 : 0);
  const prep = j.course && COURSES[j.course] && (ME ? SHEETS.some((s) => s.course === j.course) : MEMBER_COURSES.has(j.course));
  return `<article class="card job"><div class="job-h"><h3>${esc(j.agency)}</h3><span class="pill ${st.cls}">${esc(st.text)}</span></div>
    ${org && org !== j.agency ? `<p class="small job-org">สังกัด ${esc(org)}</p>` : ''}
    <p class="small muted">${j.total ? '<b>' + j.total.toLocaleString('th-TH') + ' อัตรา</b> · ' : ''}รับสมัคร ${fmtYmd(j.opens)} – ${fmtYmd(j.closes)}</p>
    <p class="job-tags">${JOB_KIND[j.kind] ? `<span class="pill job-kind">${JOB_KIND[j.kind]}</span>` : ''}${JOB_EXAM[j.exam_a] ? `<span class="pill">${JOB_EXAM[j.exam_a]}</span>` : ''}</p>
    ${j.kind_note ? `<p class="small">ประเภทการจ้าง: ${esc(j.kind_note)}</p>` : ''}
    ${pos.length ? `<details class="job-d"${mech || jobFilter === 'eng' ? ' open' : ''}><summary>${mech ? `ตำแหน่งที่รับวุฒินี้ (${pos.length} จาก ${allPos.length})` : `ตำแหน่งและคุณสมบัติ (${pos.length})`}</summary><dl>${pos.map((p) => `<dt>${esc(p.name)}${p.n ? ` <span class="muted">${esc(p.n)} อัตรา</span>` : ''}${JOB_GROUP[p.group] ? ` <span class="pill st-active">${JOB_GROUP[p.group]}</span>` : ''}</dt><dd>${esc(p.qual || '')}${p.pay ? `<span class="muted">เงินเดือน ${esc(p.pay)} บาท</span>` : ''}</dd>`).join('')}</dl></details>`
      : `<ul>${lines(j.positions).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`}
    ${notes.length ? `<details class="job-d"><summary>เงื่อนไขการสมัคร</summary><ul>${notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
    <div class="row">${apply ? `<a class="btn pri" href="${esc(apply)}" target="_blank" rel="noopener">เว็บรับสมัคร</a>` : ''}
      ${ann ? `<a class="btn" href="${esc(ann)}" target="_blank" rel="noopener">${isGovHost(ann) ? 'ประกาศตัวจริง' : 'สำเนาประกาศ'}</a>` : ''}
      ${prep ? `<a class="btn" href="#${ME ? 'course/' + esc(j.course) : 'register'}">${ME ? 'เตรียมสอบ' : 'สมัครเพื่อเตรียมสอบ'}</a>` : ''}
      ${FOLLOWS ? `<button class="btn" data-fo="${j.id}" aria-pressed="${FOLLOWS.has(j.id)}">${followLabel(FOLLOWS.has(j.id))}</button>` : ME ? '' : '<a class="btn" href="#login">เข้าสู่ระบบเพื่อติดตาม</a>'}
      ${isAdmin() ? `<button class="btn ghost" data-job="${j.id}">แก้ไข</button>` : ''}</div>
    <p class="ref">ตรวจข้อมูลเมื่อ ${fmtDay(j.checked_at)}${src ? ` · <a href="${esc(src)}" target="_blank" rel="noopener">ที่มา</a>` : ''}</p></article>`;
}
async function jobsView(tab) {
  if (tab === 'follow') jobTab = 'follow';
  const here = () => location.hash.slice(1).split('/')[0] === 'jobs';
  $('#app').innerHTML = '<h1>งานราชการที่เปิดรับสมัคร</h1><p class="loading">กำลังโหลดประกาศ…</p>';
  const [{ data, error }, follows] = await Promise.all([sb.from('gov_jobs').select('*').order('closes'), loadFollows()]);
  if (!here()) return;
  FOLLOWS = follows;
  const t = todayTH(), all = error ? [] : data;
  const tabs = [['open', 'เปิดรับอยู่'], ['soon', 'กำลังจะเปิด'], ['closed', 'ปิดแล้ว']].concat(FOLLOWS ? [['follow', 'ที่ติดตาม']] : [], isAdmin() ? [['draft', 'ร่าง']] : []);
  const orgs = [...new Set(all.map(jobOrg).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'th'));
  if (!orgs.includes(jobOrgSel)) jobOrgSel = '';
  const pass = (k) => JOB_FILTERS.find((f) => f[0] === k)[2];
  const by = (k, f = jobFilter) => all.filter((j) => jobState(j, t).k === k && pass(f)(j) && jobMatch(j));
  // แท็บที่ติดตามรวมทุกสถานะและไม่ใช้ตัวกรอง: เปิดรับอยู่ กำลังจะเปิด แล้วจึงปิดแล้ว
  const rank = { open: 0, soon: 1, closed: 2, draft: 3 };
  const followed = () => all.filter((j) => FOLLOWS.has(j.id)).sort((a, b) => rank[jobState(a, t).k] - rank[jobState(b, t).k]);
  const count = (k) => (k === 'follow' ? followed() : by(k)).length;
  const current = () => {
    const list = by(jobTab);
    if (jobTab === 'closed') return list.reverse();
    return list.sort((a, b) => jobHas(b, 'วิศวกรรม') - jobHas(a, 'วิศวกรรม'));   // วุฒิวิศวกรรมขึ้นก่อน ที่เหลือเรียงตามวันปิดรับ
  };
  const cards = (js) => js.map((j) => jobCard(j, t)).join('');
  const plain = () => jobFilter === 'all' && !jobQ && !jobOrgSel;
  const inCat = (k, list = current()) => {
    const js = list.filter((j) => jobCat(j) === k);
    return k === 'civil' ? js.sort((a, b) => JOB_EXAM_ORDER.indexOf(a.exam_a) - JOB_EXAM_ORDER.indexOf(b.exam_a)) : js;
  };
  const catCards = (k, js, from, to) => js.slice(from, to).map((j, i) => (k === 'civil' && js[from + i - 1]?.exam_a !== j.exam_a ? `<h3 class="job-sub">${JOB_EXAM[j.exam_a]}</h3>` : '') + jobCard(j, t)).join('');
  // หน้าแรกเปิดเฉพาะหมวดแรกเพื่อให้เห็นรายชื่อหมวดครบ เมื่อค้นหาหรือกรองจึงเปิดทุกหมวด
  const sections = (list) => JOB_CATS.map(([k, l]) => [k, l, inCat(k, list)]).filter((c) => c[2].length).map(([k, l, js], i) => {
    const rest = js.length - JOB_PAGE, open = !plain() || (jobFold.get(k) ?? i === 0);
    return `<details class="job-cat" data-jc="${k}"${open ? ' open' : ''}><summary><h2>${l}</h2><span class="pill">${js.length}</span></summary>${catCards(k, js, 0, JOB_PAGE)}${rest > 0 ? `<button class="btn job-more" data-jm="${k}">แสดงอีก ${rest} ประกาศ</button>` : ''}</details>`;
  }).join('');
  // ช่องค้นหาอยู่นอกส่วนที่วาดใหม่ พิมพ์ต่อได้โดยไม่หลุดจากช่อง
  $('#app').innerHTML = `<h1>งานราชการที่เปิดรับสมัคร</h1>
    <p class="muted small">แยกหมวดตามประเภทการจ้าง กดชื่อหมวดเพื่อเปิดดู ในแต่ละหมวดงานที่รับวุฒิวิศวกรรมแสดงก่อน แล้วเรียงตามวันปิดรับ คุณสมบัติสรุปจากประกาศของหน่วยงาน อ่านประกาศฉบับเต็มก่อนสมัครทุกครั้ง</p>
    ${isAdmin() ? '<button class="btn pri" id="jobadd" style="margin-bottom:12px">เพิ่มประกาศ</button>' : ''}
    <div class="job-find"><label class="fld">ค้นหา<input id="jobq" type="search" enterkeyhint="search" placeholder="หน่วยงาน ตำแหน่ง วุฒิ หรือจังหวัด" value="${esc(jobQ)}"></label>
      <label class="fld">สังกัด<select id="joborg"><option value="">ทุกสังกัด</option>${orgs.map((o) => `<option ${o === jobOrgSel ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label></div>
    <div id="jobbox"></div>`;
  const box = $('#jobbox');
  const draw = () => {
    if (!tabs.some(([k]) => k === jobTab)) jobTab = 'open';
    const mine = jobTab === 'follow';
    $('.job-find').hidden = mine;
    box.innerHTML = `<div class="row" style="margin-bottom:12px">${tabs.map(([k, l]) => `<button class="btn ${k === jobTab ? 'pri' : ''}" data-jt="${k}" aria-pressed="${k === jobTab}">${l} (${count(k)})</button>`).join('')}</div>
      ${mine ? '' : `<div class="chips" style="margin-bottom:12px" role="group" aria-label="กรองประกาศ">${JOB_FILTERS.map(([k, l]) => `<button class="btn ${k === jobFilter ? 'pri' : ''}" data-jf="${k}" aria-pressed="${k === jobFilter}">${l} (${by(jobTab, k).length})</button>`).join('')}</div>`}
      ${error ? '<div class="card empty">โหลดประกาศไม่สำเร็จ ลองเปิดหน้านี้ใหม่อีกครั้ง</div>' : mine ? cards(followed()) || '<div class="card empty">ยังไม่ได้ติดตามประกาศใด กดปุ่มติดตามที่ประกาศที่อยากสอบ แล้ววันปิดรับจะขึ้นในหน้าแรก</div>' : sections(current()) || `<div class="card empty">${plain() ? 'ยังไม่มีประกาศในกลุ่มนี้' : 'ไม่พบประกาศที่ตรงกับการค้นหา ลองลดคำหรือเลือกทุกสังกัด'}</div>`}`;
  };
  box.onclick = async (e) => {
    const cat = e.target.closest('.job-cat > summary')?.parentNode;
    if (cat && plain()) jobFold.set(cat.dataset.jc, !cat.open);   // click มาก่อน details เปลี่ยนสถานะ
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.jt) { jobTab = d.jt; draw(); }
    else if (d.jf) { jobFilter = d.jf; draw(); }
    else if (d.jm) b.outerHTML = catCards(d.jm, inCat(d.jm), JOB_PAGE);
    else if (d.job) jobModal(all.find((j) => j.id === +d.job));
    else if (d.fo) {
      // เปลี่ยนเฉพาะปุ่มและตัวเลข ไม่วาดหน้าใหม่ รายละเอียดที่เปิดอ่านอยู่จะไม่ถูกพับ
      const id = +d.fo;
      b.disabled = true;
      const ok = await toggleFollow(id);
      b.disabled = false;
      b.textContent = ok ? followLabel(FOLLOWS.has(id)) : 'ไม่สำเร็จ ลองอีกครั้ง';
      b.setAttribute('aria-pressed', FOLLOWS.has(id));
      const tb = $('[data-jt=follow]');
      if (tb) tb.textContent = `ที่ติดตาม (${count('follow')})`;
    }
  };
  $('#jobq').oninput = (e) => { jobQ = e.target.value.trim(); draw(); };
  $('#joborg').onchange = (e) => { jobOrgSel = e.target.value; draw(); };
  if ($('#jobadd')) $('#jobadd').onclick = () => jobModal(null);
  draw();
}
function jobModal(j) {
  const v = j || { published: true }, val = (k) => esc(v[k] ?? ''), opts = (o, cur) => Object.entries(o).map(([k, l]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${l}</option>`).join('');
  openModal(`<h2 style="margin-top:0">${j ? 'แก้ไขประกาศ' : 'เพิ่มประกาศ'}</h2><form id="jf">
    <label class="fld">หน่วยงาน<input name="agency" required minlength="2" maxlength="200" value="${val('agency')}"></label>
    <label class="fld">ตำแหน่ง (บรรทัดละ 1 ตำแหน่ง)<textarea name="positions" required minlength="2" maxlength="2000" rows="4" placeholder="นิติกรปฏิบัติการ 3 อัตรา (ป.ตรี นิติศาสตร์)">${val('positions')}</textarea></label>
    <label class="fld">คุณสมบัติแต่ละตำแหน่ง (บรรทัดละ 1 ตำแหน่ง คั่นด้วย | ตามลำดับ ตำแหน่ง อัตรา คุณสมบัติ เงินเดือน กลุ่ม)<textarea name="details" maxlength="12000" rows="6" placeholder="วิศวกรโยธาปฏิบัติการ | 1 | ป.ตรี วิศวกรรมโยธา และมีใบอนุญาต | 18,150–19,970 | วิศวกรรม">${val('details')}</textarea></label>
    <p class="small muted">กลุ่มใส่ได้ 3 แบบ คือ วิศวกรรม, สายช่าง หรือ ทุกสาขา (ป.ตรี ทุกสาขา) เว้นว่างได้</p>
    <label class="fld">เงื่อนไขการสมัคร (บรรทัดละ 1 ข้อ บรรทัดแรกระบุ สังกัด: ชื่อกระทรวง)<textarea name="notes" maxlength="4000" rows="4">${val('notes')}</textarea></label>
    <label class="fld">ภาค ก.<select name="exam_a" style="width:100%;margin-top:4px">${opts(JOB_EXAM, v.exam_a)}</select></label>
    <label class="fld">ประเภทการจ้าง<select name="kind" style="width:100%;margin-top:4px">${opts(JOB_KIND, v.kind)}</select></label>
    <label class="fld">รายละเอียดประเภทการจ้าง<input name="kind_note" maxlength="120" placeholder="พนักงานราชการทั่วไป สัญญาจ้างถึง 30 ก.ย. 2571" value="${val('kind_note')}"></label>
    <label class="fld">จำนวนอัตรารวม<input name="total" type="number" min="1" value="${val('total')}"></label>
    <label class="fld">วันเปิดรับสมัคร<input name="opens" type="date" required value="${val('opens')}"></label>
    <label class="fld">วันปิดรับสมัคร<input name="closes" type="date" required value="${val('closes')}"></label>
    <label class="fld">ลิงก์เว็บรับสมัคร<input name="apply_url" type="url" placeholder="https://" value="${val('apply_url')}"></label>
    <label class="fld">ลิงก์ไฟล์ประกาศของหน่วยงาน<input name="announce_url" type="url" placeholder="https://" value="${val('announce_url')}"></label>
    <label class="fld">ลิงก์ที่มา<input name="source_url" type="url" placeholder="https://" value="${val('source_url')}"></label>
    <label class="fld">วิชาเตรียมสอบในเว็บ<select name="course" style="width:100%;margin-top:4px"><option value="">ไม่มี</option>${courses(SHEETS).map((c) => `<option value="${esc(c)}" ${c === v.course ? 'selected' : ''}>${esc(courseName(c))}</option>`).join('')}</select></label>
    <label class="opt"><input name="published" type="checkbox" ${v.published ? 'checked' : ''}><span>เผยแพร่ให้ทุกคนเห็น</span></label>
    <p id="jmsg" class="small fail" role="alert"></p>
    <div class="row">${j ? '<button type="button" class="btn ghost" id="jdel" style="color:var(--bad)">ลบ</button>' : ''}<span style="flex:1"></span><button type="button" class="btn ghost" id="jcancel">ยกเลิก</button><button class="btn pri" id="jsave">บันทึก</button></div></form>`);
  const msg = (e) => { $('#jmsg').textContent = e.code === '23505' ? 'มีประกาศของหน่วยงานนี้ที่เปิดรับวันเดียวกันอยู่แล้ว' : 'บันทึกไม่สำเร็จ: ' + e.message; };
  $('#jcancel').onclick = closeModal;
  $('#jf').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), g = (k) => (f.get(k) || '').trim();
    const row = { agency: g('agency'), positions: g('positions'), total: +g('total') || null, opens: g('opens'), closes: g('closes'), apply_url: g('apply_url') || null, source_url: g('source_url') || null, announce_url: g('announce_url') || null, details: g('details') || null, notes: g('notes') || null, exam_a: g('exam_a'), kind: g('kind'), kind_note: g('kind_note') || null, course: g('course') || null, published: f.has('published'), checked_at: new Date().toISOString() };
    if (row.closes < row.opens) { $('#jmsg').textContent = 'วันปิดรับสมัครต้องไม่ก่อนวันเปิด'; return; }
    $('#jsave').disabled = true;
    const { error } = await (j ? sb.from('gov_jobs').update(row).eq('id', j.id) : sb.from('gov_jobs').insert(row));
    if (error) { if ($('#jsave')) { $('#jsave').disabled = false; msg(error); } return; }
    closeModal(); jobsView();
  };
  if (j) $('#jdel').onclick = async () => {
    if (!confirm('ลบประกาศนี้?')) return;
    const { error } = await sb.from('gov_jobs').delete().eq('id', j.id);
    if (error) return msg(error);
    closeModal(); jobsView();
  };
}

/* ---------- topic practice ---------- */
function accFor(ids) {
  let c = 0, t = 0;
  for (const id of ids) { const s = S.qstat[id]; if (s) { c += s.c; t += s.c + s.w; } }
  return { c, t };
}
function topics(cf) {
  if (cf && !SHEETS.some((s) => s.course === cf)) cf = null;
  const qs = (c) => quizSheets(c).filter((s) => !cf || s.course === cf);
  $('#app').innerHTML = `${cf ? backbar('ฝึก', 'course/' + cf, esc(cinfo(cf).code + ' ' + cinfo(cf).name)) : '<h1>ฝึกตามหัวข้อ</h1>'}<p class="muted small">แตะชุดเพื่อเลือกเรื่องย่อยและจำนวนข้อ เฉลยทันทีทีละข้อ</p>
    ${courses(qs()).filter((c) => qs(c).length > 1).map((c) => `<button class="topic" data-sheet="all:${c}"><span><b>รวมทุกชุดที่เปิดได้${!cf && courses(qs()).length > 1 ? ' · ' + esc(courseName(c)) : ''}</b><div class="meta">${qs(c).reduce((a, s) => a + s.ids.length, 0)} ข้อ</div></span><span>›</span></button>`).join('')}
    ${grouped(SHEETS.filter((s) => s.qcount && (!cf || s.course === cf)), (s) => {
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
function readSheets() { return SHEETS.filter((s) => s.nsec || isPlan(s)); }
function readView(id, sec) {
  if (!id) return readHome();
  const sh = readSheets().find((x) => String(x.sheet) === id);
  if (!sh || !sh.allowed) return go('read');
  $('#app').innerHTML = '<p class="loading">กำลังโหลดเนื้อหา…</p>';
  loadSheet(id).then((d) => (sec === undefined ? readToc(sh, d) : readSection(sh, d, +sec)))
    .catch(() => { $('#app').innerHTML = '<div class="card empty">โหลดเนื้อหาไม่สำเร็จ ลองใหม่อีกครั้ง</div>'; });
}
function readHome(cf) {
  if (cf && !SHEETS.some((s) => s.course === cf)) cf = null;
  $('#app').innerHTML = `${cf ? backbar('อ่าน', 'course/' + cf, esc(cinfo(cf).code + ' ' + cinfo(cf).name)) : '<h1>อ่านเนื้อหา</h1>'}<p class="muted small">🔴 ต้องจำแม่น · 🟠 ควรรู้ · 🟢 อ่านผ่าน</p>
    ${grouped(readSheets().filter((s) => !cf || s.course === cf), (s) => {
      if (!s.allowed) return lockedRow(s);
      const done = Object.keys(S.read).filter((k) => k.startsWith(s.sheet + ':')).length;
      return `<button class="topic" data-go="read/${s.sheet}"><span style="flex:1"><b>${lab(s)}</b>
        <div class="meta">${done ? 'อ่านแล้ว ' + done + ' หัวข้อ' : 'ยังไม่ได้อ่าน'}${s.ids.length ? ' · ข้อสอบ ' + s.ids.length + ' ข้อ' : ''}</div></span><span>›</span></button>`;
    })}
    ${(!cf || cf === 'exam-b') && SHEETS.filter((x) => x.course === 'exam-b' && x.sheet !== 'plan').every((x) => x.allowed) ? `<button class="btn block" data-pdf="all.pdf">ดาวน์โหลด PDF ชีทรวมเล่ม</button>` : ''}`;
  bindPdf();
}
function readToc(sh, d) {
  const n = d.sections.length;
  $('#app').innerHTML = `<div class="crumb"><a href="#readc/${sh.course}">อ่าน · ${esc(cinfo(sh.course).code || courseName(sh.course))}</a></div>
    ${d.css ? `<style>${d.css}</style>` : ''}<article class="reader">${d.intro}</article>
    ${sh.ids.length ? `<div class="row" style="margin:12px 0"><button class="btn acc" id="prac" style="flex:1">ฝึกข้อสอบชุดนี้ (${sh.ids.length} ข้อ)</button>
      ${sh.course === 'exam-b' ? `<button class="btn" data-pdf="sheet-${sh.sheet}.pdf">PDF</button>` : ''}</div>` : sh.course !== 'exam-b' ? '' :
      `<div class="row" style="margin:12px 0"><button class="btn block" data-pdf="sheet-${sh.sheet}.pdf">PDF</button></div>`}
    ${d.pdf || (d.cards && d.cards.length) ? `<div class="row" style="margin:0 0 12px">${d.cards && d.cards.length ? `<button class="btn" style="flex:1" data-go="cards/${sh.sheet}">แฟลชการ์ด (${d.cards.length})</button>` : ''}${d.pdf && sh.course !== 'exam-b' ? `<button class="btn" style="flex:1" data-pdf="${esc(d.pdf)}">ชีท PDF</button>` : ''}</div>` : ''}
    <h2>สารบัญ</h2>
    ${d.sections.map((s, i) => `<button class="topic toc" data-go="read/${sh.sheet}/${i}"><span style="flex:1">
      <span class="tnum">${esc(s.num || i + 1)}</span> ${esc(stripTitle(s.title))} <span class="small">${badges(s.title)}</span>
      ${S.read[sh.sheet + ':' + i] ? '<span class="pill ok">อ่านแล้ว</span>' : ''}</span><span>›</span></button>`).join('')}
    <p class="small muted">${n} หัวข้อ · ข้อสอบแนวท้ายชีทอยู่ในโหมดฝึกข้อสอบ</p>`;
  if ($('#prac')) $('#prac').onclick = () => topicModal(String(sh.sheet));
  bindPdf();
}
const MOCK_MIN = 120;
/* ข้อสอบท้ายเรื่องในหน้าอ่าน: เปลี่ยนรายการตัวเลือกเป็นปุ่ม แตะแล้วรู้ผลและเห็นเฉลยทันที
   ข้อที่อ่านคำตอบจากเฉลยไม่ได้จะคงรูปเดิมไว้ */
function bindChoices(art, sh) {
  const norm = (t) => t.replace(/^\s*\d+\.\s*/, '').replace(/\s+/g, '');
  let ids = null;
  const findId = (text) => {
    if (!ids) { ids = new Map(); for (const q of DATA.questions) { const k = norm(q.question); if (!ids.has(k) || q.sheet === String(sh.sheet)) ids.set(k, q.id); } }
    return ids.get(norm(text));
  };
  let n = 0;
  art.querySelectorAll('div.qa').forEach((qa) => {
    const ol = qa.querySelector('ol.opts'), ans = qa.querySelector('.okans'), det = ans && ans.closest('details');
    const m = ans && ans.textContent.match(/^\s*(?:ตอบ|✓)?\s*([กขคงจ])\./);
    if (!ol || !det || !m || KEYS.indexOf(m[1]) >= ol.children.length) return;
    const right = KEYS.indexOf(m[1]), box = document.createElement('div');
    box.className = 'choices';
    box.innerHTML = [...ol.children].map((li, k) => `<button type="button" class="choice"><span class="k">${KEYS[k]}.</span><span>${li.innerHTML}</span></button>`).join('') + '<p class="qres" role="status"></p>';
    ol.replaceWith(box);
    const btns = [...box.querySelectorAll('.choice')];
    btns.forEach((b, k) => (b.onclick = () => {
      const ok = k === right;
      btns.forEach((x) => (x.disabled = true));
      btns[right].classList.add('right');
      if (!ok) b.classList.add('wrong');
      box.classList.add('done');
      const res = box.querySelector('.qres');
      res.textContent = ok ? 'ถูกต้อง' : `ยังไม่ถูก ข้อนี้ตอบ ${KEYS[right]}.`;
      res.classList.add(ok ? 'ok' : 'bad');
      det.open = true;
      const id = findId(qa.querySelector('.qq').textContent);
      if (id) { record(id, ok, 'read'); save(); }
    }));
    n++;
  });
  if (n) art.querySelectorAll('p.note').forEach((p) => { if (p.textContent.includes('แล้วกด “ดูเฉลย”')) p.textContent = p.textContent.replace('ลองตอบก่อน แล้วกด “ดูเฉลย”', 'แตะคำตอบที่เลือก เฉลยจะขึ้นทันที'); });
}
function readSection(sh, d, i) {
  const s = d.sections[i];
  if (!s) return go('read/' + sh.sheet);
  S.read[sh.sheet + ':' + i] = Date.now(); save();
  const base = stripTitle(s.title);
  const match = [...(sh.topics ? sh.topics.keys() : [])].find((t) => t === base || base.startsWith(t) || t.startsWith(base));
  const mock = match && isPlan(sh) ? sh.ids.filter((id) => Q[id].topic === match) : [];   // แผนรายวัน: ข้อสอบจำลองท้ายวัน
  const last = i === d.sections.length - 1;
  $('#app').innerHTML = `<div class="crumb"><a href="#readc/${sh.course}">อ่าน · ${esc(cinfo(sh.course).code || courseName(sh.course))}</a> › <a href="#read/${sh.sheet}">${short(sh)}</a></div>
    ${d.css ? `<style>${d.css}</style>` : ''}${/class="red"/.test(s.html) ? `<button class="btn block" id="hide" style="margin-bottom:10px">ซ่อนคำแดง (ท่องจำ แตะคำเพื่อดู)</button>` : ''}
    <article class="reader" id="art"><h2 class="sec">${s.num ? `<span class="tnum">${esc(s.num)}</span> ` : ''}${esc(s.title)}</h2>${s.html}</article>
    ${mock.length ? `<button class="btn pri block" id="mock" style="margin-top:14px">สอบจำลองจับเวลา (${mock.length} ข้อ ${MOCK_MIN} นาที)</button>` : ''}
    ${match ? `<button class="btn acc block" id="prac" style="margin-top:14px">ฝึกข้อสอบเรื่องนี้ (${sh.topics.get(match)} ข้อ)</button>` : ''}
    <nav class="navbar"><div class="in">
      <button class="btn" ${i === 0 ? 'disabled' : `data-go="read/${sh.sheet}/${i - 1}"`}>‹ ก่อนหน้า</button>
      <button class="btn ghost" data-go="read/${sh.sheet}" style="flex:.6">สารบัญ</button>
      ${last ? (sh.ids.length ? `<button class="btn acc" id="prac2">ทำข้อสอบชุดนี้</button>` : `<button class="btn pri" data-go="readc/${sh.course}">จบ</button>`)
        : `<button class="btn pri" data-go="read/${sh.sheet}/${i + 1}">ถัดไป ›</button>`}
    </div></nav>`;
  bindChoices($('#art'), sh);
  if ($('#mock')) $('#mock').onclick = () => {
    if (S.session && !S.session.done && !confirm('มีข้อสอบที่ทำค้างอยู่ เริ่มชุดใหม่จะทิ้งชุดเดิม')) return;
    startSession('exam', 'สอบจำลอง · ' + match, shuffle(mock), { instant: false, minutes: MOCK_MIN });
  };
  if ($('#prac')) $('#prac').onclick = () => topicModal(String(sh.sheet), match);
  if ($('#prac2')) $('#prac2').onclick = () => topicModal(String(sh.sheet));
  if ($('#hide')) $('#hide').onclick = () => {
    const on = $('#art').classList.toggle('drill');
    $('#hide').textContent = on ? 'แสดงคำแดงทั้งหมด' : 'ซ่อนคำแดง (ท่องจำ แตะคำเพื่อดู)';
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
    $('#app').innerHTML = `<h1>ทวนข้อที่ผิด</h1><div class="card empty">ยังไม่มีข้อที่ทำผิด<br>ข้อที่ตอบผิดจากทุกโหมดจะมารวมที่นี่</div><button class="btn block" data-go="home">กลับหน้าแรก</button>`;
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
function examSetup(cf) {
  const st = S.settings;
  if (cf && !quizSheets(cf).length) cf = null;
  if (cf) st.examC = cf;
  $('#app').innerHTML = `${cf ? backbar('สอบจับเวลา', 'course/' + cf, esc(cinfo(cf).code + ' ' + cinfo(cf).name)) : '<h1>สอบเสมือนจริง</h1>'}
    <div class="card" style="margin-top:12px">
      ${!cf && courses(quizSheets()).length > 1 ? `<label class="small muted">วิชา</label><select id="c" class="btn block" style="justify-content:flex-start;font-weight:400;margin-bottom:10px">${courses(quizSheets()).map((c) => `<option value="${esc(c)}" ${c === st.examC ? 'selected' : ''}>${esc(courseName(c))}</option>`).join('')}</select>` : ''}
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
    const c = cf || ($('#c') ? $('#c').value : courses(quizSheets())[0]);
    st.examC = c;
    const ids = stratified(st.examN, c);
    const cn = courses(quizSheets()).length > 1 ? ' · ' + courseName(c) : '';
    startSession('exam', `สอบเสมือนจริง ${ids.length} ข้อ${cn}`, ids, { instant: false, minutes: st.examMin });
  };
}
function stratified(n, c) {
  // ข้อสอบจำลองรายวันอยู่ในแผนอ่าน ไม่นับเป็นชุดวิชา สัดส่วนของสอบรวมจึงคงเดิม
  const all = quizSheets(c), units = all.filter((s) => !isPlan(s));
  const list = units.length ? units : all;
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
  if (picked === undefined && (!ss.seen || ss.seen.i !== i)) ss.seen = { i, t: Date.now() };
  if (ss.deadline) startTimer();
  else if (!ss.instant) $('#topright').innerHTML = `<span class="timer">${fmtTime(Date.now() - ss.start)}</span>`;

  const choiceHtml = perm.map((orig, k) => {
    let cls = '';
    if (locked) { if (orig === correct) cls = 'right'; else if (orig === picked) cls = 'wrong'; }
    else if (orig === picked) cls = 'sel';
    return `<button class="choice ${cls}" data-c="${orig}" ${locked ? 'disabled' : ''}><span class="k">${KEYS[k]}.</span><span>${fmt(q.choices[orig])}</span></button>`;
  }).join('');

  const answered = Object.keys(ss.answers).length;
  $('#app').innerHTML = `
    <div class="qhead"><span class="qno">ข้อสอบ ${i + 1} / ${ss.ids.length}</span><span class="pill">${esc(short(sheetOf(q.sheet)))}${q.topic ? ' · ' + esc(q.topic) : ''}</span></div>
    <div class="bar" style="margin-bottom:14px"><i style="width:${pct(ss.instant ? i + (locked ? 1 : 0) : answered, ss.ids.length)}%;background:var(--pri-2)"></i></div>
    <div class="card">
      <div class="qtext">${fmt(q.question)}</div>
      <div class="choices ${locked ? 'done' : ''}">${choiceHtml}</div>
    </div>
    ${locked ? explainHtml(q, perm, picked, ss.used && ss.used[i]) : ''}
    <div class="row spread">
      ${ss.instant ? `<span class="small muted">${esc(ss.title)}</span>` : `<button class="btn ghost flagbtn ${ss.flags[i] ? 'on' : ''}" id="flag">⚑ ${ss.flags[i] ? 'ทำเครื่องหมายแล้ว' : 'ทำเครื่องหมายไว้ทวน'}</button>`}
      ${ss.instant ? `<button class="btn ghost" id="quit">จบชุดนี้</button>` : `<button class="btn ghost" id="grid">☷ ข้อทั้งหมด</button>`}
    </div>
    <nav class="navbar"><div class="in">
      <button class="btn" id="prev" ${i === 0 ? 'disabled' : ''}>‹ ก่อนหน้า</button>
      <span class="prog">${pct(ss.instant ? i + (locked ? 1 : 0) : answered, ss.ids.length)}%</span>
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
  fillLaw();
}

function choose(orig) {
  const ss = S.session, i = ss.cur;
  ss.answers[i] = orig;
  if (ss.seen && ss.seen.i === i) (ss.used = ss.used || {})[i] = Math.round((Date.now() - ss.seen.t) / 1000);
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
/* ---------- ตัวบทในเฉลย ----------
   หาตัวบทของมาตรา/ข้อที่ q.reference อ้าง จากเนื้อหาอ่านของชีทเดียวกัน (หรือไฟล์ใน LAW_FILES)
   เลขมาตราซ้ำข้ามกฎหมายได้ จึงเลือกอันที่ข้อความใกล้กับข้อสอบที่สุด และไม่แสดงถ้าไม่ใกล้พอ */
const LAW_FILES = { 5: 'law/adm.json' };
const LAW_MIN = 0.12, LAW_MAX = 3;
const arabic = (t) => t.replace(/[๐-๙]/g, (c) => '๐๑๒๓๔๕๖๗๘๙'.indexOf(c));
const LAW_SUF = 'ทวิ|ตรี|จัตวา|เบญจ|ฉ|สัตต|อัฏฐ|นว';
const LAW_HEAD = new RegExp('^(มาตรา|ข้อ)\\s*(\\d+(?:/\\d+)?(?:\\s(?:' + LAW_SUF + ')(?=\\s))?)(?=\\s|$)');
const lawCache = {};
const lawOrd = (no) => { const [a, b] = no.split('/'); return parseInt(a) + (parseInt(b) || 0) / 1000; };
/* เลขมาตราที่กระโดดข้าม โดยยังมีมาตราที่อยู่ระหว่างกลางตามมาทีหลัง = เป็นแค่การอ้างถึง */
function skips(p, from, to) {
  for (let n = p.nextElementSibling; n; n = n.nextElementSibling) {
    const m = arabic(n.textContent.replace(/\s+/g, ' ').trim()).match(LAW_HEAD);
    if (m && m[1] === 'มาตรา' && lawOrd(m[2]) > lawOrd(from) && lawOrd(m[2]) < lawOrd(to)) return true;
  }
  return false;
}
const boldHead = (p) => { const b = p.firstElementChild; return !!b && b.matches('b') && p.textContent.trim().startsWith(b.textContent.trim()) && LAW_HEAD.test(arabic(b.textContent.trim())); };
function lawParse(data, title) {
  const out = [];
  for (const sec of data.sections || []) {
    const doc = new DOMParser().parseFromString([].concat(sec.html).join(''), 'text/html');
    let cur = null, parent = null, name = '', bold = false;
    for (const p of doc.querySelectorAll('p')) {
      const t = p.textContent.replace(/\s+/g, ' ').trim();
      if (p.parentNode !== parent) {
        /* ตัวบทที่ถูกตัดข้ามหน้าอยู่คนละกล่อง แต่กล่องติดกันและสีเดียวกัน */
        const box = p.parentNode, prev = box.previousElementSibling;
        const cont = cur && prev && prev === parent && box.matches('.box') && box.className === prev.className
          && box.getAttribute('style') === prev.getAttribute('style') && !p.matches('.note') && !p.querySelector('b');
        if (!cont) { cur = null; name = ''; }
        parent = box;
        bold = [...box.children].some(boldHead);
      }
      if (p.classList.contains('note')) { cur = null; name = (t.match(/(?:พ\.ร\.[บฎก]\.|ประมวล|รัฐธรรมนูญ|ระเบียบ)[^(]*/) || [''])[0].trim(); continue; }
      const m = arabic(t).match(LAW_HEAD);
      const rest = m ? t.slice(m[0].length).trim() : '';
      /* บรรทัดที่ตัดคำแล้วขึ้นต้นด้วย "มาตรา ๕๓ วรรคหนึ่ง…" เป็นเนื้อความต่อ ไม่ใช่มาตราใหม่ */
      const wrapped = m && cur && cur.kind === m[1] && (cur.no === m[2] ? /^วรรค/.test(rest)
        : !boldHead(p) && (bold || (m[1] === 'มาตรา' && (lawOrd(m[2]) < lawOrd(cur.no) || skips(p, cur.no, m[2]) || /^(วรรค|กำหนด|และ|หรือ|มาตรา|\(\d)/.test(rest)))));
      if (m && !wrapped) out.push((cur = { kind: m[1], no: m[2], name: name || title, text: [rest] }));
      else if (cur && t) cur.text.push(t);
    }
  }
  return out;
}
function loadLaw(sheet) {
  if (lawCache[sheet]) return lawCache[sheet];
  const s = sheetOf(sheet);
  const job = LAW_FILES[sheet]
    ? fetch(LAW_FILES[sheet]).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => d.items.map((x) => {
      const m = arabic(x.text[0]).match(LAW_HEAD);
      return { kind: m[1], no: m[2], name: d.name, text: [x.text[0].slice(m[0].length).trim(), ...x.text.slice(1)] };
    }))
    : loadSheet(sheet).then((d) => lawParse(d, s ? s.title : ''));
  lawCache[sheet] = job;
  job.catch(() => delete lawCache[sheet]);
  return job;
}
/* "ม.13–15, ข้อ 11 (4)" -> [{kind, no, subs}] */
function lawRefs(ref) {
  const out = []; let kind = '';
  const re = new RegExp('(ม\\.|มาตรา|ข้อ)\\s*(?=\\d)|\\((\\d+)\\)|(\\d+(?:/\\d+)?(?:\\s(?:' + LAW_SUF + ')(?=[\\s,]|$))?)(?:\\s*[–-]\\s*(\\d+))?|([^\\s,/()–-]+)', 'g');
  for (const m of arabic(ref || '').matchAll(re)) {
    if (m[1]) kind = m[1] === 'ข้อ' ? 'ข้อ' : 'มาตรา';
    else if (m[2]) { if (kind && out.length) out[out.length - 1].subs.push(m[2]); }
    else if (m[3]) {
      if (!kind) continue;
      const same = out.findIndex((x) => x.kind === kind && x.no === m[3]);
      if (same >= 0) { out.push(...out.splice(same, 1)); continue; }
      out.push({ kind, no: m[3], subs: [] });
      for (let n = +m[3] + 1; m[4] && n <= +m[4] && n < +m[3] + LAW_MAX; n++) out.push({ kind, no: String(n), subs: [] });
    } else kind = '';
  }
  return out;
}
const grams = (t) => { t = arabic(t).replace(/[\s"“”().,]/g, ''); const s = new Set(); for (let i = 0; i + 4 <= t.length; i++) s.add(t.slice(i, i + 4)); return s; };
const lawType = (t) => (String(t).match(/ข้อกำหนด|ประมวล|ระเบียบ|รัฐธรรมนูญ|พ\.ร\.[บฎก]\./) || [''])[0];
function lawFor(q, entries) {
  /* อ้างฉบับแก้ไข: เลขข้อเป็นของฉบับแก้ไข ไม่ใช่ของฉบับหลักในชีท */
  if (/ฉบับที่/.test(q.reference || '')) return [];
  const type = lawType((q.reference || '').split(/ม\.|มาตรา|ข้อ\s*\d/)[0]);
  const want = grams([q.question, q.choices[q.answer], q.explanation].join(' '));
  const near = (e) => { const g = grams(e.text.join(' ')); let n = 0; want.forEach((x) => { if (g.has(x)) n++; }); return n / (Math.min(want.size, g.size) || 1); };
  const out = [];
  for (const r of lawRefs(q.reference)) {
    const best = entries.filter((e) => e.kind === r.kind && e.no === r.no
      && (!type || !lawType(e.name) || lawType(e.name).slice(0, 5) === type.slice(0, 5))
      && r.subs.every((n) => arabic(e.text.join(' ')).includes('(' + n + ')'))).map((e) => ({ e, v: near(e) })).sort((a, b) => b.v - a.v)[0];
    if (!best || best.v < LAW_MIN || out.some((x) => x.e === best.e)) continue;
    const pick = best.e.text.filter((t, i) => i === 0 || r.subs.some((n) => arabic(t).startsWith('(' + n + ')')));
    out.push({ e: best.e, text: r.subs.length && pick.length > 1 ? pick : best.e.text });
  }
  return out.slice(0, LAW_MAX);
}
const lawHtml = (list) => list.map(({ e, text }) => `<div class="lawq"><b>${esc(e.kind)} ${esc(e.no)}</b> <span class="muted">${esc(e.name)}</span>${text.map((t) => `<p>${esc(t)}</p>`).join('')}</div>`).join('');
/* เติมตัวบทหลังวาดหน้าเสร็จ ถ้าโหลดไม่ได้ เฉลยเดิมยังอ่านได้ครบ */
function fillLaw() {
  document.querySelectorAll('.lawslot[data-q]').forEach((el) => {
    const q = Q[el.dataset.q]; delete el.dataset.q;
    if (!q) return;
    loadLaw(q.sheet).then((entries) => {
      const list = lawFor(q, entries);
      if (!list.length) return;
      el.innerHTML = lawHtml(list);
      if (el.scrollHeight > 260) {
        el.classList.add('clip');
        el.insertAdjacentHTML('afterend', '<button type="button" class="lawmore">อ่านตัวบทเต็ม</button>');
        el.nextElementSibling.onclick = (ev) => { el.classList.remove('clip'); ev.target.remove(); };
      }
    }).catch(() => {});
  });
}
/* แยกคำอธิบายรายตัวเลือก (ก. … ข. …) เป็นบรรทัด */
function explainLines(q) {
  const t = q.explanation || '';
  const named = /(^|[\s"(])[กขคงจ]\.(\s|$)/.test(q.question);
  const re = /\s(?=[กขคงจ]\.\s(?!\s*(?:[กขคงจ]\.|และ|หรือ|กับ|ถึง)))/g;
  const parts = [];
  let from = 0;
  if (!named) for (const m of t.matchAll(re)) {
    if (/(?:[กขคงจ]\.|และ|หรือ|กับ|ข้อ|คือ|ตัวเลือก|นาย|นาง|ให้|ของ|ที่|ว่า|ทั้ง|ส่วน)$/.test(t.slice(from, m.index))) continue;
    parts.push(t.slice(from, m.index)); from = m.index + 1;
  }
  parts.push(t.slice(from));
  return parts.map((x) => x.replace(/\s*·\s*$/, '').trim()).filter(Boolean);
}
function explainHtml(q, perm, picked, secs) {
  const ok = picked === q.answer;
  const letter = KEYS[perm.indexOf(q.answer)];
  const lines = explainLines(q);
  return `<details class="explain" open><summary><span class="ttl">💡 แนวคิด &amp; เฉลย</span>${secs === undefined ? '' : `<span class="pill">${secs < 60 ? secs + ' วิ' : fmtTime(secs * 1000)}</span>`}${picked === undefined ? '<b class="bad">ไม่ได้ตอบ</b>' : ok ? '<b class="ok">✓ ถูกต้อง</b>' : '<b class="bad">✗ ยังไม่ถูก</b>'}</summary>
    <div class="lawslot" data-q="${esc(q.id)}"></div>
    ${lines.length ? `<div class="xh">อธิบายเพิ่มเติม :</div>${lines.map((l) => `<p class="xl">${remap(l, perm)}</p>`).join('')}` : ''}
    <p class="xa">ตอบ : <b>${letter}. ${fmt(q.choices[q.answer])}</b></p>
    ${q.reference ? `<div class="ref">อ้างอิง: ${esc(q.reference)}</div>` : ''}</details>`;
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
      ${p >= PASS * 100 && h.total >= 5 ? '<div class="stamp" aria-label="ผ่านเกณฑ์">ผ่าน</div>' : ''}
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
    ${ss.mode === 'trial' ? `<section class="dcard" style="margin-top:14px"><div class="eyb">ชอบแบบนี้ไหม</div><div class="dc-t">สมัครสมาชิกเพื่อเปิดข้อสอบทุกชุด</div>
      <div class="dc-d">ชีทสรุปทุกบท ข้อสอบทุกชุด สอบจับเวลาเต็มรูปแบบ และระบบทวนข้อผิด</div>
      <a class="goldbar" href="#register"><span><b>สมัครสมาชิก →</b><small>แล้วแจ้งแอดมินทาง LINE ${esc(CONTACT.line)}</small></span>${ic('user', 20)}</a>
      <div class="row" style="margin-top:10px">${lineBtn()}</div></section>` : ''}
    <div class="row" style="margin-top:8px"><button class="btn ghost block" data-go="${ss.mode === 'trial' ? 'trial' : 'home'}">${ss.mode === 'trial' ? 'กลับหน้าลองฟรี' : 'กลับหน้าแรก'}</button></div>`;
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
        <div class="choices">${perm.map((orig, j) => `<div class="choice ${orig === r.q.answer ? 'right' : orig === r.a ? 'wrong' : ''}"><span class="k">${KEYS[j]}.</span><span>${fmt(r.q.choices[orig])}</span></div>`).join('')}</div>
        ${explainHtml(r.q, perm, r.a)}</div>`;
    }).join('') : '<div class="card empty">ไม่มีข้อในหมวดนี้</div>'}
    <div class="row"><button class="btn block" data-go="result">‹ กลับไปหน้าคะแนน</button></div>`;
  fillLaw();
}

/* ---------- history ---------- */
function history() {
  const H = S.history;
  const label = { exam: 'สอบเสมือน', topic: 'ฝึกหัวข้อ', wrong: 'ทวนข้อผิด', trial: 'ลองฟรี' };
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
  if (!ME) { u.innerHTML = '<a class="btn outl" href="#login">เข้าสู่ระบบ</a>'; return; }
  const n = (PROFILE && PROFILE.full_name) || ME.email || '?';
  u.innerHTML = `<button class="avatar" data-go="account" aria-label="บัญชีของฉัน">${esc((n.trim().replace(/^[เแโใไ]/, '').charAt(0) || '?').toUpperCase())}</button>`;
}
function accessText(s) {
  if (isAdmin()) return 'แอดมิน เปิดได้ทุกชุด';
  if (!s.expires) return 'ยังไม่ได้รับสิทธิ์';
  if (isForever(s.expires)) return 'ใช้งานได้ตลอด';
  const d = daysLeft(s.expires);
  return d > 0 ? `ใช้ได้ถึง ${fmtDay(s.expires)} (เหลือ ${d} วัน)` : `หมดอายุเมื่อ ${fmtDay(s.expires)}`;
}
function lockedRow(s) {
  return `<div class="topic locked"><span style="flex:1"><b>${lab(s)}</b>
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
    <div class="row">${lineBtn('แจ้งแอดมินทาง LINE')}<a class="btn" href="#contact">ดูวิธีติดต่อ</a><button class="btn" onclick="location.reload()">ตรวจสถานะอีกครั้ง</button></div>`;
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
    <section class="hero3">
      <div class="hrow"><span class="tag2"><b>ซ้อมก่อน</b><span>ได้เปรียบกว่า</span></span><span class="hmeta">ภาค ข. กรมสรรพสามิต · สำนักงานอัยการสูงสุด</span></div>
      <h1 class="hxl">ซ้อมให้เหมือนสนามจริง <mark>ก่อนถึงวันสอบ</mark></h1>
      <p class="lead">ชีทสรุป + ข้อสอบแนวพร้อมเฉลยทุกข้อ + สอบจับเวลา <a class="ul" href="#trial">ลองฟรี ${TRIAL_N} ข้อ ›</a></p>
    </section>
    <div class="split">
      <div class="col">
        ${sampleCard()}
    <div class="card authc" id="auth">
      <div class="row tabs"><button class="btn ${mode === 'login' ? 'pri' : 'ghost'}" data-go="login" style="flex:1">เข้าสู่ระบบ</button><button class="btn ${mode === 'register' ? 'pri' : 'ghost'}" data-go="register" style="flex:1">สมัครสมาชิก</button></div>
      <form id="f" autocomplete="on">
        ${mode === 'register' ? `<label class="fld">ชื่อ-นามสกุล<input name="full_name" required autocomplete="name"></label>
          <label class="fld">เบอร์โทร<input name="phone" type="tel" required autocomplete="tel" inputmode="tel"></label>` : ''}
        <label class="fld">อีเมล<input name="email" type="email" required autocomplete="email"></label>
        <label class="fld">รหัสผ่าน<input name="password" type="password" required minlength="6" autocomplete="${mode === 'register' ? 'new-password' : 'current-password'}"></label>
        <p id="msg" class="small"></p>
        <button class="btn acc block" type="submit">${mode === 'register' ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</button>
      </form>
      ${mode === 'login' ? '<p class="small" style="text-align:center"><a href="#forgot" id="forgot">ลืมรหัสผ่าน?</a></p>' : '<p class="small muted">สมัครแล้วรอแอดมินอนุมัติก่อนจึงจะเปิดเนื้อหาได้</p>'}
    </div>
      </div>
      <div class="col">
        <section class="feat">
          <div class="feat-h"><span class="pilly">ห้องฝึกหมีน้อย</span><div class="big-t">ภาค ข.</div><p>ชีทสรุป ข้อสอบแนว และสอบจับเวลา ครบในที่เดียว ใช้ได้ทั้งมือถือและคอม</p></div>
          <div class="feat-b"><h3>ได้อะไรบ้าง</h3>
            <ol class="nlist">
              <li><i>1</i><div><b>ชีทสรุปอ่านแทนต้นฉบับ</b><span>อ่านบนมือถือ มีแฟลชการ์ดและ PDF</span></div></li>
              <li><i>2</i><div><b>ฝึกทีละข้อ เฉลยทันที</b><span>ทุกข้อมีเหตุผลและที่มาอ้างอิง</span></div></li>
              <li><i>3</i><div><b>สอบจับเวลาเสมือนจริง</b><span>สุ่มข้อจากทุกชุด รู้ผลแยกรายชีท</span></div></li>
              <li><i>4</i><div><b>ทวนข้อที่เคยผิด</b><span>ระบบเก็บข้อผิดไว้ให้ทวนจนแม่น</span></div></li>
            </ol>
            <div class="kpis sm"><div><small>เฉลย</small><b>ทุก<i> ข้อ</i></b></div><div><small>สอบ</small><b>จับ<i>เวลา</i></b></div><div><small>ใช้ได้</small><b>ทุก<i>เครื่อง</i></b></div></div>
            <div class="row" style="margin-top:14px">${lineBtn('สอบถามแอดมิน')}<a class="btn" href="#contact">วิธีสมัคร</a></div>
          </div>
        </section>
      </div>
    </div>
    ${faqBlock()}
    ${quoteBand()}`;
  bindSample();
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
  $('#forgot') && ($('#forgot').onclick = () => { forgotEmail = $('#f').email.value.trim(); });
}
let forgotEmail = '';
function forgotView(why) {
  $('#app').innerHTML = `${backbar('ลืมรหัสผ่าน', 'login')}
    ${why === 'expired' ? '<div class="card"><b class="fail">ลิงก์นี้หมดอายุหรือถูกใช้ไปแล้ว</b><div class="small muted">ขอลิงก์ใหม่ได้จากวิธีด้านล่าง</div></div>' : ''}
    <div class="card"><b>วิธีที่ 1: รับลิงก์ทางอีเมล</b>
      <form id="f"><label class="fld">อีเมลที่ใช้สมัคร<input name="email" type="email" required autocomplete="email" value="${esc(forgotEmail)}"></label>
      <p id="msg" class="small" role="status"></p><button class="btn acc block" type="submit">ส่งลิงก์ตั้งรหัสผ่านใหม่</button></form></div>
    <div class="card"><b>วิธีที่ 2: ขอลิงก์จากแอดมินทาง LINE</b>
      <p class="small muted">ใช้เมื่อไม่ได้รับอีเมล หรือจำอีเมลที่สมัครไม่ได้ แจ้งชื่อ-นามสกุล และเบอร์โทรที่ใช้สมัคร แอดมินจะส่งลิงก์ตั้งรหัสใหม่ให้ (LINE ID ${esc(CONTACT.line)})</p>
      <div class="row">${lineBtn()}</div></div>`;
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button'), msg = $('#msg');
    btn.disabled = true;
    const { error } = await sb.auth.resetPasswordForEmail(e.target.email.value.trim(), { redirectTo: location.origin + location.pathname });
    msg.className = 'small ' + (error ? 'fail' : 'pass');
    msg.textContent = error ? thaiErr(error) : 'ถ้าอีเมลนี้เป็นสมาชิก จะได้รับลิงก์ภายในไม่กี่นาที ถ้าไม่เจอให้ดูในโฟลเดอร์จดหมายขยะ (Spam)';
    if (error) { btn.disabled = false; return; }
    let n = 60;                                               // Supabase ให้ขอซ้ำได้ทุก 60 วินาที
    const t = setInterval(() => {
      if (!btn.isConnected) return clearInterval(t);
      if (--n > 0) { btn.textContent = `ส่งอีกครั้งได้ใน ${n} วินาที`; return; }
      clearInterval(t); btn.disabled = false; btn.textContent = 'ส่งลิงก์อีกครั้ง';
    }, 1000);
  };
}
function thaiErr(e) {
  const m = (e && e.message) || String(e);
  if (/Invalid login/i.test(m)) return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
  if (/already registered/i.test(m)) return 'อีเมลนี้สมัครไว้แล้ว ลองเข้าสู่ระบบ';
  if (/Email not confirmed/i.test(m)) return 'ยังไม่ได้ยืนยันอีเมล กรุณากดลิงก์ในอีเมลก่อน';
  if (/Password should be/i.test(m)) return 'รหัสผ่านต้องยาวอย่างน้อย 6 ตัวอักษร';
  if (/different from the old/i.test(m)) return 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม';
  if (/not authorized/i.test(m)) return 'ระบบส่งอีเมลไปที่อยู่นี้ไม่ได้ กรุณาขอลิงก์จากแอดมินทาง LINE ด้านล่าง';
  if (/only request this after/i.test(m)) return 'เพิ่งส่งลิงก์ไปแล้ว รอสักครู่แล้วลองใหม่';
  if (/rate limit/i.test(m)) return 'ส่งคำขอถี่เกินไป รอสักครู่แล้วลองใหม่';
  return m;
}
/* token = ลิงก์ที่แอดมินออกให้ (#reset/<token>) ใช้ token ตอนกดบันทึกเท่านั้น แค่เปิดดูลิงก์จึงไม่ทำให้ลิงก์เสีย */
function newPassView(token) {
  if (!token && !ME) return go('forgot/expired');
  $('#app').innerHTML = `<h1>ตั้งรหัสผ่านใหม่</h1><div class="card">
    ${token ? '' : `<p class="small muted" style="margin-top:0">บัญชี ${esc(ME.email)}</p>`}<form id="f">
    <label class="fld">รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)<input name="p" type="password" minlength="6" required autocomplete="new-password"></label>
    <label class="fld">พิมพ์รหัสผ่านใหม่อีกครั้ง<input name="p2" type="password" minlength="6" required autocomplete="new-password"></label>
    <label class="opt"><input type="checkbox" id="showp"><span>แสดงรหัสผ่าน</span></label>
    <p id="msg" class="small" role="status"></p><button class="btn acc block">บันทึกรหัสผ่านใหม่</button></form></div>`;
  const f = $('#f'), btn = f.querySelector('button');
  const say = (t, bad) => { $('#msg').textContent = t; $('#msg').className = 'small ' + (bad ? 'fail' : 'pass'); };
  $('#showp').onchange = (e) => { f.p.type = f.p2.type = e.target.checked ? 'text' : 'password'; };
  let verified = !token;
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (f.p.value !== f.p2.value) return say('รหัสผ่านสองช่องไม่ตรงกัน', true);
    btn.disabled = true; settingPass = true;
    try {
      if (!verified) {
        const { error } = await sb.auth.verifyOtp({ token_hash: token, type: 'recovery' });
        if (error) {
          if (/expired|invalid|not found/i.test(error.message)) say('ลิงก์นี้หมดอายุหรือถูกใช้ไปแล้ว กรุณาขอลิงก์ใหม่จากแอดมิน', true);
          else say(thaiErr(error), true);
          return;
        }
        verified = true;
      }
      const { error } = await sb.auth.updateUser({ password: f.p.value });
      if (error) return say(thaiErr(error), true);
      await sb.auth.signOut({ scope: 'others' });             // เครื่องอื่นที่ค้างล็อกอินอยู่ต้องใช้รหัสใหม่
      say('เปลี่ยนรหัสผ่านแล้ว กำลังเข้าสู่ระบบ…');
      const { data } = await sb.auth.getSession();
      await enter(data.session);
      location.replace('#home');
    } catch (err) { say(thaiErr(err), true); } finally { settingPass = false; btn.disabled = false; }
  };
}
function accountView() {
  $('#app').innerHTML = `<h1>บัญชีของฉัน</h1>
    <div class="card"><b>${esc(PROFILE.full_name || '')}</b><div class="small muted">${esc(ME.email)}${PROFILE.phone ? ' · ' + esc(PROFILE.phone) : ''}</div>
      <div style="margin-top:6px">${rolePill(PROFILE)}${isAdmin() ? ` <span class="small muted">${esc(adminText(PROFILE))}</span>` : ''}</div></div>
    <h2 class="sec-h">สิทธิ์การใช้งาน</h2>
    ${courses(SHEETS).map((c) => {
      const sh = SHEETS.filter((s) => s.course === c), ok = sh.filter((s) => s.allowed), i = cinfo(c);
      const soon = ok.filter((s) => s.expires).sort((a, b) => new Date(a.expires) - new Date(b.expires))[0];
      const txt = isAdmin() ? 'แอดมิน เปิดได้ทุกชุด' : !ok.length ? (sh.some((s) => s.expires) ? 'หมดอายุแล้ว · ติดต่อแอดมิน' : 'ยังไม่ได้รับสิทธิ์ · ติดต่อแอดมิน')
        : (ok.length < sh.length ? `เปิดได้ ${ok.length}/${sh.length} ชุด · ` : '') + (soon ? accessText(soon) : '');
      return `<a class="urow${ok.length ? '' : ' locked'}" href="#course/${esc(c)}" style="text-decoration:none"><span class="x"><b>${esc(i.code && i.code !== 'ภาค ข.' ? i.code + ' ' + i.name : courseName(c))}</b><small>${esc(txt)}</small></span>${ic('chev', 20)}</a>`;
    }).join('')}
    <div class="card"><b>ต้องการต่ออายุหรือเปิดวิชาเพิ่ม?</b><div class="small muted" style="margin-bottom:10px">ติดต่อแอดมินทาง LINE ID ${esc(CONTACT.line)}</div><div class="row">${lineBtn()}<a class="btn" href="#contact">หน้าติดต่อ</a></div></div>
    <button class="btn block" id="out">ออกจากระบบ</button>`;
  $('#out').onclick = async () => { await sb.auth.signOut(); location.hash = 'login'; };
}

/* ---------- admin ---------- */
const ADMIN_TABS = (cur) => `<div class="row" style="margin-bottom:12px"><button class="btn ${cur === 'users' ? 'pri' : 'ghost'}" data-go="admin">สมาชิก</button><button class="btn ${cur === 'content' ? 'pri' : 'ghost'}" data-go="admin/content">เนื้อหาและ PDF</button></div>`;
async function adminView(tab) {
  if (tab === 'content') return adminContent();
  $('#app').innerHTML = `<h1>จัดการสมาชิก</h1>${ADMIN_TABS('users')}<p class="loading">กำลังโหลด…</p>`;
  /* ดึงรายการชุดใหม่ทุกครั้ง ไม่ใช้ SHEETS ที่โหลดตอนเปิดเว็บ วิชาที่เพิ่งเพิ่มจะได้ขึ้นทันที */
  const [p, a, sh] = await Promise.all([sb.from('profiles').select('*').order('created_at', { ascending: false }), sb.from('access').select('*'), sb.from('sheets').select('sheet,title,course').order('ord')]);
  const bad = p.error || a.error || sh.error;
  if (bad) { $('#app').innerHTML += `<div class="card empty">${esc(bad.message)}</div>`; return; }
  const sheets = sh.data.map((s) => ({ ...s, course: s.course || 'exam-b' }));
  const now = Date.now();
  const users = p.data.map((u) => {
    const acc = a.data.filter((r) => r.user_id === u.id);
    const active = acc.filter((r) => new Date(r.expires_at) > now);
    const st = adminOn(u) ? 'admin' : active.length ? 'active' : acc.length ? 'expired' : 'pending';
    return { u, acc, active, st };
  });
  const order = { pending: 0, expired: 1, active: 2, admin: 3 };
  users.sort((x, y) => order[x.st] - order[y.st]);
  const label = { pending: ['รออนุมัติ', 'warn'], expired: ['หมดอายุ', 'fail'], active: ['ใช้งานอยู่', 'pass'], admin: ['แอดมิน', 'muted'] };
  const cnt = (k) => users.filter((x) => x.st === k).length;
  $('#app').innerHTML = `<h1>จัดการสมาชิก</h1>${ADMIN_TABS('users')}
    <p class="small muted">ทั้งหมด ${users.length} คน · รออนุมัติ ${cnt('pending')} · ใช้งานอยู่ ${cnt('active')} · หมดอายุ ${cnt('expired')} · แอดมิน ${cnt('admin')}</p>
    <input id="q" class="search" placeholder="ค้นหาชื่อ อีเมล หรือเบอร์โทร">
    <div id="ul">${users.map((x, i) => {
      const until = x.active.length ? x.active.reduce((m, r) => (r.expires_at > m ? r.expires_at : m), x.active[0].expires_at) : null;
      const adm = x.u.is_admin ? (adminOn(x.u) ? adminText(x.u) : 'แอดมินหมดอายุเมื่อ ' + fmtDay(x.u.admin_until)) : '';
      return `<button class="topic urow" data-i="${i}" data-s="${esc(((x.u.full_name || '') + ' ' + (x.u.email || '') + ' ' + (x.u.phone || '')).toLowerCase())}"><span style="flex:1">
        <b>${esc(x.u.full_name || '(ไม่ระบุชื่อ)')}</b> ${rolePill(x.u)}${x.st !== 'admin' ? ` <span class="pill st-${x.st}">${label[x.st][0]}</span>` : ''}
        <div class="meta">${esc(x.u.email || '')}${x.u.phone ? ' · ' + esc(x.u.phone) : ''}</div>
        <div class="meta">สมัคร ${fmtDay(x.u.created_at)}${x.active.length ? ` · เปิด ${x.active.length} ชุด ถึง ${untilDay(until)}` : ''}${adm ? ' · ' + esc(adm) : ''}</div></span><span>›</span></button>`;
    }).join('') || '<div class="card empty">ยังไม่มีสมาชิก</div>'}</div>`;
  $('#q').oninput = (e) => { const t = e.target.value.trim().toLowerCase(); document.querySelectorAll('.urow').forEach((b) => (b.style.display = !t || b.dataset.s.includes(t) ? '' : 'none')); };
  document.querySelectorAll('.urow').forEach((b) => (b.onclick = () => grantModal(users[+b.dataset.i], sheets)));
}
function grantModal(x, sheets) {
  const now = Date.now();
  const has = (sh) => x.acc.find((r) => r.sheet === sh);
  const cs = courses(sheets), memberCs = cs.filter((c) => MEMBER_COURSES.has(c)), adminCs = cs.filter((c) => !MEMBER_COURSES.has(c));
  const row = (s) => {
    const r = has(s.sheet), on = r && new Date(r.expires_at) > now;
    return `<label class="opt"><input type="checkbox" class="gs" data-c="${esc(s.course)}" value="${esc(s.sheet)}" ${on ? 'checked' : ''}><span style="flex:1">${lab(s)}
        <div class="small muted">${r ? (on ? (isForever(r.expires_at) ? 'ใช้งานได้ตลอด' : 'ถึง ' + fmtDay(r.expires_at)) : 'หมดเมื่อ ' + fmtDay(r.expires_at)) : 'ยังไม่เคยเปิด'}</div></span></label>`;
  };
  const group = (c) => `<details class="gc" data-c="${esc(c)}"><summary><span><b>${esc(courseName(c))}</b><small class="muted gn"></small></span><button type="button" class="btn ghost allc" data-c="${esc(c)}">เลือกทั้งวิชา</button></summary>
    ${sheets.filter((s) => s.course === c).map(row).join('')}
    ${c === 'exam-b' ? '<p class="small muted">PDF รวมเล่มของวิชานี้เปิดให้อัตโนมัติเมื่อเลือกครบชีท 1–7</p>' : ''}</details>`;
  const canReset = x.u.id !== ME.id && !x.u.is_owner && (!x.u.is_admin || isOwner());   // กฎเดียวกับใน edge function
  openModal(`<h2 style="margin-top:0">${esc(x.u.full_name || x.u.email)} ${rolePill(x.u)}</h2>
    <p class="small muted" style="margin-top:-6px">${esc(x.u.email || '')}${x.u.phone ? ' · <a href="tel:' + esc(x.u.phone) + '">' + esc(x.u.phone) + '</a>' : ''}</p>
    ${adminOn(x.u) ? `<p class="small">บัญชีนี้มี${esc(adminText(x.u))} เปิดได้ทุกชุดอยู่แล้ว</p>` : x.u.is_admin ? `<p class="small fail">สิทธิ์แอดมินหมดอายุเมื่อ ${fmtDay(x.u.admin_until)}</p>` : ''}
    <div class="spread"><b>เลือกชุดที่ให้เปิด</b><button class="btn ghost" id="all" style="min-height:34px;padding:4px 10px">เลือกภาค ข. ทั้งหมด</button></div>
    <p class="small muted">แตะชื่อวิชาเพื่อเลือกทีละชุด</p>
    ${memberCs.map(group).join('')}
    ${adminCs.length ? `<p class="small muted" style="margin:14px 0 4px"><b>เห็นเฉพาะแอดมิน</b> · เปิดสิทธิ์ไว้ได้ แต่สมาชิกทั่วไปจะยังไม่เห็นวิชาเหล่านี้</p>${adminCs.map(group).join('')}` : ''}
    <b>ใช้ได้กี่วัน (นับจากวันนี้)</b>
    <label class="opt"><input type="checkbox" id="forever"><span style="flex:1"><b>ใช้งานได้ตลอด</b><div class="small muted">ไม่มีวันหมดอายุ จนกว่าแอดมินจะปิดสิทธิ์</div></span></label>
    <div class="row" style="margin:6px 0">${[7, 30, 60, 90, 180, 365].map((d) => `<button class="btn ghost dd" data-d="${d}" style="min-height:36px;padding:4px 12px">${d}</button>`).join('')}</div>
    <input id="days" type="number" min="1" max="3650" value="30" class="search" inputmode="numeric">
    <p class="small muted" id="till"></p>
    <p id="gmsg" class="small"></p>
    <div class="row end"><button class="btn ghost" id="mx">ปิด</button><button class="btn pri" id="save">บันทึกสิทธิ์</button></div>
    <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
    ${canReset ? `<b>สมาชิกลืมรหัสผ่าน</b>
    <div class="small muted">ตรวจก่อนว่าเป็นเจ้าของบัญชีจริง เช่น เทียบเบอร์โทรที่สมัคร แล้วสร้างลิงก์ส่งให้ทาง LINE ลิงก์ใช้ได้ครั้งเดียวและมีเวลาจำกัด</div>
    <div class="row" style="margin-top:8px"><button class="btn ghost" id="rlink">สร้างลิงก์ตั้งรหัสใหม่</button></div>
    <div id="rout"></div>
    <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">` : ''}
    <div class="row"><button class="btn ghost" id="revoke" style="color:var(--bad)">ปิดสิทธิ์ทั้งหมด</button></div>
    ${isOwner() && x.u.id !== ME.id && !x.u.is_owner ? `<hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
    <b>${x.u.is_admin ? 'ตั้งค่าแอดมิน' : 'แต่งตั้งเป็นแอดมิน'}</b>
    <div class="small muted">แอดมินจัดการสมาชิกและเนื้อหาได้ทั้งหมด แต่แต่งตั้งแอดมินคนอื่นไม่ได้ (เฉพาะคุณ)</div>
    <label class="opt"><input type="checkbox" id="aforever" ${x.u.is_admin && !x.u.admin_until ? 'checked' : ''}><span style="flex:1"><b>เป็นแอดมินได้ตลอด</b><div class="small muted">ไม่มีวันหมดอายุ จนกว่าคุณจะถอน</div></span></label>
    <div class="row" style="margin:6px 0">${[7, 30, 90, 180, 365].map((d) => `<button class="btn ghost add" data-d="${d}" style="min-height:36px;padding:4px 12px">${d}</button>`).join('')}</div>
    <input id="adays" type="number" min="1" max="3650" value="${x.u.admin_until && adminOn(x.u) ? Math.max(1, daysLeft(x.u.admin_until)) : 30}" class="search" inputmode="numeric" aria-label="เป็นแอดมินได้กี่วัน">
    <p class="small muted" id="atill"></p>
    <div class="row">${x.u.is_admin ? '<button class="btn ghost" id="unadmin" style="color:var(--bad)">ถอนสิทธิ์แอดมิน</button>' : ''}<button class="btn pri" id="mkadmin">${x.u.is_admin ? 'บันทึกสิทธิ์แอดมิน' : 'แต่งตั้งเป็นแอดมิน'}</button></div>` : ''}`);
  const upd = () => {
    const f = $('#forever').checked, d = +$('#days').value || 0;
    $('#days').disabled = f; document.querySelectorAll('.dd').forEach((b) => (b.disabled = f));
    $('#till').textContent = f ? 'ใช้งานได้ตลอด ไม่มีวันหมดอายุ' : d > 0 ? 'หมดอายุวันที่ ' + fmtDay(Date.now() + d * 86400000) : '';
  };
  upd(); $('#days').oninput = upd; $('#forever').onchange = upd;
  document.querySelectorAll('.dd').forEach((b) => (b.onclick = () => { $('#days').value = b.dataset.d; upd(); }));
  const count = () => document.querySelectorAll('.gc').forEach((g) => {
    const all = [...g.querySelectorAll('.gs')], n = all.filter((c) => c.checked).length;
    g.querySelector('.gn').textContent = `เลือก ${n}/${all.length} ชุด`;
    g.querySelector('.allc').textContent = n === all.length ? 'ไม่เลือก' : 'เลือกทั้งวิชา';
  });
  count();
  document.querySelectorAll('.gs').forEach((c) => (c.onchange = count));
  $('#all').onclick = () => { document.querySelectorAll('.gs').forEach((c) => { if (MEMBER_COURSES.has(c.dataset.c)) c.checked = true; }); count(); };
  document.querySelectorAll('.allc').forEach((b) => (b.onclick = (e) => {
    e.preventDefault();
    const all = [...document.querySelectorAll('.gs[data-c="' + b.dataset.c + '"]')], on = !all.every((c) => c.checked);
    all.forEach((c) => (c.checked = on)); count();
  }));
  $('#mx').onclick = closeModal;
  if (canReset) $('#rlink').onclick = () => makeResetLink(x.u);
  const done = (err) => { if (err) { $('#gmsg').textContent = err.message; $('#gmsg').className = 'small fail'; return; } closeModal(); adminView(); };
  $('#save').onclick = async () => {
    const days = +$('#days').value, forever = $('#forever').checked;
    if (!forever && !(days > 0)) { $('#gmsg').textContent = 'ใส่จำนวนวันก่อน หรือติ๊ก ใช้งานได้ตลอด'; return; }
    const exp = forever ? FOREVER : new Date(Date.now() + days * 86400000).toISOString();
    const on = [...document.querySelectorAll('.gs')].filter((c) => c.checked).map((c) => c.value);
    const off = sheets.map((s) => s.sheet).filter((s) => !on.includes(s) && has(s));
    $('#save').disabled = true;
    if (on.length) { const { error } = await sb.from('access').upsert(on.map((sheet) => ({ user_id: x.u.id, sheet, expires_at: exp, granted_at: new Date().toISOString() }))); if (error) return done(error); }
    if (off.length) { const { error } = await sb.from('access').delete().eq('user_id', x.u.id).in('sheet', off); if (error) return done(error); }
    done();
  };
  $('#revoke').onclick = async () => { if (!confirm('ปิดสิทธิ์ทุกชุดของสมาชิกคนนี้?')) return; const { error } = await sb.from('access').delete().eq('user_id', x.u.id); done(error); };
  if (!$('#mkadmin')) return;
  const aupd = () => {
    const f = $('#aforever').checked, d = +$('#adays').value || 0;
    $('#adays').disabled = f; document.querySelectorAll('.add').forEach((b) => (b.disabled = f));
    $('#atill').textContent = f ? 'เป็นแอดมินได้ตลอด' : d > 0 ? 'สิทธิ์แอดมินหมดวันที่ ' + fmtDay(Date.now() + d * 86400000) : '';
  };
  aupd(); $('#adays').oninput = aupd; $('#aforever').onchange = aupd;
  document.querySelectorAll('.add').forEach((b) => (b.onclick = () => { $('#adays').value = b.dataset.d; aupd(); }));
  $('#mkadmin').onclick = async () => {
    const f = $('#aforever').checked, d = +$('#adays').value;
    if (!f && !(d > 0)) { $('#gmsg').textContent = 'ใส่จำนวนวันที่เป็นแอดมิน หรือติ๊ก เป็นแอดมินได้ตลอด'; $('#gmsg').className = 'small fail'; return; }
    const until = f ? null : new Date(Date.now() + d * 86400000).toISOString();
    if (!confirm(`ให้ ${x.u.full_name || x.u.email} เป็นแอดมิน${f ? 'ตลอด' : ' ' + d + ' วัน (ถึง ' + fmtDay(until) + ')'}?`)) return;
    const { error } = await sb.from('profiles').update({ is_admin: true, admin_until: until }).eq('id', x.u.id); done(error);
  };
  if ($('#unadmin')) $('#unadmin').onclick = async () => {
    if (!confirm('ถอนสิทธิ์แอดมินของคนนี้?')) return;
    const { error } = await sb.from('profiles').update({ is_admin: false, admin_until: null }).eq('id', x.u.id); done(error);
  };
}
async function makeResetLink(u) {
  const btn = $('#rlink'), out = $('#rout');
  btn.disabled = true; out.innerHTML = '<p class="small muted">กำลังสร้างลิงก์…</p>';
  const { data, error } = await sb.functions.invoke('admin-reset-link', { body: { user_id: u.id } });
  if (!out.isConnected) return;
  btn.disabled = false;
  if (error || !data || !data.token) {
    let m = 'สร้างลิงก์ไม่สำเร็จ ลองใหม่อีกครั้ง';
    try { m = (await error.context.json()).error || m; } catch (e) {}
    out.innerHTML = `<p class="small fail">${esc(m)}</p>`; return;
  }
  const url = `${location.origin}${location.pathname}#reset/${data.token}`;
  const text = `ลิงก์ตั้งรหัสผ่านใหม่ ห้องฝึกหมีน้อย\nบัญชี: ${data.email}\n${url}\nใช้ได้ครั้งเดียวและมีเวลาจำกัด ห้ามส่งต่อให้คนอื่น`;
  out.innerHTML = `<textarea class="search" id="rtext" rows="5" readonly style="margin-top:8px;font-size:14px" aria-label="ข้อความพร้อมลิงก์">${esc(text)}</textarea>
    <div class="row" style="margin-top:8px"><button class="btn pri" id="rcopy">${ic('copy', 18)}คัดลอกข้อความ</button></div>
    <p class="small muted">วางส่งให้สมาชิกใน LINE ถ้าสร้างลิงก์ใหม่ ลิงก์เก่าจะใช้ไม่ได้</p>`;
  $('#rcopy').onclick = async () => {
    try { await navigator.clipboard.writeText(text); $('#rcopy').textContent = 'คัดลอกแล้ว ✓'; }
    catch (e) { $('#rtext').focus(); $('#rtext').select(); }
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
      <div id="flist" class="small muted"></div></div>
    <div class="card"><b>3. ไฟล์วิชาเรียน (โฟลเดอร์)</b>
      <p class="small muted">อัปโหลดไฟล์วิชาเรียนแยกตามโฟลเดอร์ เช่น มสธ. › 41215, 41216</p>
      <button class="btn pri" data-go="files">📁 เปิดหน้าไฟล์วิชาเรียน</button></div>`;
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
  const { data, error } = await sb.storage.from('pdf').list('', { limit: 1000 });
  const el = $('#flist'); if (!el) return;
  el.innerHTML = error ? esc(error.message) : data.filter((f) => f.id).length ? 'ไฟล์ในระบบ: ' + data.filter((f) => f.id).map((f) => esc(f.name)).join(', ') : 'ยังไม่มีไฟล์ PDF';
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


/* ---------- กล่องข้อความ สมาชิก <-> แอดมิน (ปุ่มมุมขวาล่าง) ---------- */
const chTime = (t) => new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const chText = (t) => esc(t).replace(/\n/g, '<br>');
function chBadge() {
  const fab = $('#fab'); if (!fab) return;
  let b = fab.querySelector('.badge');
  if (!CH.unread) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('b'); b.className = 'badge'; fab.appendChild(b); }
  b.textContent = CH.unread > 99 ? '99+' : CH.unread;
}
async function chCount() {
  if (!ME || !sb) { CH.unread = 0; return chBadge(); }
  if (isAdmin()) {
    const { data } = await sb.rpc('support_inbox');
    CH.inbox = data || []; CH.unread = CH.inbox.reduce((n, x) => n + (x.unread || 0), 0);
  } else {
    const { count } = await sb.from('support_messages').select('id', { count: 'exact', head: true }).eq('user_id', ME.id).eq('from_admin', true).eq('seen', false);
    CH.unread = count || 0;
  }
  chBadge();
}
function chStart() {
  if (!sb || !ME) return;
  chCount();
  CH.sub = sb.channel('support-' + ME.id)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages' }, (ev) => chIncoming(ev.new))
    .subscribe();
}
function chStop() {
  if (CH.sub && sb) sb.removeChannel(CH.sub);
  CH.sub = null; CH.msgs = []; CH.inbox = []; CH.with = null; CH.unread = 0; chBadge();
  if (CH.open) chClose();
}
function chIncoming(m) {
  const who = isAdmin() ? CH.with : ME.id;
  if (CH.open && who && m.user_id === who) {
    if (!CH.msgs.some((x) => x.id === m.id)) CH.msgs.push(m);
    if (m.from_admin !== isAdmin()) sb.rpc('support_mark_seen', { p_user: m.user_id });
    chRenderMsgs();
  } else if (m.from_admin !== isAdmin()) {
    if (CH.open && isAdmin() && !CH.with) chCount().then(chDraw); else { CH.unread++; chBadge(); }
  }
}
function chOpen() {
  const el = $('#chat'); if (!el) return;
  CH.open = true; el.hidden = false;
  const fab = $('#fab'); if (fab) { fab.hidden = true; fab.setAttribute('aria-expanded', 'true'); }
  if (!ME) { CH.with = null; return chDraw(); }
  if (isAdmin()) { CH.with = null; chDraw(); chCount().then(chDraw); }
  else chLoad(ME.id);
}
function chClose() {
  chRecStop(false);
  CH.open = false;
  const el = $('#chat'); if (el) el.hidden = true;
  const fab = $('#fab'); if (fab) { fab.setAttribute('aria-expanded', 'false'); fab.hidden = document.body.classList.contains('focus'); }
}
async function chLoad(uid) {
  CH.with = uid; CH.msgs = []; CH.busy = true; chDraw();
  const { data, error } = await sb.from('support_messages').select('*').eq('user_id', uid).order('created_at').limit(300);
  CH.busy = false; CH.msgs = data || [];
  chDraw(error && 'โหลดข้อความไม่สำเร็จ ลองใหม่อีกครั้ง');
  await sb.rpc('support_mark_seen', { p_user: uid });
  chCount();
}
const CH_EMOJI = '😀 😂 🥹 😊 😍 🥰 😉 😎 🤔 😅 😭 😢 😡 😴 🤯 🥳 👍 👎 👏 🙏 💪 👌 ✌️ 🤝 ❤️ 💛 💚 💙 🔥 ✨ 🎉 💯 ✅ ❌ ⚠️ ❓ 📚 📖 📝 ✏️ 📌 📎 ⏰ 📅 🎯 🏆 🐻 🧸'.split(' ');
const CH_STICKERS = [['🐻', 'สวัสดีครับ'], ['🙏', 'ขอบคุณมาก'], ['💪', 'สู้ ๆ นะ'], ['📚', 'อ่านอยู่'], ['✅', 'ได้เลย'], ['🎉', 'สอบผ่านแล้ว!'], ['🤔', 'สงสัยนิดนึง'], ['😭', 'ทำไม่ได้'], ['⏰', 'รอแป๊บนะ'], ['❤️', 'รักเลย'], ['🏆', 'เก่งมาก'], ['🧸', 'ฝันดีนะ']];
const CH_MAX = 10 * 1024 * 1024;
const chSize = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
const chPreview = (x) => ({ image: '📷 รูปภาพ', voice: '🎤 ข้อความเสียง', file: '📎 ไฟล์', sticker: (String(x.last_body).split('|')[0] || '') + ' สติกเกอร์' }[x.last_kind] || String(x.last_body || '').slice(0, 80));
CH.urls = {}; CH.tray = null; CH.rec = null;
function chBubble(m, admin) {
  const mine = m.from_admin === !!admin;
  const who = !admin && m.from_admin ? '<small class="who">แอดมิน</small>' : '';
  const tm = `<small class="tm">${chTime(m.created_at)}${mine && m.seen ? ' · อ่านแล้ว' : ''}</small>`;
  const k = m.kind || 'text', p = esc(m.file_path || '');
  if (k === 'sticker') { const [e, t] = String(m.body).split('|'); return `<div class="mb stk ${mine ? 'me' : 'them'}">${who}<span class="e">${esc(e)}</span>${t ? `<span class="c">${esc(t)}</span>` : ''}${tm}</div>`; }
  let inner;
  if (k === 'image') inner = `<a class="img" data-p="${p}" target="_blank" rel="noopener"><img data-p="${p}" alt="${esc(m.file_name || 'รูปภาพ')}"></a>`;
  else if (k === 'voice') inner = `<audio controls preload="metadata" data-p="${p}"></audio>`;
  else if (k === 'file') inner = `<a class="fl" data-p="${p}" target="_blank" rel="noopener" download="${esc(m.file_name || 'file')}">${ic('doc', 22)}<span><b>${esc(m.file_name || 'ไฟล์')}</b><small>${m.file_size ? chSize(m.file_size) : ''}</small></span></a>`;
  else inner = '';
  const cap = m.body && k !== 'text' ? `<div>${chText(m.body)}</div>` : k === 'text' ? chText(m.body) : '';
  return `<div class="mb ${k !== 'text' ? 'media ' : ''}${mine ? 'me' : 'them'}">${who}${inner}${cap}${tm}</div>`;
}
async function chSign(root) {
  const els = [...root.querySelectorAll('[data-p]')].filter((e) => e.dataset.p);
  const need = [...new Set(els.map((e) => e.dataset.p).filter((p) => !CH.urls[p]))];
  if (need.length) {
    const { data } = await sb.storage.from('chat').createSignedUrls(need, 3600);
    (data || []).forEach((x) => { if (x.signedUrl) CH.urls[x.path] = x.signedUrl; });
  }
  els.forEach((e) => { const u = CH.urls[e.dataset.p]; if (!u) return; if (e.tagName === 'A') e.href = u; else e.src = u; });
}
function chRenderMsgs(err) {
  const box = $('#chm'); if (!box) return;
  const admin = ME && isAdmin();
  box.innerHTML = (admin ? '' : `<div class="mb sys">ส่งข้อความ รูป ไฟล์ สติกเกอร์ หรือข้อความเสียงถึงแอดมินได้เลย แอดมินจะตอบกลับในกล่องนี้</div>`)
    + CH.msgs.map((m) => chBubble(m, admin)).join('')
    + (CH.busy ? `<div class="mb sys">${esc(CH.busy === true ? 'กำลังโหลด…' : CH.busy)}</div>` : '')
    + (err ? `<div class="mb err">${esc(err)}</div>` : '');
  box.querySelectorAll('img').forEach((i) => i.addEventListener('load', () => (box.scrollTop = box.scrollHeight), { once: true }));
  box.scrollTop = box.scrollHeight;
  chSign(box);
}
function chDraw(err) {
  const el = $('#chat'); if (!el || !CH.open) return;
  const admin = ME && isAdmin();
  const peer = admin && CH.with ? CH.inbox.find((x) => x.user_id === CH.with) : null;
  const title = !admin ? 'ข้อความถึงแอดมิน' : CH.with ? esc((peer && (peer.full_name || peer.email)) || 'สมาชิก') : 'กล่องข้อความสมาชิก';
  const sub = !admin ? 'แอดมินจะตอบกลับในกล่องนี้' : CH.with ? esc((peer && peer.email) || '') : `${CH.inbox.length} บทสนทนา`;
  const back = admin && CH.with ? `<button class="x" type="button" id="chb" aria-label="กลับไปกล่องข้อความ">${ic('back', 22)}</button>` : `<img src="logo.jpg" alt="">`;
  let body = '', form = '';
  if (!ME) {
    body = `<div class="cm-empty"><b>เข้าสู่ระบบเพื่อส่งข้อความหาแอดมิน</b><p>ถามเรื่องสมัคร เปิดวิชา ต่ออายุ หรือแจ้งข้อสอบผิดได้ในกล่องนี้ แอดมินจะตอบกลับในเว็บ</p>
      <div class="row" style="justify-content:center"><a class="btn pri" href="#login">เข้าสู่ระบบ</a><a class="btn" href="#register">สมัครสมาชิก</a></div>
      <p class="small">หรือทัก <a href="${LINE_URL}" target="_blank" rel="noopener">LINE ${esc(CONTACT.line)}</a></p></div>`;
  } else if (admin && !CH.with) {
    body = CH.inbox.length ? CH.inbox.map((x) => `<button class="cm-row${x.unread ? ' new' : ''}" type="button" data-u="${esc(x.user_id)}">
        <span class="t"><b>${esc(x.full_name || x.email || 'สมาชิก')}</b><small>${chTime(x.last_at)}</small></span>
        <span class="p">${x.last_from_admin ? 'คุณ: ' : ''}${esc(chPreview(x))}</span>${x.unread ? `<i>${x.unread}</i>` : ''}</button>`).join('')
      : '<div class="cm-empty"><p>ยังไม่มีข้อความจากสมาชิก</p></div>';
  } else {
    form = `<div class="tray" id="chtray" hidden></div>
      <div class="recbar" id="chrec" hidden><button type="button" class="tb" id="chrx" aria-label="ยกเลิกเสียง">${ic('trash', 20)}</button><span class="dot"></span><span id="chrt">0:00</span><span class="muted small">กำลังอัดเสียง…</span><button type="button" class="go" id="chrs" aria-label="ส่งข้อความเสียง">${ic('send', 20)}</button></div>
      <form id="chf">
        <button type="button" class="tb" id="chimg" aria-label="ส่งรูป">${ic('image', 22)}</button>
        <button type="button" class="tb" id="chfile" aria-label="แนบไฟล์">${ic('clip', 22)}</button>
        <button type="button" class="tb" id="chstk" aria-label="สติกเกอร์">${ic('sticker', 22)}</button>
        <div class="ta"><textarea id="cht" rows="1" maxlength="2000" placeholder="พิมพ์ข้อความ…" aria-label="พิมพ์ข้อความ"></textarea>
          <button type="button" class="tb in" id="chemo" aria-label="อิโมจิ">${ic('smile', 22)}</button></div>
        <button type="button" class="go" id="chmic" aria-label="อัดข้อความเสียง">${ic('mic', 20)}</button>
        <button type="submit" class="go" id="chs" aria-label="ส่ง" hidden>${ic('send', 20)}</button>
        <input type="file" id="chpi" accept="image/*" multiple hidden><input type="file" id="chpf" multiple hidden>
      </form>`;
  }
  const keep = $('#cht') ? $('#cht').value : '';
  CH.tray = null;
  el.innerHTML = `<div class="ah">${back}<div><b>${title}</b><small>${sub}</small></div>
      <button class="x" type="button" id="chx" aria-label="ปิด">${ic('x', 22)}</button></div>
    <div class="am" id="chm" aria-live="polite">${body}${err && !form ? `<div class="mb err">${esc(err)}</div>` : ''}</div>${form}`;
  $('#chx').onclick = chClose;
  if ($('#chb')) $('#chb').onclick = () => { chRecStop(false); CH.with = null; chDraw(); chCount().then(chDraw); };
  el.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => chLoad(b.dataset.u)));
  el.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', chClose));
  if (form) { chRenderMsgs(err); chBindComposer(keep); }
}
function chBindComposer(keep) {
  const ta = $('#cht');
  const sync = () => { const has = !!ta.value.trim(); $('#chs').hidden = !has; $('#chmic').hidden = has; };
  ta.value = keep; sync();
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; sync(); });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && window.matchMedia('(min-width:600px)').matches) { e.preventDefault(); chSend(); } });
  ta.addEventListener('focus', () => chTray(null));
  $('#chf').onsubmit = (e) => { e.preventDefault(); chSend(); };
  $('#chimg').onclick = () => $('#chpi').click();
  $('#chfile').onclick = () => $('#chpf').click();
  $('#chpi').onchange = (e) => { chUpload([...e.target.files]); e.target.value = ''; };
  $('#chpf').onchange = (e) => { chUpload([...e.target.files]); e.target.value = ''; };
  $('#chemo').onclick = () => chTray('emoji');
  $('#chstk').onclick = () => chTray('sticker');
  $('#chmic').onclick = chRecStart;
  $('#chrx').onclick = () => chRecStop(false);
  $('#chrs').onclick = () => chRecStop(true);
  if (window.matchMedia('(min-width:600px)').matches) setTimeout(() => ta.focus(), 30);
}
function chTray(kind) {
  const tr = $('#chtray'); if (!tr) return;
  CH.tray = CH.tray === kind ? null : kind;
  tr.hidden = !CH.tray;
  if (CH.tray === 'emoji') {
    tr.className = 'tray emo';
    tr.innerHTML = CH_EMOJI.map((e) => `<button type="button" data-e="${e}">${e}</button>`).join('');
    tr.querySelectorAll('[data-e]').forEach((b) => (b.onclick = () => {
      const ta = $('#cht'), s = ta.selectionStart ?? ta.value.length, t = ta.selectionEnd ?? s;
      ta.value = ta.value.slice(0, s) + b.dataset.e + ta.value.slice(t);
      ta.selectionStart = ta.selectionEnd = s + b.dataset.e.length;
      ta.dispatchEvent(new Event('input'));
    }));
  } else if (CH.tray === 'sticker') {
    tr.className = 'tray stks';
    tr.innerHTML = CH_STICKERS.map(([e, t], i) => `<button type="button" data-s="${i}"><span class="e">${e}</span><span class="c">${esc(t)}</span></button>`).join('');
    tr.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { const [e, t] = CH_STICKERS[b.dataset.s]; chTray(null); chPost({ kind: 'sticker', body: e + '|' + t }); }));
  }
}
async function chPost(extra) {
  const row = Object.assign({ user_id: CH.with, body: '', sender: ME.id, from_admin: isAdmin(), kind: 'text' }, extra);
  const { data, error } = await sb.from('support_messages').insert(row).select().single();
  if (error) { chRenderMsgs('ส่งไม่สำเร็จ: ' + error.message); return false; }
  if (!CH.msgs.some((x) => x.id === data.id)) CH.msgs.push(data);
  chRenderMsgs();
  return true;
}
async function chSend() {
  const ta = $('#cht'); const text = (ta.value || '').trim();
  if (!text || !CH.with || $('#chs').disabled) return;
  $('#chs').disabled = true;
  const ok = await chPost({ body: text });
  const b = $('#chs'); if (b) b.disabled = false;
  if (ok) { ta.value = ''; ta.style.height = 'auto'; ta.dispatchEvent(new Event('input')); }
}
async function chUpload(files, kindOverride) {
  for (const f of files) {
    if (f.size > CH_MAX) { chRenderMsgs(`"${f.name}" ใหญ่เกิน 10 MB`); continue; }
    const kind = kindOverride || (/^image\//.test(f.type) ? 'image' : 'file');
    const ext = ((f.name || '').match(/\.([a-z0-9]{1,8})$/i) || [, kind === 'voice' ? 'webm' : 'bin'])[1].toLowerCase();
    const path = `${CH.with}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    CH.busy = kind === 'voice' ? 'กำลังส่งข้อความเสียง…' : `กำลังส่ง ${f.name || 'ไฟล์'}…`; chRenderMsgs();
    const up = await sb.storage.from('chat').upload(path, f, { contentType: f.type || 'application/octet-stream' });
    CH.busy = false;
    if (up.error) { chRenderMsgs('อัปโหลดไม่สำเร็จ: ' + up.error.message); continue; }
    await chPost({ kind, file_path: path, file_name: f.name || (kind === 'voice' ? 'ข้อความเสียง' : 'ไฟล์'), file_size: f.size, file_type: f.type || null });
  }
}
async function chRecStart() {
  if (!navigator.mediaDevices || !window.MediaRecorder) return chRenderMsgs('เครื่องนี้อัดเสียงในเว็บไม่ได้');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { return chRenderMsgs('ไม่ได้รับอนุญาตให้ใช้ไมโครโฟน'); }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
  const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const chunks = []; const t0 = Date.now();
  CH.rec = { mr, stream, chunks, send: false, timer: null };
  mr.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
  mr.onstop = () => {
    stream.getTracks().forEach((t) => t.stop()); clearInterval(CH.rec && CH.rec.timer);
    const send = CH.rec && CH.rec.send; CH.rec = null;
    if ($('#chrec')) { $('#chrec').hidden = true; $('#chf').hidden = false; }
    if (!send || !chunks.length) return;
    const mime = (mr.mimeType || type || 'audio/webm').split(';')[0];
    const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
    const file = new File([new Blob(chunks, { type: mime })], `ข้อความเสียง.${ext}`, { type: mime });
    chUpload([file], 'voice');
  };
  mr.start();
  chTray(null); $('#chf').hidden = true; $('#chrec').hidden = false;
  const tick = () => { const s = Math.floor((Date.now() - t0) / 1000); if ($('#chrt')) $('#chrt').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s >= 120) chRecStop(true); };
  tick(); CH.rec.timer = setInterval(tick, 500);
}
function chRecStop(send) {
  if (!CH.rec) return;
  CH.rec.send = send;
  if (CH.rec.mr.state !== 'inactive') CH.rec.mr.stop();
}
document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#fab')) chOpen(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && CH.open) chClose(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
