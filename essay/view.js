/* ข้อสอบอัตนัยจำลอง + ส่งงาน (#essay) วิชา 41215
   โจทย์ ธงคำตอบ และตัวบทอยู่ในตาราง content แถว read-41215-essay ส่วนงานที่ส่งอยู่ในตาราง essay_submissions */
(() => {
  const SH = '41215-essay';
  const HOT = new Set(['1299', '1310', '1311', '1312', '1336', '1349', '1375', '1377', '1378', '1381', '1382', '1385']);
  const GROUPS = [
    ['act', 'กิจกรรมของอาจารย์ (ทรัพย์)'],
    ['own', 'กรรมสิทธิ์ · สร้างบ้านในที่ดินคนอื่น · ทางจำเป็น'],
    ['pos', 'สิทธิครอบครอง · ครอบครองปรปักษ์'],
    ['reg', 'การได้มาและการจดทะเบียน'],
    ['ser', 'ภาระจำยอม'],
    ['mix', 'ข้อผสมหลายเรื่อง (ยาก)'],
    ['tort', 'กิจกรรมละเมิด'],
  ];
  const TABS = [['', 'โจทย์'], ['sets', 'สอบจับเวลา'], ['mine', 'งานที่ส่ง']];
  const PARTS = [['r', 'หลักกฎหมาย', 8], ['v', 'วินิจฉัย', 8], ['c', 'สรุป', 4]];
  const PARA = ['', 'วรรคหนึ่ง', 'วรรคสอง', 'วรรคสาม', 'วรรคสี่', 'วรรคห้า'];
  const LV = { 1: 'ง่าย', 2: 'ปานกลาง', 3: 'ยาก' };
  const BLANK = '(ไม่ได้ตอบ)';
  const MAX = 30000;
  let D = null, filter = 'all', gradeAll = false;

  const mem = () => { S.essay = S.essay || {}; S.essay.draft = S.essay.draft || {}; S.essay.sec = S.essay.sec || {}; return S.essay; };
  const byId = (id) => D.essays.find((x) => x.id === id);
  const setBy = (id) => D.sets.find((x) => x.id === id);
  const total = (s) => (s ? PARTS.reduce((a, [k]) => a + (+s[k] || 0), 0) : null);
  const table = () => sb.from('essay_submissions');
  const here = (h) => location.hash === '#' + h;
  const mins = (sec) => (sec < 60 ? 'ไม่ถึง 1 นาที' : Math.round(sec / 60) + ' นาที');
  const para = (t) => esc(t).split('\n').map((x) => `<p>${x}</p>`).join('');

  /* ข้อความวินิจฉัย: **ตัวหนา** และบรรทัดที่ขึ้นต้นด้วย "- " เป็นรายการ */
  function rich(t) {
    let out = '', li = '';
    for (const x of String(t).split('\n')) {
      if (x.startsWith('- ')) { li += `<li>${fmt(x.slice(2))}</li>`; continue; }
      if (li) { out += `<ul>${li}</ul>`; li = ''; }
      out += `<p>${fmt(x)}</p>`;
    }
    return out + (li ? `<ul>${li}</ul>` : '');
  }
  function lawBlock(ref, seen) {
    const [no, p] = ref.split('/'), all = D.law[no] || [];
    const text = seen.has(ref) ? null : p ? [all[p - 1]] : all;
    seen.add(ref);
    return `<div class="law-art"><b>มาตรา ${esc(no)}${p && all.length > 1 ? ' ' + PARA[p] : ''}</b>${text ? text.map((x) => `<p class="lawp">${esc(x)}</p>`).join('') : ' <span class="small muted">(ตัวบทเดียวกับประเด็นก่อน)</span>'}</div>`;
  }
  function keyHtml(e) {
    const seen = new Set();
    return `<div class="reader es-key"><h2 class="sec">ธงคำตอบ</h2>
      ${e.iss.map((i, k) => `<h4>ประเด็นที่ ${k + 1} ${esc(i.q)}</h4>
        <p class="part">หลักกฎหมาย</p>${i.law.map((x) => lawBlock(x, seen)).join('')}
        <p class="part">วินิจฉัย</p>${rich(i.a)}
        <blockquote><p><b>สรุป</b> ${fmt(i.c)}</p></blockquote>`).join('')}
      ${(e.tip || []).length ? `<h4>จุดที่ต้องระวัง</h4><ul>${e.tip.map((x) => `<li>${fmt(x)}</li>`).join('')}</ul>` : ''}
      <p class="note">โจทย์และธงแต่งขึ้นเพื่อฝึก ไม่ใช่ข้อสอบจริง${e.src ? ' · ที่มาโจทย์: ' + esc(e.src) : ''}</p></div>`;
  }
  const qHtml = (e, no) => `<div class="card es-q"><div class="qhead"><span>${no ? 'ข้อ ' + no + ' · ' : ''}20 คะแนน</span><span>${no ? '' : 'หน่วย ' + esc(e.u) + ' · ' + LV[e.lv]}</span></div>${para(e.q)}<p><b>${esc(e.ask)}</b></p></div>`;

  function shell(tab, html) {
    const tabs = isAdmin() ? TABS.concat([['grade', 'ตรวจงาน']]) : TABS;
    $('#app').innerHTML = backbar('ข้อสอบอัตนัยจำลอง', 'course/stou-41215', '41215 กฎหมายแพ่ง (ละเมิด / ทรัพย์)') +
      `<div class="row t41-tabs" style="margin-top:12px">${tabs.map(([k, l]) => `<a class="btn ${k === tab ? 'pri' : ''}" href="#essay${k ? '/' + k : ''}">${l}</a>`).join('')}</div>${html}`;
  }
  const fail = (e) => `<div class="card empty">โหลดงานที่ส่งไม่สำเร็จ<br><span class="small">${esc((e && e.message) || e)}</span><br><button class="btn" onclick="route()">ลองใหม่</button></div>`;
  async function get(q) { const { data, error } = await q; if (error) throw error; return data; }
  const COLS = 'id,user_id,essay_id,set_id,seconds,submitted_at,self_score,teacher_score,graded_at';
  const mine = () => get(table().select(COLS).eq('sheet', SH).eq('user_id', ME.id).order('submitted_at', { ascending: false }).limit(500));

  function scoreText(r) {
    const t = total(r.teacher_score), s = total(r.self_score);
    return t !== null ? `<span class="pill ok">ตรวจแล้ว ${t}/20</span>` : s !== null ? `<span class="pill">ให้คะแนนตัวเอง ${s}/20</span>` : '<span class="pill st-pending">รอตรวจ</span>';
  }

  /* ---------- รายการโจทย์ ---------- */
  function listView() {
    const m = mem(), run = m.run && setBy(m.run.set);
    shell('', `${run ? `<a class="topic" href="#essay/set/${run.id}"><span style="flex:1"><b>กำลังสอบค้างอยู่: ${esc(run.t)}</b><div class="meta">แตะเพื่อทำต่อ เวลายังเดินอยู่</div></span><span>›</span></a>` : ''}
      <details class="card"><summary><b>วิธีเขียนตอบให้ได้ 20 คะแนน</b></summary><ol class="small" style="margin:8px 0 0;padding-left:20px">
        <li><b>หลักกฎหมาย (8)</b> ยกถ้อยคำในมาตราเฉพาะส่วนที่ใช้ เลขมาตราและวรรคต้องถูก</li>
        <li><b>วินิจฉัย (8)</b> จับข้อเท็จจริงในโจทย์มาเทียบหลักเกณฑ์ทีละข้อ ห้ามกระโดดไปสรุป</li>
        <li><b>สรุป (4)</b> ตอบให้ตรงคำถามทุกคำถาม และบอกว่าตามมาตราใด</li></ol>
        <p class="note" style="margin:8px 0 0">สัดส่วน 8 / 8 / 4 เป็นเกณฑ์ฝึกของเว็บนี้ มสธ. ไม่ได้ประกาศเกณฑ์ย่อย</p></details>
      <div class="row t41-tabs">${[['all', 'ทั้งหมด'], ['hot', 'อาจารย์เน้น'], ['todo', 'ยังไม่ส่ง']].map(([k, l]) => `<button class="btn ${filter === k ? 'pri' : ''}" data-f="${k}">${l}</button>`).join('')}<button class="btn acc" id="rnd">สุ่ม 1 ข้อ</button></div>
      <div id="eslist"></div>`);
    let subs = [];
    const draw = () => {
      const last = {}; for (const r of subs) if (!last[r.essay_id]) last[r.essay_id] = r;
      const show = D.essays.filter((e) => filter === 'all' || (filter === 'hot' ? e.s.some((x) => HOT.has(x)) : !last[e.id]));
      const el = $('#eslist'); if (!el) return;
      el.innerHTML = `<p class="small muted">${show.length} ข้อ · ส่งแล้ว ${D.essays.filter((e) => last[e.id]).length} จาก ${D.essays.length} ข้อ</p>` + GROUPS.map(([g, name]) => {
        const xs = show.filter((e) => e.g === g);
        return xs.length ? `<h3 class="grp">${name}</h3>` + xs.map((e) => `<a class="topic" href="#essay/q/${e.id}"><span style="flex:1;min-width:0"><b>${esc(e.t)}</b>
          <div class="meta">ม.${e.s.map(esc).join(' · ')} · ${LV[e.lv]}</div>
          ${last[e.id] ? scoreText(last[e.id]) : (m.draft[e.id] || '').trim() ? '<span class="pill">มีร่างค้างไว้</span>' : ''}</span><span>›</span></a>`).join('') : '';
      }).join('') || '<p class="muted">ไม่มีข้อในกลุ่มนี้</p>';
    };
    draw();
    document.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => {
      filter = b.dataset.f; document.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('pri', x === b)); draw();
    }));
    $('#rnd').onclick = () => {
      const sent = new Set(subs.map((r) => r.essay_id)), left = D.essays.filter((e) => !sent.has(e.id));
      go('essay/q/' + shuffle(left.length ? left : D.essays)[0].id);
    };
    mine().then((r) => { subs = r; draw(); }).catch(() => {});
  }

  /* ---------- เขียนตอบทีละข้อ ---------- */
  function countText(t) { return t.trim().length.toLocaleString('th-TH') + ' ตัวอักษร'; }
  const PLACE = 'หลักกฎหมาย…&#10;&#10;วินิจฉัย…&#10;&#10;สรุป…';
  async function send(rows, btn, msg) {
    btn.disabled = true; msg.className = 'small'; msg.textContent = 'กำลังส่งงาน…';
    try { return await get(table().insert(rows).select('id')); } catch (e) {
      btn.disabled = false; msg.className = 'small fail'; msg.textContent = 'ส่งไม่สำเร็จ คำตอบยังอยู่ในเครื่องนี้ ลองกดส่งอีกครั้ง (' + (e.message || e) + ')';
      return null;
    }
  }
  function writeView(id) {
    const e = byId(id), m = mem();
    if (!e) return go('essay');
    $('#app').innerHTML = backbar(esc(e.t), 'essay', 'ข้อสอบอัตนัยจำลอง') + `<div style="margin-top:12px">${qHtml(e)}</div>
      <label for="ans"><b>คำตอบของคุณ</b></label>
      <textarea id="ans" class="t41-ans" rows="14" maxlength="${MAX}" placeholder="${PLACE}">${esc(m.draft[id] || '')}</textarea>
      <div class="spread small muted"><span id="cnt"></span><span>ร่างบันทึกในเครื่องนี้อัตโนมัติ</span></div>
      <p id="msg" class="small" role="status"></p>
      <button class="btn ghost block" id="peek">ดูธงคำตอบโดยไม่ส่งงาน</button><div id="key" style="margin-top:12px"></div>
      <div class="navbar"><div class="in"><button class="btn pri" id="send">ส่งงาน</button></div></div>`;
    const ta = $('#ans'), upd = () => { $('#cnt').textContent = countText(ta.value); $('#send').disabled = !ta.value.trim(); };
    ta.oninput = () => { m.draft[id] = ta.value; save(); upd(); };
    upd();
    stopTimer();
    const tick = () => {
      if (!document.hidden) { m.sec[id] = (m.sec[id] || 0) + 1; if (m.sec[id] % 5 === 0) save(); }
      $('#topright').innerHTML = `<span class="timer">⏱ ${fmtTime((m.sec[id] || 0) * 1000)}</span>`;
    };
    tick(); timerId = setInterval(tick, 1000);
    $('#peek').onclick = () => {
      if (!$('#key').innerHTML && !confirm('ลองเขียนเองก่อนจะจำได้ดีกว่า ต้องการดูธงเลยไหม')) return;
      $('#key').innerHTML = $('#key').innerHTML ? '' : keyHtml(e);
      $('#peek').textContent = $('#key').innerHTML ? 'ซ่อนธงคำตอบ' : 'ดูธงคำตอบโดยไม่ส่งงาน';
    };
    $('#send').onclick = async () => {
      const r = await send([{ sheet: SH, essay_id: id, body: ta.value.trim(), seconds: m.sec[id] || null }], $('#send'), $('#msg'));
      if (!r) return;
      delete m.draft[id]; delete m.sec[id]; save();
      if (here('essay/q/' + id)) location.replace('#essay/sub/' + r[0].id);
    };
  }

  /* ---------- ชุดสอบจับเวลา ---------- */
  function setsView() {
    const run = mem().run;
    shell('sets', `<p class="small muted">ชุดละ 3 ข้อ 60 คะแนน จับเวลา ส่งพร้อมกันทั้งชุด ธงจะเปิดให้ดูหลังส่ง มสธ. ระบุว่าข้อสอบไล่มีอัตนัย 3 ข้อ ข้อละ 20 คะแนน ส่วนเวลาในเว็บนี้ตั้งไว้เพื่อฝึก</p>
      <div id="eslist">${D.sets.map((s) => `<a class="topic" href="#essay/set/${s.id}"><span style="flex:1"><b>${esc(s.t)}</b><div class="meta">${esc(s.d)} · ${s.min} นาที</div>${run && run.set === s.id ? '<span class="pill st-pending">กำลังสอบอยู่</span>' : ''}<span data-best="${s.id}"></span></span><span>›</span></a>`).join('')}</div>`);
    mine().then((rows) => {
      for (const s of D.sets) {
        const n = new Set(rows.filter((r) => r.set_id && r.set_id.split('-')[0] === s.id).map((r) => r.set_id)).size;
        const el = document.querySelector(`[data-best="${s.id}"]`); if (el && n) el.innerHTML = `<span class="pill ok">ทำแล้ว ${n} ครั้ง</span>`;
      }
    }).catch(() => {});
  }
  function setView(id) {
    const s = setBy(id), m = mem();
    if (!s) return go('essay/sets');
    if (m.run && m.run.set === id) return runView(s);
    const busy = m.run && setBy(m.run.set);
    $('#app').innerHTML = backbar(esc(s.t), 'essay/sets', 'สอบจับเวลา') + `<div class="card" style="margin-top:12px">
      <ul style="padding-left:20px;margin:0 0 12px"><li>${s.q.length} ข้อ ข้อละ 20 คะแนน รวม ${s.q.length * 20} คะแนน</li><li>เวลา <select id="min" aria-label="เวลาสอบ">${[60, 90, 120, 180].map((x) => `<option value="${x}" ${x === s.min ? 'selected' : ''}>${x} นาที</option>`).join('')}</select></li>
      <li>สลับข้อไปมาได้ คำตอบบันทึกในเครื่องตลอด</li><li>หมดเวลาแล้วระบบส่งให้เอง</li></ul>
      ${busy ? `<p class="small fail">คุณกำลังสอบ ${esc(busy.t)} อยู่ ต้องส่งหรือยกเลิกชุดนั้นก่อน</p><a class="btn block" href="#essay/set/${busy.id}">กลับไปทำชุดเดิม</a>` : '<button class="btn pri block" id="start">เริ่มสอบ</button>'}</div>`;
    if ($('#start')) $('#start').onclick = () => {
      const now = Date.now();
      m.run = { set: id, start: now, deadline: now + $('#min').value * 60000, ans: {}, cur: 0 }; save(); runView(s);
    };
  }
  function runView(s) {
    const m = mem(), run = m.run;
    let sending = false;
    const draw = () => {
      const e = byId(s.q[run.cur]);
      $('#app').innerHTML = `<div class="spread"><h1>${esc(s.t)}</h1><button class="btn ghost" id="quit">ยกเลิก</button></div>
        <div class="row t41-tabs">${s.q.map((q, k) => `<button class="btn ${k === run.cur ? 'pri' : ''}" data-k="${k}">ข้อ ${k + 1}${(run.ans[q] || '').trim() ? ' ✓' : ''}</button>`).join('')}</div>
        ${qHtml(e, run.cur + 1)}
        <label for="ans"><b>คำตอบข้อ ${run.cur + 1}</b></label>
        <textarea id="ans" class="t41-ans" rows="14" maxlength="${MAX}" placeholder="${PLACE}">${esc(run.ans[e.id] || '')}</textarea>
        <div class="spread small muted"><span id="cnt">${countText(run.ans[e.id] || '')}</span><span>บันทึกอัตโนมัติ</span></div><p id="msg" class="small" role="status"></p>
        <div class="navbar"><div class="in">${run.cur < s.q.length - 1 ? '<button class="btn" id="next">ข้อถัดไป</button>' : ''}<button class="btn pri" id="send">ส่งทั้งชุด</button></div></div>`;
      $('#ans').oninput = (ev) => { run.ans[e.id] = ev.target.value; save(); $('#cnt').textContent = countText(ev.target.value); };
      const jump = (k) => { run.cur = k; save(); draw(); window.scrollTo(0, 0); };
      document.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => jump(+b.dataset.k)));
      if ($('#next')) $('#next').onclick = () => jump(run.cur + 1);
      $('#quit').onclick = () => { if (confirm('ยกเลิกการสอบชุดนี้ คำตอบที่เขียนไว้จะหายไป ยืนยันไหม')) { delete m.run; save(); go('essay/sets'); } };
      $('#send').onclick = () => {
        const blank = s.q.filter((q) => !(run.ans[q] || '').trim()).length;
        if (Date.now() < run.deadline && !confirm(blank ? `ยังไม่ได้ตอบ ${blank} ข้อ ส่งเลยไหม` : 'ส่งคำตอบทั้งชุดเลยไหม')) return;
        submit();
      };
      if (sending) $('#send').disabled = true;
    };
    async function submit() {
      if (sending) return;
      sending = true; $('#ans').readOnly = true; stopTimer();
      const key = s.id + '-' + run.start.toString(36), sec = Math.round((Math.min(Date.now(), run.deadline) - run.start) / 1000);
      const r = await send(s.q.map((q) => ({ sheet: SH, essay_id: q, set_id: key, body: (run.ans[q] || '').trim() || BLANK, seconds: sec })), $('#send'), $('#msg'));
      sending = false;
      if (!r) { if (here('essay/set/' + s.id)) { $('#ans').readOnly = Date.now() >= run.deadline; if (Date.now() < run.deadline) clock(); } return; }
      delete m.run; save();
      if (here('essay/set/' + s.id)) location.replace('#essay/res/' + key);
    }
    function clock() {
      stopTimer();
      const tick = () => {
        const left = run.deadline - Date.now();
        $('#topright').innerHTML = `<span class="timer ${left < 5 * 60000 ? 'low' : ''}">⏱ ${fmtTime(left)}</span>`;
        if (left <= 0) submit();
      };
      timerId = setInterval(tick, 1000); tick();
    }
    draw(); clock();
  }
  async function resView(key) {
    const s = setBy(key.split('-')[0]);
    if (!s) return go('essay/mine');
    const rows = await get(table().select(COLS).eq('user_id', ME.id).eq('set_id', key).order('id'));
    if (!here('essay/res/' + key)) return;
    if (!rows.length) return go('essay/mine');
    const best = rows.map((r) => total(r.teacher_score) ?? total(r.self_score)), known = best.filter((x) => x !== null);
    $('#app').innerHTML = backbar(esc(s.t), 'essay/mine', 'ผลการสอบ') + `<div class="card" style="margin-top:12px;text-align:center"><div style="font-size:34px;font-weight:700">${known.length ? known.reduce((a, b) => a + b, 0) : '–'}<small> / ${rows.length * 20}</small></div>
      <div class="small muted">${known.length < rows.length ? `ให้คะแนนแล้ว ${known.length} จาก ${rows.length} ข้อ` : 'คะแนนรวม'} · ใช้เวลา ${mins(rows[0].seconds)} · ส่งเมื่อ ${fmtDate(rows[0].submitted_at)}</div></div>
      <p class="small muted">แตะแต่ละข้อเพื่อเทียบกับธงและให้คะแนนตัวเอง</p>${rows.map((r, k) => subRow(r, 'ข้อ ' + (k + 1) + ' · ')).join('')}`;
  }

  /* ---------- งานที่ส่ง ---------- */
  function subRow(r, pre = '', to = 'sub', who = '') {
    const e = byId(r.essay_id), s = r.set_id && !pre && setBy(r.set_id.split('-')[0]);
    return `<a class="topic" href="#essay/${to}/${r.id}"><span style="flex:1;min-width:0"><b>${esc(pre + (e ? e.t : r.essay_id))}</b>
      <div class="meta">${who ? esc(who) + ' · ' : ''}${fmtDate(r.submitted_at)}${s ? ' · ' + esc(s.t) : ''}</div>${scoreText(r)}</span><span>›</span></a>`;
  }
  async function mineView() {
    shell('mine', '<div id="eslist"><p class="loading">กำลังโหลด…</p></div>');
    let html;
    try {
      const rows = await mine(), keys = [...new Set(rows.map((r) => r.set_id).filter(Boolean))];
      const scored = rows.map((r) => total(r.teacher_score) ?? total(r.self_score)).filter((x) => x !== null);
      html = !rows.length ? '<div class="card empty">ยังไม่มีงานที่ส่ง<br><a class="btn" href="#essay">เลือกโจทย์</a></div>'
        : `<div class="tiles t3" style="margin-bottom:12px"><div class="tile"><b>${rows.length}</b><span>ส่งแล้ว</span></div><div class="tile"><b>${rows.filter((r) => r.graded_at).length}</b><span>ตรวจแล้ว</span></div><div class="tile"><b>${scored.length ? (scored.reduce((a, b) => a + b, 0) / scored.length).toFixed(1) : '–'}</b><span>เฉลี่ย / 20</span></div></div>
          ${keys.length ? '<h3 class="grp">ผลสอบเป็นชุด</h3>' + keys.map((k) => { const s = setBy(k.split('-')[0]), r = rows.find((x) => x.set_id === k); return `<a class="topic" href="#essay/res/${esc(k)}"><span style="flex:1"><b>${esc(s ? s.t : k)}</b><div class="meta">${fmtDate(r.submitted_at)}</div></span><span>›</span></a>`; }).join('') + '<h3 class="grp">รายข้อ</h3>' : ''}
          ${rows.map((r) => subRow(r)).join('')}`;
    } catch (e) { html = fail(e); }
    if (here('essay/mine')) $('#eslist').innerHTML = html;
  }
  const scoreForm = (v) => `<div class="es-score">${PARTS.map(([k, l, n]) => `<label>${l}<select data-p="${k}"><option value="">–</option>${Array.from({ length: n + 1 }, (_, i) => `<option ${v && +v[k] === i ? 'selected' : ''}>${i}</option>`).join('')}</select><small>เต็ม ${n}</small></label>`).join('')}</div>`;
  function readScore(box) {
    const o = {}; box.querySelectorAll('[data-p]').forEach((x) => { if (x.value !== '') o[x.dataset.p] = +x.value; });
    return Object.keys(o).length === PARTS.length ? o : null;
  }
  const scoreLine = (v) => PARTS.map(([k, l, n]) => `${l} ${v[k]}/${n}`).join(' · ');
  async function subView(id, grading) {
    const at = `essay/${grading ? 'grade' : 'sub'}/${id}`;
    const r = /^\d+$/.test(id) ? (await get(table().select('*').eq('id', id)))[0] : null;
    if (!here(at)) return;
    if (!r || (!grading && r.user_id !== ME.id)) return go(grading ? 'essay/grade' : 'essay/mine');
    const e = byId(r.essay_id);
    let who = '';
    if (grading) { const p = await get(sb.from('profiles').select('full_name,email').eq('id', r.user_id)); who = p[0] ? p[0].full_name || p[0].email : ''; if (!here(at)) return; }
    const back = grading ? 'essay/grade' : r.set_id ? 'essay/res/' + r.set_id : 'essay/mine';
    $('#app').innerHTML = backbar(esc(e ? e.t : r.essay_id), back, grading ? 'ตรวจงาน' : 'งานที่ส่ง') +
      `<p class="small muted" style="margin:10px 0">${who ? esc(who) + ' · ' : ''}ส่งเมื่อ ${fmtDate(r.submitted_at)}${r.seconds ? ' · ใช้เวลา ' + (r.set_id ? 'ทั้งชุด ' : '') + mins(r.seconds) : ''}</p>
      ${r.teacher_score && !grading ? `<div class="card"><b>ผลตรวจ ${total(r.teacher_score)}/20</b><div class="small muted">${scoreLine(r.teacher_score)}</div>${r.teacher_note ? `<div style="margin-top:8px">${para(r.teacher_note)}</div>` : ''}</div>` : ''}
      ${e ? `<details class="card"><summary><b>โจทย์</b></summary>${para(e.q)}<p><b>${esc(e.ask)}</b></p></details>` : ''}
      <div class="card"><b>${grading ? 'คำตอบที่ส่ง' : 'คำตอบของคุณ'}</b><div class="es-body">${esc(r.body)}</div></div>
      ${e ? keyHtml(e) : ''}
      <div class="card" id="score" style="margin-top:12px"><b>${grading ? 'ให้คะแนน' : 'ให้คะแนนตัวเองเทียบกับธง'}</b>${grading && r.self_score ? `<div class="small muted">ผู้ส่งให้คะแนนตัวเอง ${total(r.self_score)}/20</div>` : ''}
        ${scoreForm(grading ? r.teacher_score : r.self_score)}
        ${grading ? `<label for="note" class="small">ความเห็นถึงผู้ส่ง</label><textarea id="note" class="t41-ans" rows="4" maxlength="5000">${esc(r.teacher_note || '')}</textarea>` : ''}
        <p id="msg" class="small" role="status"></p><div class="row"><button class="btn pri" id="sv">บันทึกคะแนน</button>${!grading && e ? `<a class="btn" href="#essay/q/${e.id}">เขียนใหม่อีกครั้ง</a>` : ''}</div></div>`;
    $('#sv').onclick = async () => {
      const v = readScore($('#score')), msg = $('#msg');
      if (!v) { msg.className = 'small fail'; msg.textContent = 'เลือกคะแนนให้ครบทั้งสามช่อง'; return; }
      const patch = grading ? { teacher_score: v, teacher_note: $('#note').value.trim() || null, graded_by: ME.id, graded_at: new Date().toISOString() } : { self_score: v };
      $('#sv').disabled = true;
      try {
        const done = await get(table().update(patch).eq('id', r.id).select('id'));
        if (!done.length) throw new Error('ไม่มีสิทธิ์บันทึกงานนี้');
        msg.className = 'small pass'; msg.textContent = `บันทึกแล้ว ${total(v)}/20`;
      } catch (err) { msg.className = 'small fail'; msg.textContent = 'บันทึกไม่สำเร็จ: ' + (err.message || err); }
      $('#sv').disabled = false;
    };
  }

  /* ---------- ตรวจงาน (แอดมิน) ---------- */
  async function gradeView() {
    shell('grade', `<div class="row t41-tabs"><button class="btn ${gradeAll ? '' : 'pri'}" data-a="">รอตรวจ</button><button class="btn ${gradeAll ? 'pri' : ''}" data-a="1">ทั้งหมด</button></div><div id="eslist"><p class="loading">กำลังโหลด…</p></div>`);
    document.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { gradeAll = !!b.dataset.a; gradeView(); }));
    let html;
    try {
      let q = table().select(COLS).eq('sheet', SH);
      if (!gradeAll) q = q.is('graded_at', null);
      const rows = await get(q.order('submitted_at', { ascending: gradeAll ? false : true }).limit(200));
      const ids = [...new Set(rows.map((r) => r.user_id))];
      const ps = ids.length ? await get(sb.from('profiles').select('id,full_name,email').in('id', ids)) : [];
      const name = (id) => { const p = ps.find((x) => x.id === id); return p ? p.full_name || p.email : ''; };
      html = rows.length ? `<p class="small muted">${rows.length} งาน${rows.length === 200 ? ' (แสดง 200 งานแรก)' : ''}</p>` + rows.map((r) => subRow(r, '', 'grade', name(r.user_id))).join('') : `<div class="card empty">${gradeAll ? 'ยังไม่มีงานที่ส่ง' : 'ตรวจครบแล้ว ไม่มีงานรอตรวจ'}</div>`;
    } catch (e) { html = fail(e); }
    if (here('essay/grade')) $('#eslist').innerHTML = html;
  }

  window.EssayView = async (a, b) => {
    if (!D) { const at = location.hash; D = await loadSheet(SH); if (location.hash !== at) return; }
    if (a === 'grade' && !isAdmin()) return go('essay');
    const p = a === 'q' ? writeView(b) : a === 'sets' ? setsView() : a === 'set' ? setView(b) : a === 'res' && b ? resView(b)
      : a === 'mine' ? mineView() : a === 'sub' && b ? subView(b) : a === 'grade' ? (b ? subView(b, true) : gradeView()) : listView();
    const at = location.hash;
    return Promise.resolve(p).catch((e) => { if (location.hash === at) $('#app').innerHTML = backbar('ข้อสอบอัตนัยจำลอง', 'essay') + fail(e); });
  };
})();
