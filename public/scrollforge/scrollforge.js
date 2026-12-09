/* ============================================================================
   scrollforge engine v1
   ----------------------------------------------------------------------------
   Vanilla JS. Zero dependencies. Zero DOM generation (kinetic type splitting is
   the one exception, and it keeps the original text for assistive tech).

   You write real semantic HTML and mark it up with data-sf-* attributes. The
   engine reads them, measures once per resize, and drives everything from one
   scroll value on one requestAnimationFrame loop. Every transform an element
   receives is COMPOSED in one place (tween + parallax + cue rise + pointer
   depth + magnet), so devices never race each other for `transform`.

   ---------------------------------------------------------------------------
   ACTS (the unit of scroll time)
   ---------------------------------------------------------------------------
     <section data-sf-act="pin" data-sf-span="2.6"> <div data-sf-stage>…</div> </section>

     data-sf-act    pin | scrub | pan | flow          (default flow)
                    pin/scrub/pan are PINNED: the engine sets the section height
                    to span viewports and the first [data-sf-stage] child sticks.
     data-sf-span   viewport-heights the act owns (pinned only). Default 2.
                    Minimum useful pinned span is ~1.2 (travel = span - 1).
     data-sf-dwell  0..0.6 monotone remap: camera settles mid-act. Default 0.
     data-sf-drift  "#0b0a09" page ground colour stop for this act.
     data-sf-span-reduced  span under prefers-reduced-motion. Default: acts holding a
                    clip or a depth stage collapse to 1.35, others keep their span.

   Each act publishes --sf-p (0..1 pinned progress) and --sf-life (0..1 across
   the stage's whole on-screen life) on its element.

   ---------------------------------------------------------------------------
   CLIPS (what scrubs)
   ---------------------------------------------------------------------------
     <canvas data-sf-seq="assets/hero/{0000}.webp" data-sf-frames="96"
             data-sf-seq-mobile="assets/hero-m/{0000}.webp" data-sf-frames-mobile="72"
             data-sf-focus="0.5 0.45" data-sf-focus-mobile="0.62 0.5"></canvas>
        Image-sequence scrub on a canvas. The default for heroes: frame exact,
        no decoder, identical on iOS. {0000} = zero-padded index, width = count
        of zeros. data-sf-start (default 1). data-sf-focus = cover-crop focal
        point, so phones get their own crop of the same frames.

     <video data-sf-scrub data-sf-src="assets/01.mp4" data-sf-src-mobile="assets/01-m.mp4"
            muted playsinline></video>
        Video scrub. Blob-fetched (no HTTP range dependency), dense-GOP encode
        required (scripts/encode.sh), primed for iOS, lerped playhead, seek
        coalescing, stuck-seek recovery. Use for long moves where 100+ frames
        would be too heavy as stills.

     Both map across the stage's WHOLE visible life by default (no frozen
     still sliding in or out). data-sf-clip-map="travel" maps to pinned travel.
     data-sf-lerp="0.18" playhead smoothing (root or element).
     Put an <img class="sf-poster"> as the clip's previous sibling: it holds
     until the first real frame paints.

   ---------------------------------------------------------------------------
   DRIVERS (what p moves)
   ---------------------------------------------------------------------------
     data-sf-tween="y 0 -18vh; scale 1 1.12 0 1 out; opacity 1 0 0.7 1"
        Declarative keyframes. Tracks separated by ';'. Each track:
          prop from to [start end] [ease]
        props: x y (px|vh|vw|%), scale, rotate (deg), opacity, blur (px),
               brightness. eases: linear out in in-out smooth expo (default smooth)
        data-sf-clock="act|life|self|page" which progress drives it
        (default: act if inside an act, else self).
     data-sf-parallax="-140"   px of total vertical travel across the clock.
     data-sf-anchor="50% 96%"  transform-origin (contact anchors for planes).
     data-sf-cue="from [to [in [out]]]"   opacity + rise keyed to act p.
        "0.2" in and HOLD · "0.1 0.6" in/plateau/out · "0 0.7 0" GREET (already
        visible on arrival) · "0 1 0 0" greet and hold.
        data-sf-rise="18" px of rise (0 to disable).
     data-sf-kinetic="lines|words"  units slide up from a mask across the cue
        ramp. A greeting cue plays the assembly once on load instead.
     data-sf-reveal="up|down|left|right|iris" + data-sf-reveal-at="a b"
     data-sf-count="0 4,200" + data-sf-count-at="a b" (inside an act) or
        fire-once on entry outside acts (data-sf-count-ms, default 1400).
     data-sf-pan="0.06" on a wide rail inside a pan act (extra overshoot).
     data-sf-in + data-sf-stagger="60"  fire-once flow reveal on entry.

   ---------------------------------------------------------------------------
   DEPTH (layered heroes)
   ---------------------------------------------------------------------------
     <div data-sf-depth="26">                     max pointer shift, px
       <img data-sf-plane="0.05" …>               0 = far … 1 = near
       <img data-sf-plane="0.55" data-sf-anchor="50% 98%" …>
     </div>
     Planes get pointer parallax (fine pointers only, never pointer lock),
     composed with whatever tween/parallax they also carry.

   ---------------------------------------------------------------------------
   POINTER
   ---------------------------------------------------------------------------
     data-sf-tilt="7"  data-sf-magnet="0.3"  data-sf-spotlight (--sf-mx/--sf-my)
     All gated to (hover:hover) and (pointer:fine), off under reduced motion.

   ---------------------------------------------------------------------------
   JOURNEY MODE (one continuous world, no seams)
   ---------------------------------------------------------------------------
     <div data-sf-mode="journey" data-sf-seam="0.12">
       <div data-sf-world>
         <div data-sf-leg data-sf-w="1.4" data-sf-linger="0.3" data-sf-waypoint="Surface">
           <img class="sf-poster" …><canvas data-sf-seq=… ></canvas>
         </div> …
       </div>
       <div data-sf-world-copy>
         <div data-sf-window="hero">…</div>
         <div data-sf-window="0.35 0.6">…</div>
         <div data-sf-window="finale">…</div>
       </div>
       <div data-sf-spacer aria-hidden="true"></div>
     </div>
     One fixed stage, legs crossfade one-sided (incoming fades up over a held
     outgoing frame), copy windows are fractions of the whole track. Publishes
     --sf-track on the root element and fires `sf:waypoint`.

   ---------------------------------------------------------------------------
   PAGE SIGNALS
   ---------------------------------------------------------------------------
     --sf-ground   current drift colour (on <html>)
     --sf-v        smoothed scroll velocity 0..1 (on <html>), for intensity
     --sf-page     whole-page progress 0..1 (on <html>)

   API: ScrollForge.mount(root?, opts?) -> { refresh(), destroy(), state(), settled() }
   Auto-mounts on DOMContentLoaded unless <html data-sf-manual>.
   ========================================================================== */

(function (global) {
  'use strict';

  var doc = document;
  var html = doc.documentElement;
  var reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  var fineMQ = matchMedia('(hover: hover) and (pointer: fine)');
  var smallMQ = matchMedia('(max-width: 860px)');
  var coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;

  // ---------------------------------------------------------------- math ----
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function c01(x) { return clamp(x, 0, 1); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  var EASE = {
    linear: function (x) { return x; },
    'in': function (x) { return x * x * x; },
    out: function (x) { return 1 - Math.pow(1 - x, 3); },
    'in-out': function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    smooth: function (x) { return x * x * (3 - 2 * x); },
    expo: function (x) { return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); }
  };
  // Monotone settle-in-the-middle remap. f(0)=0, f(1)=1, f'(0.5)=1-d.
  function dwell(x, d) {
    if (!d) return x;
    d = clamp(d, 0, 0.6);
    var s = c01(x) - 0.5;
    return 0.5 + s * (1 - d) + 4 * d * s * s * s;
  }
  function num(v, dflt) { var n = parseFloat(v); return isFinite(n) ? n : dflt; }
  function nums(str) {
    return String(str || '').trim().split(/[\s,]+/).filter(Boolean).map(parseFloat);
  }

  // --------------------------------------------------------------- colour ---
  function parseColor(str) {
    if (!str) return null;
    str = str.trim();
    var m = str.match(/^#([0-9a-f]{3,8})$/i);
    if (m) {
      var h = m[1];
      if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    m = str.match(/rgba?\(([^)]+)\)/i);
    if (m) return m[1].split(',').slice(0, 3).map(function (v) { return parseFloat(v); });
    return null;
  }
  function mix(a, b, t) {
    return 'rgb(' + Math.round(lerp(a[0], b[0], t)) + ',' + Math.round(lerp(a[1], b[1], t)) + ',' + Math.round(lerp(a[2], b[2], t)) + ')';
  }

  // -------------------------------------------------------------- lengths ---
  function parseLen(tok) {
    var m = String(tok).match(/^(-?[\d.]+)(px|vh|vw|svh|%)?$/);
    if (!m) return { v: parseFloat(tok) || 0, u: '' };
    return { v: parseFloat(m[1]), u: m[2] || '' };
  }
  function resolveLen(L, axis, M, size) {
    if (L.u === 'vh' || L.u === 'svh') return L.v * M.vh / 100;
    if (L.u === 'vw') return L.v * M.vw / 100;
    if (L.u === '%') return L.v * (axis === 'x' ? size.w : size.h) / 100;
    return L.v;
  }

  // ---------------------------------------------------------- tween parse ---
  var LEN_PROPS = { x: 1, y: 1 };
  var TW_PROPS = { x: 1, y: 1, scale: 1, rotate: 1, opacity: 1, blur: 1, brightness: 1 };
  function parseTween(str) {
    var tracks = [];
    String(str || '').split(';').forEach(function (part) {
      var t = part.trim().split(/\s+/).filter(Boolean);
      if (t.length < 3 || !TW_PROPS[t[0]]) return;
      var tr = { prop: t[0], a: 0, b: 1, ease: EASE.smooth };
      if (LEN_PROPS[tr.prop]) { tr.from = parseLen(t[1]); tr.to = parseLen(t[2]); }
      else { tr.from = parseFloat(t[1]); tr.to = parseFloat(t[2]); }
      var rest = t.slice(3);
      if (rest.length && EASE[rest[rest.length - 1]]) tr.ease = EASE[rest.pop()];
      if (rest.length >= 2) { tr.a = parseFloat(rest[0]); tr.b = parseFloat(rest[1]); }
      tracks.push(tr);
    });
    return tracks;
  }

  // ------------------------------------------------------------ cue parse ---
  function parseCue(str) {
    var v = nums(str);
    var c = { from: v[0] || 0, to: v.length > 1 ? v[1] : null };
    var win = c.to == null ? (1 - c.from) : (c.to - c.from);
    c.rin = v.length > 2 ? v[2] : (c.to == null ? Math.min(0.18, Math.max(0.05, win * 0.5)) : win * 0.3);
    c.rout = v.length > 3 ? v[3] : (c.to == null ? 0 : win * 0.3);
    c.greet = c.from <= 0 && c.rin === 0;
    return c;
  }
  function cueIn(c, p) { return c.rin > 0 ? EASE.smooth(c01((p - c.from) / c.rin)) : (p >= c.from ? 1 : 0); }
  function cueOut(c, p) {
    if (c.to == null) return 1;
    return c.rout > 0 ? EASE.smooth(c01((c.to - p) / c.rout)) : (p <= c.to ? 1 : 0);
  }

  // -------------------------------------------------------- text splitting --
  function splitText(el, mode) {
    if (!el.__sfText) {
      el.__sfText = el.textContent.replace(/\s+/g, ' ').trim();
      if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.__sfText);
    }
    var words = el.__sfText.split(' ');
    el.innerHTML = '';
    var spans = words.map(function (w, i) {
      var s = doc.createElement('span');
      s.className = 'sf-w';
      s.textContent = w;
      el.appendChild(s);
      if (i < words.length - 1) el.appendChild(doc.createTextNode(' '));
      return s;
    });
    if (mode === 'words') {
      el.innerHTML = '';
      spans.forEach(function (s, i) {
        var m = doc.createElement('span'); m.className = 'sf-u'; m.setAttribute('aria-hidden', 'true');
        var inner = doc.createElement('span'); inner.className = 'sf-u__i'; inner.textContent = s.textContent;
        m.appendChild(inner); el.appendChild(m);
        if (i < spans.length - 1) el.appendChild(doc.createTextNode(' '));
      });
    } else {
      var lines = [], last = null;
      spans.forEach(function (s) {
        var top = s.offsetTop;
        if (last === null || Math.abs(top - last) > 2) { lines.push([]); last = top; }
        lines[lines.length - 1].push(s.textContent);
      });
      el.innerHTML = '';
      lines.forEach(function (ws, i) {
        var m = doc.createElement('span'); m.className = 'sf-u sf-u--line'; m.setAttribute('aria-hidden', 'true');
        var inner = doc.createElement('span'); inner.className = 'sf-u__i'; inner.textContent = ws.join(' ');
        m.appendChild(inner); el.appendChild(m);
        if (i < lines.length - 1) el.appendChild(doc.createTextNode(' '));
      });
    }
    el.classList.add('sf-split');
    return Array.prototype.slice.call(el.querySelectorAll('.sf-u__i'));
  }

  // ----------------------------------------------------------- formatting ---
  function formatNum(v, template) {
    var t = String(template).trim();
    var dec = (t.split('.')[1] || '').replace(/\D/g, '').length;
    var commas = /,/.test(t) || Math.abs(parseFloat(t.replace(/,/g, ''))) >= 10000;
    var s = v.toFixed(dec);
    if (commas) {
      var p = s.split('.');
      p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      s = p.join('.');
    }
    return s;
  }

  // ======================================================== clip: frames ===
  function SeqClip(canvas, M) {
    var mobile = (coarse || smallMQ.matches) && canvas.getAttribute('data-sf-seq-mobile');
    this.el = canvas;
    this.pattern = mobile ? canvas.getAttribute('data-sf-seq-mobile') : canvas.getAttribute('data-sf-seq');
    this.n = Math.max(1, num(mobile ? (canvas.getAttribute('data-sf-frames-mobile') || canvas.getAttribute('data-sf-frames')) : canvas.getAttribute('data-sf-frames'), 1));
    this.start = num(canvas.getAttribute('data-sf-start'), 1);
    var f = nums((mobile && canvas.getAttribute('data-sf-focus-mobile')) || canvas.getAttribute('data-sf-focus') || '0.5 0.5');
    this.fx = isFinite(f[0]) ? f[0] : 0.5; this.fy = isFinite(f[1]) ? f[1] : 0.5;
    this.rate = M.reduce ? 1 : num(canvas.getAttribute('data-sf-lerp') || M.rootLerp, 0.2);
    this.imgs = new Array(this.n);
    this.ok = new Uint8Array(this.n);
    this.cur = 0; this.target = 0; this.drawn = -1; this.loading = false; this.painted = false;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.poster = canvas.previousElementSibling && canvas.previousElementSibling.classList.contains('sf-poster') ? canvas.previousElementSibling : null;
    this.kind = 'seq';
  }
  SeqClip.prototype.url = function (i) {
    var idx = i + this.start;
    return this.pattern.replace(/\{(0+)\}/, function (_, z) { var s = String(idx); while (s.length < z.length) s = '0' + s; return s; });
  };
  SeqClip.prototype.load = function () {
    if (this.loading) return; this.loading = true;
    var self = this, n = this.n, order = [], seen = new Uint8Array(n);
    function push(i) { if (i >= 0 && i < n && !seen[i]) { seen[i] = 1; order.push(i); } }
    push(0); push(n - 1);
    for (var stride = 16; stride >= 1; stride = stride >> 1) for (var i = 0; i < n; i += stride) push(i);
    var q = 0, active = 0, LIMIT = 6;
    function next() {
      while (active < LIMIT && q < order.length) {
        (function (i) {
          active++;
          var im = new Image();
          im.decoding = 'async';
          im.onload = function () {
            var done = function () { self.imgs[i] = im; self.ok[i] = 1; active--; if (i === 0 || self.drawn < 0) self.drawn = -2; next(); };
            if (im.decode) im.decode().then(done, done); else done();
          };
          im.onerror = function () { active--; next(); };
          im.src = self.url(i);
        })(order[q++]);
      }
    }
    next();
  };
  SeqClip.prototype.size = function () {
    var r = this.el.getBoundingClientRect();
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (this.el.width !== w || this.el.height !== h) { this.el.width = w; this.el.height = h; this.drawn = -2; }
  };
  SeqClip.prototype.nearest = function (idx) {
    if (this.ok[idx]) return idx;
    for (var d = 1; d < this.n; d++) {
      if (idx - d >= 0 && this.ok[idx - d]) return idx - d;
      if (idx + d < this.n && this.ok[idx + d]) return idx + d;
    }
    return -1;
  };
  SeqClip.prototype.tick = function () {
    if (!this.loading) return false;
    var moving = Math.abs(this.target - this.cur) > 0.0005;
    this.cur = moving ? lerp(this.cur, this.target, this.rate) : this.target;
    var want = Math.round(this.cur * (this.n - 1));
    var idx = this.nearest(want);
    if (idx < 0 || idx === this.drawn) return moving;
    var im = this.imgs[idx], c = this.el, ctx = this.ctx;
    var cw = c.width, ch = c.height, iw = im.naturalWidth, ih = im.naturalHeight;
    var s = Math.max(cw / iw, ch / ih), dw = iw * s, dh = ih * s;
    var dx = (cw - dw) * this.fx, dy = (ch - dh) * this.fy;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(im, dx, dy, dw, dh);
    this.drawn = idx;
    if (!this.painted) { this.painted = true; this.el.classList.add('is-live'); if (this.poster) this.poster.classList.add('is-held'); }
    return moving || want !== idx;
  };
  SeqClip.prototype.settled = function () {
    if (!this.loading) return true;
    var want = Math.round(this.target * (this.n - 1));
    return Math.abs(this.target - this.cur) <= 0.0005 && (this.drawn === want || !this.ok[want] && this.ok.indexOf(0) === -1);
  };
  SeqClip.prototype.frame = function () { return this.drawn; };

  // ========================================================= clip: video ===
  function VideoClip(v, M) {
    this.el = v; this.kind = 'video';
    var mobile = (coarse || smallMQ.matches) && v.getAttribute('data-sf-src-mobile');
    this.src = mobile ? v.getAttribute('data-sf-src-mobile') : v.getAttribute('data-sf-src');
    this.rate = M.reduce ? 1 : num(v.getAttribute('data-sf-lerp') || M.rootLerp, 0.18);
    this.dead = mobile ? 0.02 : 0.008;
    this.cur = 0; this.target = 0; this.dur = 0; this.loading = false; this.ready = false;
    this.seeking = false; this.seekAt = 0; this.primed = false; this.priming = false; this.painted = false;
    this.poster = v.previousElementSibling && v.previousElementSibling.classList.contains('sf-poster') ? v.previousElementSibling : null;
    v.muted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto';
    var self = this;
    v.addEventListener('seeked', function () { self.seeking = false; self.paint(); });
    v.addEventListener('loadedmetadata', function () { self.dur = v.duration || 0; self.ready = self.dur > 0; self.prime(); });
  }
  VideoClip.prototype.load = function () {
    if (this.loading || !this.src) return; this.loading = true;
    var self = this, v = this.el;
    fetch(this.src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(function (b) { v.src = URL.createObjectURL(b); v.load(); })
      .catch(function () { v.src = self.src; v.load(); });
    setTimeout(function () { self.paint(true); }, 2500);
  };
  VideoClip.prototype.prime = function () {
    if (this.primed || this.priming || !this.ready) return;
    var self = this, v = this.el; this.priming = true;
    var release = setTimeout(function () { self.priming = false; }, 1200);
    try {
      var pr = v.play();
      if (pr && pr.then) pr.then(function () { v.pause(); self.primed = true; self.priming = false; clearTimeout(release); self.paint(); },
        function () { self.priming = false; clearTimeout(release); });
      else { v.pause(); this.primed = true; this.priming = false; }
    } catch (e) { this.priming = false; }
  };
  VideoClip.prototype.paint = function (force) {
    if (this.painted) return;
    var self = this, v = this.el;
    function show() { if (self.painted) return; self.painted = true; v.classList.add('is-live'); if (self.poster) self.poster.classList.add('is-held'); }
    if (force && v.readyState >= 2) return show();
    if (v.readyState >= 2 && v.requestVideoFrameCallback) v.requestVideoFrameCallback(show);
    else if (v.readyState >= 2) show();
  };
  VideoClip.prototype.tick = function () {
    if (!this.ready) return false;
    var v = this.el, goal = this.target * Math.max(0, this.dur - 0.04);
    if (this.seeking) {
      if (performance.now() - this.seekAt > 700) this.seeking = false; // iOS stuck seek
      else return true;
    }
    var moving = Math.abs(goal - this.cur) > 0.001;
    this.cur = moving ? lerp(this.cur, goal, this.rate) : goal;
    if (Math.abs(v.currentTime - this.cur) > this.dead) {
      this.seeking = true; this.seekAt = performance.now();
      try { v.currentTime = this.cur; } catch (e) { this.seeking = false; }
      if (!this.painted && this.cur < 0.01) this.paint();
    } else if (!this.painted) this.paint();
    return moving;
  };
  VideoClip.prototype.settled = function () {
    if (!this.loading) return true;
    if (!this.ready) return false;
    var goal = this.target * Math.max(0, this.dur - 0.04);
    return !this.seeking && Math.abs(this.el.currentTime - goal) <= this.dead * 1.5;
  };
  VideoClip.prototype.frame = function () { return Math.round((this.el.currentTime || 0) * 30); };
  VideoClip.prototype.size = function () {};

  // =============================================================== mount ===
  function mount(rootEl, opts) {
    rootEl = rootEl || doc;
    opts = opts || {};
    var scope = rootEl === doc ? doc.body : rootEl;
    var M = {
      reduce: reduceMQ.matches || !!opts.reduce,
      rootLerp: (scope.closest && scope.closest('[data-sf-lerp]') || html).getAttribute('data-sf-lerp'),
      vh: 0, vw: 0, y: 0, maxY: 0
    };
    if (M.reduce) html.classList.add('sf-reduced');
    html.classList.add('sf-on');

    var listeners = [];
    function on(t, type, fn, o) { t.addEventListener(type, fn, o); listeners.push([t, type, fn, o]); }

    // svh probe: the unit sticky stages are sized in
    var probe = doc.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:100svh;visibility:hidden;pointer-events:none;';
    if (!CSS.supports('height', '100svh')) probe.style.height = '100vh';
    doc.body.appendChild(probe);

    var Q = function (sel, base) { return Array.prototype.slice.call((base || scope).querySelectorAll(sel)); };

    // ------------------------------------------------------- driven items ---
    var items = new Map(); // el -> composed transform state
    function item(el) {
      var it = items.get(el);
      if (!it) {
        it = { el: el, tw: null, para: 0, cue: null, plane: null, depthRoot: null, magnet: 0, mx: 0, my: 0,
               rise: num(el.getAttribute('data-sf-rise'), 18), clock: null, act: null, size: { w: 0, h: 0 }, last: '' };
        items.set(el, it);
        var anchor = el.getAttribute('data-sf-anchor');
        if (anchor) el.style.transformOrigin = anchor;
      }
      return it;
    }

    // --------------------------------------------------------------- acts ---
    var PINNED = { pin: 1, scrub: 1, pan: 1 };
    var acts = Q('[data-sf-act]').map(function (el) {
      var kind = el.getAttribute('data-sf-act') || 'flow';
      var a = {
        el: el, kind: kind, pinned: !!PINNED[kind] && !(M.reduce && kind === 'pan'), // pinning is scroll mapping, not motion: it survives reduced motion; a pan becomes a native scroll region instead
        span: Math.max(1, num(el.getAttribute('data-sf-span'), 2)),
        // Under reduced motion a stage whose span exists for motion (a clip, a depth hero) collapses
        // to a short hold: a usable static composition, not screens of scroll where nothing changes.
        spanReduced: num(el.getAttribute('data-sf-span-reduced'), null),
        dwell: num(el.getAttribute('data-sf-dwell'), 0),
        drift: parseColor(el.getAttribute('data-sf-drift')),
        stage: el.querySelector(':scope > [data-sf-stage]') || el.querySelector('[data-sf-stage]'),
        clipMap: el.getAttribute('data-sf-clip-map') || 'life',
        top: 0, h: 0, p: 0, life: 0, clips: [], rail: null, railX: 0, cues: [], reveals: [], counts: [], kinetic: []
      };
      if (M.reduce && a.pinned) {
        var motionOnly = el.querySelector('canvas[data-sf-seq],video[data-sf-scrub],[data-sf-depth]');
        a.span = a.spanReduced != null ? Math.max(1, a.spanReduced) : motionOnly ? Math.min(a.span, 1.35) : a.span;
      }
      if (a.pinned) el.classList.add('sf-pinned');
      el.classList.add('sf-act', 'sf-act--' + kind);
      if (a.stage) {
        var pos = getComputedStyle(a.stage).position;
        if (a.pinned && pos !== 'sticky' && pos !== 'static') console.warn('[scrollforge] a rule sets position:' + pos + ' on a pinned stage; it will not pin.', a.stage);
      }
      return a;
    });
    function actOf(el) {
      var host = el.closest('[data-sf-act]');
      for (var i = 0; i < acts.length; i++) if (acts[i].el === host) return acts[i];
      return null;
    }

    // ----------------------------------------------------- clips register ---
    var clips = [];
    function addClip(el, owner) {
      var c = el.tagName === 'CANVAS' ? new SeqClip(el, M) : new VideoClip(el, M);
      c.owner = owner;
      clips.push(c);
      return c;
    }
    acts.forEach(function (a) {
      Q('canvas[data-sf-seq], video[data-sf-scrub]', a.el).forEach(function (el) {
        if (el.closest('[data-sf-leg]')) return;
        a.clips.push(addClip(el, a));
      });
      a.rail = a.kind === 'pan' ? a.el.querySelector('[data-sf-pan]') : null;
      if (a.rail) a.railExtra = num(a.rail.getAttribute('data-sf-pan'), 0);
    });

    // ------------------------------------------------------ tweens & cues ---
    Q('[data-sf-tween]').forEach(function (el) { var it = item(el); it.tw = parseTween(el.getAttribute('data-sf-tween')); });
    Q('[data-sf-parallax]').forEach(function (el) { item(el).para = num(el.getAttribute('data-sf-parallax'), 0); });
    Q('[data-sf-tween],[data-sf-parallax]').forEach(function (el) {
      var it = item(el); it.act = actOf(el);
      it.clock = el.getAttribute('data-sf-clock') || (it.act ? 'act' : 'self');
    });
    Q('[data-sf-cue]').forEach(function (el) {
      var it = item(el); it.cue = parseCue(el.getAttribute('data-sf-cue')); it.act = it.act || actOf(el);
      if (it.act) it.act.cues.push(it);
      var k = el.getAttribute('data-sf-kinetic');
      if (k) { it.kineticMode = k; it.units = []; if (it.act) it.act.kinetic.push(it); }
    });
    // kinetic outside a cue: plain fire-once on entry
    var looseKinetic = Q('[data-sf-kinetic]').filter(function (el) { return !el.hasAttribute('data-sf-cue'); });

    // depth roots and planes
    var depthRoots = Q('[data-sf-depth]').map(function (root) {
      var d = { el: root, shift: num(root.getAttribute('data-sf-depth'), 24), mx: 0, my: 0, tx: 0, ty: 0, planes: [] };
      Q('[data-sf-plane]', root).forEach(function (el) {
        var it = item(el); it.plane = num(el.getAttribute('data-sf-plane'), 0.5); it.depthRoot = d;
        if (!it.act) it.act = actOf(el);
        d.planes.push(it);
      });
      return d;
    });

    // reveals and counts
    Q('[data-sf-reveal]').forEach(function (el) {
      var a = actOf(el), at = nums(el.getAttribute('data-sf-reveal-at') || '0.1 0.6');
      var r = { el: el, dir: el.getAttribute('data-sf-reveal') || 'up', a: at[0], b: at.length > 1 ? at[1] : at[0] + 0.4, last: -1 };
      if (a) a.reveals.push(r); else looseReveals.push(r);
    });
    var looseReveals = looseReveals || [];
    var entryCounts = [];
    Q('[data-sf-count]').forEach(function (el) {
      var a = actOf(el), v = String(el.getAttribute('data-sf-count')).trim().split(/\s+/);
      var c = { el: el, from: parseFloat(v[0].replace(/,/g, '')), to: parseFloat((v[1] || v[0]).replace(/,/g, '')), tpl: v[1] || v[0],
                at: nums(el.getAttribute('data-sf-count-at') || '0.1 0.5'), last: null };
      el.classList.add('sf-nums');
      if (a && a.pinned) a.counts.push(c); else entryCounts.push(c);
    });

    // pointer devices
    var tilts = Q('[data-sf-tilt]').map(function (el) { return { el: el, max: num(el.getAttribute('data-sf-tilt'), 7), rx: 0, ry: 0, tx: 0, ty: 0 }; });
    var magnets = Q('[data-sf-magnet]').map(function (el) { var it = item(el); it.magnet = num(el.getAttribute('data-sf-magnet'), 0.3); return it; });
    var spots = Q('[data-sf-spotlight]');

    // --------------------------------------------------------- journey mode ---
    var journeys = Q('[data-sf-mode="journey"]').map(function (root) {
      var J = {
        el: root, world: root.querySelector('[data-sf-world]'), spacer: root.querySelector('[data-sf-spacer]'),
        seam: clamp(num(root.getAttribute('data-sf-seam'), 0.12), 0.02, 0.4), top: 0, legs: [], copies: [], cur: -1
      };
      Q('[data-sf-leg]', root).forEach(function (leg) {
        var c = leg.querySelector('canvas[data-sf-seq], video[data-sf-scrub]');
        J.legs.push({ el: leg, w: num(leg.getAttribute('data-sf-w'), 1.3), linger: clamp(num(leg.getAttribute('data-sf-linger'), 0), 0, 0.6),
                      label: leg.getAttribute('data-sf-waypoint') || '', clip: c ? addClip(c, null) : null, c0: 0 });
      });
      Q('[data-sf-window]', root).forEach(function (el) {
        var w = el.getAttribute('data-sf-window'), cue;
        if (w === 'hero') cue = { from: 0, to: 0.1, rin: 0, rout: 0.05 };
        else if (w === 'finale') cue = { from: 0.9, to: null, rin: 0.06, rout: 0 };
        else cue = parseCue(w);
        el.classList.add('sf-window');
        J.copies.push({ el: el, cue: cue });
      });
      var total = 0;
      J.legs.forEach(function (L) { L.c0 = total; total += L.w; });
      J.total = total;
      return J;
    });

    // -------------------------------------------------------------- layout ---
    var drifts = [];
    function layout() {
      M.vh = probe.offsetHeight || innerHeight;
      M.vw = html.clientWidth || innerWidth;
      acts.forEach(function (a) {
        if (a.pinned) a.el.style.height = Math.round(a.span * M.vh) + 'px';
        else a.el.style.height = '';
      });
      journeys.forEach(function (J) { if (J.spacer) J.spacer.style.height = Math.round((J.total + 1) * M.vh) + 'px'; });
      var sy = scrollY;
      acts.forEach(function (a) {
        var r = a.el.getBoundingClientRect();
        a.top = r.top + sy; a.h = r.height;
        if (a.rail) a.railX = Math.max(0, a.rail.scrollWidth - (a.stage ? a.stage.clientWidth : M.vw));
      });
      journeys.forEach(function (J) { J.top = J.el.getBoundingClientRect().top + sy; });
      M.maxY = Math.max(1, (doc.scrollingElement || html).scrollHeight - innerHeight);
      items.forEach(function (it) {
        var prev = it.el.style.transform; it.el.style.transform = 'none';
        var r = it.el.getBoundingClientRect();
        it.size = { w: r.width, h: r.height, top: r.top + sy };
        it.el.style.transform = prev;
        it.last = '';
      });
      drifts = acts.filter(function (a) { return a.drift; }).map(function (a) { return { y: Math.max(0, a.top - M.vh * 0.6), c: a.drift }; });
      clips.forEach(function (c) { c.size(); });
      kineticSplit();
      frame(true);
    }

    function kineticSplit() {
      acts.forEach(function (a) {
        a.kinetic.forEach(function (it) { it.units = splitText(it.el, it.kineticMode); it.last = ''; });
      });
      looseKinetic.forEach(function (el) {
        var units = splitText(el, el.getAttribute('data-sf-kinetic'));
        units.forEach(function (u, i) { u.style.transitionDelay = (i * 70) + 'ms'; });
        if (el.__sfShown) el.classList.add('sf-k-on');
      });
    }

    // ---------------------------------------------------- progress clocks ---
    function actProgress(a, y) {
      if (a.pinned) {
        var travel = Math.max(1, a.h - M.vh);
        a.p = c01((y - a.top) / travel);
        var s = Math.max(0, a.top - M.vh), e = Math.min(M.maxY, a.top + a.h);
        a.life = e > s ? c01((y - s) / (e - s)) : a.p;
      } else {
        a.p = c01((y + M.vh - a.top) / (a.h + M.vh));
        a.life = a.p;
      }
      a.dp = dwell(a.p, a.dwell);
    }
    function clockOf(it, y) {
      switch (it.clock) {
        case 'act': return it.act ? it.act.dp : 0;
        case 'life': return it.act ? it.act.life : 0;
        case 'page': return c01(y / M.maxY);
        default: return c01((y + M.vh - it.size.top) / (it.size.h + M.vh));
      }
    }

    // ------------------------------------------------------ compose writer ---
    function compose(it, y) {
      var tx = 0, ty = 0, sc = 1, rot = 0, op = 1, blur = 0, bri = 1, t;
      if (it.tw && it.tw.length || it.para) {
        var P = clockOf(it, y);
        if (it.tw) it.tw.forEach(function (tr) {
          var k = tr.ease(c01((P - tr.a) / ((tr.b - tr.a) || 1)));
          if (tr.prop === 'x') tx += lerp(resolveLen(tr.from, 'x', M, it.size), resolveLen(tr.to, 'x', M, it.size), k);
          else if (tr.prop === 'y') ty += lerp(resolveLen(tr.from, 'y', M, it.size), resolveLen(tr.to, 'y', M, it.size), k);
          else if (tr.prop === 'scale') sc *= lerp(tr.from, tr.to, k);
          else if (tr.prop === 'rotate') rot += lerp(tr.from, tr.to, k);
          else if (tr.prop === 'opacity') op *= lerp(tr.from, tr.to, k);
          else if (tr.prop === 'blur') blur += lerp(tr.from, tr.to, k);
          else if (tr.prop === 'brightness') bri *= lerp(tr.from, tr.to, k);
        });
        if (it.para) ty += -it.para * (P - 0.5);
      }
      if (it.cue && it.act) {
        var p = it.act.p, ci = cueIn(it.cue, p), co = cueOut(it.cue, p);
        if (it.units) {
          // kinetic: units carry the entrance, the element carries the exit
          if (!it.cue.greet) {
            var n = it.units.length, g = 0.35;
            it.units.forEach(function (u, i) {
              var k = EASE.out(c01(ci * (1 + (n - 1) * g) - i * g));
              var s = (k * 1000 | 0) / 1000;
              if (u.__k !== s) { u.__k = s; u.style.transform = 'translate3d(0,' + ((1 - k) * 105).toFixed(2) + '%,0)'; u.style.opacity = k; }
            });
          }
          op *= co;
        } else {
          op *= ci * co;
          if (!M.reduce && it.rise) ty += (1 - ci) * it.rise - (1 - co) * it.rise * 0.5;
        }
        it.el.style.pointerEvents = op < 0.5 ? 'none' : '';
        it.el.style.visibility = op < 0.002 ? 'hidden' : '';
      }
      if (it.depthRoot && !M.reduce) { var d = it.depthRoot; tx += -d.mx * d.shift * it.plane; ty += -d.my * d.shift * it.plane * 0.6; }
      if (it.magnet) { tx += it.mx; ty += it.my; }
      if (M.reduce) { tx = 0; ty = 0; sc = 1; rot = 0; blur = 0; }
      var tf = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0)' + (rot ? ' rotate(' + rot.toFixed(2) + 'deg)' : '') + (sc !== 1 ? ' scale(' + sc.toFixed(4) + ')' : '');
      var fl = (blur > 0.05 ? 'blur(' + blur.toFixed(2) + 'px)' : '') + (bri !== 1 ? ' brightness(' + bri.toFixed(3) + ')' : '');
      var key = tf + '|' + op.toFixed(3) + '|' + fl;
      if (key !== it.last) {
        it.last = key;
        it.el.style.transform = tf;
        if (it.cue || (it.tw && it.tw.some(function (t) { return t.prop === 'opacity'; }))) it.el.style.opacity = op.toFixed(3);
        if (fl || it.hadFilter) { it.el.style.filter = fl || 'none'; it.hadFilter = !!fl; }
      }
    }

    // ----------------------------------------------------------- per frame ---
    var lastY = -1, lastT = 0, vel = 0, dirty = true;
    function frame(force) {
      var y = scrollY;
      M.y = y;
      var now = performance.now();
      if (lastY >= 0 && now > lastT) {
        var inst = Math.abs(y - lastY) / Math.max(1, now - lastT) * 1000;
        vel = lerp(vel, c01(inst / 3200), 0.12);
      }
      lastY = y; lastT = now;
      html.style.setProperty('--sf-v', vel.toFixed(3));
      html.style.setProperty('--sf-page', c01(y / M.maxY).toFixed(4));

      // acts
      acts.forEach(function (a) {
        actProgress(a, y);
        a.el.style.setProperty('--sf-p', a.p.toFixed(4));
        a.el.style.setProperty('--sf-life', a.life.toFixed(4));
        var near = y + M.vh * 2.2 > a.top && y - M.vh * 1.2 < a.top + a.h;
        a.clips.forEach(function (c) {
          if (near || a.top < M.vh * 1.5) { if (!M.reduce) c.load(); }
          c.target = a.clipMap === 'travel' ? a.dp : dwell(a.life, a.dwell);
        });
        if (a.rail && !M.reduce) {
          var x = -a.railX * (1 + (a.railExtra || 0)) * a.dp;
          a.rail.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
        }
        a.reveals.forEach(function (r) { setReveal(r, a.p); });
        a.counts.forEach(function (c) {
          var k = EASE.out(c01((a.p - c.at[0]) / ((c.at[1] - c.at[0]) || 1)));
          var v = M.reduce ? c.to : lerp(c.from, c.to, k);
          var s = formatNum(v, c.tpl);
          if (s !== c.last) { c.last = s; c.el.textContent = s; }
        });
      });
      looseReveals.forEach(function (r) {
        var rect = r.el.getBoundingClientRect();
        setReveal(r, c01((M.vh - rect.top) / (M.vh + rect.height)));
      });

      // drift
      if (drifts.length) {
        var col = drifts[0].c, i;
        for (i = 0; i < drifts.length; i++) {
          if (y < drifts[i].y) break;
          var nxt = drifts[i + 1];
          if (!nxt) { col = drifts[i].c; break; }
          var k = c01((y - drifts[i].y) / Math.max(1, nxt.y - drifts[i].y));
          col = k <= 0 ? drifts[i].c : null;
          if (k > 0) { html.style.setProperty('--sf-ground', mix(drifts[i].c, nxt.c, EASE.smooth(c01((k - 0.55) / 0.45)))); col = 'set'; break; }
        }
        if (col && col !== 'set') html.style.setProperty('--sf-ground', 'rgb(' + col.join(',') + ')');
      }

      // journeys
      journeys.forEach(function (J) { journeyFrame(J, y); });

      // composed items
      items.forEach(function (it) { compose(it, y); });
    }

    function setReveal(r, p) {
      var k = EASE['in-out'](c01((p - r.a) / ((r.b - r.a) || 1)));
      if (M.reduce) k = 1;
      var s = Math.round(k * 1000) / 1000;
      if (s === r.last) return; r.last = s;
      var cut = ((1 - k) * 100).toFixed(2) + '%', cp;
      switch (r.dir) {
        case 'down': cp = 'inset(0 0 ' + cut + ' 0)'; break;
        case 'left': cp = 'inset(0 0 0 ' + cut + ')'; break;
        case 'right': cp = 'inset(0 ' + cut + ' 0 0)'; break;
        case 'iris': cp = 'circle(' + (k * 75).toFixed(2) + '% at 50% 50%)'; break;
        default: cp = 'inset(' + cut + ' 0 0 0)';
      }
      r.el.style.clipPath = cp; r.el.style.webkitClipPath = cp;
    }

    function journeyFrame(J, y) {
      var t = (y - J.top) / M.vh; // viewport-heights into the track
      var track = c01(t / Math.max(0.001, J.total));
      J.el.style.setProperty('--sf-track', track.toFixed(4));
      html.style.setProperty('--sf-track', track.toFixed(4));
      var half = J.seam / 2, cur = 0;
      J.legs.forEach(function (L, i) {
        var local = c01((t - L.c0) / L.w);
        if (t >= L.c0) cur = i;
        if (L.clip) { L.clip.target = dwell(local, L.linger); if (!M.reduce && t > L.c0 - 2.5 && t < L.c0 + L.w + 1) L.clip.load(); }
        // one-sided crossfade: incoming fades up over [c0-half, c0+half]; outgoing holds until covered
        var op;
        if (i === 0) op = 1;
        else op = c01((t - (L.c0 - half)) / J.seam);
        var nextL = J.legs[i + 1];
        if (nextL && t > nextL.c0 + half) op = 0;
        L.el.style.opacity = op.toFixed(3);
        L.el.style.visibility = op <= 0 ? 'hidden' : '';
        L.el.style.zIndex = i === cur ? 120 : 100 + Math.round(op * 10);
      });
      if (cur !== J.cur) {
        J.cur = cur;
        J.el.setAttribute('data-sf-at', J.legs[cur] ? J.legs[cur].label : '');
        J.el.dispatchEvent(new CustomEvent('sf:waypoint', { bubbles: true, detail: { index: cur, label: J.legs[cur] && J.legs[cur].label } }));
      }
      J.copies.forEach(function (C) {
        var o = cueIn(C.cue, track) * cueOut(C.cue, track);
        C.el.style.opacity = o.toFixed(3);
        C.el.style.visibility = o < 0.002 ? 'hidden' : '';
        C.el.style.pointerEvents = o < 0.5 ? 'none' : '';
        if (!M.reduce) C.el.style.transform = 'translate3d(0,' + ((1 - o) * 2).toFixed(2) + 'vh,0)';
      });
    }

    // ------------------------------------------------------------ pointer ---
    var px = 0.5, py = 0.5, havePointer = false;
    function pointerLoop() {
      depthRoots.forEach(function (d) {
        var r = d.el.getBoundingClientRect();
        var inView = r.bottom > 0 && r.top < M.vh;
        var gx = havePointer && inView ? (px - 0.5) * 2 : 0, gy = havePointer && inView ? (py - 0.5) * 2 : 0;
        d.mx = lerp(d.mx, gx, 0.07); d.my = lerp(d.my, gy, 0.07);
      });
      tilts.forEach(function (t) {
        t.rx = lerp(t.rx, t.tx, 0.12); t.ry = lerp(t.ry, t.ty, 0.12);
        t.el.style.transform = 'perspective(900px) rotateX(' + t.rx.toFixed(2) + 'deg) rotateY(' + t.ry.toFixed(2) + 'deg)';
      });
      magnets.forEach(function (it) { it.mx = lerp(it.mx, it.gx || 0, 0.16); it.my = lerp(it.my, it.gy || 0, 0.16); });
    }
    function onPointer(e) {
      havePointer = true;
      px = e.clientX / M.vw; py = e.clientY / M.vh;
      tilts.forEach(function (t) {
        var r = t.el.getBoundingClientRect();
        var inside = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
        t.ty = inside ? ((e.clientX - r.left) / r.width - 0.5) * 2 * t.max : 0;
        t.tx = inside ? -((e.clientY - r.top) / r.height - 0.5) * 2 * t.max : 0;
      });
      magnets.forEach(function (it) {
        var r = it.el.getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy;
        var reach = Math.max(r.width, r.height) * 1.1;
        var inRange = Math.hypot(dx, dy) < reach;
        it.gx = inRange ? dx * it.magnet : 0; it.gy = inRange ? dy * it.magnet : 0;
      });
      spots.forEach(function (el) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--sf-mx', c01((e.clientX - r.left) / r.width).toFixed(3));
        el.style.setProperty('--sf-my', c01((e.clientY - r.top) / r.height).toFixed(3));
      });
    }
    function onLeave() { havePointer = false; tilts.forEach(function (t) { t.tx = t.ty = 0; }); magnets.forEach(function (it) { it.gx = it.gy = 0; }); }

    // ------------------------------------------------------ fire-once flow ---
    var io = null;
    var inEls = Q('[data-sf-in]');
    function showIn(el) {
      if (el.__sfShown) return; el.__sfShown = true;
      var stag = num(el.getAttribute('data-sf-stagger'), 0);
      if (stag) Array.prototype.forEach.call(el.children, function (k, i) { k.style.transitionDelay = (i * stag) + 'ms'; });
      el.classList.add('sf-in-on');
      if (el.hasAttribute('data-sf-kinetic')) el.classList.add('sf-k-on');
    }
    function runCount(c) {
      if (c.done) return; c.done = true;
      var ms = num(c.el.getAttribute('data-sf-count-ms'), 1400), t0 = performance.now();
      if (M.reduce) { c.el.textContent = formatNum(c.to, c.tpl); return; }
      (function step(now) {
        var k = EASE.out(c01((now - t0) / ms));
        c.el.textContent = formatNum(lerp(c.from, c.to, k), c.tpl);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }
    if ('IntersectionObserver' in global) {
      io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var el = e.target;
          if (el.__sfCount) { if (e.intersectionRatio >= 0.5) { runCount(el.__sfCount); io.unobserve(el); } return; }
          showIn(el); io.unobserve(el);
        });
      }, { rootMargin: '0px 0px -12% 0px', threshold: [0, 0.5] });
      inEls.concat(looseKinetic).forEach(function (el) { io.observe(el); });
      entryCounts.forEach(function (c) { c.el.__sfCount = c; c.el.textContent = formatNum(c.from, c.tpl); io.observe(c.el); });
    } else {
      inEls.concat(looseKinetic).forEach(showIn); entryCounts.forEach(runCount);
    }

    // ---------------------------------------------------------- focus help ---
    on(doc, 'focusin', function (e) {
      var el = e.target, a = el.closest && el.closest('[data-sf-act]');
      if (!a) return;
      var cueEl = el.closest('[data-sf-cue]');
      if (cueEl && parseFloat(getComputedStyle(cueEl).opacity) < 0.85) el.scrollIntoView({ block: 'center', behavior: 'instant' });
    });

    // ----------------------------------------------------------- iOS prime ---
    function primeAll() { clips.forEach(function (c) { if (c.kind === 'video' && !c.primed) c.prime(); }); }
    ['touchstart', 'touchend', 'pointerdown', 'click'].forEach(function (t) { on(global, t, primeAll, { passive: true }); });

    // --------------------------------------------------------------- loop ---
    var raf = 0, alive = true, needLayout = false;
    function loop() {
      if (!alive) return;
      if (needLayout) { needLayout = false; layout(); }
      if (dirty || scrollY !== M.y) { dirty = false; frame(); }
      var busy = false;
      clips.forEach(function (c) { if (c.tick()) busy = true; });
      if (fineMQ.matches && !M.reduce && (depthRoots.length || tilts.length || magnets.length)) {
        pointerLoop();
        items.forEach(function (it) { if (it.plane != null || it.magnet) compose(it, M.y); });
      }
      raf = requestAnimationFrame(loop);
    }

    // greet-kinetic intro: a greeting headline assembles once on load
    function introKinetic() {
      acts.forEach(function (a) {
        a.kinetic.forEach(function (it) {
          if (!it.cue.greet || M.reduce) return;
          it.el.classList.add('sf-k-intro');
          it.units.forEach(function (u, i) { u.style.transitionDelay = (120 + i * 90) + 'ms'; });
          requestAnimationFrame(function () { requestAnimationFrame(function () { it.el.classList.add('sf-k-on'); }); });
        });
      });
    }

    on(global, 'scroll', function () { dirty = true; if (clips.length) primeAll(); }, { passive: true });
    var rt = 0;
    on(global, 'resize', function () { clearTimeout(rt); rt = setTimeout(function () { needLayout = true; }, 120); });
    if (fineMQ.matches && !M.reduce) { on(doc, 'pointermove', onPointer, { passive: true }); on(doc, 'pointerleave', onLeave); }
    on(reduceMQ, 'change', function () { /* honour on next load; flipping live mid-scroll is worse than waiting */ });

    layout();
    introKinetic();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { needLayout = true; });
    on(global, 'load', function () { needLayout = true; });
    raf = requestAnimationFrame(loop);

    var api = {
      refresh: function () { needLayout = true; },
      destroy: function () {
        alive = false; cancelAnimationFrame(raf); if (io) io.disconnect();
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
        probe.remove();
      },
      // For the verification harness. Cheap to call; never used by the page.
      state: function () {
        return {
          y: M.y, vh: M.vh, maxY: M.maxY, reduce: M.reduce,
          acts: acts.map(function (a, i) {
            return {
              i: i, kind: a.kind, pinned: a.pinned, top: a.top, h: a.h, p: +a.p.toFixed(4), life: +a.life.toFixed(4),
              id: a.el.id || null, label: a.el.getAttribute('aria-label') || a.el.getAttribute('data-sf-label') || null,
              clips: a.clips.map(function (c) { return { kind: c.kind, target: +c.target.toFixed(4), frame: c.frame(), painted: c.painted, loading: c.loading }; }),
              rail: a.rail ? { travel: a.railX } : null,
              cues: a.cues.map(function (it) { return { text: (it.el.__sfText || it.el.textContent || '').trim().slice(0, 60), opacity: +parseFloat(it.el.style.opacity || 1).toFixed(3) }; }),
              verify: a.el.getAttribute('data-sf-verify-state')
            };
          }),
          journeys: journeys.map(function (J) {
            return { top: J.top, total: J.total, at: J.cur, legs: J.legs.map(function (L) { return { label: L.label, opacity: +L.el.style.opacity || 0, frame: L.clip ? L.clip.frame() : null }; }) };
          })
        };
      },
      settled: function () {
        var y = M.y;
        return clips.every(function (c) {
          var host = c.owner ? c.owner.el : c.el;
          var r = host.getBoundingClientRect();
          var visible = r.bottom > 0 && r.top < M.vh;
          return !visible || c.settled();
        });
      }
    };
    global.__scrollforge = api;
    return api;
  }

  var ScrollForge = { mount: mount, version: '1.0.0', _dwell: dwell, _parseTween: parseTween, _parseCue: parseCue };
  global.ScrollForge = ScrollForge;
  if (!html.hasAttribute('data-sf-manual')) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { mount(doc); });
    else mount(doc);
  }
})(window);
