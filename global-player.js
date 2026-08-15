/* 全局底部音乐播放器（一级~三级页面）
 * - 进入页面随机播放站内歌曲库（浏览器禁止无声自动播放时，首次交互后开始）
 * - 上一曲/下一曲：在曲库中随机切换
 * - 音量滑块：实时调节，localStorage 持久化（默认 50%），刷新/切换后保留
 * - 跨页面连续播放：歌曲/进度/音量在 1↔2↔3 及返回时正确保留与恢复（基于同源存储）
 * - 底部固定，独立于 3D 宇宙容器，不随旋转动画转动
 * - 自带搜索框，可按歌名/风格检索并播放
 * 用法：在一级~三级页面 </body> 前加
 *   <script src="songs.js"></script>
 *   <script src="global-player.js"></script>
 * 四级页面不要引入本文件。
 */
(function () {
  'use strict';
  var SONGS = (window.SITE_SONGS || []);
  var KEY = 'gp_state_v1';          // 当前歌曲/进度/播放态（会话内跨页延续，用 sessionStorage）
  var VOL = 'gp_volume';            // 音量（跨刷新/会话，用 localStorage）
  var DEFAULT_VOL = 0.5;

  // ---------- 注入样式 ----------
  var css = '' +
    '#gp-player{position:fixed;left:0;right:0;bottom:0;z-index:9999;display:flex;align-items:center;gap:12px;' +
    'padding:10px 18px;background:rgba(10,6,20,0.82);border-top:1px solid rgba(180,120,255,0.35);' +
    'backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#ecdcff;font-family:inherit;' +
    'box-shadow:0 -8px 30px rgba(0,0,0,0.45);user-select:none;}' +
    '#gp-player *{box-sizing:border-box;}' +
    '#gp-play,#gp-prev,#gp-next{width:38px;height:38px;flex:0 0 38px;border-radius:50%;border:1px solid rgba(200,140,255,0.55);' +
    'background:rgba(120,70,200,0.22);color:#fff;font-size:15px;cursor:pointer;transition:.2s;display:flex;align-items:center;justify-content:center;}' +
    '#gp-play:hover,#gp-prev:hover,#gp-next:hover{background:rgba(150,90,230,0.5);}' +
    '#gp-eq{display:flex;align-items:flex-end;gap:2px;height:20px;flex:0 0 auto;}' +
    '#gp-eq i{width:3px;background:linear-gradient(180deg,#56f9d7,#d47aff);height:20%;border-radius:2px;transition:height .12s;}' +
    '#gp-meta{flex:0 0 210px;min-width:0;}' +
    '#gp-name{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '#gp-crumb{font-size:11px;color:rgba(210,190,255,0.6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '#gp-prog{flex:1 1 auto;height:6px;border-radius:3px;background:rgba(255,255,255,0.12);cursor:pointer;position:relative;}' +
    '#gp-bar{position:absolute;left:0;top:0;bottom:0;width:0%;border-radius:3px;background:linear-gradient(90deg,#d47aff,#56f9d7);}' +
    '#gp-time{flex:0 0 86px;text-align:right;font-size:12px;color:rgba(220,200,255,0.7);font-variant-numeric:tabular-nums;}' +
    '#gp-vol{display:flex;align-items:center;gap:6px;flex:0 0 auto;}' +
    '#gp-vol label{font-size:11px;color:rgba(210,190,255,0.7);}' +
    '#gp-vol input{width:84px;accent-color:#d47aff;cursor:pointer;}' +
    '#gp-search{position:relative;flex:0 0 230px;}' +
    '#gp-search input{width:100%;padding:8px 12px;border-radius:18px;background:rgba(20,12,36,0.7);' +
    'border:1px solid rgba(190,140,255,0.4);color:#fff;font-size:13px;outline:none;}' +
    '#gp-search input:focus{border-color:rgba(220,160,255,0.95);}' +
    '#gp-results{position:absolute;bottom:46px;right:0;width:300px;max-height:50vh;overflow-y:auto;display:none;' +
    'background:rgba(18,10,32,0.96);border:1px solid rgba(190,140,255,0.38);border-radius:12px;padding:6px;' +
    'box-shadow:0 14px 40px rgba(0,0,0,0.5);}' +
    '#gp-results.show{display:block;}' +
    '.gp-item{padding:9px 11px;border-radius:8px;cursor:pointer;color:#ecdcff;border-bottom:1px dashed rgba(170,130,255,0.14);}' +
    '.gp-item:last-child{border-bottom:none;}' +
    '.gp-item:hover{background:rgba(150,90,230,0.38);}' +
    '.gp-item .gi-name{font-size:13px;font-weight:600;}' +
    '.gp-item .gi-crumb{font-size:11px;color:rgba(210,190,255,0.6);margin-top:2px;}' +
    '.gp-empty{padding:10px;color:rgba(220,200,255,0.55);font-size:12px;}' +
    '@media(max-width:720px){#gp-meta{flex-basis:120px;}#gp-search{flex-basis:140px;}#gp-time{flex-basis:58px;}#gp-vol input{width:60px;}}';
  var styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ---------- 构建 DOM（独立挂到 body，脱离宇宙容器） ----------
  var player = document.createElement('div');
  player.id = 'gp-player';
  player.innerHTML = '' +
    '<button id="gp-prev" title="上一曲（随机）">&#9198;</button>' +
    '<button id="gp-play" title="播放/暂停">&#9654;</button>' +
    '<button id="gp-next" title="下一曲（随机）">&#9197;</button>' +
    '<div id="gp-eq"><i></i><i></i><i></i><i></i><i></i></div>' +
    '<div id="gp-meta"><div id="gp-name">准备中…</div><div id="gp-crumb">站内歌曲库</div></div>' +
    '<div id="gp-prog"><div id="gp-bar"></div></div>' +
    '<div id="gp-time">0:00</div>' +
    '<div id="gp-vol"><label>音量</label><input id="gp-vol-input" type="range" min="0" max="1" step="0.01" value="' + DEFAULT_VOL + '"/></div>' +
    '<div id="gp-search"><input id="gp-search-input" type="text" placeholder="搜索歌曲 / 风格…" autocomplete="off"/>' +
    '<div id="gp-results"></div></div>';
  document.body.appendChild(player);

  var audio = new Audio();
  audio.preload = 'auto';   // 跨页跳转后需尽快恢复播放，预加载减少卡顿（配合 COS 的 Cache-Control 缓存更佳）

  // ---------- 轻度防盗（仅挡“随手党”，无法真正阻止下载） ----------
  // 浏览器能播放就必须下发完整音频，任何人用 F12/网络面板都能取到原文件。
  // 以下只做“提高门槛”：禁右键/拖拽/选区，不暴露原生下载按钮。
  try {
    player.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    player.addEventListener('dragstart', function (e) { e.preventDefault(); });
    audio.setAttribute('controls', 'false');
    audio.removeAttribute('controls');
    audio.draggable = false;
    player.style.userSelect = 'none';
    player.style.webkitUserDrag = 'none';
    player.style.webkitUserSelect = 'none';
  } catch (e) {}

  function $(id) { return document.getElementById(id); }
  var btn = $('gp-play'), prevBtn = $('gp-prev'), nextBtn = $('gp-next'),
    nameEl = $('gp-name'), crumbEl = $('gp-crumb'),
    prog = $('gp-prog'), bar = $('gp-bar'), timeEl = $('gp-time'),
    volInput = $('gp-vol-input'),
    sInput = $('gp-search-input'), sRes = $('gp-results'), eq = $('gp-eq');
  var eqBars = eq ? eq.querySelectorAll('i') : [];
  var cur = { src: '', name: '', style: '', sub: '' };

  function fmt(s) { if (!isFinite(s) || s < 0) return '0:00'; var m = Math.floor(s / 60), ss = Math.floor(s % 60); return m + ':' + String(ss).padStart(2, '0'); }
  function setMeta() { nameEl.textContent = cur.name || '未选择'; crumbEl.textContent = (cur.style ? cur.style + ' · ' : '') + (cur.sub || ''); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  // ---------- 音量（localStorage 持久化，默认 50%） ----------
  function loadVolume() {
    var v = DEFAULT_VOL;
    try { var s = parseFloat(localStorage.getItem(VOL)); if (isFinite(s) && s >= 0 && s <= 1) v = s; } catch (e) {}
    return v;
  }
  function applyVolume(v) { audio.volume = v; if (volInput) volInput.value = v; }
  applyVolume(loadVolume());
  if (volInput) volInput.addEventListener('input', function () {
    var v = parseFloat(volInput.value); if (!isFinite(v)) v = DEFAULT_VOL;
    audio.volume = v;
    try { localStorage.setItem(VOL, String(v)); } catch (e) {}
  });

  // ---------- 状态保存（跨页面连续播放） ----------
  function saveState() {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({
        src: cur.src, name: cur.name, style: cur.style, sub: cur.sub,
        time: audio.currentTime || 0, paused: audio.paused
      }));
    } catch (e) {}
  }
  // 导航到四级页时主动存一次（部分浏览器可重写 location.href）
  try {
    var _href = window.location.href;
    Object.defineProperty(window.location, 'href', {
      configurable: true,
      get: function () { return _href; },
      set: function (v) {
        try {
          var url = new URL(v, _href);
          var base = url.pathname.split('/').pop();
          var TOP = ['index.html', 'level2.html', 'level3.html', ''];
          if (TOP.indexOf(base) === -1) { try { audio.pause(); } catch (e) {} saveState(); }
        } catch (e) {}
        _href = v; window.location.assign(v);
      }
    });
  } catch (e) {}
  window.addEventListener('pagehide', function () { try { saveState(); } catch (e) {} });

  // ---------- 播放指定歌曲 ----------
  function playSong(song, resumeTime, autoplay) {
    if (!song) return;
    cur = { src: song.path, name: song.name, style: song.style, sub: song.sub };
    setMeta();
    audio.src = song.path;
    audio.load();
    if (resumeTime) {
      audio.addEventListener('loadedmetadata', function () { try { audio.currentTime = resumeTime; } catch (e) {} }, { once: true });
    }
    if (autoplay !== false) {
      var p = audio.play();
      if (p && p.catch) p.catch(function () { armGesture(); });
      btn.textContent = '⏸';
    } else {
      btn.textContent = '▶';
    }
    saveState();
  }
  function armGesture() {
    nameEl.textContent = '点击任意处开始播放 ♪';
    function go() {
      audio.play().catch(function () {});
      document.removeEventListener('pointerdown', go);
      document.removeEventListener('keydown', go);
      document.removeEventListener('touchstart', go);
    }
    document.addEventListener('pointerdown', go, { once: true });
    document.addEventListener('keydown', go, { once: true });
    document.addEventListener('touchstart', go, { once: true });
  }
  function randomSong() { return SONGS.length ? SONGS[Math.floor(Math.random() * SONGS.length)] : null; }
  function randomDifferent() {
    if (SONGS.length < 2) return randomSong();
    var s; do { s = SONGS[Math.floor(Math.random() * SONGS.length)]; } while (s.path === cur.src);
    return s;
  }

  // ---------- 控制 ----------
  btn.addEventListener('click', function () {
    if (audio.paused) {
      if (cur.src) { audio.play().catch(function () { armGesture(); }); btn.textContent = '⏸'; }
      else { var s = randomSong(); if (s) playSong(s); }
    } else { audio.pause(); btn.textContent = '▶'; }
  });
  prevBtn.addEventListener('click', function () { var s = randomDifferent(); if (s) playSong(s); });
  nextBtn.addEventListener('click', function () { var s = randomDifferent(); if (s) playSong(s); });
  audio.addEventListener('pause', function () { btn.textContent = '▶'; saveState(); });
  audio.addEventListener('play', function () { btn.textContent = '⏸'; saveState(); });
  audio.addEventListener('ended', function () { var s = randomDifferent(); if (s) playSong(s); });
  var _lastSave = 0;
  audio.addEventListener('timeupdate', function () {
    var d = audio.duration || 0, c = audio.currentTime || 0;
    bar.style.width = (d ? (c / d * 100) : 0) + '%';
    timeEl.textContent = fmt(c) + (d ? ' / ' + fmt(d) : '');
    var now = Date.now();
    if (now - _lastSave > 800) { _lastSave = now; saveState(); }
  });
  prog.addEventListener('click', function (e) {
    var r = prog.getBoundingClientRect();
    var ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    if (audio.duration) audio.currentTime = ratio * audio.duration;
  });

  // 装饰性 EQ（播放时随节拍起伏；真实频谱需 http/https，这里仅作动效）
  (function tickEq() {
    requestAnimationFrame(tickEq);
    if (audio.paused) { for (var i = 0; i < eqBars.length; i++) eqBars[i].style.height = '20%'; return; }
    var t = performance.now() / 120;
    for (var j = 0; j < eqBars.length; j++) {
      var h = 30 + 60 * Math.abs(Math.sin(t + j * 0.7));
      eqBars[j].style.height = h.toFixed(0) + '%';
    }
  })();

  // ---------- 搜索 ----------
  function renderResults(q) {
    q = (q || '').trim().toLowerCase();
    if (!q) { sRes.classList.remove('show'); sRes.innerHTML = ''; return; }
    var list = SONGS.filter(function (s) {
      return (s.name || '').toLowerCase().indexOf(q) >= 0 ||
        (s.style || '').toLowerCase().indexOf(q) >= 0 ||
        (s.sub || '').toLowerCase().indexOf(q) >= 0;
    }).slice(0, 12);
    if (!list.length) { sRes.innerHTML = '<div class="gp-empty">没有找到匹配的歌曲</div>'; sRes.classList.add('show'); return; }
    sRes.innerHTML = list.map(function (s, i) {
      return '<div class="gp-item" data-i="' + i + '"><div class="gi-name">' + esc(s.name) + '</div>' +
        '<div class="gi-crumb">' + esc(s.style || '') + (s.sub ? ' · ' + esc(s.sub) : '') + '</div></div>';
    }).join('');
    sRes._list = list;
    sRes.classList.add('show');
  }
  sInput.addEventListener('input', function () { renderResults(sInput.value); });
  sInput.addEventListener('focus', function () { if (sInput.value) renderResults(sInput.value); });
  sRes.addEventListener('click', function (e) {
    var it = e.target.closest('.gp-item'); if (!it) return;
    var i = +it.dataset.i, list = sRes._list || [];
    if (list[i]) { playSong(list[i]); sRes.classList.remove('show'); sInput.value = ''; }
  });
  document.addEventListener('click', function (e) {
    if (!player.contains(e.target) && e.target !== sInput) sRes.classList.remove('show');
  });

  // ---------- 跨页恢复：等到可播放(canplay)再续播/定位，避免缓冲前起播导致的卡顿与回跳 ----------
  function resume(saved) {
    cur = { src: saved.src, name: saved.name, style: saved.style, sub: saved.sub };
    setMeta();
    nameEl.textContent = '正在恢复播放…';
    audio.src = saved.src;
    audio.load();
    var done = false;
    function go() {
      if (done) return; done = true;
      try { if (saved.time) audio.currentTime = saved.time; } catch (e) {}
      if (saved.paused) {
        btn.textContent = '▶';
        nameEl.textContent = '已暂停';
        crumbEl.textContent = '点下方 ▶ 继续试听';
      } else {
        var p = audio.play();
        if (p && p.catch) p.catch(function () { armGesture(); });
        btn.textContent = '⏸';
      }
    }
    audio.addEventListener('canplay', go, { once: true });
    if (audio.readyState >= 3) go();   // 已缓冲好则立即续播
  }

  // ---------- 初始化：有保存状态则连续续播，否则随机自动播放 ----------
  function startPlayback() {
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (saved && saved.src) {
      resume(saved);
    } else if (SONGS.length) {
      playSong(randomSong());
    } else {
      nameEl.textContent = '曲库为空';
      crumbEl.textContent = '在风格页加入 tracks.js 后重跑 build_songs.py';
    }
  }

  // 跨页面恢复播放状态：有保存且正在播则继续（不重播），已暂停则保持暂停；无状态则等用户手动点 ▶
  function restoreState() {
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (saved && saved.src) {
      resume(saved);
    } else {
      nameEl.textContent = '点击播放键开始试听';
      crumbEl.textContent = '本页音频为 AI 生成的风格示例';
    }
  }

  // 首页：首次访问点“我已知晓并播放”才开始播放（声明门控）；
  // 已点过的本会话内返回首页，直接恢复跨页状态；二/三级页：恢复跨页状态，不暂停不重播
  function init() {
    var ackBtn = document.getElementById('site-mask-ok');
    var sessionAck = false;
    try { sessionAck = sessionStorage.getItem('yg_disclaimer_session_v1') === '1'; } catch (e) {}
    if (ackBtn && !sessionAck) {
      window.addEventListener('yg:disclaimer-ack', function () { startPlayback(); }, { once: true });
      nameEl.textContent = '请先阅读网站声明';
      crumbEl.textContent = '点击「我已知晓并播放」开始';
      return;
    }
    restoreState();
  }
  init();
})();
