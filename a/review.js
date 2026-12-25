/* 奈可可網站・修改模式（只在預覽版載入）。
   點字就地改、點畫留意見、九頁共用一份草稿（存在這支手機或電腦），最後把修改內容傳給 Dennis。 */
(() => {
  'use strict';
  const C = window.RV_CONFIG, KEY = 'naicoco-review:' + C.rev;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const blank = {items: {}, qs: {}, all: '', go: '', seen: {}, intro: 0};
  let st, canSave = true;
  try { st = Object.assign(JSON.parse(JSON.stringify(blank)), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { st = JSON.parse(JSON.stringify(blank)); }
  const here = location.pathname.replace(/index\.html$/, '');
  const page = C.pages.find(p => here === C.base + p[0]) || C.pages[0];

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
  const SEL = 'h1,h2,h3,p,b,small,time,a.go,.label span,.tag .l', NO = '.chat,.leave,.sw,.btn,.map,#zoom';
  const textOf = e => { const c = e.cloneNode(true); $$('br', c).forEach(x => x.replaceWith('\n')); $$('.l', c).forEach(x => x.append('\n')); return c.textContent.split('\n').map(s => s.replace(/[ \t]+/g, ' ').trim()).filter(Boolean).join('\n'); };
  const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
  const blocks = $$(SEL.split(',').map(s => 'main ' + s).join(',')).filter(e => !e.closest(NO) && !$(SEL, e) && textOf(e));
  for (const e of blocks) { e._o = textOf(e); e._h = e.innerHTML; e.dataset.rv = 't' + hash(e._o); }
  const pics = $$('main img:not(.wood)').filter(i => !i.closest('.veil,#zoom,.map') && i.getAttribute('src'));
  for (const i of pics) i.dataset.rvi = 'p' + i.getAttribute('src').split('/').pop().replace(/\.\w+$/, '');
  const put = (e, t) => { e.textContent = ''; const L = t.split('\n'); L.forEach(s => e.append(L.length > 1 ? el('span', {class: 'l'}, s) : s)); };

  // ── 草稿
  const list = () => Object.entries(st.items);
  const save = () => { if (list().some(([, i]) => i.path === page[0])) st.seen[page[0]] = 1; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { canSave = false; } bar(); };
  const paint = () => {
    for (const e of blocks) {
      const i = st.items[e.dataset.rv], c = i && i.now != null && i.now !== i.orig;
      if (c) put(e, i.now || '（刪掉這段）'); else if (e._p) e.innerHTML = e._h;
      e._p = c; e.classList.toggle('rv-c', !!c); e.classList.toggle('rv-n', !!(i && !c && i.note));
    }
    for (const p of pics) (p.closest('.fr') || p).classList.toggle('rv-n', !!st.items[p.dataset.rvi]);
  };

  // ── 介面
  const root = el('div', {id: 'rv'}), shade = el('div', {class: 'sh', hidden: true}), panel = el('section', {class: 'pn', hidden: true, role: 'dialog', 'aria-label': '修改工具'}), barEl = el('div', {class: 'bar'});
  root.append(shade, panel, barEl); document.body.append(root); document.body.classList.add('rv');
  let on = false, onClose = null;
  const setOn = v => { on = v; document.body.classList.toggle('rv-on', v); try { sessionStorage.setItem('naicoco-rv-on', v ? '1' : ''); } catch {} bar(); };
  const bar = () => {
    const n = list().length;
    barEl.replaceChildren(
      el('button', {class: 'sw2', role: 'switch', 'aria-checked': String(on), on: {click: () => setOn(!on)}}, el('i'), el('span', {}, on ? '點字就能改' : '只是看看')),
      el('button', {class: 'g', on: {click: showList}}, n ? `改了 ${n} 處` : '換頁'),
      el('button', {class: 'k', on: {click: showSend}}, '傳給 Dennis'));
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
  const editPic = p => {
    const id = p.dataset.rvi, old = st.items[id], what = '圖：' + (p.alt || ''); let pick = (old && old.now) || '';
    const note = el('textarea', {placeholder: '例：換成雲端資料夾裡的哪一張、這張的名字是…'}); note.value = (old && old.note) || '';
    const ch = el('div', {class: 'row ch'});
    ['換一張', '不要放這張', '裁切或位置要調'].forEach(o => ch.append(el('button', {type: 'button', 'aria-pressed': String(o === pick), on: {click: () => { pick = pick === o ? '' : o; $$('button', ch).forEach(b => b.setAttribute('aria-pressed', String(b.textContent === pick))); }}}, o)));
    const ok = () => { const n = note.value.trim(); if (pick || n) st.items[id] = {k: '圖', page: page[1], path: page[0], orig: what, now: pick, note: n, t: Date.now()}; else delete st.items[id]; save(); paint(); close(); };
    open('這張圖', [el('img', {class: 'th', src: p.currentSrc || p.src, alt: ''}), el('p', {class: 'm'}, what), ch, el('label', {}, '想說的話', note),
      el('div', {class: 'row'}, el('button', {class: 'k', on: {click: ok}}, '存起來'), old ? el('button', {on: {click: () => { delete st.items[id]; save(); paint(); close(); }}}, '不改了') : null)]);
  };

  // ── 換頁與清單
  const url = (p, id) => C.base + p + (id ? '#rv=' + id : '');
  const go = (path, id) => { if (path === page[0]) { close(); jump(id); } else location.href = url(path, id); };
  const showList = () => {
    const n = list().length, g = el('div', {class: 'pg'});
    for (const p of C.pages) { const m = list().filter(([, i]) => i.path === p[0]).length; g.append(el('a', {href: url(p[0]), class: st.seen[p[0]] ? 'ok' : null, 'aria-current': p === page ? 'page' : null}, p[1], el('small', {}, m ? `改了 ${m} 處` : st.seen[p[0]] ? '看過了' : '還沒看'))); }
    open('換頁', [g, n ? el('h4', {}, `改了 ${n} 處`) : el('p', {class: 'm'}, '還沒有修改。打開左下角的「點字就能改」，再點網頁上的字或畫。'),
      ...list().sort((a, b) => a[1].t - b[1].t).map(([id, i]) => el('div', {class: 'it'}, el('span', {class: 'm'}, i.page + '　' + i.k), el('del', {}, i.orig), i.now !== i.orig && (i.now || i.k === '文字') ? el('ins', {}, i.now || '（刪掉這段）') : null, i.note ? el('span', {}, '說明：' + i.note) : null,
        el('div', {class: 'row'}, el('button', {on: {click: () => go(i.path, id)}}, '去看這裡'), el('button', {class: 't', on: {click: () => { delete st.items[id]; save(); paint(); showList(); }}}, '不改了'))))]);
  };

  // ── 傳給 Dennis：手機跳出分享選單（選 LINE），電腦複製文字
  const textAll = () => {
    const o = ['【奈可可網站・修改】'];
    C.qs.forEach(([q], n) => { const v = st.qs[n]; if (v && (v.a || v.n)) o.push(`・${q} → ${[v.a, v.n].filter(Boolean).join('：')}`); });
    for (const [, i] of list().sort((a, b) => a[1].t - b[1].t)) o.push(`\n[${i.page}・${i.k}]\n原本：${i.orig}` + (i.now !== i.orig && (i.now || i.k === '文字') ? `\n改成：${i.now || '（刪掉）'}` : '') + (i.note ? `\n說明：${i.note}` : ''));
    if (st.all) o.push('\n整體想法：' + st.all);
    if (st.go) o.push('\n' + st.go);
    return o.join('\n');
  };
  const showSend = () => {
    const all = el('textarea', {placeholder: '整體感覺、想加的內容，都可以寫在這裡'}); all.value = st.all; all.oninput = () => { st.all = all.value.trim(); save(); };
    const qs = C.qs.map(([q, opts, path, hint], n) => {
      const v = st.qs[n] || (st.qs[n] = {}), note = el('input', {type: 'text', placeholder: hint || '可以在這裡說明'}), row = el('div', {class: 'row ch'});
      note.value = v.n || ''; note.hidden = !v.a || v.a === opts[0]; note.oninput = () => { v.n = note.value.trim(); save(); };
      opts.forEach(o => row.append(el('button', {type: 'button', 'aria-pressed': String(v.a === o), on: {click: () => { v.a = o; if (o === opts[0]) { v.n = ''; note.value = ''; } note.hidden = o === opts[0]; $$('button[aria-pressed]', row).forEach(b => b.setAttribute('aria-pressed', String(b.textContent === o))); save(); }}}, o)));
      row.append(el('button', {class: 't', type: 'button', on: {click: () => { if (path === page[0]) close(); else location.href = C.base + path; }}}, '去看'));
      return el('div', {class: 'q'}, el('p', {}, `${n + 1}. ${q}`), row, note);
    });
    const gog = el('div', {class: 'row ch'});
    ['改完就可以', '改完想再看一次'].forEach(o => gog.append(el('button', {type: 'button', 'aria-pressed': String(st.go === o), on: {click: () => { st.go = o; save(); $$('button', gog).forEach(b => b.setAttribute('aria-pressed', String(b.textContent === o))); }}}, o)));
    const msg = el('p', {class: 'okk', role: 'status'});
    const copy = async () => {
      const t = textAll();
      try { await navigator.clipboard.writeText(t); msg.textContent = '複製好了，到 LINE 貼給 Dennis 就可以。'; }
      catch { open('長按全選，再複製', [Object.assign(el('textarea', {readonly: ''}), {value: t, style: 'min-height:50vh'})]); }
    };
    const share = navigator.share && matchMedia('(pointer:coarse)').matches ? el('button', {class: 'k', on: {click: async () => { try { await navigator.share({text: textAll()}); msg.textContent = '傳出去了，謝謝你。之後還想改，回到這裡改完再傳一次。'; } catch (e) { if (e.name !== 'AbortError') copy(); } }}}, '用 LINE 傳給 Dennis') : null;
    const left = C.pages.filter(p => !st.seen[p[0]] && p !== page).map(p => p[1]);
    open('傳給 Dennis', [el('p', {class: 'm'}, list().length ? `你改了 ${list().length} 處。` : '你還沒有改任何地方，不改也可以，回答下面幾題就好。'), left.length ? el('p', {class: 'm'}, '還沒看的頁面：' + left.join('、')) : null,
      el('h4', {}, '想問你幾件事'), ...qs, el('label', {}, '整體想法（可以不填）', all), el('p', {style: 'font-weight:500'}, '改完之後'), gog,
      el('div', {class: 'row'}, share, el('button', {class: share ? null : 'k', on: {click: copy}}, '複製修改內容')), msg]);
  };

  // ── 修改模式的點擊：攔在最前面；換視角、上班下班的鈕照常能按，才改得到另一面
  addEventListener('click', e => {
    if (!on || root.contains(e.target) || !e.target.closest) return;
    if (e.target.closest('[data-view-set],[data-mode-set]')) return;
    if (!e.target.closest('main')) return;
    const t = e.target.closest('[data-rv]');
    let p = e.target.closest('[data-rvi]');
    if (!t && !p) { const box = e.target.closest('.fr,.view,.hero,figure,.book,.spread,.hang a,li'); p = box && $('[data-rvi]', box); }
    if (!t && !p && !e.target.closest('a,button')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (t) editText(t); else if (p) editPic(p);
  }, true);
  addEventListener('scroll', () => { if (!st.seen[page[0]] && scrollY + innerHeight > document.documentElement.scrollHeight * .72) { st.seen[page[0]] = 1; save(); } }, {passive: true});
  const jump = id => {
    const e = id && $(`[data-rv="${CSS.escape(id)}"],[data-rvi="${CSS.escape(id)}"]`); if (!e) return;
    const side = e.closest('.side-on') ? 'on' : e.closest('.side-off') ? 'off' : '';   // 在首頁的另一面就先切過去
    if (side && window.NK.setMode) window.NK.setMode(side, false);
    setTimeout(() => { e.scrollIntoView({block: 'center'}); e.classList.add('rv-at'); setTimeout(() => e.classList.remove('rv-at'), 2600); }, 450);
  };

  paint(); let was = ''; try { was = sessionStorage.getItem('naicoco-rv-on'); } catch {}
  setOn(was === '1');
  if (location.hash.startsWith('#rv=')) jump(decodeURIComponent(location.hash.slice(4)));
  if (!st.intro) {
    const start = v => () => { st.intro = 1; save(); close(); setOn(v); };
    open('奈可可的網站', [el('p', {}, `這是你網站的樣子，共 ${C.pages.length} 頁。想改哪裡，直接點那裡：`), el('p', {}, '點文字：直接改，馬上看到結果'), el('p', {}, '點畫或照片：說要換、不放，或告訴我們名字'), el('p', {}, '看完按右下角「傳給 Dennis」'),
      el('p', {class: 'm'}, '首頁有兩面，右上角可以切換上班和下班。'), el('p', {class: 'm'}, '改到一半可以先離開，用同一支手機或電腦回來會接著改。'),
      el('div', {class: 'row'}, el('button', {class: 'k', on: {click: start(false)}}, '先看看'), el('button', {on: {click: start(true)}}, '開始改'))], {wide: true});
  }
})();
