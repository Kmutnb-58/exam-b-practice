"use strict";
/* หน้า #t41216 ห้องเรียนอาจารย์ 41216 กฎหมายอาญา
   ใช้ตัวช่วยของ app.js ($, esc, S, save, backbar, ic, shuffle, go) และข้อมูลใน content.js + law.json */
(function () {
  const T = window.T41216;
  let LAW = null, LAWMAP = null;
  const TABS = [['map', 'แผนที่วิชา'], ['check', 'เช็กลิสต์'], ['cards', 'บัตรท่องจำ'], ['essay', 'โจทย์ 20 คะแนน'], ['law', 'ตัวบท']];
  const UNIT_ORDER = [2, 13, 12, 9, 14, 8];
  const st = () => { S.t41 = S.t41 || {}; S.t41.chk = S.t41.chk || {}; S.t41.cards = S.t41.cards || {}; S.t41.ans = S.t41.ans || {}; S.t41.rub = S.t41.rub || {}; return S.t41; };
  const enc = encodeURIComponent, dec = (s) => { try { return decodeURIComponent(s || ''); } catch (e) { return s || ''; } };
  const card = (s) => T.cards.find((c) => c.s === s);
  const secLabel = (s) => 'ม.' + s;
  const lawLink = (s, label) => `<a href="#t41216/law/${enc(s)}" class="t41-sec">${esc(label || secLabel(s))}</a>`;

  /* **ตัวหนา** · บรรทัด "- " เป็นรายการ · ขึ้นบรรทัดใหม่ */
  function fmt(t) {
    const inline = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/⚠️ ยังไม่ได้ยืนยัน[^<]*/g, (m) => `<span class="t41-warn">${m}</span>`);
    const out = []; let ul = false;
    for (const line of String(t || '').split('\n')) {
      if (/^- /.test(line)) { if (!ul) { out.push('<ul>'); ul = true; } out.push('<li>' + inline(line.slice(2)) + '</li>'); continue; }
      if (ul) { out.push('</ul>'); ul = false; }
      if (line.trim()) out.push('<p>' + inline(line) + '</p>');
    }
    if (ul) out.push('</ul>');
    return out.join('');
  }
  function loadLaw() {
    if (LAW) return Promise.resolve(LAW);
    return fetch('t41216/law.json?v=1').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((d) => {
      LAW = d; LAWMAP = {}; d.sections.forEach((x) => (LAWMAP[x.id] = x)); return d;
    });
  }
  const lawText = (s) => (LAWMAP && LAWMAP[s] ? LAWMAP[s] : null);
  function lawBlock(s, open) {
    const x = lawText(s);
    if (!x) return `<p class="small muted">ยังไม่มีตัวบท ${esc(secLabel(s))} ในหน้านี้</p>`;
    return `<details class="t41-law"${open ? ' open' : ''}><summary>ตัวบทเต็ม ${esc(secLabel(s))}</summary><div class="t41-lawtext">${esc(x.text).replace(/\n/g, '<br>')}</div>
      ${x.notes.length ? `<div class="small muted t41-notes">${x.notes.map((n) => '• ' + esc(n)).join('<br>')}</div>` : ''}</details>`;
  }

  function shell(tab, body, sub) {
    const tabs = TABS.map(([k, l]) => `<a class="btn ${k === tab ? 'pri' : 'ghost'}" href="#t41216/${k}">${l}</a>`).join('');
    $('#app').innerHTML = backbar(esc(T.title), 'course/stou-41216', 'มสธ. › 41216 กฎหมายอาญา') +
      `<p class="small muted" style="margin:6px 0 10px">${esc(T.term)} · ข้อสอบอัตนัยข้อละ 20 คะแนน (หลักกฎหมาย 8 · วินิจฉัย 8 · สรุป 4)</p>
      <nav class="row t41-tabs" aria-label="เมนูห้องเรียน">${tabs}</nav>${sub || ''}<div id="t41">${body}</div>`;
  }

  /* ---------- แผนที่วิชา ---------- */
  function mapView() {
    const row = (u) => `<tr${u.hot ? ' class="hot"' : ''}><td><b>${u.n}</b></td><td><b>${esc(u.name)}</b><div class="small muted">${esc(u.parts)}</div></td><td>${fmt(u.secs)}</td><td>${esc(u.flag || '–')}</td><td>${esc(u.lv)}</td></tr>`;
    const tbl = (list) => `<div class="tblw"><table><thead><tr><th>หน่วย</th><th>เรื่อง / ตอน</th><th>มาตราแกน</th><th>ธง</th><th>ระดับ</th></tr></thead><tbody>${list.map(row).join('')}</tbody></table></div>`;
    shell('map', `<article class="reader">
      <h2 class="sec">1. ธงจากตารางหน่วยเน้น (ณ 30 ก.ย. 2569)</h2>
      <div class="tblw"><table><thead><tr><th>ประเภท</th><th>หน่วย</th></tr></thead><tbody>${T.flags.map(([a, b]) => `<tr><td>${esc(a)}</td><td><b>${esc(b)}</b></td></tr>`).join('')}</tbody></table></div>
      <h4>ลำดับความสำคัญ</h4><ul>${T.tiers.map(([a, b, c]) => `<li><b>${esc(a)} (${esc(b)}):</b> ${esc(c)}</li>`).join('')}</ul>
      <p class="note">🔴 ออกบ่อยและยาก · 🟠 ออกบ่อย · 🟢 พื้นฐาน (ประเมินจากธงและน้ำหนักเนื้อหา ยังไม่ได้วิเคราะห์ข้อสอบเก่า)</p>
      <h2 class="sec">2. สิ่งที่เอกสารสอนเสริมเน้น (แผน ก.3)</h2>${fmt(T.supNote)}
      ${T.sup.map((x) => `<div class="t41-box"><b>หน่วย ${esc(x.u)}</b><div class="small"><b>มาตราที่ลงลึก:</b> ${fmt(x.secs)}</div>${x.case !== '–' ? `<div class="small"><b>แฟ้มคดีที่ใช้ฝึก:</b> ${esc(x.case)}</div><div class="small"><b>จุดหลอก:</b> ${esc(x.traps)}</div>` : ''}</div>`).join('')}
      <p class="note">${esc(T.gaps)}</p>
      <h2 class="sec">3. แผนที่ 15 หน่วย</h2><h4>ภาคบทบัญญัติทั่วไป (หน่วย 1–6)</h4>${tbl(T.units.filter((u) => u.n <= 6))}
      <h4>ภาคความผิด (หน่วย 7–14) และลหุโทษ (หน่วย 15)</h4>${tbl(T.units.filter((u) => u.n > 6))}
      <h2 class="sec">4. เส้นเชื่อมระหว่างหน่วย (จุดที่ข้อสอบชอบผสม)</h2><ul>${T.links.map(([a, b]) => `<li><b>${esc(a)}:</b> ${esc(b)}</li>`).join('')}</ul>
      <h2 class="sec">5. ลำดับการเรียนที่แนะนำ</h2><ol>${T.order.map(([a, b]) => `<li><b>${esc(a)}</b> ${esc(b)}</li>`).join('')}</ol>
      <h2 class="sec">6. สมมติฐานระหว่างรอข้อมูล</h2><ul>${T.assumptions.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
      </article>`);
  }

  /* ---------- เช็กลิสต์ ---------- */
  function checkView() {
    const s = st();
    const all = T.checklist.flatMap((u) => u.must.concat(u.know).map((it) => u.u + ':' + it[0]));
    const done = all.filter((k) => s.chk[k]).length;
    const item = (u, [sec, label], must) => {
      const k = u.u + ':' + sec, c = card(sec);
      return `<label class="t41-chk${s.chk[k] ? ' on' : ''}"><input type="checkbox" data-k="${esc(k)}"${s.chk[k] ? ' checked' : ''}>
        <span>${must ? `${lawLink(sec)} <b>${esc(label)}</b>` : esc(label) + ' ' + lawLink(sec, 'ตัวบท')}${must && c ? `<small>${esc(c.pen)}</small>` : ''}</span></label>`;
    };
    shell('check', `<div class="card"><div class="spread"><b>ท่องได้แล้ว ${done} / ${all.length}</b><span class="small muted">เก็บในเครื่องนี้</span></div><div class="bar"><i style="width:${pct(done, all.length)}%"></i></div>
      <p class="small" style="margin:10px 0 0">${fmt(T.checkIntro)}</p></div>
      ${T.checklist.map((u) => {
        const ks = u.must.concat(u.know).map((it) => u.u + ':' + it[0]), d = ks.filter((k) => s.chk[k]).length;
        return `<h2 class="sec-h">หน่วย ${u.u} ${esc(u.name)} <span class="pill">${esc(u.tag)}</span> <span class="small muted">${d}/${ks.length}</span></h2>
          <div class="row" style="margin-bottom:6px"><a class="btn ghost" href="#t41216/cards/${u.u}">ฝึกบัตรหน่วยนี้</a></div>
          <h3 class="grp">ต้องท่อง</h3>${u.must.map((it) => item(u, it, true)).join('')}
          <h3 class="grp">รู้หลัก</h3>${u.know.map((it) => item(u, it, false)).join('')}`;
      }).join('')}
      <h2 class="sec-h">จุดที่แก้จากเช็กลิสต์ฉบับแรก</h2>
      <div class="card small">${T.diffs.map(([sec, t]) => `<p style="margin:0 0 8px">${lawLink(sec)} ${esc(t)}</p>`).join('')}<p class="muted" style="margin:0">${esc(T.lawNote)}</p></div>`);
    document.querySelectorAll('[data-k]').forEach((b) => (b.onchange = () => {
      if (b.checked) s.chk[b.dataset.k] = Date.now(); else delete s.chk[b.dataset.k];
      save(); b.closest('label').classList.toggle('on', b.checked);
    }));
  }

  /* ---------- บัตรท่องจำ ---------- */
  function cardsView(unit, mode) {
    const s = st();
    if (!unit) {
      const cnt = (u) => T.cards.filter((c) => !u || c.u === u);
      const known = (list) => list.filter((c) => s.cards[c.s] === 'ok').length;
      shell('cards', `<div class="card small">${fmt('บัตรหนึ่งใบต่อมาตรา ฝึกได้สองทิศทาง\n- **มาตรา → องค์ประกอบ** เห็นเลขมาตรากับชื่อฐาน แล้วท่องชุดคำองค์ประกอบและอัตราโทษ\n- **องค์ประกอบ → มาตรา** เห็นชุดคำองค์ประกอบ แล้วบอกให้ได้ว่าเป็นมาตราใด ฐานใด\nกด "จำได้" ใบนั้นจะพักไว้ กด "ยังไม่แม่น" ใบนั้นจะวนกลับมาท้ายกอง ทบทวนซ้ำวันที่ 1, 3, 7, 14, 30')}</div>
        ${[0].concat(UNIT_ORDER).map((u) => {
          const l = cnt(u), k = known(l), name = u ? 'หน่วย ' + u + ' ' + (T.checklist.find((x) => x.u === u) || {}).name : 'ทุกหน่วยรวมกัน (สุ่ม)';
          return `<div class="topic" style="cursor:default"><span style="flex:1"><b>${esc(name)}</b><div class="meta">${l.length} ใบ · จำได้แล้ว ${k}</div><div class="bar"><i style="width:${pct(k, l.length)}%"></i></div></span>
            <span class="row" style="flex-wrap:nowrap"><a class="btn" href="#t41216/cards/${u || 'all'}/f">มาตรา → องค์ประกอบ</a><a class="btn ghost" href="#t41216/cards/${u || 'all'}/r">กลับด้าน</a></span></div>`;
        }).join('')}`);
      return;
    }
    const u = unit === 'all' ? 0 : +unit;
    const all = T.cards.filter((c) => !u || c.u === u);
    if (!all.length) return go('t41216/cards');
    if (!mode) mode = 'f';
    let deck = all.filter((c) => s.cards[c.s] !== 'ok'); if (!deck.length) deck = all.slice();
    deck = u ? deck : shuffle(deck);
    let k = 0, flip = false;
    const elList = (c) => `<ul class="t41-el">${c.el.map((e) => '<li>' + fmt(e).replace(/^<p>|<\/p>$/g, '') + '</li>').join('')}</ul>`;
    const draw = () => {
      const known = all.filter((c) => s.cards[c.s] === 'ok').length;
      if (k >= deck.length) {
        shell('cards', `<div class="card empty">จบกองนี้แล้ว 🎉<br>จำได้ ${known} / ${all.length} ใบ</div>
          <button class="btn pri block" id="again">ทบทวนใบที่ยังไม่แม่น</button><button class="btn block" id="reset" style="margin-top:8px">เริ่มใหม่ทั้งกอง</button>
          <a class="btn ghost block" href="#t41216/cards" style="margin-top:8px">เลือกกองอื่น</a>`);
        $('#again').onclick = () => { deck = all.filter((c) => s.cards[c.s] !== 'ok'); if (!deck.length) deck = all.slice(); k = 0; flip = false; draw(); };
        $('#reset').onclick = () => { all.forEach((c) => delete s.cards[c.s]); save(); deck = all.slice(); k = 0; flip = false; draw(); };
        return;
      }
      const c = deck[k];
      const front = mode === 'r'
        ? `<div class="small muted">ชุดคำองค์ประกอบนี้คือมาตราใด ฐานใด</div>${elList(c)}`
        : `<div class="ff">${esc(secLabel(c.s))}</div><div class="t41-name">${esc(c.name)}</div><div class="small muted">ท่ององค์ประกอบและอัตราโทษ แล้วแตะเพื่อเฉลย</div>`;
      const back = `<div class="t41-name">${esc(secLabel(c.s))} ${esc(c.name)} <span class="pill">หน่วย ${c.u}</span></div>${mode === 'r' ? '' : elList(c)}
        <p class="t41-pen"><b>โทษ:</b> ${esc(c.pen)}</p>${c.trap ? `<p class="small"><b>จุดหลอก:</b> ${fmt(c.trap).replace(/^<p>|<\/p>$/g, '')}</p>` : ''}`;
      shell('cards', `<p class="small muted">${u ? 'หน่วย ' + u : 'ทุกหน่วย'} · ${mode === 'r' ? 'องค์ประกอบ → มาตรา' : 'มาตรา → องค์ประกอบ'} · ใบที่ ${k + 1} / ${deck.length} · จำได้แล้ว ${known} / ${all.length}</p>
        <div class="fcard t41-card ${flip ? 'back' : ''}" id="fc" role="button" tabindex="0">${flip ? back : front + '<div class="small muted">แตะเพื่อดูเฉลย</div>'}</div>
        ${flip ? lawBlock(c.s) : ''}
        <nav class="navbar"><div class="in"><button class="btn" id="no">ยังไม่แม่น</button><button class="btn pri" id="yes">จำได้ ✓</button></div></nav>`);
      $('#fc').onclick = (e) => { if (e.target.closest('a,summary')) return; flip = !flip; draw(); };
      $('#fc').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip = !flip; draw(); } };
      $('#no').onclick = () => { s.cards[c.s] = 'no'; save(); deck.push(c); k++; flip = false; draw(); window.scrollTo(0, 0); };
      $('#yes').onclick = () => { s.cards[c.s] = 'ok'; save(); k++; flip = false; draw(); window.scrollTo(0, 0); };
    };
    draw();
  }

  /* ---------- โจทย์อัตนัย ---------- */
  function essayView(id) {
    const s = st();
    if (!id) {
      shell('essay', `<div class="card"><b>วิธีเขียนตอบให้ได้ 20 คะแนน</b><ol class="small" style="margin:8px 0 0;padding-left:20px">${T.method.map(([a, b]) => `<li><b>${esc(a)}</b> ${esc(b)}</li>`).join('')}</ol></div>
        <p class="small muted">เขียนคำตอบเองก่อนทุกครั้ง แล้วค่อยเปิดธงคำตอบและให้คะแนนตัวเองตามเกณฑ์ ข้อเท็จจริงทุกข้อแต่งขึ้นเพื่อฝึก ไม่ใช่คดีจริง</p>
        ${T.essays.map((e) => {
          const sc = s.rub[e.id] ? Object.keys(s.rub[e.id]).length * (20 / e.rubric.length) : null;
          return `<a class="topic" href="#t41216/essay/${e.id}"><span style="flex:1"><b>หน่วย ${e.u} · ${esc(e.title)}</b><div class="meta">ระดับ${esc(e.lv)}${s.ans[e.id] ? ' · เขียนไว้แล้ว' : ''}${sc !== null ? ' · ให้คะแนนตัวเอง ' + sc + '/20' : ''}</div></span><span>›</span></a>`;
        }).join('')}`);
      return;
    }
    const e = T.essays.find((x) => x.id === id);
    if (!e) return go('t41216/essay');
    const per = 20 / e.rubric.length;
    shell('essay', `<div class="crumb"><a href="#t41216/essay">โจทย์ 20 คะแนน</a> › หน่วย ${e.u}</div>
      <article class="reader"><h2 class="sec">${esc(e.title)} <span class="pill">ระดับ${esc(e.lv)}</span></h2>
      <h4>ข้อเท็จจริง</h4>${fmt(e.facts)}<h4>คำถาม</h4><p><b>${esc(e.q)}</b></p></article>
      <h2 class="sec-h">คำตอบของคุณ</h2>
      <textarea id="ans" class="t41-ans" rows="12" placeholder="หลักกฎหมาย…&#10;&#10;วินิจฉัย…&#10;&#10;สรุป…">${esc(s.ans[e.id] || '')}</textarea>
      <p class="small muted" id="saved">บันทึกอัตโนมัติในเครื่องนี้</p>
      <button class="btn acc block" id="show">ดูธงคำตอบและเกณฑ์ให้คะแนน</button>
      <div id="model" hidden>
        <article class="reader" style="margin-top:12px">
          <h4>หลักกฎหมาย (8 คะแนน)</h4>${fmt(e.law)}
          <h4>วินิจฉัย (8 คะแนน)</h4>${fmt(e.analysis)}
          <h4>สรุป (4 คะแนน)</h4>${fmt(e.concl)}
          <p class="note">อัตราโทษและถ้อยคำตัวบทตรวจกับตัวบทฉบับปรับปรุงแล้ว จุดที่มี ⚠️ คือประเด็นที่ยังไม่ได้ยืนยันกับแนวคำพิพากษา ไม่ได้อ้างเลขฎีกาที่ยังไม่ได้ตรวจ</p>
        </article>
        <h2 class="sec-h">ให้คะแนนตัวเอง</h2>
        <div class="card">${e.rubric.map((r, i) => `<label class="t41-chk${s.rub[e.id] && s.rub[e.id][i] ? ' on' : ''}"><input type="checkbox" data-r="${i}"${s.rub[e.id] && s.rub[e.id][i] ? ' checked' : ''}><span>${esc(r)} <small>${per} คะแนน</small></span></label>`).join('')}
          <p style="margin:8px 0 0"><b id="score"></b></p></div>
      </div>`);
    let t = null;
    $('#ans').oninput = () => { clearTimeout(t); t = setTimeout(() => { s.ans[e.id] = $('#ans').value; save(); $('#saved').textContent = 'บันทึกแล้ว ' + new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }); }, 400); };
    const score = () => { const n = s.rub[e.id] ? Object.keys(s.rub[e.id]).length : 0; $('#score').textContent = 'คะแนนโดยประมาณ ' + n * per + ' / 20'; };
    $('#show').onclick = () => { $('#model').hidden = false; $('#show').hidden = true; score(); };
    if (s.rub[e.id]) { $('#model').hidden = false; $('#show').hidden = true; score(); }
    document.querySelectorAll('[data-r]').forEach((b) => (b.onchange = () => {
      s.rub[e.id] = s.rub[e.id] || {};
      if (b.checked) s.rub[e.id][b.dataset.r] = 1; else delete s.rub[e.id][b.dataset.r];
      if (!Object.keys(s.rub[e.id]).length) delete s.rub[e.id];
      save(); b.closest('label').classList.toggle('on', b.checked); score();
    }));
  }

  /* ---------- ตัวบท ---------- */
  function lawView(sec) {
    const th = (x) => String(x).replace(/[0-9]/g, (d) => '๐๑๒๓๔๕๖๗๘๙'[d]);
    const ids = LAW.sections.map((x) => x.id);
    const quick = T.checklist.map((u) => `<div class="small"><b>หน่วย ${u.u}</b> ${u.must.map(([s]) => lawLink(s)).join(' · ')}</div>`).join('');
    shell('law', `<div class="card"><label class="small" for="lq"><b>ค้นมาตรา</b> พิมพ์เลข เช่น 334, 1(13), 310 ทวิ, 321/1 หรือคำในตัวบท</label>
      <input id="lq" class="t41-q" inputmode="search" autocomplete="off" value="${esc(sec || '')}" placeholder="เลขมาตรา หรือคำค้น">
      <div id="lres"></div></div>
      ${quick}
      <p class="small muted" style="margin-top:12px">${esc(T.lawNote)} มีตัวบทในหน้านี้ ${ids.length} มาตรา (ภาค 1 ที่ใช้บ่อย และภาค 2–3 ในหน่วยที่เรียน)</p>`);
    const show = () => {
      const q = $('#lq').value.trim().replace(/^ม(าตรา)?\.?\s*/, '');
      const el = $('#lres');
      if (!q) { el.innerHTML = ''; return; }
      const norm = q.replace(/[๐-๙]/g, (d) => '๐๑๒๓๔๕๖๗๘๙'.indexOf(d)).replace(/\s+/g, ' ');
      let hit = LAW.sections.filter((x) => x.id === norm);
      if (!hit.length && /^\d/.test(norm)) hit = LAW.sections.filter((x) => x.id.startsWith(norm + ' ') || x.id.startsWith(norm + '/') || x.id.startsWith(norm + '('));
      if (!hit.length && norm.length >= 2) hit = LAW.sections.filter((x) => x.text.includes(q) || x.text.includes(th(q))).slice(0, 15);
      el.innerHTML = hit.length ? hit.map((x) => {
        const c = card(x.id);
        return `<div class="t41-box"><b>มาตรา ${esc(x.id)}</b>${c ? ` · ${esc(c.name)} <a class="small" href="#t41216/cards/${c.u}/f">ฝึกบัตร</a>` : ''}
          <div class="t41-lawtext">${esc(x.text).replace(/\n/g, '<br>')}</div>${x.notes.length ? `<div class="small muted t41-notes">${x.notes.map((n) => '• ' + esc(n)).join('<br>')}</div>` : ''}</div>`;
      }).join('') : '<p class="small muted">ไม่พบมาตรานี้ในหน้านี้ (หน้านี้มีเฉพาะมาตราที่เกี่ยวกับหน่วยที่เรียน)</p>';
    };
    $('#lq').oninput = show; show();
  }

  window.T41View = function (tab) {
    const parts = location.hash.slice(1).split('/').map(dec);
    const a = parts[2], b = parts[3];
    if (tab === 'check') return checkView();
    if (tab === 'cards') return loadLaw().then(() => cardsView(a, b));
    if (tab === 'essay') return essayView(a);
    if (tab === 'law') return loadLaw().then(() => lawView(a));
    return mapView();
  };
  window.T41Law = loadLaw;
})();
