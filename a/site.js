/* 奈可可網站的互動：上班／下班、換視角、起霧、聊天室、寫生地圖、走近看 */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 聊天室：一則一則傳過來，時間是現在的臺北時間
  // 寫成 const 箭頭函式並放在最前面：Safari 對區塊內的 function 宣告會抓不到同一層的 let
  const msgs = $$('.chat li');
  let shown = 0, wait = 0;
  const show = li => { const t = $('time', li); if (t) t.textContent = window.NK.now().hm; li.classList.add('on'); };
  const kick = () => {
    if (wait || shown >= msgs.length) return;
    const li = msgs[shown], r = li.getBoundingClientRect();
    if (!li.offsetParent || r.top > innerHeight * .9) return;
    show(li); shown++;
    wait = setTimeout(() => { wait = 0; kick(); }, calm || r.bottom < 0 ? 30 : 760);
  };
  if (msgs.length) {
    if (calm) { msgs.forEach(show); shown = msgs.length; }
    addEventListener('scroll', kick, {passive: true}); addEventListener('resize', kick);
    setTimeout(kick, 350);
  }

  // ── 上班／下班（首頁）
  const modeButtons = $$('[data-mode-set]');
  const paintMode = () => modeButtons.forEach(b => b.hasAttribute('aria-pressed') && b.setAttribute('aria-pressed', String(b.dataset.modeSet === root.dataset.mode)));
  window.NK.setMode = (m, top = true) => {
    const apply = () => { root.dataset.mode = m; paintMode(); if (top) scrollTo(0, 0); kick(); };
    try { sessionStorage.setItem('naicoco-mode', m); } catch {}
    if (!document.startViewTransition || calm) { apply(); return; }
    const t = document.startViewTransition(apply), quiet = () => {};   // 動畫被打斷（換頁、視窗在背景）不算錯誤
    t.ready.catch(quiet); t.finished.catch(quiet); t.updateCallbackDone.catch(quiet);
  };
  modeButtons.forEach(b => b.addEventListener('click', () => window.NK.setMode(b.dataset.modeSet)));
  paintMode();
  const clock = $('.clock');
  if (clock) { const t = () => { clock.textContent = window.NK.now().label; }; t(); setInterval(t, 20000); }
  // 換頁再回來時，瀏覽器會直接還原上次的畫面，按鈕要跟著對
  addEventListener('pageshow', paintMode);

  // ── 換視角
  $$('[data-view]').forEach(box => {
    const bs = $$('[data-view-set]', box);
    bs.forEach(b => b.addEventListener('click', () => {
      box.dataset.view = b.dataset.viewSet;
      bs.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    }));
  });

  // ── 霧：畫面在動的時候起霧，停下來約半秒後慢慢散開
  if ($('.v-fog') && !calm) {
    let timer;
    const moving = () => { root.classList.add('fogged'); clearTimeout(timer); timer = setTimeout(() => root.classList.remove('fogged'), 520); };
    ['scroll', 'wheel', 'touchmove'].forEach(t => addEventListener(t, moving, {passive: true}));
    moving();
  }

  // ── 寫生地圖：讀到哪一站，地圖上那一站就變大
  const stops = $$('.stops li');
  if (stops.length) {
    const pins = $$('.pin');
    const mark = () => {
      const y = innerHeight * .42; let i = 0;
      stops.forEach((s, n) => { if (s.getBoundingClientRect().top < y) i = n; });
      pins.forEach(p => p.classList.toggle('now', p.dataset.stops.split(',').includes(String(i))));
    };
    addEventListener('scroll', mark, {passive: true}); mark();
  }

  // ── 走近看：點牆上的畫，拿掉框放大
  const dlg = $('#zoom'), arts = $$('[data-zoom]');
  if (dlg && arts.length) {
    const im = $('img', dlg); let at = 0;
    const open = i => { at = (i + arts.length) % arts.length; const a = $('.art img', arts[at]); im.src = a.currentSrc || a.src; im.alt = a.alt; if (!dlg.open) dlg.showModal(); };
    arts.forEach((a, i) => a.addEventListener('click', () => open(i)));
    $('.x', dlg).addEventListener('click', () => dlg.close());
    $('.prev', dlg).addEventListener('click', () => open(at - 1)); $('.nxt', dlg).addEventListener('click', () => open(at + 1));
    dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') open(at - 1); if (e.key === 'ArrowRight') open(at + 1); });
    dlg.addEventListener('click', e => { if (!e.target.closest('button,img')) dlg.close(); });
  }
})();
