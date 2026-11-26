/* Premier micro · moteur de présentation (même moteur que Face caméra, direction « Console ») */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var params = new URLSearchParams(location.search);
  var PRES = params.has('presenter');
  var STILL = params.has('still');            // rendu statique (contrôle qualité)
  var stage = $('#stage');
  var slides = $$('.s', stage);
  var N = slides.length;
  var cur = -1, step = 0, busy = false;
  var bc = ('BroadcastChannel' in window) ? new BroadcastChannel('premier-micro') : null;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  if (RM || STILL) gsap.globalTimeline.timeScale(1000);
  var E = 'power4.out';
  var PCT = ' %';

  var CHAPS = ['Ouverture', 'Piste 01 · Le podcast aujourd’hui', 'Piste 02 · Cinq décisions', 'Piste 03 · L’épisode',
    'Piste 04 · Au micro', 'Piste 05 · La technique', 'Clôture · À vous'];

  /* ---------- mise à l'échelle ---------- */
  function scaleNow() { return Math.min(innerWidth / 1920, innerHeight / 1080); }
  function fit() {
    stage.style.transformOrigin = '50% 50%';
    stage.style.transform = 'translate(-50%,-50%) scale(' + scaleNow() + ')';
  }
  addEventListener('resize', fit); fit();

  /* ---------- découpage des titres ---------- */
  function splitWords(el) {
    var nodes = Array.prototype.slice.call(el.childNodes);
    el.innerHTML = '';
    nodes.forEach(function (n) {
      if (n.nodeType === 3) {
        n.textContent.split(/([ \t\n]+)/).forEach(function (part) {
          if (!part) return;
          if (/^[ \t\n]+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
          var w = document.createElement('span'); w.className = 'w';
          var i = document.createElement('span'); i.className = 'wi'; i.textContent = part;
          w.appendChild(i); el.appendChild(w);
        });
      } else {
        var w2 = document.createElement('span'); w2.className = 'w';
        var i2 = document.createElement('span'); i2.className = 'wi'; i2.appendChild(n);
        w2.appendChild(i2); el.appendChild(w2);
      }
    });
  }
  $$('.split', stage).forEach(splitWords);
  $$('.split-c', stage).forEach(function (el) {
    var lines = (el.dataset.lines || el.textContent).split('|'); el.innerHTML = '';
    lines.forEach(function (t) {
      var ln = document.createElement('span'); ln.className = 'ln';
      var w = document.createElement('span'); w.className = 'w';
      t.split('').forEach(function (ch) {
        var i = document.createElement('span'); i.className = 'wi'; i.textContent = ch === ' ' ? ' ' : ch; w.appendChild(i);
      });
      ln.appendChild(w); el.appendChild(ln);
    });
  });

  /* ---------- petites ondes (barres) ---------- */
  function bars(el, n) { el.innerHTML = ''; for (var k = 0; k < n; k++) el.appendChild(document.createElement('i')); return $$('i', el); }
  function wobble(list, amp) {
    if (STILL) { list.forEach(function (b, k) { gsap.set(b, { scaleY: 0.25 + 0.6 * Math.abs(Math.sin(k * 1.3)) }); }); return null; }
    return gsap.to(list, { scaleY: function () { return 0.12 + Math.random() * (amp || 0.88); }, duration: 0.14, ease: 'none', repeat: -1, repeatRefresh: true, stagger: { each: 0.01, from: 'center' } });
  }
  $$('[data-lvl]').forEach(function (e) { bars(e, 24); });
  $$('.eq').forEach(function (e) { if (!e.children.length) bars(e, 5); });
  $$('.ct-wave').forEach(function (e) { bars(e, 40); });
  $$('.hw').forEach(function (e) { bars(e, 34); });
  $$('.aw').forEach(function (e) {
    var n = +e.dataset.len; e.innerHTML = '';
    for (var k = 0; k < n; k++) { var i = document.createElement('i'); i.style.height = Math.round(25 + 75 * Math.abs(Math.sin(k * 0.9) * Math.cos(k * 0.37))) + '%'; e.appendChild(i); }
  });
  $$('[data-dots]').forEach(function (e) { for (var k = 0; k < 100; k++) e.appendChild(document.createElement('i')); });

  /* ---------- HUD ---------- */
  var prog = $('#h-prog');
  slides.forEach(function (s, i) {
    var t = document.createElement('i');
    t.style.setProperty('--h', Math.round(8 + 24 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.55))) + 'px');
    if (i > 0 && s.dataset.chap !== slides[i - 1].dataset.chap) t.className = 'ch';
    prog.appendChild(t);
  });
  var meterCh = $$('#h-meter .ch');
  meterCh.forEach(function (c) { for (var m = 0; m < 14; m++) c.appendChild(document.createElement('b')); });
  var lvl = [0.4, 0.45];
  setInterval(function () {
    if (document.hidden) return;
    var base = (Math.random() - 0.5) * 0.3;
    meterCh.forEach(function (c, j) {
      lvl[j] += base + (Math.random() - 0.5) * 0.12; lvl[j] = Math.max(0.15, Math.min(0.88, lvl[j]));
      $$('b', c).forEach(function (s, k) { var f = k / 14; s.className = f < lvl[j] ? (k >= 12 ? 'hot' : 'on') : ''; });
    });
  }, 140);

  var t0 = parseFloat(store.get('pm-t0')) || Date.now();
  store.set('pm-t0', t0);
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var ms = Date.now() - t0, s = Math.floor(ms / 1000);
    $('#h-tc').textContent = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60) + ':' + pad(Math.floor((ms % 1000) / 1000 * 25));
  }
  setInterval(tick, 1000 / 12); tick();
  document.body.classList.add('is-live');

  function hud() {
    var s = slides[cur], c = CHAPS[+s.dataset.chap];
    $('#h-chap').innerHTML = '<b>' + c.split(' · ')[0] + '</b>' + (c.indexOf(' · ') > 0 ? ' · ' + c.split(' · ')[1] : '');
    var ms = maxStep(s), dots = '';
    for (var d = 1; d <= ms; d++) dots += '<i class="' + (d <= step ? 'on' : '') + '"></i>';
    $('#h-plan').innerHTML = 'Repère <b>' + pad(cur + 1) + '</b> / ' + N + (ms ? ' <span class="sdots">' + dots + '</span>' : '');
    var nb = $('#nav-pos'); if (nb) nb.innerHTML = '<b>' + pad(cur + 1) + '</b> / ' + N + (ms ? ' <span class="sdots">' + dots + '</span>' : '');
    var np = $('#nav-prev'), nn = $('#nav-next');
    if (np) np.disabled = (cur === 0 && step === 0);
    if (nn) nn.disabled = (cur === N - 1 && step >= ms);
    $$('i', prog).forEach(function (t, k) { t.classList.toggle('done', k < cur); t.classList.toggle('cur', k === cur); });
  }

  /* ---------- étapes ---------- */
  function maxStep(s) { var m = 0; $$('[data-s]', s).forEach(function (e) { m = Math.max(m, +e.dataset.s); }); return m; }
  function fromVars(type) {
    switch (type) {
      case 'fade': return { autoAlpha: 0 };
      case 'wipe': return { clipPath: 'inset(0 100% 0 0)', autoAlpha: 1 };
      case 'rise': return { autoAlpha: 0, y: 90 };
      case 'lens': return { autoAlpha: 0, scale: 0.6 };
      case 'ver': return { autoAlpha: 0, x: -24 };
      default: return { autoAlpha: 0, y: 40 };
    }
  }
  function toVars(type) {
    if (type === 'wipe') return { clipPath: 'inset(0 0% 0 0)', autoAlpha: 1, duration: 1.0, ease: 'power4.inOut' };
    return { autoAlpha: 1, x: 0, y: 0, scale: 1, rotation: 0, duration: 0.8, ease: E };
  }
  function show(el, delay, instant) {
    var type = el.dataset.a || 'up';
    if (instant) { gsap.set(el, { clearProps: 'opacity,visibility,transform,clipPath' }); gsap.set(el, { autoAlpha: 1 }); return; }
    var v = toVars(type); v.delay = delay || 0;
    gsap.fromTo(el, fromVars(type), v);
  }
  function hide(el) { gsap.killTweensOf(el); gsap.set(el, { autoAlpha: 0 }); }

  /* ---------- outils d'animation ---------- */
  var H = {};
  var timers = [];
  function clearTimers() { timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); timers = []; }
  var loops = [];
  function clearLoops() { loops.forEach(function (l) { if (l) l.kill(); }); loops = []; }

  function typeTo(el, text, instant, delay) {
    if (el._tw) el._tw.kill();
    el.classList.remove('caret');
    if (instant || STILL) { el.textContent = text; return; }
    var o = { n: 0 }; el.textContent = '';
    el._tw = gsap.to(o, { n: text.length, duration: Math.min(1.6, 0.03 * text.length + 0.2), delay: delay || 0, ease: 'none',
      onStart: function () { el.classList.add('caret'); },
      onUpdate: function () { el.textContent = text.slice(0, Math.round(o.n)); },
      onComplete: function () { el.classList.remove('caret'); } });
  }
  function fmtNum(v, fmt) { return fmt === 'pc' ? Math.round(v) + PCT : Math.round(v).toLocaleString('fr-FR'); }
  function countIn(root, instant) {
    $$('[data-count-to]', root).concat(root.matches && root.matches('[data-count-to]') ? [root] : []).forEach(function (el) {
      var to = parseFloat(el.dataset.countTo), fmt = el.dataset.fmt, o = { v: 0 };
      if (el._tw) el._tw.kill();
      if (instant || STILL) { el.textContent = fmtNum(to, fmt); return; }
      el.textContent = fmtNum(0, fmt);
      el._tw = gsap.to(o, { v: to, duration: 1.6, delay: 0.25, ease: 'power3.out', onUpdate: function () { el.textContent = fmtNum(o.v, fmt); } });
    });
  }
  function dotsIn(root, instant) {
    $$('[data-dots]', root).forEach(function (g) {
      var n = +g.dataset.dots, a = +(g.dataset.dotsA || n), ds = $$('i', g);
      ds.forEach(function (d, k) { d.classList.remove('on', 'b'); if (k >= a && k < n) d.classList.add('b'); });
      if (instant || STILL) { ds.forEach(function (d, k) { if (k < n) d.classList.add('on'); }); return; }
      var tl = gsap.timeline({ delay: 0.35 });
      ds.forEach(function (d, k) { if (k < n) tl.call(function () { d.classList.add('on'); }, null, k * 0.018); });
      loops.push(tl);
    });
    $$('.yoy i[data-w]', root).forEach(function (b, k) {
      var w = (+b.dataset.w / 60 * 100) + '%';
      if (instant || STILL) gsap.set(b, { width: w });
      else gsap.fromTo(b, { width: 0 }, { width: w, duration: 1.2, delay: 0.4 + k * 0.25, ease: 'power3.out' });
    });
  }
  function resetCounts(s) {
    $$('[data-count-to]', s).forEach(function (el) { if (el._tw) el._tw.kill(); el.textContent = fmtNum(0, el.dataset.fmt); });
    $$('[data-dots] i', s).forEach(function (d) { d.classList.remove('on'); });
    $$('.yoy i', s).forEach(function (b) { gsap.set(b, { width: 0 }); });
  }

  /* ---------- crochets d'étape ---------- */
  function stepHooks(s, n, instant, back) {
    $$('[data-s="' + n + '"][data-reveal]', s).forEach(function (r) {
      var box = $('[data-takes="' + r.dataset.reveal + '"]', s);
      if (box) box.classList.toggle('revealed', !back);
    });
    $$('[data-s="' + n + '"][data-stamp]', s).forEach(function (st) {
      if (back) { hide(st); return; }
      if (instant) gsap.set(st, { autoAlpha: 1, scale: 1, rotation: -8 });
      else gsap.fromTo(st, { autoAlpha: 0, scale: 2.4, rotation: -2 }, { autoAlpha: 1, scale: 1, rotation: -8, duration: 0.45, ease: 'back.out(2)' });
    });
    $$('[data-s="' + n + '"][data-sort]', s).forEach(function () { sortLines(s, !back, instant); });
    if (!back) $$('[data-s="' + n + '"]', s).forEach(function (el) { countIn(el, instant); dotsIn(el, instant); waveIn(el, instant); });
    $$('[data-ts="' + n + '"][data-timer]', s).forEach(function (t) { if (back) waitTimer(t); else startTimer(t); });
    var st2 = back ? n - 1 : n;
    if (s.id === 'auditeur') aud(s, st2, instant);
    if (s.id === 'phrase') phr(s, st2, instant);
    if (s.id === 'accroche') hooks(s, st2);
  }

  /* auditeur : la fiche se remplit */
  function aud(s, st, instant) {
    $$('[data-type]', s).forEach(function (el) {
      var ts = +el.dataset.ts, txt = el.dataset.type;
      if (ts <= st) { if (el.textContent !== txt && !(el._tw && el._tw.isActive())) typeTo(el, txt, instant || ts < st); }
      else { if (el._tw) el._tw.kill(); el.textContent = ''; el.classList.remove('caret'); }
    });
  }
  /* phrase : deux exemples s'écrivent dans les blancs */
  var PH = ['qui', 'quel résultat', 'votre angle'];
  var EX = [null,
    ['les jeunes indépendants', 'trouver leurs premiers clients', 'les récits de ceux qui sont passés par là'],
    ['les parents solos', 'reprendre le sport', 'un défi de quinze minutes par épisode']];
  function phr(s, st, instant) {
    var idx = Math.min(st, 2);
    $$('.slot', s).forEach(function (sl, k) {
      sl.classList.toggle('ph', !idx);
      var txt = idx ? EX[idx][k] : PH[k];
      if (sl.textContent === txt) return;
      typeTo(sl, txt, instant || !idx, k * 0.75);
    });
    $$('.exn span', s).forEach(function (c, k) { c.classList.toggle('on', k === idx); });
  }
  /* accroches : chacune passe à l'antenne */
  function hooks(s, st) {
    var c = Math.min(st, 3) - 1;
    $$('.hk', s).forEach(function (l, k) { l.classList.toggle('cur', k === c); l.classList.toggle('seen', k < c); });
  }
  /* ondes de réponse (relances) */
  function waveIn(root, instant) {
    $$('.aw', root).forEach(function (w) {
      var b = $$('i', w);
      if (instant || STILL) { gsap.set(b, { scaleY: 1 }); return; }
      gsap.fromTo(b, { scaleY: 0 }, { scaleY: 1, duration: 0.35, stagger: 0.012, delay: 0.3, ease: 'power2.out', transformOrigin: '50% 50%' });
    });
  }
  /* remise en ordre de l'épisode (FLIP) */
  function sortLines(s, on, instant) {
    var box = $('.lines', s); if (!box) return;
    var items = $$('.take', box);
    if (!!on === box.classList.contains('sorted') && !instant) return;
    var first = items.map(function (t) { return t.getBoundingClientRect(); });
    box.classList.toggle('sorted', !!on); s.classList.toggle('sorted', !!on);
    items.forEach(function (t) { t.style.order = on ? t.dataset.k : ''; });
    if (instant || STILL) { items.forEach(function (t) { gsap.set(t, { x: 0, y: 0 }); }); return; }
    var sc = stage.getBoundingClientRect().width / 1920;
    items.forEach(function (t, k) {
      var last = t.getBoundingClientRect();
      var dx = (first[k].left - last.left) / sc, dy = (first[k].top - last.top) / sc;
      gsap.fromTo(t, { x: dx, y: dy, opacity: 0.25 }, { x: 0, y: 0, opacity: 1, duration: 0.9, delay: (+t.dataset.k || 0) * 0.06, ease: 'power3.inOut' });
    });
  }

  /* ---------- minuteurs ---------- */
  function drawTimer(el, left) { el.textContent = left > 0 ? Math.floor(left / 60) + ':' + pad(left % 60) : 'Top !'; }
  function waitTimer(el) { clearInterval(el._id); el.classList.remove('done', 'paused'); el.classList.add('wait'); drawTimer(el, +el.dataset.timer); el.onclick = null; }
  function startTimer(el) {
    clearInterval(el._id);
    var total = +el.dataset.timer, left = total, paused = false;
    el.classList.remove('done', 'paused', 'wait');
    drawTimer(el, left);
    el._id = setInterval(function () {
      if (paused) return;
      left--; drawTimer(el, left);
      if (left <= 0) { clearInterval(el._id); el.classList.add('done'); gsap.fromTo(el, { scale: 1.08 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1,.4)' }); }
    }, 1000);
    timers.push(el._id);
    el.onclick = function (e) { e.stopPropagation(); paused = !paused; el.classList.toggle('paused', paused); };
    el._reset = function () { startTimer(el); };
  }

  /* ---------- crochets par page ---------- */
  H.cover = {
    enter: function (s, instant) {
      var v = $('video', s); v.currentTime = 0; var p = v.play(); if (p && p.catch) p.catch(function () {});
      var f = $('[data-focus]', s);
      if (instant) { gsap.set(f, { autoAlpha: 1, scale: 1 }); }
      else {
        gsap.fromTo(f, { autoAlpha: 0, scale: 1.7 }, { autoAlpha: 1, scale: 1, duration: 1.3, delay: 0.5, ease: 'power3.out' });
        gsap.fromTo($('.fl', f), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12, repeat: 5, yoyo: true, delay: 1.6 });
      }
      loops.push(wobble($$('[data-lvl] i', s)));
      if (!STILL) loops.push(gsap.to(f, { x: 8, y: -6, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2 }));
      var chars = $$('h1 .wi', s);
      if (instant) gsap.set(chars, { yPercent: 0 });
      else gsap.fromTo(chars, { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: 0.035, ease: 'power4.out', delay: 0.25 });
    },
    leave: function (s) { $('video', s).pause(); }
  };
  function rings(s, instant) {
    $$('[data-ring]', s).forEach(function (r) {
      var c = $('.rp', r), n = $('.rt span', r), total = +r.dataset.ring;
      if (instant || STILL) { gsap.set(c, { strokeDashoffset: 628.3 }); n.textContent = '0'; return; }
      gsap.set(c, { strokeDashoffset: 0 }); n.textContent = total;
      var o = { t: total };
      loops.push(gsap.to(o, { t: 0, duration: total, delay: 1, ease: 'none', onUpdate: function () {
        n.textContent = Math.ceil(o.t); c.style.strokeDashoffset = 628.3 * (1 - o.t / total);
      } }));
    });
  }
  function playheads(s, instant) {
    $$('[data-playhead]', s).forEach(function (h) {
      var tr = $('.track', s), w = tr.offsetWidth, clips = $$('.clipx', tr);
      function mark(x) { clips.forEach(function (c) { c.classList.toggle('play', x >= c.offsetLeft && x < c.offsetLeft + c.offsetWidth); }); }
      if (instant || STILL) { gsap.set(h, { x: w * 0.12 }); mark(-1); return; }
      var o = { x: 0 };
      loops.push(gsap.fromTo(o, { x: 0 }, { x: w - 3, duration: +(h.dataset.dur || 7), delay: 0.8, ease: 'none',
        onUpdate: function () { gsap.set(h, { x: o.x }); mark(o.x); }, onComplete: function () { mark(-1); } }));
    });
  }
  H.auditeur = { enter: function (s) { loops.push(wobble($$('.eq i', s), 0.85)); } };
  H.nom = { enter: function (s) { loops.push(wobble($$('.ct-wave i', s), 0.8)); } };
  H.accroche = { enter: function (s) { $$('.hw', s).forEach(function (w) { loops.push(wobble($$('i', w), 0.85)); }); } };
  H.rythme = {
    enter: function (s, instant) {
      var wk = $$('.wk', s);
      wk.forEach(function (w) { w.classList.remove('lit'); });
      if (instant || STILL) { wk.forEach(function (w) { w.classList.add('lit'); }); return; }
      var tl = gsap.timeline({ delay: 0.9 });
      wk.forEach(function (w, k) { tl.call(function () { w.classList.add('lit'); }, null, k * 0.28); });
      loops.push(tl);
    }
  };
  H.micro = {
    enter: function (s) {
      if (STILL) return;
      $$('.capsule i', s).forEach(function (r, k) {
        loops.push(gsap.fromTo(r, { scale: 0.7, autoAlpha: 0.9 }, { scale: 2.3, autoAlpha: 0, duration: 2.6, repeat: -1, delay: 0.6 + k * 0.87, ease: 'sine.out' }));
      });
    }
  };
  H.relances = { enter: function (s, instant) { $$('.qr3:not([data-s])', s).forEach(function (r) { waveIn(r, instant); }); } };
  H.chaine = {
    enter: function (s) {
      var sig = $('[data-sig]', s), nd = $$('.nd', s);
      function light(k) { nd.forEach(function (n, j) { n.classList.toggle('lit', j <= k); }); }
      if (STILL) { light(4); gsap.set(sig, { autoAlpha: 0 }); return; }
      light(-1);
      var xs = nd.map(function (n) { return n.offsetLeft + 31 - 30 - 8; });
      var tl = gsap.timeline({ repeat: -1, delay: 0.8, repeatDelay: 0.4 });
      tl.set(sig, { x: xs[0], autoAlpha: 1 }).call(function () { light(0); });
      for (var k = 1; k < xs.length; k++) { (function (k) { tl.to(sig, { x: xs[k], duration: 0.9, ease: 'power2.inOut' }, '+=0.35').call(function () { light(k); }); })(k); }
      tl.to(sig, { autoAlpha: 0, duration: 0.4 }, '+=1.4').call(function () { light(-1); });
      loops.push(tl);
    }
  };
  H.breath = {
    enter: function (s) {
      var c = $('[data-breath]', s), lab = $('[data-breath-lab]', s), num = $('[data-breath-n]', s);
      if (STILL) { gsap.set(c, { scale: 0.8 }); return; }
      function phase(tl, name, dur, scale) {
        var o = { t: dur };
        tl.call(function () { lab.textContent = name; });
        tl.to(c, { scale: scale, duration: dur, ease: 'sine.inOut' }, '<');
        tl.fromTo(o, { t: dur }, { t: 0, duration: dur, ease: 'none', onUpdate: function () { num.textContent = Math.max(1, Math.ceil(o.t)); } }, '<');
      }
      var tl = gsap.timeline({ repeat: -1, delay: 1 });
      phase(tl, 'Inspirez', 4, 1); phase(tl, 'Bloquez', 4, 1); phase(tl, 'Soufflez', 6, 0.45);
      loops.push(tl);
    }
  };
  H.cartes = { enter: function (s) { $('.deck6', s).classList.remove('pick'); $$('.qc', s).forEach(function (q) { q.classList.remove('sel'); }); } };
  function drawCard() {
    var s = slides[cur]; if (s.id !== 'cartes') return;
    var d = $('.deck6', s), cs = $$('.qc', s), pick = Math.floor(Math.random() * cs.length), k = 0, rounds = 14 + pick;
    d.classList.add('pick');
    (function spin() {
      cs.forEach(function (c, i) { c.classList.toggle('sel', i === k % cs.length); });
      if (k < rounds) { k++; timers.push(setTimeout(spin, 50 + k * 9)); }
    })();
  }
  $$('#cartes .qc').forEach(function (q, i, all) {
    q.addEventListener('click', function (e) { e.stopPropagation(); q.parentNode.classList.add('pick'); all.forEach(function (c) { c.classList.toggle('sel', c === q); }); });
  });
  $('#cartes [data-draw]').addEventListener('click', function (e) { e.stopPropagation(); drawCard(); });
  $$('#check .li').forEach(function (li) { li.addEventListener('click', function (e) { e.stopPropagation(); li.classList.toggle('on'); }); });

  H.final = {
    enter: function (s, instant) {
      var cd = $('[data-cd]', s), rest = [$('h2', s), $('.sub', s), $('.addr', s), $('.qr', s)];
      if (instant || STILL) { gsap.set(cd, { autoAlpha: 0 }); gsap.set(rest, { autoAlpha: 1 }); return; }
      gsap.set(rest, { autoAlpha: 0 }); gsap.set(cd, { autoAlpha: 1 }); cd.classList.remove('rec');
      var tl = gsap.timeline({ delay: 0.6 });
      ['3', '2', '1', '● REC'].forEach(function (t) {
        tl.call(function () { cd.textContent = t; cd.classList.toggle('rec', t.indexOf('REC') > 0); });
        tl.fromTo(cd, { scale: 1.25, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: 'power3.out' });
        tl.to(cd, { autoAlpha: t.indexOf('REC') > 0 ? 1 : 0.15, duration: 0.5 }, '+=0.25');
      });
      tl.to(cd, { autoAlpha: 0, scale: 0.9, duration: 0.5 }, '+=0.4');
      tl.fromTo(rest, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: 0.12, duration: 0.9, ease: E });
      loops.push(tl);
    }
  };

  /* ---------- entrée / sortie de page ---------- */
  function prepare(s, st) {
    $$('[data-a]', s).forEach(function (el) {
      gsap.killTweensOf(el);
      var n = +(el.dataset.s || 0);
      if (n === 0 || n <= st) gsap.set(el, { clearProps: 'opacity,visibility,transform,clipPath' });
      else gsap.set(el, { autoAlpha: 0 });
    });
    $$('[data-s]:not([data-a])', s).forEach(function (el) { if (+el.dataset.s > st) hide(el); else gsap.set(el, { clearProps: 'opacity,visibility,transform,clipPath' }); });
    $$('[data-takes]', s).forEach(function (b) { b.classList.remove('revealed'); });
    $$('.take', s).forEach(function (t) { gsap.set(t, { x: 0, y: 0 }); });
    var box = $('.lines', s); if (box) { box.classList.remove('sorted'); s.classList.remove('sorted'); $$('.take', box).forEach(function (t) { t.style.order = ''; }); }
    resetCounts(s);
    $$('[data-timer][data-ts]', s).forEach(waitTimer);
  }
  function enter(s, st, instant) {
    var tl = gsap.timeline();
    var words = $$('.split .wi', s);
    if (instant) gsap.set(words, { yPercent: 0 });
    else tl.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 0.95, stagger: 0.045, ease: E }, 0.12);
    var base = $$('[data-a]', s).filter(function (e) { return !e.dataset.s; });
    base.forEach(function (el, k) { show(el, 0.3 + Math.min(k, 12) * 0.07, instant); });
    rings(s, instant); playheads(s, instant);
    if (H[s.id] && H[s.id].enter) H[s.id].enter(s, instant);
    if (s.id === 'auditeur') aud(s, 0, true);
    if (s.id === 'phrase') phr(s, 0, true);
    if (s.id === 'accroche') hooks(s, 0);
    for (var n = 1; n <= st; n++) stepHooks(s, n, true, false);
    $$('[data-timer]:not([data-ts])', s).forEach(startTimer);
  }
  function leave(s) {
    clearTimers(); clearLoops();
    $$('[data-timer]', s).forEach(function (t) { clearInterval(t._id); });
    if (H[s.id] && H[s.id].leave) H[s.id].leave(s);
  }

  /* transition de chapitre : la piste suivante */
  var slw = bars($('#sl-wave'), 72);
  function slate(next, cb) {
    var sl = $('#slate');
    $('#sl-scene').textContent = 'Piste ' + next.dataset.slate;
    $('#sl-title').textContent = next.dataset.slate;
    $('#sl-name').textContent = next.dataset.slateName || '';
    var tl = gsap.timeline();
    tl.fromTo(sl, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.5, ease: 'power4.inOut' });
    tl.fromTo(['#sl-title', '#sl-name'], { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.45, stagger: 0.08, ease: E }, 0.25);
    tl.fromTo(slw, { scaleY: 0.06 }, { scaleY: function (k) { return 0.15 + 0.85 * Math.abs(Math.sin(k * 0.45) * Math.cos(k * 0.13)); }, duration: 0.5, stagger: { each: 0.006, from: 'center' }, ease: 'power3.out' }, 0.2);
    tl.call(cb);
    tl.to(slw, { scaleY: 0.06, duration: 0.4, stagger: { each: 0.004, from: 'edges' } }, '+=0.2');
    tl.to(sl, { clipPath: 'inset(0 0 0 100%)', duration: 0.55, ease: 'power4.inOut' }, '-=0.25');
    tl.set(sl, { clipPath: 'inset(0 100% 0 0)' });
  }

  function go(i, opts) {
    opts = opts || {};
    i = Math.max(0, Math.min(N - 1, i));
    if (i === cur && !opts.force) return;
    var prev = cur >= 0 ? slides[cur] : null, next = slides[i], dir = i > cur ? 1 : -1;
    if (prev) leave(prev);
    cur = i; step = opts.atEnd ? maxStep(next) : 0;
    history.replaceState(null, '', location.pathname + location.search + '#' + (i + 1));
    function doEnter() {
      slides.forEach(function (s) { s.classList.toggle('on', s === next); if (s !== next) gsap.set(s, { clearProps: 'opacity,filter,transform' }); });
      prepare(next, step);
      enter(next, step, !!opts.atEnd || STILL);
      hud(); render(); broadcast();
    }
    if (!prev || STILL) { doEnter(); return; }
    busy = true;
    gsap.fromTo('.c', { scale: 1 }, { scale: 0.86, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.inOut' });
    if (next.dataset.slate && dir > 0 && !RM) {
      slate(next, doEnter); setTimeout(function () { busy = false; }, 700); return;
    }
    gsap.to(prev, { opacity: 0, filter: 'blur(8px)', scale: 1.012, duration: 0.22, ease: 'power2.in', onComplete: function () {
      doEnter();
      gsap.fromTo(next, { opacity: 0, filter: 'blur(14px)', scale: 1.03 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.8, ease: 'power3.out', clearProps: 'opacity,filter,transform' });
      busy = false;
    } });
  }
  function next() {
    if (busy) return;
    var s = slides[cur];
    if (step < maxStep(s)) {
      step++;
      $$('[data-s="' + step + '"]', s).forEach(function (el) { if (el.dataset.a) show(el, 0); else gsap.set(el, { clearProps: 'opacity,visibility,transform,clipPath' }); });
      stepHooks(s, step, false, false);
      hud(); broadcast();
    } else go(cur + 1);
  }
  function prev() {
    if (busy) return;
    var s = slides[cur];
    if (step > 0) {
      $$('[data-s="' + step + '"]', s).forEach(hide);
      stepHooks(s, step, true, true);
      step--; hud(); broadcast();
    } else if (cur > 0) go(cur - 1, { atEnd: true });
  }

  /* ---------- votes en direct ---------- */
  var room = store.get('pm-room'), since = store.get('pm-since');
  function newRoom() {
    var a = 'abcdefghjkmnpqrstuvwxyz23456789', c = '';
    for (var k = 0; k < 5; k++) c += a[Math.floor(Math.random() * a.length)];
    room = c; since = String(Math.floor(Date.now() / 1000) - 5);
    store.set('pm-room', room); store.set('pm-since', since);
  }
  if (!room || !since || Date.now() / 1000 - since > 11 * 3600) newRoom();
  var votes = {};
  Object.keys(FC.polls).forEach(function (k) { votes[k] = {}; });
  var es = null;
  function connect() {
    if (es) es.close();
    if (PRES || STILL) return;
    try {
      es = new EventSource(FC.relay + FC.topic(room) + '/sse?since=' + since);
      es.onopen = function () { document.body.classList.add('relay-on'); };
      es.onerror = function () { document.body.classList.remove('relay-on'); };
      es.onmessage = function (e) {
        try {
          var d = JSON.parse(e.data); if (d.event && d.event !== 'message') return;
          var m = JSON.parse(d.message), p = FC.polls[m.q];
          if (!p || p.opts.indexOf(m.a) < 0 || !m.v) return;
          votes[m.q][String(m.v).slice(0, 20)] = m.a;
          render(); broadcast();
        } catch (x) {}
      };
    } catch (e) {}
  }
  function tally(q) {
    var t = {}, n = 0; FC.polls[q].opts.forEach(function (o) { t[o] = 0; });
    Object.keys(votes[q]).forEach(function (v) { t[votes[q][v]]++; n++; });
    return { t: t, n: n };
  }
  function render() {
    Object.keys(FC.polls).forEach(function (q) {
      var r = tally(q), P = FC.polls[q];
      $$('[data-total="' + q + '"]').forEach(function (e) { e.textContent = r.n; });
      P.opts.forEach(function (o) {
        var pc = r.n ? Math.round(r.t[o] * 100 / r.n) : 0;
        $$('[data-pc="' + q + ':' + o + '"]').forEach(function (e) { e.textContent = r.n ? pc + PCT : ''; });
        $$('[data-takes="' + q + '"] [data-opt="' + o + '"] .fill').forEach(function (e) { e.style.height = pc + '%'; });
      });
      var mx = 0; P.opts.forEach(function (o) { mx = Math.max(mx, r.t[o]); });
      var hist = $('[data-hist="' + q + '"]');
      if (hist) {
        if (!hist.children.length) P.opts.forEach(function (o) {
          var c = document.createElement('div'); c.className = 'col';
          c.innerHTML = '<span class="cnt"></span><div class="bar"></div><div class="num">' + o + '</div>'; hist.appendChild(c);
        });
        var sum = 0; P.opts.forEach(function (o) { sum += r.t[o] * +o; });
        $$('.col', hist).forEach(function (c, k) {
          var o = P.opts[k], v = r.t[o], h = mx ? Math.round(v / mx * 240) : 0;
          $('.bar', c).style.height = Math.max(4, h) + 'px'; c.style.setProperty('--h', h + 'px');
          $('.cnt', c).textContent = v ? v : '';
          c.classList.toggle('has', v > 0); c.classList.toggle('top', v > 0 && v === mx);
        });
        $$('[data-avg="' + q + '"]').forEach(function (e) { e.textContent = r.n ? (sum / r.n).toFixed(1).replace('.', ',') : '–'; });
      }
      var hb = $('[data-hbars="' + q + '"]');
      if (hb) {
        if (!hb.children.length) P.opts.forEach(function (o, k) {
          var row = document.createElement('div'); row.className = 'hb';
          row.innerHTML = '<div class="lb"></div><div class="tk"><div class="fl"></div></div><div class="pc"></div>';
          $('.lb', row).textContent = P.labels ? P.labels[k] : o; hb.appendChild(row);
        });
        $$('.hb', hb).forEach(function (row, k) {
          var o = P.opts[k], v = r.t[o];
          $('.fl', row).style.width = (mx ? v / mx * 100 : 0) + '%';
          $('.pc', row).textContent = r.n ? Math.round(v * 100 / r.n) + PCT : '';
          row.classList.toggle('top', v > 0 && v === mx);
        });
      }
    });
  }
  function voteURL(key) { return new URL('v/', location.href.split('#')[0]).href + '#' + room + '.' + key; }
  function drawQR() {
    if (typeof qrcode !== 'function') return;
    $$('[data-qr]').forEach(function (el) {
      var page = el.dataset.qrPage, url = page ? new URL(page, location.href.split('#')[0]).href : voteURL(el.dataset.qr), qr = qrcode(0, 'M'); qr.addData(url); qr.make();
      var n = qr.getModuleCount(), size = +(el.dataset.qrSize || 176), cell = size / n, d = '';
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + (c * cell).toFixed(2) + ' ' + (r * cell).toFixed(2) + 'h' + cell.toFixed(2) + 'v' + cell.toFixed(2) + 'h-' + cell.toFixed(2) + 'z';
      var short = url.replace(/^https?:\/\//, '').split('#')[0].replace(/\/$/, '');
      if (short.length > 30) short = short.split('/')[0].length <= 30 ? short.split('/')[0] + '/…' : '';
      var txt = page ? 'Scannez<b>' + el.dataset.qrLabel + '</b>' + (el.dataset.qrSub ? '<i>' + el.dataset.qrSub + '</i>' : '') + '<small>' + short + '</small>'
        : el.dataset.qrLabel ? 'Scannez<b>' + el.dataset.qrLabel + '</b><small>code ' + room + '</small>'
        : 'Scannez<br>code<b>' + room + '</b><small>' + short + '</small>';
      el.innerHTML = '<div class="qbox"><svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '"><path fill="#121014" d="' + d + '"/></svg></div><div class="qtxt">' + txt + '</div>';
    });
  }

  /* ---------- votes de démonstration (répétition, aperçu) ---------- */
  var demo = false, demoT = 0, demoN = 0;
  var W = { thermo: [1, 2, 4, 5, 6, 5, 3, 2, 1, 1], frein: [5, 6, 3, 3, 4, 2], fmt: [4, 6, 3, 1, 1] };
  function pickOpt(q) {
    var P = FC.polls[q], w = W[q];
    if (!w) w = P.opts.map(function (o) { return o === P.correct ? 5 : 2; });
    var tot = w.reduce(function (a, b) { return a + b; }, 0), x = Math.random() * tot;
    for (var k = 0; k < w.length; k++) { x -= w[k]; if (x < 0) return P.opts[k]; }
    return P.opts[0];
  }
  function demoTick() {
    var q = slides[cur] && slides[cur].dataset.poll; if (!q) return;
    var have = Object.keys(votes[q]).length; if (have >= 24) return;
    votes[q]['demo-' + (demoN++)] = pickOpt(q); render(); broadcast();
  }
  function setDemo(on) {
    demo = on; document.body.classList.toggle('demo', on); clearInterval(demoT);
    var b = $('#nav-demo'); if (b) b.classList.toggle('on', on);
    if (on) demoT = setInterval(demoTick, 380);
    else { Object.keys(votes).forEach(function (q) { Object.keys(votes[q]).forEach(function (v) { if (v.indexOf('demo-') === 0) delete votes[q][v]; }); }); render(); broadcast(); }
  }

  /* ---------- vue présentateur ---------- */
  function notesOf(s) { var a = $('.notes', s); return a ? { t: a.dataset.time || '', n: a.textContent.trim() } : { t: '', n: '' }; }
  function broadcast() {
    if (!bc || PRES) return;
    var tallies = {}; Object.keys(FC.polls).forEach(function (q) { tallies[q] = tally(q); });
    bc.postMessage({ type: 'state', i: cur, step: step, max: maxStep(slides[cur]), tallies: tallies, room: room, t0: t0, black: document.body.classList.contains('black') });
  }
  if (bc) bc.onmessage = function (e) {
    var m = e.data || {};
    if (!PRES) {
      if (m.type === 'hello') broadcast();
      if (m.type === 'cmd') {
        if (m.cmd === 'next') next(); else if (m.cmd === 'prev') prev();
        else if (m.cmd === 'black') { document.body.classList.toggle('black'); broadcast(); }
        else if (m.cmd === 'goto') go(m.i);
      }
    } else if (m.type === 'state') presRender(m);
  };
  function presRender(m) {
    var s = slides[m.i], nx = slides[m.i + 1], no = notesOf(s);
    $('#p-plan').textContent = 'Repère ' + pad(m.i + 1) + ' / ' + N + ' · ' + CHAPS[+s.dataset.chap];
    $('#p-title').textContent = s.dataset.title;
    $('#p-time').textContent = no.t ? 'Repère horaire : ' + no.t : '';
    $('#p-notes').textContent = no.n;
    $('#p-steps').textContent = m.max ? 'Clics restants sur cette page : ' + (m.max - m.step) : '';
    $('#p-nexttitle').textContent = nx ? nx.dataset.title : 'Fin';
    $('#p-room').textContent = m.room;
    $('#p-black').textContent = m.black ? 'Rallumer l’écran' : 'Écran noir';
    t0 = m.t0;
    var html = '';
    Object.keys(FC.polls).forEach(function (q) {
      var r = m.tallies[q], p = FC.polls[q];
      html += '<tr><td>' + p.tab + '</td><td>' + r.n + ' votes · ' + p.opts.map(function (o) { return o + ' ' + r.t[o]; }).join(' · ') + '</td></tr>';
    });
    $('#p-votes').innerHTML = html;
  }
  if (PRES) {
    document.body.classList.add('presenter');
    document.title = 'Vue présentateur · Premier micro';
    $('#p-next').onclick = function () { bc.postMessage({ type: 'cmd', cmd: 'next' }); };
    $('#p-prev').onclick = function () { bc.postMessage({ type: 'cmd', cmd: 'prev' }); };
    $('#p-black').onclick = function () { bc.postMessage({ type: 'cmd', cmd: 'black' }); };
    addEventListener('keydown', function (e) {
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].indexOf(e.key) >= 0) { e.preventDefault(); bc.postMessage({ type: 'cmd', cmd: 'next' }); }
      if (['ArrowLeft', 'PageUp', 'Backspace'].indexOf(e.key) >= 0) { e.preventDefault(); bc.postMessage({ type: 'cmd', cmd: 'prev' }); }
      if (e.key === 'b' || e.key === 'B' || e.key === '.') bc.postMessage({ type: 'cmd', cmd: 'black' });
    });
    setInterval(function () {
      var s = Math.floor((Date.now() - t0) / 1000);
      $('#p-el').textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60);
      var d = new Date(); $('#p-now').textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
    }, 500);
    if (bc) bc.postMessage({ type: 'hello' });
    return;
  }

  /* ---------- remise à zéro complète ---------- */
  function resetAll() {
    t0 = Date.now(); store.set('pm-t0', t0); tick();
    if (demo) setDemo(false);
    newRoom(); Object.keys(votes).forEach(function (q) { votes[q] = {}; });
    drawQR(); connect();
    $$('#check .li.on').forEach(function (li) { li.classList.remove('on'); });
    $$('.deck6').forEach(function (d) { d.classList.remove('pick'); });
    document.body.classList.remove('black', 'ov');
    render(); go(0, { force: true }); broadcast();
  }

  /* ---------- barre de navigation à l'écran ---------- */
  var nav = document.createElement('div'); nav.id = 'nav';
  nav.innerHTML = '<button id="nav-prev" aria-label="Page précédente"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
    '<span id="nav-pos"></span>' +
    '<button id="nav-next" aria-label="Page suivante"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' +
    '<i class="sep"></i>' +
    '<button id="nav-demo" aria-label="Votes de démonstration" title="Votes de démonstration (V) : pour répéter sans public"><svg viewBox="0 0 24 24"><path d="M5 20V12M10 20V6M15 20v-9M20 20V9"/></svg></button>' +
    '<button id="nav-reset" aria-label="Remettre à zéro" title="Remettre à zéro : retour au début, chrono et votes"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/></svg><span>Confirmer ?</span></button>' +
    '<button id="nav-grid" aria-label="Plan général" title="Plan général (G)"><svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg></button>' +
    '<button id="nav-pres" aria-label="Vue présentateur" title="Vue présentateur (P)"><svg viewBox="0 0 24 24"><path d="M3 5h18v11H3zM8 20h8M12 16v4"/></svg></button>' +
    '<button id="nav-fs" aria-label="Plein écran" title="Plein écran (F)"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>';
  document.body.appendChild(nav);
  var tag = document.createElement('div'); tag.id = 'demo-tag'; tag.textContent = 'Votes de démonstration'; document.body.appendChild(tag);
  nav.addEventListener('click', function (e) { e.stopPropagation(); });
  $('#nav-prev').onclick = function () { prev(); };
  $('#nav-next').onclick = function () { next(); };
  $('#nav-grid').onclick = function () { toggleOv(); };
  $('#nav-demo').onclick = function () { setDemo(!demo); };
  var resetArm = 0;
  $('#nav-reset').onclick = function () {
    var btn = this;
    if (!resetArm) { btn.classList.add('arm'); resetArm = setTimeout(function () { btn.classList.remove('arm'); resetArm = 0; }, 3000); return; }
    clearTimeout(resetArm); resetArm = 0; btn.classList.remove('arm');
    resetAll();
  };
  $('#nav-pres').onclick = function () { window.open(location.pathname + '?presenter', 'pm-presenter', 'width=1280,height=800'); };
  $('#nav-fs').onclick = function () { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(function () {}); else document.exitFullscreen(); };
  var navT; function navShow() { document.body.classList.add('nav-on'); clearTimeout(navT); navT = setTimeout(function () { if (!nav.matches(':hover')) document.body.classList.remove('nav-on'); }, 3000); }
  addEventListener('mousemove', navShow); addEventListener('touchstart', navShow, { passive: true }); navShow();
  ['l', 'r'].forEach(function (side) {
    var z = document.createElement('div'); z.className = 'edge edge-' + side;
    z.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + (side === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>';
    z.addEventListener('click', function (e) { e.stopPropagation(); if (side === 'l') prev(); else next(); });
    document.body.appendChild(z);
  });

  /* ---------- curseur capsule ---------- */
  if (matchMedia('(hover:hover)').matches && !RM) {
    var ret = document.createElement('div'); ret.id = 'reticle';
    document.body.appendChild(ret); document.body.classList.add('reticle-on');
    addEventListener('mousemove', function (e) {
      ret.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
      ret.classList.toggle('btn', !!e.target.closest('#nav,.edge,button,a,.timer,.qc,.li'));
    });
    addEventListener('mousedown', function () { ret.classList.add('hit'); });
    addEventListener('mouseup', function () { setTimeout(function () { ret.classList.remove('hit'); }, 180); });
  }

  /* ---------- plan général ---------- */
  var ov = $('#ov');
  slides.forEach(function (s, i) {
    var b = document.createElement('button');
    b.innerHTML = '<small>Repère ' + pad(i + 1) + ' · ' + CHAPS[+s.dataset.chap].split(' · ')[0] + '</small>' + s.dataset.title;
    b.onclick = function () { document.body.classList.remove('ov'); go(i); };
    ov.appendChild(b);
  });
  function toggleOv() {
    document.body.classList.toggle('ov');
    $$('button', ov).forEach(function (b, i) { b.classList.toggle('cur', i === cur); });
  }

  /* ---------- clavier, clic ---------- */
  var nPress = 0;
  addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].indexOf(k) >= 0) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].indexOf(k) >= 0) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(N - 1);
    else if (k === 'f' || k === 'F') { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(function () {}); else document.exitFullscreen(); }
    else if (k === 'p' || k === 'P') window.open(location.pathname + '?presenter', 'pm-presenter', 'width=1280,height=800');
    else if (k === 'g' || k === 'G' || k === 'Escape') { if (k !== 'Escape' || document.body.classList.contains('ov')) toggleOv(); }
    else if (k === 'b' || k === 'B' || k === '.') { document.body.classList.toggle('black'); broadcast(); }
    else if (k === 'h' || k === 'H') document.body.classList.toggle('hud-off');
    else if (k === 't' || k === 'T') { t0 = Date.now(); store.set('pm-t0', t0); broadcast(); }
    else if (k === '0') $$('[data-timer]', slides[cur]).forEach(function (t) { if (t._reset) t._reset(); else startTimer(t); });
    else if (k === 'd' || k === 'D') drawCard();
    else if (k === 'v' || k === 'V') setDemo(!demo);
    else if (k === '?') document.body.classList.toggle('help');
    else if (k === 'n' || k === 'N') {
      nPress++; setTimeout(function () { nPress = 0; }, 1200);
      if (nPress >= 2) { newRoom(); Object.keys(votes).forEach(function (q) { votes[q] = {}; }); drawQR(); connect(); render(); broadcast(); nPress = 0; }
    }
  });
  stage.addEventListener('click', function (e) {
    if (e.target.closest('button,a,.timer,.qc,.li')) return;
    if (e.clientX < innerWidth * 0.18) prev(); else next();
  });
  var idleT;
  addEventListener('mousemove', function () { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(function () { document.body.classList.add('idle'); }, 2500); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && es && es.readyState === 2) connect(); });

  /* ---------- démarrage ---------- */
  drawQR(); connect(); render();
  var h = parseInt(location.hash.replace('#', ''), 10);
  var startStep = parseInt(params.get('step') || '0', 10);
  function start() {
    go(isNaN(h) ? 0 : h - 1);
    for (var k = 0; k < startStep; k++) next();
    if (params.has('demo')) setDemo(true);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
  window.__deck = { go: go, next: next, prev: prev, votes: votes, render: render, demo: setDemo, get cur() { return cur; }, get step() { return step; } };
})();
