/* 奈可可網站的互動：上班／下班、換視角、起霧、聊天室、寫生地圖、戴帽子、走近看 */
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
  const look = (box, v) => {
    if (box.dataset.view === v) return;
    box.dataset.view = v;
    $$('[data-view-set]', box).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.viewSet === v)));
    $$('[data-for]', box).forEach(e => e.classList.toggle('now', e.dataset.for === v));
    box.dispatchEvent(new Event('look'));
  };
  $$('[data-view-set]').forEach(b => b.addEventListener('click', () => look(b.closest('[data-view]'), b.dataset.viewSet)));

  // ── 春聯：還在下面的（或在首頁另一面的）先空著，滑到眼前才一張一張貼上去
  const doors = calm || !window.IntersectionObserver ? [] : $$('.door').filter(d => !d.offsetParent || d.getBoundingClientRect().top > innerHeight);
  if (doors.length) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('bare'); io.unobserve(e.target); } }), {threshold: .3});
    doors.forEach(d => { d.classList.add('bare'); io.observe(d); });
  }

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
      // 快到底時把判斷的線往下移，最後幾站才輪得到
      const y = innerHeight * .42 + Math.max(0, innerHeight * .5 - (document.documentElement.scrollHeight - innerHeight - scrollY)); let i = 0;
      stops.forEach((s, n) => { if (s.getBoundingClientRect().top < y) i = n; });
      pins.forEach(p => p.classList.toggle('now', p.dataset.stops.split(',').includes(String(i))));
    };
    addEventListener('scroll', mark, {passive: true}); mark();
  }

  // ── 戴帽子那一頁的側拍短片：沒有聲音，看得到才播，右下角可以暫停。
  // 手機省電模式不准自己播、或設定成減少動態時，就停在圈好攝影機的那一格，想看再按
  $$('.clip').forEach(box => {
    const v = $('video', box), b = $('.hold', box); let want = !calm, seen = false;
    const paint = () => { box.classList.toggle('still', v.paused); b.setAttribute('aria-label', v.paused ? '播放短片' : '暫停短片'); };
    const run = () => { const p = v.play(); if (p) p.catch(() => paint()); };   // 不准自己播：圖留著，按鈕變成播放
    v.muted = true; b.hidden = false; paint();
    v.addEventListener('playing', () => { box.classList.add('on'); paint(); }); v.addEventListener('pause', paint);
    v.addEventListener('error', () => { box.classList.remove('on'); b.hidden = true; });   // 影片載不到：只剩圖，按鈕也收起來
    b.addEventListener('click', () => { want = v.paused; if (want) run(); else v.pause(); });
    if (!window.IntersectionObserver) { if (want) run(); return; }
    new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen && want) run(); else if (!seen) v.pause(); }, {threshold: .35}).observe($('.pane', box));
  });

  // ── 戴帽子：按「戴上帽子」才去載 YouTube，等的時候帽簷蓋著；播完自動換回畫好的那張
  const eyes = $$('.eye[data-yt]');
  if (eyes.length) {
    let api = null, last = null, turned = 0;   // last：最近看的那一次。播放器只留它的，換一次就收掉前一個
    const all = [], ahead = m => { if (last === m) return; if (last) { if (last.on()) return; last.quit(); } last = m; m.make(); };   // 先把播放器準備好
    const youtube = () => api = api || new Promise((ok, no) => {
      if (window.YT && window.YT.Player) { ok(window.YT); return; }
      const s = document.createElement('script');
      window.onYouTubeIframeAPIReady = () => ok(window.YT);
      s.onerror = () => { api = null; s.remove(); no(new Error('YouTube')); };
      s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s);
    });
    eyes.forEach(eye => {
      const box = eye.closest('[data-view]'), film = $('.film', eye), out = $('.out', box), on = () => box.dataset.view === 'hat';
      let p = null, up = false, over = false, hushed = false, born = 0, t0 = 0, cover = 0, limit = 0, tick = 0;
      // 帽簷至少蓋滿一次再抬起來，露出影片
      const lift = () => { clearTimeout(limit); clearTimeout(cover); cover = setTimeout(() => { eye.classList.remove('load'); eye.classList.add('on'); }, Math.max(0, 600 - (Date.now() - t0))); };
      const end = () => { const q = p; p = null; up = over = hushed = false; born = 0; if (q) setTimeout(() => { try { q.destroy(); } catch {} }, eye.offsetParent ? 700 : 0); };   // 還看得到就等畫疊上來再拆，已經收起來就馬上拆
      const me = {eye, on, off: () => look(box, 'pic'), quit: () => { me.off(); end(); }};
      const fail = () => { out.hidden = false; me.quit(); };   // 影片打不開：換回畫，多一個到 YouTube 看的連結
      const done = () => { over = true; me.off(); };
      const near = () => { const d = p && Date.now() - t0 > 1200 && p.getDuration(); if (d && d - p.getCurrentTime() < .8) done(); };   // 最後一秒疊化回畫，趕在 YouTube 的推薦影片出現之前
      const state = n => {
        clearInterval(tick); if (!p) return;
        if (!on()) { if (n === 1) p.pauseVideo(); return; }
        if (n === 1) { lift(); tick = setInterval(near, 150); }
        if (n === 0) done();
      };
      // 手機不准有聲音的自己播時，先靜音播；還是不行就抬起帽簷，讓人按播放鍵
      const ask = () => { if (p && up) { hushed = false; p.unMute(); } lift(); };
      const hush = () => { if (!p || !on()) return; if (hushed) { ask(); return; } hushed = true; p.mute(); p.playVideo(); clearTimeout(limit); limit = setTimeout(ask, 2000); };
      const play = () => {
        if (over) { over = false; p.seekTo(0, true); }
        p.playVideo(); if (p.getPlayerState() === 1) { state(1); return; }
        clearTimeout(limit); limit = setTimeout(() => { if (p && p.getPlayerState() === 3) limit = setTimeout(lift, 4000); else hush(); }, 2500);   // 還在載就多等一下
      };
      // 建播放器；born 用來認，等的時候被收掉就不建了
      const make = () => {
        if (born) return; const n = born = Date.now();
        youtube().then(YT => {
          if (born !== n) return;
          const slot = document.createElement('div'); film.replaceChildren(slot);
          const q = p = new YT.Player(slot, {
            host: 'https://www.youtube-nocookie.com', videoId: eye.dataset.yt, width: '100%', height: '100%', playerVars: {playsinline: 1, rel: 0, hl: 'zh-TW'},
            events: {
              onReady: () => { if (p !== q) return; up = true; q.getIframe().title = eye.dataset.title; if (on()) play(); },
              onStateChange: e => { if (p === q) state(e.data); }, onAutoplayBlocked: () => { if (p === q) hush(); }, onError: () => { if (p === q) fail(); }
            }
          });
        }, () => { if (born === n) { born = 0; if (on()) fail(); } });
      };
      const wear = () => {
        if (last && last !== me) last.quit();
        last = me; t0 = Date.now(); eye.classList.add('load'); out.hidden = true;
        // 影片和切換鈕都要在畫面裡（bar：預覽版下面那條工具列，正式版沒有）
        const a = eye.getBoundingClientRect(), b = $('.sw', box).getBoundingClientRect(), top = Math.min(a.top, b.top) - 8, bar = parseFloat(getComputedStyle(document.body).getPropertyValue('--bar')) || 0, low = Math.max(a.bottom, b.bottom) + 8 + bar - innerHeight, by = top < 0 ? top : low > 0 ? Math.min(low, top) : 0;
        if (by) scrollBy({top: by, behavior: calm ? 'auto' : 'smooth'});
        clearTimeout(limit); limit = setTimeout(fail, 12000);
        if (up) { if (hushed) { hushed = false; p.unMute(); } play(); } else make();   // 上次是靜音播的，這次是人按的，聲音打開
      };
      const take = () => {
        clearTimeout(cover); clearTimeout(limit); clearInterval(tick);
        eye.classList.remove('load', 'on');
        if (film.contains(document.activeElement)) $('[data-view-set=hat]', box).focus({preventScroll: true});
        setTimeout(() => { if (p && up && !on()) p.pauseVideo(); }, eye.offsetParent ? 620 : 0);   // 等畫疊上來再停，不然會閃過播放器的暫停圖示；整塊已經收起來就馬上停
      };
      box.addEventListener('look', () => { if (on()) wear(); else take(); });
      me.make = make; all.push(me);
    });
    // iPhone 只准在「按下去的當下」播有聲音的影片，所以先把播放器準備好；其他瀏覽器按了才載入。
    // 手機準備畫面上最完整的那一次（原本那一次還一樣完整就不換），電腦是滑鼠移到哪一次就準備哪一次
    if (/Apple/.test(navigator.vendor)) {
      const seen = new Map(), much = m => m && seen.get(m.eye) || 0; let stay = 0;
      const io = new IntersectionObserver(es => {
        es.forEach(e => seen.set(e.target, e.intersectionRatio)); clearTimeout(stay);
        stay = setTimeout(() => { const m = all.reduce((a, b) => much(b) > much(a) + .05 ? b : a); if (much(m) >= .4 && much(m) > much(last) + .05) ahead(m); }, 400);
      }, {threshold: [0, .2, .4, .6, .8, 1]});
      all.forEach(m => { io.observe(m.eye); m.eye.closest('[data-view]').addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') ahead(m); }); });
    }
    // 滑到看不見、或切到上班那一面，就拿下帽子、聲音停下來。全螢幕看片時轉手機也會動到畫面，那不算離開
    addEventListener('resize', () => { turned = Date.now(); });
    addEventListener('scroll', () => {
      if (!last || !last.on() || document.fullscreenElement || document.webkitFullscreenElement || Date.now() - turned < 900) return;
      const r = last.eye.getBoundingClientRect(); if (!r.height || r.bottom < 0 || r.top > innerHeight) last.off();
    }, {passive: true});
    addEventListener('pagehide', () => { if (last) last.off(); });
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
