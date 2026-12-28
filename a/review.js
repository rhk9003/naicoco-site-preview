/* 奈可可網站・修改模式（只在預覽版載入）。
   點字就地改、點照片直接換上新的，每一頁共用一份草稿（存在這支手機或電腦），最後把修改內容與照片傳給 Dennis。 */
(() => {
  'use strict';
  const C = window.RV_CONFIG, KEY = 'naicoco-review:' + C.rev;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const blank = {items: {}, qs: {}, all: '', go: '', seen: {}, intro: 0};
  const read = () => { const b = JSON.parse(JSON.stringify(blank)); try { return Object.assign(b, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return b; } };
  let st = read(), canSave = true;
  const coarse = matchMedia('(pointer:coarse)').matches;
  const here = location.pathname.replace(/index\.html$/, '');
  const page = C.pages.find(p => here === C.base + p[0]) || C.pages[0], tag0 = page[2] || page[0];   // tag0：圖的編號用的頁名。頁面搬家後照用舊的，換好的照片才對得上

  const el = (t, a = {}, ...k) => {
    const e = document.createElement(t);
    for (const [n, v] of Object.entries(a)) {
      if (n === 'on') for (const [x, f] of Object.entries(v)) e.addEventListener(x, f);
      else if (n in e && typeof v !== 'string') e[n] = v;
      else if (v != null) e.setAttribute(n, v);
    }
    e.append(...k.filter(x => x != null)); return e;
  };

  // ── 找出可以改的字與圖
  const SEL = 'h1,h2,h3,p,b,small,time,a.go,.tag .l', NO = '.chat,.leave,.sw,.btn,.map,#zoom';
  const textOf = e => { const c = e.cloneNode(true); $$('br', c).forEach(x => x.replaceWith('\n')); $$('.l', c).forEach(x => x.append('\n')); return c.textContent.split('\n').map(s => s.replace(/[ \t]+/g, ' ').trim()).filter(Boolean).join('\n'); };
  const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
  const blocks = $$(SEL.split(',').map(s => 'main ' + s).join(',')).filter(e => !e.closest(NO) && !$(SEL, e) && textOf(e));
  for (const e of blocks) { e._o = textOf(e); e._h = e.innerHTML; e.dataset.rv = 't' + hash(e._o); }
  const pics = $$('main img:not(.wood)').filter(i => !i.closest('.veil,#zoom,.map') && i.getAttribute('src'));
  const dup = {};   // 編號帶頁名：同一張圖用在兩頁時各換各的
  for (const i of pics) { const id = 'p' + i.getAttribute('src').split('/').pop().replace(/\.\w+$/, '') + '@' + tag0; dup[id] = (dup[id] || 0) + 1; i.dataset.rvi = id + (dup[id] > 1 ? '#' + dup[id] : ''); }
  const was0 = JSON.stringify(st);
  for (const [id, i] of Object.entries(st.items)) if (i.k === '圖' && !id.includes('@')) { delete st.items[id]; st.items[id + '@' + i.path] = i; }   // 舊草稿的編號沒有頁名
  for (const [now,, old] of C.pages) if (old) { for (const i of Object.values(st.items)) if (i.path === old) i.path = now; if (st.seen[old]) { delete st.seen[old]; st.seen[now] = 1; } }   // 搬家的頁面：草稿跟著搬
  const put = (e, t) => { e.textContent = ''; const L = t.split('\n'); L.forEach(s => e.append(L.length > 1 ? el('span', {class: 'l'}, s) : s)); };

  // ── 她選來換的照片：縮到長邊 2048，只放在這支手機或電腦（IndexedDB），按「傳給 Dennis」才會傳出去
  const shots = new Map(), dbKey = id => C.rev + '|' + id;
  const db = f => new Promise((ok, no) => {
    const r = indexedDB.open('naicoco-review', 1); r.onupgradeneeded = () => r.result.createObjectStore('shots'); r.onerror = () => no(r.error);
    r.onsuccess = () => { const t = r.result.transaction('shots', 'readwrite'), q = f(t.objectStore('shots')); t.oncomplete = () => { r.result.close(); ok(q.result); }; t.onabort = t.onerror = () => no(t.error); };
  });
  const hold = (id, blob) => { const o = shots.get(id); if (o) URL.revokeObjectURL(o.url); shots.set(id, {blob, url: URL.createObjectURL(blob)}); };
  const unhold = id => { const o = shots.get(id); if (o) URL.revokeObjectURL(o.url); shots.delete(id); db(s => s.delete(dbKey(id))).catch(() => {}); };
  const drop = id => { delete st.items[id]; unhold(id); };
  for (const [id, t] of Object.entries(C.done || {})) if (st.items[id] && st.items[id].t < t) drop(id);   // 已經照她說的改好的，從草稿收掉
  if (JSON.stringify(st) !== was0) try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {}   // 搬好、收好就存回去
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const toBlob = (c, t) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), t, .9));
  const shrink = async f => {
    const u = URL.createObjectURL(f);
    try {
      const i = await load(u), k = Math.min(1, 2048 / Math.max(i.naturalWidth, i.naturalHeight)), c = el('canvas');
      c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      return await toBlob(c, /png|webp/.test(f.type) ? 'image/png' : 'image/jpeg');
    } finally { URL.revokeObjectURL(u); }
  };
  // 換上去：照原本那一格的大小裁；u 是空的就換回原圖
  const wear = (p, u) => {
    if (u === (p._u || '')) return;
    const S = p.closest('picture') ? $$('source', p.closest('picture')) : [];
    if (!p._u) p._a = [p.getAttribute('src'), p.getAttribute('style'), S.map(s => s.srcset)];
    p._u = u; p.classList.toggle('rv-new', !!u);
    if (!u) { S.forEach((s, n) => { s.srcset = p._a[2][n]; }); p.src = p._a[0]; if (p._a[1] == null) p.removeAttribute('style'); else p.setAttribute('style', p._a[1]); return; }
    const cs = getComputedStyle(p);
    if (cs.objectFit === 'fill') p.style.objectFit = /(^|\/)(s|title)-[^/]*$/.test(p._a[0]) ? 'contain' : 'cover';
    if (/^auto/.test(cs.aspectRatio)) p.style.aspectRatio = p.getAttribute('width') + ' / ' + p.getAttribute('height');
    p.style.objectPosition = '50% 50%'; S.forEach(s => { s.srcset = u; }); p.src = u;
  };

  // ── 草稿
  const list = () => Object.entries(st.items);
  const save = () => { if (list().some(([, i]) => i.path === page[0])) st.seen[page[0]] = 1; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { canSave = false; } bar(); };
  const paint = () => {
    for (const e of blocks) {
      const i = st.items[e.dataset.rv], c = i && i.now != null && i.now !== i.orig;
      if (c) put(e, i.now || '（刪掉這段）'); else if (e._p) e.innerHTML = e._h;
      e._p = c; e.classList.toggle('rv-c', !!c); e.classList.toggle('rv-n', !!(i && !c && i.note));
    }
    for (const p of pics) { const id = p.dataset.rvi, i = st.items[id], s = shots.get(id); (p.closest('.fr') || p).classList.toggle('rv-n', !!i); wear(p, i && i.pic && s ? s.url : ''); }
  };
  const photos = () => list().filter(([, i]) => i.pic).sort((a, b) => a[1].t - b[1].t);
  const ready = Promise.all(photos().map(([id]) => db(s => s.get(dbKey(id))).then(v => { if (v) hold(id, new Blob([v.b], {type: v.t})); }).catch(() => {}))).then(paint);
  db(s => s.getAllKeys()).then(k => k.filter(x => !x.startsWith(C.rev + '|')).forEach(x => db(s => s.delete(x)))).catch(() => {});   // 上一輪的照片清掉

  // ── 介面
  const root = el('div', {id: 'rv'}), shade = el('div', {class: 'sh', hidden: true}), panel = el('section', {class: 'pn', hidden: true, role: 'dialog', 'aria-label': '修改工具'}), barEl = el('div', {class: 'bar'});
  root.append(shade, panel, barEl); document.body.append(root); document.body.classList.add('rv');
  let on = false, onClose = null;
  const setOn = v => { on = v; document.body.classList.toggle('rv-on', v); try { sessionStorage.setItem('naicoco-rv-on', v ? '1' : ''); } catch {} bar(); };
  const bar = () => {
    const n = list().length;
    barEl.replaceChildren(
      el('button', {class: 'sw2', role: 'switch', 'aria-checked': String(on), on: {click: () => setOn(!on)}}, el('i'), el('span', {}, on ? '點了就能改' : '只是看看')),
      el('button', {class: 'g', on: {click: () => ready.then(showList)}}, n ? `改了 ${n} 處` : '換頁'),
      el('button', {class: 'k', on: {click: () => ready.then(showSend)}}, '傳給 Dennis'));
    if (!canSave) barEl.prepend(el('span', {class: 'e'}, '這個瀏覽器不能存草稿，請用一般模式開啟'));
  };
  const close = () => { const f = onClose; onClose = null; panel.hidden = shade.hidden = true; $$('.rv-at').forEach(x => x.classList.remove('rv-at')); if (f) f(); };
  const open = (title, kids, o = {}) => {
    if (!panel.hidden) close();
    panel.className = 'pn' + (o.wide ? ' w' : ''); shade.className = 'sh' + (o.wide ? ' w' : '');
    panel.replaceChildren(el('div', {class: 'hd'}, el('h4', {}, title), el('button', {class: 'x', on: {click: close}}, '關閉')), ...kids.filter(Boolean));
    panel.hidden = shade.hidden = false; panel.scrollTop = 0; onClose = o.onClose || null;
  };
  shade.addEventListener('click', close); addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) close(); });
  const grow = t => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 4, innerHeight * .4) + 'px'; };

  const editText = e => {
    const id = e.dataset.rv, old = st.items[id], same = blocks.filter(b => b.dataset.rv === id);
    const ta = el('textarea', {'aria-label': '改成'}); ta.value = old && old.now != null ? old.now : e._o;
    const note = el('input', {type: 'text', placeholder: '例：這個日期不對'}); note.value = (old && old.note) || '';
    ta.addEventListener('input', () => { grow(ta); const v = ta.value.trim(); same.forEach(b => { if (v === b._o) b.innerHTML = b._h; else put(b, v || '（刪掉這段）'); b.classList.toggle('rv-c', v !== b._o); b._p = v !== b._o; }); });
    const ok = () => { const v = ta.value.trim().replace(/\n{2,}/g, '\n'), n = note.value.trim(); if (v === e._o && !n) delete st.items[id]; else st.items[id] = {k: '文字', page: page[1], path: page[0], orig: e._o, now: v, note: n, t: Date.now()}; save(); close(); };
    open('改這段文字', [el('p', {class: 'm'}, '原本'), el('div', {class: 'was'}, e._o), el('label', {}, '改成', ta), el('label', {}, '想說明的話（可以不填）', note),
      el('div', {class: 'row'}, el('button', {class: 'k', on: {click: ok}}, '存起來'), el('button', {on: {click: () => { delete st.items[id]; save(); close(); }}}, '恢復原本'))], {onClose: paint});
    same.forEach(b => b.classList.add('rv-at')); grow(ta);
    if (innerWidth > 900) ta.focus(); else e.scrollIntoView({block: 'start'});
  };
  const SWAP = '換一張', ASK = {[SWAP]: ['照片不在手邊，或想補充，寫在這裡', '例：雲端資料夾裡的 IMG_2071'], '不要放這張': ['想說的話（可以不填）', ''], '裁切或位置要調': ['想怎麼調', '例：頭被切到了，往上一點'], '': ['想說的話', '例：這張的名字是…']};
  const editPic = (p, swap) => {
    const id = p.dataset.rvi, what = '圖：' + (p.alt || ''), old = st.items[id];
    let pick = swap ? SWAP : (old && old.now) || '', name = (old && old.pic) || '';
    const th = el('img', {class: 'th', alt: ''}), ch = el('div', {class: 'row ch'}), say = el('p', {class: 'm', role: 'status'}), cap = el('span'), nl = el('span'), note = el('textarea'), inp = el('input', {type: 'file', accept: 'image/*'});
    const fl = el('label', {class: 'fl'}, cap, inp), up = el('div', {class: 'up'}, fl, say);
    const keep = () => {
      const n = note.value.trim(); if (pick !== SWAP && name) { drop(id); name = ''; }
      if (pick || n) st.items[id] = {k: '圖', page: page[1], path: page[0], orig: what, now: pick, note: n, pic: name, src: new URL(p._u ? p._a[0] : p.getAttribute('src'), location).pathname, t: Date.now()}; else drop(id);
      save(); paint();
    };
    const ok = el('button', {class: 's', on: {click: () => { keep(); close(); }}}, '存起來'), undo = el('button', {on: {click: () => { drop(id); save(); paint(); close(); }}});
    const show = m => {
      th.src = p._u || p.currentSrc || p.src; $$('button', ch).forEach(b => b.setAttribute('aria-pressed', String(b.textContent === pick)));
      up.hidden = pick !== SWAP; cap.textContent = name ? '換另一張' : '選照片'; [nl.textContent, note.placeholder] = ASK[pick];
      say.textContent = m || (name ? `換上去了：${name}。先看大概，裁切和顏色之後會再調。` : '選好就直接換上去給你看。照片只留在你這邊，按「傳給 Dennis」才會傳出去。');
      const first = pick === SWAP && !name; fl.classList.toggle('k', first); ok.classList.toggle('k', !first);   // 還沒選照片時，「選照片」最顯眼
      undo.hidden = !st.items[id]; undo.textContent = name ? '換回原本的圖' : '不改了';
    };
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      let m = ''; say.textContent = '照片處理中…'; name = f.name;
      try { const b = await shrink(f), a = await b.arrayBuffer(); hold(id, b); await db(s => s.put({b: a, t: b.type}, dbKey(id))).catch(() => {}); }
      catch { unhold(id); m = `${name} 在這裡打不開。檔名記下來了，等一下直接在 LINE 傳這張就好。`; }
      inp.value = ''; keep(); show(m);
    };
    Object.keys(ASK).filter(Boolean).forEach(o => ch.append(el('button', {type: 'button', on: {click: () => { pick = pick === o ? '' : o; show(); }}}, o)));
    note.value = (old && old.note) || '';
    open('這張圖', [th, el('p', {class: 'm'}, what), ch, up, el('label', {}, nl, note), el('div', {class: 'row'}, ok, undo)]); show();
  };
  const shotLine = (id, t, sub) => el('div', {class: 'sf'}, shots.has(id) ? el('img', {src: shots.get(id).url, alt: ''}) : el('i'), el('span', {}, t, el('small', {}, sub)));

  // ── 換頁與清單
  const url = (p, id) => C.base + p + (id ? '#rv=' + encodeURIComponent(id) : '');
  const go = (path, id) => { if (path === page[0]) { close(); jump(id); } else location.href = url(path, id); };
  // 這一輪照她說的改好的地方、另外多放的東西（build.py 的 NEWS、MORE）：點了直接帶過去看。seen：這份清單的記號，清單有變就再列一次，草稿不動
  const seen = C.news.length + C.more.length ? hash(JSON.stringify([C.news, C.more])) : 1, met = () => { if (st.intro !== seen) { st.intro = seen; save(); } };
  const called = path => C.pages.find(p => p[0] === path)[1], wide = Math.max(2, ...[...C.news, ...C.more].map(n => called(n[1]).length));   // 頁名那一欄照最長的留寬，才不會拆成兩行
  const news = L => el('div', {class: 'nw', style: `--w:${wide}`}, ...L.map(([t, path, at]) => el('button', {on: {click: () => { met(); go(path, at); }}}, el('small', {}, called(path)), t)));
  const showList = () => {
    const n = list().length, g = el('div', {class: 'pg'});
    for (const p of C.pages) { const m = list().filter(([, i]) => i.path === p[0]).length; g.append(el('a', {href: url(p[0]), class: st.seen[p[0]] ? 'ok' : null, 'aria-current': p === page ? 'page' : null}, p[1], el('small', {}, m ? `改了 ${m} 處` : st.seen[p[0]] ? '看過了' : '還沒看'))); }
    open('換頁', [g, C.news.length ? el('h4', {}, '這次改好的') : null, C.news.length ? news(C.news) : null, C.more.length ? el('h4', {}, '另外多放的') : null, C.more.length ? news(C.more) : null, n ? el('h4', {}, `改了 ${n} 處`) : el('p', {class: 'm'}, '還沒有修改。打開左下角的開關，再點網頁上的字或圖。'),
      ...list().sort((a, b) => a[1].t - b[1].t).map(([id, i]) => el('div', {class: 'it'}, el('span', {class: 'm'}, i.page + '　' + i.k), el('del', {}, i.orig), i.pic ? shotLine(id, '換成這張', i.pic) : i.now !== i.orig && (i.now || i.k === '文字') ? el('ins', {}, i.now || '（刪掉這段）') : null, i.note ? el('span', {}, '說明：' + i.note) : null,
        el('div', {class: 'row'}, el('button', {on: {click: () => go(i.path, id)}}, '去看這裡'), el('button', {class: 't', on: {click: () => { drop(id); save(); paint(); showList(); }}}, '不改了'))))]);
  };

  // ── 傳給 Dennis：手機跳出分享選單（選 LINE），電腦複製文字
  const textAll = () => {
    const o = ['【奈可可網站・修改】'], P = photos().map(([id]) => id);
    C.qs.forEach(([q], n) => { const v = st.qs[n]; if (v && (v.a || v.n)) o.push(`・${q} → ${[v.a, v.n].filter(Boolean).join('：')}`); });
    for (const [id, i] of list().sort((a, b) => a[1].t - b[1].t)) o.push(`\n[${i.page}・${i.k}]\n原本：${i.orig}` + (i.pic ? `\n換成：照片 ${P.indexOf(id) + 1}（${i.pic}）` : i.now !== i.orig && (i.now || i.k === '文字') ? `\n改成：${i.now || '（刪掉）'}` : '') + (i.note ? `\n說明：${i.note}` : ''));
    if (P.length) o.push(`\n照片另外傳，共 ${P.length} 張。`);
    if (st.all) o.push('\n整體想法：' + st.all);
    if (st.go) o.push('\n' + st.go);
    return o.join('\n');
  };
  // 照片傳出去前，上面加一條標示（高度是圖寬的 15%）：左邊是被換掉的那張，寫明第幾張、哪一頁
  const tag = async (id, i, n) => {
    const a = await load(shots.get(id).url), o = await load(i.src).catch(() => null), W = Math.max(a.naturalWidth, 1080), H = Math.round(W * .15), c = el('canvas'), g = H * .12, s = H - g * 2, F = '"PingFang TC","Noto Sans TC",sans-serif';
    c.width = W; c.height = H + a.naturalHeight; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#1b2442'; x.fillRect(0, 0, W, H);
    if (o) { const m = Math.min(o.naturalWidth, o.naturalHeight); x.fillStyle = '#fff'; x.fillRect(g, g, s, s); x.drawImage(o, (o.naturalWidth - m) / 2, (o.naturalHeight - m) / 2, m, m, g, g, s, s); }
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; const X = o ? g * 3 + s : g * 2;
    x.font = `600 ${H * .3}px ${F}`; x.fillText(`照片 ${n}　${i.page}`, X, H * .34, W - X - g);
    x.font = `400 ${H * .21}px ${F}`; x.fillText(o ? '左邊這張，換成下面這張' : i.orig, X, H * .71, W - X - g);
    x.drawImage(a, Math.round((W - a.naturalWidth) / 2), H);
    return new File([await toBlob(c, 'image/jpeg')], `photo-${n}.jpg`, {type: 'image/jpeg'});
  };
  const showSend = () => {
    const all = el('textarea', {placeholder: '整體感覺、想加的內容，都可以寫在這裡'}); all.value = st.all; all.oninput = () => { st.all = all.value.trim(); save(); };
    const qs = C.qs.map(([q, opts, path, hint, pid, at], n) => {
      const v = st.qs[n] || (st.qs[n] = {}), note = el('input', {type: 'text', placeholder: hint || '可以在這裡說明'}), row = el('div', {class: 'row ch'});
      const sw = pid ? el('button', {class: 'k', type: 'button', hidden: v.a !== '想換一張', on: {click: () => { if (path === page[0]) { close(); jump(pid, true); } else location.href = C.base + path + '#swap=' + encodeURIComponent(pid); }}}, st.items[pid] && st.items[pid].pic ? '照片選好了，換另一張' : '選照片') : null;
      note.value = v.n || ''; note.hidden = !v.a || v.a === opts[0]; note.oninput = () => { v.n = note.value.trim(); save(); };
      opts.forEach(o => row.append(el('button', {type: 'button', 'aria-pressed': String(v.a === o), on: {click: () => { v.a = o; if (o === opts[0]) { v.n = ''; note.value = ''; } note.hidden = o === opts[0]; if (sw) sw.hidden = o !== '想換一張'; $$('button[aria-pressed]', row).forEach(b => b.setAttribute('aria-pressed', String(b.textContent === o))); save(); }}}, o)));
      row.append(el('button', {class: 't', type: 'button', on: {click: () => go(path, at)}}, '去看'));
      return el('div', {class: 'q'}, el('p', {}, `${n + 1}. ${q}`), row, sw, note);
    });
    const gog = el('div', {class: 'row ch'});
    ['改完就可以', '改完想再看一次'].forEach(o => gog.append(el('button', {type: 'button', 'aria-pressed': String(st.go === o), on: {click: () => { st.go = o; save(); $$('button', gog).forEach(b => b.setAttribute('aria-pressed', String(b.textContent === o))); }}}, o)));
    const msg = el('p', {class: 'okk', role: 'status'}), P = photos(), phone = !!navigator.share && coarse, sent = {};
    const how = P.length ? el('p', {class: 'm'}, coarse ? `照片另外傳：在 LINE 選這 ${P.length} 張傳給 Dennis，順序跟上面一樣。` : `照片另外傳：把這 ${P.length} 張拖進 LINE 給 Dennis，順序跟上面一樣。`) : null;
    let two = null, files = null;
    const said = () => { msg.textContent = !sent.t ? '照片傳出去了，修改內容也要傳。' : P.length && !sent.p ? (two ? `修改內容傳出去了。還有照片，按「${two.textContent}」。` : '修改內容傳出去了，照片也要記得傳。') : '都傳出去了，謝謝你。之後還想改，回到這裡改完再傳一次。'; msg.scrollIntoView({block: 'nearest'}); };
    const copy = async () => {
      const t = textAll();
      try { await navigator.clipboard.writeText(t); msg.textContent = '複製好了，到 LINE 貼給 Dennis 就可以。' + (P.length ? '照片也要記得一起傳。' : ''); msg.scrollIntoView({block: 'nearest'}); }
      catch { open('長按全選，再複製', [Object.assign(el('textarea', {readonly: ''}), {value: t, style: 'min-height:50vh'})]); }
    };
    const share = phone ? el('button', {class: 'k w', on: {click: async () => { try { await navigator.share({text: textAll()}); sent.t = 1; said(); } catch (e) { if (e.name !== 'AbortError') copy(); } }}}, P.length ? '1. 用 LINE 傳修改內容' : '用 LINE 傳給 Dennis') : null;
    // 照片先準備好，按下去才能馬上跳出分享選單；這支手機傳不了檔案就留著上面的說明
    const has = P.filter(([id]) => shots.has(id));
    if (phone && has.length && navigator.canShare) {
      two = el('button', {class: 'k w', disabled: true, on: {click: async () => { try { await navigator.share({files}); sent.p = 1; said(); } catch (e) { if (e.name !== 'AbortError') { how.hidden = false; msg.textContent = '這裡傳不出去，請到 LINE 直接選這幾張傳。'; } } }}}, `2. 用 LINE 傳 ${has.length} 張照片`);
      const off = () => { two.remove(); two = null; how.hidden = false; };
      how.hidden = true;
      Promise.all(has.map(([id, i]) => tag(id, i, P.findIndex(x => x[0] === id) + 1))).then(F => { if (navigator.canShare({files: F})) { files = F; two.disabled = false; } else off(); }).catch(off);
    }
    const left = C.pages.filter(p => !st.seen[p[0]] && p !== page).map(p => p[1]);
    open('傳給 Dennis', [el('p', {class: 'm'}, list().length ? `你改了 ${list().length} 處。` : '你還沒有改任何地方，不改也可以，回答下面幾題就好。'), left.length ? el('p', {class: 'm'}, '還沒看的頁面：' + left.join('、')) : null,
      el('h4', {}, '想問你幾件事'), ...qs, el('label', {}, '整體想法（可以不填）', all), el('p', {style: 'font-weight:500'}, '改完之後'), gog,
      P.length ? el('h4', {}, `你換了 ${P.length} 張照片`) : null, ...P.map(([id, i], n) => shotLine(id, `照片 ${n + 1}　${i.page}`, shots.has(id) ? i.pic : i.pic + '（這張請直接在 LINE 傳）')), how,
      el('div', {class: 'row'}, share, two, el('button', {class: share ? null : 'k', on: {click: copy}}, '複製修改內容')), msg]);
  };

  // 兩個視角的圖疊在一起，要找「現在看得見」的那一張
  const clear = e => { for (; e && e !== document.body; e = e.parentElement) if (+getComputedStyle(e).opacity < .5) return false; return true; };
  // ── 修改模式的點擊：攔在最前面；換視角、上班下班的鈕照常能按，才改得到另一面
  addEventListener('click', e => {
    if (!on || root.contains(e.target) || !e.target.closest) return;
    if (e.target.closest('[data-view-set],[data-mode-set],.hold,.eye:is(.load,.on)')) return;   // 正在放影片的那一格也不攔
    if (!e.target.closest('main')) return;
    const t = e.target.closest('[data-rv]');
    let p = e.detail && document.elementsFromPoint(e.clientX, e.clientY).find(x => x.dataset.rvi && clear(x)) || e.target.closest('[data-rvi]');
    if (!t && !p) { const box = e.target.closest('.fr,.view,.door,.hero,figure,.book,.spread,.hang a,li'), all = box ? $$('[data-rvi]', box) : []; p = all.find(clear) || all[0]; }   // 點到門板或框，就當作點現在看得見的第一張
    if (!t && !p && !e.target.closest('a,button')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (t) editText(t); else if (p) editPic(p);
  }, true);
  addEventListener('scroll', () => { if (!st.seen[page[0]] && scrollY + innerHeight > document.documentElement.scrollHeight * .72) { st.seen[page[0]] = 1; save(); } }, {passive: true});
  const jump = (id, swap) => {
    const e = id && $(/^\./.test(id) ? id : `[data-rv="${CSS.escape(id)}"],[data-rvi="${CSS.escape(id)}"]`); if (!e) return;
    const side = e.closest('.side-on') ? 'on' : e.closest('.side-off') ? 'off' : '';   // 在首頁的另一面就先切過去
    if (side && window.NK.setMode) window.NK.setMode(side, false);
    const box = e.closest('[data-view]'), mine = e.closest('[data-for]');
    const other = box && (mine ? box.dataset.view !== mine.dataset.for : !clear(e)) && $(mine ? `[data-view-set="${mine.dataset.for}"]` : '[data-view-set][aria-pressed=false]', box); if (other) other.click();   // 在另一個視角、另一款春聯就先換過去
    setTimeout(() => {
      if (swap) { e.scrollIntoView({block: 'center'}); setOn(true); editPic(e, true); return; }
      const r = e.getBoundingClientRect(), room = innerHeight - $('#rv .bar').offsetHeight;   // 扣掉底部工具列再置中；比畫面高的就從頂端開始看
      scrollTo(0, scrollY + r.top - Math.max(8, (room - r.height) / 2)); e.classList.add('rv-at'); setTimeout(() => e.classList.remove('rv-at'), 2600); }, 450);
  };

  paint(); let was = ''; try { was = sessionStorage.getItem('naicoco-rv-on'); } catch {}
  setOn(was === '1');
  const to = /^#(rv|swap)=(.+)$/.exec(location.hash);
  if (to) { history.replaceState(null, '', location.pathname); ready.then(() => jump(decodeURIComponent(to[2]), to[1] === 'swap')); }
  // 按上一頁回來時，瀏覽器會還原舊畫面，草稿要重讀，不然會蓋掉別頁剛改的
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  addEventListener('storage', e => { if (e.key === KEY) { st = read(); paint(); bar(); } });
  // 網址後面有 #hat 是要直接看首頁戴帽子那一塊，這次就不跳
  if (st.intro !== seen && location.hash !== '#hat') {
    const start = v => () => { close(); setOn(v); };
    if (C.news.length) open('改好了，再看一次', [el('p', {}, `你說的${C.news.length > 1 ? ` ${C.news.length} 個地方都` : '地方'}改好了，點一下就帶你過去。`), news(C.news), C.more.length ? el('p', {}, `另外多放了 ${C.more.length} 樣：`) : null, C.more.length ? news(C.more) : null, el('p', {class: 'm ln'}, el('span', {}, '還想改的，一樣直接點網頁上的字或圖。'), el('span', {}, '看完按右下角「傳給 Dennis」。')),
      el('div', {class: 'row'}, el('button', {class: 'k', on: {click: start(false)}}, '從頭看'), el('button', {on: {click: start(true)}}, '開始改'))], {wide: true, onClose: met});
    else open('奈可可的網站', [el('p', {}, `這是你網站的樣子，共 ${C.pages.length} 頁。想改哪裡，直接點那裡：`), el('p', {}, '點文字：直接改，馬上看到結果'), el('p', {}, '點畫或照片：選一張換上去，或說不要放'), el('p', {}, '看完按右下角「傳給 Dennis」'),
      el('p', {class: 'm'}, '首頁有兩面，右上角可以切換上班和下班。'), el('p', {class: 'm'}, '改到一半可以先離開，用同一支手機或電腦回來會接著改。'),
      el('div', {class: 'row'}, el('button', {class: 'k', on: {click: start(false)}}, '先看看'), el('button', {on: {click: start(true)}}, '開始改'))], {wide: true, onClose: met});
  }
})();
