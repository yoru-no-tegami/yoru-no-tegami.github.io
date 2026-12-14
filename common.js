// 入口チェック（入ったことがなければ入口ページへ）
if (!location.pathname.endsWith('index.html') && !location.pathname.endsWith('/')) {
  if (sessionStorage.getItem('entered') !== 'yes') {
    location.replace('index.html');
  }
}
// 画像の保存をしにくくする工夫（右クリック・長押し・ドラッグを無効化）
document.addEventListener('contextmenu', function (e) {
  if (e.target.closest('img, .cell, .big, .protected')) e.preventDefault();
});
document.addEventListener('dragstart', function (e) {
  if (e.target.closest('img, .cell, .big, .protected')) e.preventDefault();
});

// スクロールでふわっと表示
document.addEventListener('DOMContentLoaded', function () {
  var els = document.querySelectorAll('header.site, h2.sec, .wrap > p, .wrap > ul, .panel > p, .panel > ul, .card, footer.site, .grid .cell');
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        en.target.classList.add('in'); io.unobserve(en.target);
        setTimeout(function () { en.target.style.transitionDelay = ''; }, 1000);
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -4% 0px' });
  els.forEach(function (el) { el.classList.add('rv'); io.observe(el); });
  document.querySelectorAll('.grid').forEach(function (g) {
    g.querySelectorAll('.cell').forEach(function (c, i) {
      c.style.transitionDelay = Math.min(i, 11) * 65 + 'ms';
    });
  });
});

/* ===== BGM（甘茶の音楽工房） ===== */
(function () {
  var bgmState = 0, bgmCbs = [];
  function loadBgmData(cb) {
    if (window.BGM_B64) { if (cb) cb(); return; }
    if (cb) bgmCbs.push(cb);
    if (bgmState === 1) return;
    bgmState = 1;
    function done() { bgmState = 2; var cbs = bgmCbs.splice(0); for (var ci = 0; ci < cbs.length; ci++) cbs[ci](); }
    var s1 = document.createElement('script');
    s1.src = 'bgm-data-1.js';
    s1.onload = function () {
      var s2 = document.createElement('script');
      s2.src = 'bgm-data-2.js';
      s2.onload = done;
      s2.onerror = done;
      document.head.appendChild(s2);
    };
    s1.onerror = done;
    document.head.appendChild(s1);
  }
  function init() {
    var foot0 = document.querySelector('footer.site');
    if (foot0 && !foot0.querySelector('.bgm-credit')) {
      var cr0 = document.createElement('span');
      cr0.className = 'bgm-credit';
      cr0.textContent = 'BGM： 甘茶の音楽工房';
      cr0.style.cssText = 'display:block;margin-top:6px;font-size:10.5px;color:#b9a3a8;letter-spacing:.05em;';
      foot0.appendChild(cr0);
    }
    ['pointerdown', 'click'].forEach(function (ev) { document.addEventListener(ev, function (e) {
      var t = e.target;
      var a = t && t.closest ? t.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (!/^https?:\/\//i.test(href)) return;
      try { if (new URL(href).origin === location.origin) return; } catch (err) { return; }
      if (window.self !== window.top) { try { window.parent.postMessage({ type: 'bgm-away' }, '*'); } catch (err) {} }
    }); });
    if (window.self !== window.top) return;
    var audio = new Audio();
    audio.loop = true;
    audio.preload = 'auto';
    function setSrc() {
      try {
        var bin = atob(window.BGM_B64);
        var bytes = new Uint8Array(bin.length);
        for (var bi = 0; bi < bin.length; bi++) bytes[bi] = bin.charCodeAt(bi);
        audio.src = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
      } catch (e) { audio.src = 'data:audio/mpeg;base64,' + window.BGM_B64; }
    }
    if (window.BGM_B64) setSrc();
    else loadBgmData(function () { if (window.BGM_B64 && !audio.src) { setSrc(); if (sessionStorage.getItem('bgm') !== 'off') tryPlay(); } });
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'bgm-btn';
    btn.setAttribute('aria-label', 'BGMのオン・オフ');
    btn.textContent = '♪';
    document.body.appendChild(btn);
    var style = document.createElement('style');
    style.textContent = '#bgm-btn{ position:fixed; top:12px; right:12px; z-index:80; width:40px; height:40px; border-radius:50%; border:1px solid #eedfe2; background:rgba(255,255,255,.92); color:#b08a94; font-size:17px; line-height:1; cursor:pointer; box-shadow:0 3px 10px rgba(160,106,118,.14); backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); }'
      + '#bgm-btn.on{ background:var(--rose-soft,#f6eeee); color:var(--rose-deep,#8e4a5b); border-color:var(--rose,#b98a94); }'
      + '.bgm-credit{ display:block; margin-top:6px; font-size:10.5px; color:#b9a3a8; letter-spacing:.05em; }';
    document.head.appendChild(style);
    var foot = document.querySelector('footer.site');
    if (foot && !foot.querySelector('.bgm-credit')) {
      var cr = document.createElement('span');
      cr.className = 'bgm-credit';
      cr.textContent = 'BGM： 甘茶の音楽工房';
      foot.appendChild(cr);
    }
    function reflect() { btn.classList.toggle('on', !audio.paused); }
    function savePos() { try { sessionStorage.setItem('bgm-pos', String(audio.currentTime)); } catch (e) {} }
    function seekSaved() {
      var pos = parseFloat(sessionStorage.getItem('bgm-pos') || '0');
      if (pos > 0 && isFinite(audio.duration) && pos < audio.duration - 1) { try { audio.currentTime = pos; } catch (e) {} }
    }
    var BASE_VOL = 0.2;
    var fadeTimer = null;
    var bgmGen = 0, playPending = false;
    function cancelFade() { bgmGen++; if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; } }
    function stopNow() { cancelCross(true); cancelFade(); playPending = false; try { audio.pause(); } catch (e) {} audio.volume = BASE_VOL; }
    function fadeTo(target, dur, done) {
      if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
      var from = audio.volume, t0 = Date.now();
      fadeTimer = setInterval(function () {
        var k = Math.min(1, (Date.now() - t0) / dur);
        var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        audio.volume = Math.max(0, Math.min(1, from + (target - from) * e));
        if (k >= 1) { clearInterval(fadeTimer); fadeTimer = null; if (done) done(); }
      }, 30);
    }
    function fadeIn() { fadeTo(BASE_VOL, 1400); }
var audioNext = null, crossTimer = null, crossfading = false;
function cancelCross(pauseNext) { if (crossTimer) { clearInterval(crossTimer); crossTimer = null; } crossfading = false; if (pauseNext && audioNext) { try { audioNext.pause(); } catch (e) {} audioNext.volume = 0; } }
function startCrossfade() {
  if (crossfading || !audio || audio.paused || !audio.src || !isFinite(audio.duration)) return;
  var remain = audio.duration - audio.currentTime;
  if (remain > 3.2 || remain <= 0.2) return;
  if (sessionStorage.getItem('bgm') === 'off') return;
  if (audio.volume < BASE_VOL * 0.7) return;
  crossfading = true;
  var old = audio;
  if (!audioNext || audioNext.src !== old.src) { audioNext = new Audio(); audioNext.preload = 'auto'; audioNext.loop = true; audioNext.src = old.src; }
  var nxt = audioNext;
  try { nxt.currentTime = 0; } catch (e) {}
  nxt.volume = 0;
  var p = nxt.play();
  if (p && p.catch) p.catch(function () { crossfading = false; });
  var t0 = Date.now(), dur = Math.max(800, remain * 1000);
  crossTimer = setInterval(function () {
    var k = Math.min(1, (Date.now() - t0) / dur);
    var ang = k * Math.PI / 2;
    old.volume = BASE_VOL * Math.cos(ang);
    nxt.volume = BASE_VOL * Math.sin(ang);
    if (k >= 1) { clearInterval(crossTimer); crossTimer = null; try { old.pause(); old.currentTime = 0; } catch (e) {} old.volume = BASE_VOL; nxt.volume = BASE_VOL; audio = nxt; audioNext = old; crossfading = false; savePos(); }
  }, 50);
}
setInterval(startCrossfade, 250);

    function fadeOutPause() { cancelCross(true);
      if (audio.paused) return;
      if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
      var from = audio.volume, t0 = Date.now(), dur = 1600, gen = bgmGen;
      fadeTimer = setInterval(function () {
        if (gen !== bgmGen) { clearInterval(fadeTimer); fadeTimer = null; return; }
        var k = Math.min(1, (Date.now() - t0) / dur);
        audio.volume = Math.max(0, from * Math.pow(0.001, k));
        if (k >= 1) { clearInterval(fadeTimer); fadeTimer = null; audio.pause(); audio.volume = BASE_VOL; }
      }, 30);
    }
    function tryPlay() { cancelCross(true);
      cancelFade(); var gen = bgmGen; playPending = true;
      if (audio.paused) audio.volume = 0;
      if (audio.readyState >= 1) seekSaved();
      else audio.addEventListener('loadedmetadata', seekSaved, { once: true });
      var p = audio.play();
      if (p && p.then) p.then(function () { if (gen !== bgmGen || sessionStorage.getItem('bgm') === 'off') { try { audio.pause(); } catch (e) {} return; } playPending = false; fadeIn(); }).catch(function () { if (gen === bgmGen) playPending = false; }); else playPending = false;
      reflect();
    }
    btn.addEventListener('click', function () {
      if (!audio.paused || playPending) { sessionStorage.setItem('bgm', 'off'); stopNow(); btn.classList.remove('on'); }
      else { sessionStorage.setItem('bgm', 'on'); tryPlay(); }
    });
    audio.addEventListener('play', reflect);
    audio.addEventListener('pause', reflect);
    setInterval(function () { if (!audio.paused) savePos(); }, 500);
    window.addEventListener('pagehide', function () { savePos(); fadeOutPause(); });
    document.addEventListener('freeze', function () { if (!audio.paused) { hiddenWasPlaying = true; fadeOutPause(); savePos(); } });
    var hiddenWasPlaying = false;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        hiddenWasPlaying = !audio.paused;
        if (!audio.paused) { fadeOutPause(); savePos(); }
      } else if (hiddenWasPlaying && sessionStorage.getItem('bgm') !== 'off') {
        tryPlay();
      }
    });
    var awayWasPlaying = false;
    ['pointerdown', 'click'].forEach(function (ev) { document.addEventListener(ev, function (e) {
      var t = e.target;
      var a = t && t.closest ? t.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (!/^https?:\/\//i.test(href)) return;
      try { if (new URL(href).origin === location.origin) return; } catch (err) { return; }
      if (!audio.paused) { awayWasPlaying = true; fadeOutPause(); savePos(); }
    }); });
    function resumeAway() { if (awayWasPlaying && sessionStorage.getItem('bgm') !== 'off') { awayWasPlaying = false; tryPlay(); } }
    window.addEventListener('focus', resumeAway);
    window.addEventListener('pageshow', resumeAway);
    if (sessionStorage.getItem('bgm') !== 'off') {
      sessionStorage.setItem('bgm', 'on');
      tryPlay();
      var kick = function () {
        if (audio.paused && sessionStorage.getItem('bgm') !== 'off') tryPlay();
        document.removeEventListener('pointerdown', kick);
      };
      document.addEventListener('pointerdown', kick);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ===== 引っ張って更新（プル・トゥ・リフレッシュ） ===== */
(function () {
  document.documentElement.style.overscrollBehaviorY = 'none';
  var startY = null, pulling = false, TH = 80, ind = null;
  function ensureInd() {
    if (ind) return ind;
    ind = document.createElement('div');
    ind.textContent = '↓';
    ind.style.cssText = 'position:fixed;top:8px;left:50%;transform:translate(-50%,-60px);z-index:200;background:rgba(255,255,255,.94);border:1px solid #eedfe2;color:#8e4a5b;font-size:12px;letter-spacing:.06em;padding:7px 16px;border-radius:999px;box-shadow:0 4px 14px rgba(160,106,118,.18);opacity:0;transition:transform .18s ease,opacity .18s ease;pointer-events:none;';
    document.body.appendChild(ind);
    return ind;
  }
  function modalOpen() {
    return document.body.style.overflow === 'hidden' || !!document.querySelector('#mview:not([hidden]), .reader:not([hidden])');
  }
  document.addEventListener('touchstart', function (e) {
    if (window.scrollY <= 0 && !modalOpen() && e.touches.length === 1) { startY = e.touches[0].clientY; pulling = true; }
    else { startY = null; pulling = false; }
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!pulling || startY === null) return;
    var dy = e.touches[0].clientY - startY;
    if (dy > 8 && window.scrollY <= 0) {
      var el = ensureInd();
      el.style.opacity = String(Math.min(1, dy / TH));
      el.style.transform = 'translate(-50%,' + Math.min(16, -60 + dy * 0.6) + 'px)';
    } else if (ind) { ind.style.opacity = '0'; }
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!pulling) return;
    pulling = false;
    if (startY === null) return;
    var dy = e.changedTouches[0].clientY - startY;
    startY = null;
    if (ind) { ind.style.opacity = '0'; ind.style.transform = 'translate(-50%,-60px)'; }
    if (dy >= TH && window.scrollY <= 0 && !modalOpen()) location.reload();
  });
})();

document.addEventListener('DOMContentLoaded', function () {
  var strip = document.createElement('div');
  strip.style.cssText = 'position:fixed;top:0;left:0;right:0;height:26px;z-index:60;';
  strip.addEventListener('click', function () { window.scrollTo({top:0, behavior:'smooth'}); });
  document.body.appendChild(strip);
});

/* bottom nav press motion: show before navigation */
document.addEventListener('DOMContentLoaded',function(){
 document.querySelectorAll('nav.main a').forEach(function(a){
  var go=false;
  function press(){a.classList.add('pressing');}
  function release(){setTimeout(function(){a.classList.remove('pressing');},180);}
  a.addEventListener('pointerdown',press,{passive:true});
  a.addEventListener('touchstart',press,{passive:true});
  a.addEventListener('pointerup',release,{passive:true});
  a.addEventListener('pointercancel',release,{passive:true});
  a.addEventListener('touchend',release,{passive:true});
  a.addEventListener('click',press,{passive:true});
 });
});

/* back to top button */
document.addEventListener('DOMContentLoaded',function(){
 if(/index\.html$|\/$/.test(location.pathname)) return;
 var b=document.createElement('button'); b.type='button'; b.id='to-top'; b.textContent='\u2191';
 b.setAttribute('aria-label','\u30c8\u30c3\u30d7\u306b\u623b\u308b');
 b.addEventListener('click',function(){ window.scrollTo({top:0,behavior:'smooth'}); });
 document.body.appendChild(b);
 function onScroll(){ b.classList.toggle('show', window.scrollY>200 && document.body.style.overflow!=='hidden'); }
 window.addEventListener('scroll',onScroll,{passive:true}); onScroll();
});
