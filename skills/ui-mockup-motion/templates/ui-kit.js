// ui-kit.js — shared stage, window chrome, timing, typing, cursor and camera helpers.
// Everything is a pure function of t so frames can be rendered in any order.
(function () {
  const S = mg.spec();
  const W = S.width || 1920, H = S.height || 1080;
  const { clamp, lerp, prog, ease, rand } = mg;

  const hexToRgb = hex => {
    let h = String(hex || '').replace('#', '').trim();
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    if (isNaN(n) || h.length !== 6) return [109, 94, 252];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgba = (hex, a) => { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; };
  const mix = (hexA, hexB, p) => {
    const a = hexToRgb(hexA), b = hexToRgb(hexB);
    return '#' + a.map((v, i) => Math.round(lerp(v, b[i], p)).toString(16).padStart(2, '0')).join('');
  };
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const theme = S.theme === 'light' || S.theme === 'dark' ? S.theme : null;
  const accent = S.accent || '#6d5efc';

  function stageBackground(th) {
    if (S.alpha) return 'transparent';
    const bg = S.background;
    if (bg === 'none' || bg === 'transparent') return 'transparent';
    if (typeof bg === 'string' && bg !== 'gradient') return bg; // any CSS colour / gradient
    const cols = bg && bg.colors;
    if (cols && cols.length) {
      const angle = bg.angle == null ? 135 : bg.angle;
      return `radial-gradient(60% 70% at 18% 12%, ${rgba(cols[0], .55)}, transparent 70%),` +
        `radial-gradient(55% 60% at 88% 92%, ${rgba(cols[cols.length - 1], .55)}, transparent 70%),` +
        `linear-gradient(${angle}deg, ${cols.join(', ')})`;
    }
    if (th === 'dark') {
      return `radial-gradient(50% 60% at 20% 10%, ${rgba(accent, .30)}, transparent 70%),` +
        `radial-gradient(45% 55% at 85% 95%, ${rgba(mix(accent, '#22d3ee', .55), .22)}, transparent 70%),` +
        `linear-gradient(160deg, #0d0f16, #07080c)`;
    }
    return `radial-gradient(55% 65% at 15% 10%, ${rgba(accent, .28)}, transparent 70%),` +
      `radial-gradient(50% 60% at 90% 95%, ${rgba(mix(accent, '#f472b6', .6), .22)}, transparent 70%),` +
      `linear-gradient(150deg, #f3f4fb, #e9ebf5)`;
  }

  // ---- setup -------------------------------------------------------------------------------
  function init(opts = {}) {
    const th = theme || opts.theme || 'light';
    document.documentElement.dataset.theme = th;
    const root = document.documentElement.style;
    root.setProperty('--accent', accent);
    root.setProperty('--accent-soft', rgba(accent, th === 'dark' ? .2 : .12));
    root.setProperty('--accent-mid', rgba(accent, .35));
    root.setProperty('--accent-ink', mix(accent, th === 'dark' ? '#ffffff' : '#000000', th === 'dark' ? .35 : .2));
    if (S.font) root.setProperty('--font', `${S.font}, Inter, -apple-system, "Helvetica Neue", Arial, sans-serif`);
    root.setProperty('--stage', stageBackground(th));
    const stage = document.createElement('div'); stage.id = 'stage';
    const cam = document.createElement('div'); cam.id = 'cam';
    stage.appendChild(cam); document.body.appendChild(stage);
    return { theme: th, stage, cam, W, H, accent };
  }

  // A desktop window with optional chrome. Returns { win, body, titlebar }.
  function makeWindow(cam, { width, height, title, chrome = true, titlebarHTML } = {}) {
    const frame = S.frame !== false;
    const scale = S.scale || 1;
    const w = (S.window && S.window.width) || width, h = (S.window && S.window.height) || height;
    const win = document.createElement('div');
    win.className = 'win' + (frame ? '' : ' noframe');
    Object.assign(win.style, { width: w + 'px', height: h + 'px', left: (W - w) / 2 + 'px', top: (H - h) / 2 + 'px' });
    win.dataset.target = 'window';
    let titlebar = null;
    if (frame && chrome) {
      titlebar = document.createElement('div'); titlebar.className = 'titlebar';
      titlebar.innerHTML = titlebarHTML || `<div class="lights"><i></i><i></i><i></i></div><div class="ttl">${esc(title || '')}</div>`;
      win.appendChild(titlebar);
    }
    const body = document.createElement('div');
    body.style.cssText = 'position:relative;flex:1;min-height:0;overflow:hidden;';
    win.appendChild(body);
    cam.appendChild(win);
    win._baseScale = scale;
    return { win, body, titlebar, w, h };
  }

  // Window enter / exit animation (anticipation + slight overshoot), unless spec.hold / spec.intro false.
  function windowMotion(el, t, duration, base = 1) {
    let o = 1, y = 0, s = 1, blur = 0;
    if (S.intro !== false) {
      const p = prog(t, 0, 0.9, 'outBack'), q = prog(t, 0, 0.6, 'outCubic');
      o = q; y = lerp(70, 0, prog(t, 0, 0.9, 'outCubic')); s = lerp(0.9, 1, p);
      blur = lerp(8, 0, q);
    }
    if (!S.hold) {
      const st = duration - 0.6, p = prog(t, st, 0.6, 'inCubic');
      o *= 1 - p; y += lerp(0, -40, p); s *= lerp(1, 0.96, p); blur += 6 * p;
    }
    el.style.opacity = o;
    el.style.transform = `translateY(${y}px) scale(${s * base})`;
    el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
  }

  // ---- timing ------------------------------------------------------------------------------
  // Assigns ev._start / ev._end. ev.at (seconds) pins an event; otherwise it follows the previous one.
  function schedule(events, durFn, { start = 1.0, gap = 0.5 } = {}) {
    let cursor = S.start != null ? S.start : start;
    const g = S.gap != null ? S.gap : gap;
    const byId = {};
    events.forEach((ev, i) => {
      const st = typeof ev.at === 'number' ? ev.at : cursor + (i === 0 ? 0 : (ev.gap != null ? ev.gap : g));
      ev._start = st; ev._dur = Math.max(0, durFn(ev, st));
      ev._end = st + ev._dur; cursor = ev._end; ev._i = i;
      if (ev.id) byId[ev.id] = ev;
    });
    const last = events.length ? events[events.length - 1]._end : start;
    const duration = S.duration || (last + (S.tail != null ? S.tail : 1.6) + (S.hold ? 0 : 0.6));
    return { events, byId, duration };
  }

  // ---- typing ------------------------------------------------------------------------------
  // Natural typing rhythm: per-character delay with deterministic jitter, longer after spaces/punctuation.
  function typeTimes(text, cps = 18, seed = 1) {
    const out = []; let acc = 0; const base = 1 / cps;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      let d = base * (0.55 + 0.9 * rand(seed * 131 + i * 7));
      if (c === ' ') d *= 1.25; if (/[.,!?:]/.test(c)) d *= 1.8;
      acc += d; out.push(acc);
    }
    return out;
  }
  function typed(t, start, text, cps, seed) {
    const times = typeTimes(text, cps, seed);
    let n = 0; while (n < times.length && start + times[n] <= t) n++;
    return { str: text.slice(0, n), n, done: n >= text.length, end: start + (times[times.length - 1] || 0) };
  }
  const typeDur = (text, cps, seed) => { const tt = typeTimes(text, cps, seed); return tt[tt.length - 1] || 0; };
  const blink = (t, active) => active || (Math.floor(t * 1.9) % 2 === 0);

  // ---- camera ------------------------------------------------------------------------------
  // spec.camera: [{at, dur, zoom, target | point:[x,y] (0..1 of stage) | reset}] or {push, moves:[...]}
  function cameraSetup(byId) {
    const c = S.camera;
    const moves = Array.isArray(c) ? c : (c && c.moves) || [];
    const push = (c && !Array.isArray(c) && c.push) || 0;
    moves.forEach(m => {
      let at = m.at;
      if (typeof at === 'string') { const ev = byId[at.replace(/^@/, '')]; at = ev ? ev._start : 0; }
      m._at = (at || 0) + (m.offset || 0);
    });
    moves.sort((a, b) => a._at - b._at);
    return { moves, push };
  }
  function applyCamera(t, duration, cam, camCfg, resolve) {
    cam.style.transform = 'none';
    let st = { s: 1, x: W / 2, y: H / 2 };
    for (const m of camCfg.moves) {
      if (t < m._at) break;
      let target = { s: m.zoom || (m.reset ? 1 : st.s), x: W / 2, y: H / 2 };
      if (m.reset) { target.s = 1; }
      else if (m.point) { target.x = m.point[0] * W; target.y = m.point[1] * H; }
      else if (m.target) { const p = resolve(m.target); if (p) { target.x = p[0]; target.y = p[1]; } }
      else { target.x = st.x; target.y = st.y; }
      const p = prog(t, m._at, m.dur || 1.2, m.ease || 'inOutCubic');
      st = { s: lerp(st.s, target.s, p), x: lerp(st.x, target.x, p), y: lerp(st.y, target.y, p) };
    }
    if (camCfg.push) st.s *= 1 + camCfg.push * ease.inOutQuad(clamp(t / duration));
    // keep the zoomed view mostly on-stage
    const s = st.s;
    let tx = W / 2 - st.x * s, ty = H / 2 - st.y * s;
    if (s >= 1) { tx = clamp(tx, W - W * s, 0); ty = clamp(ty, H - H * s, 0); }
    else { tx = (W - W * s) / 2 + (tx - (W / 2 - W / 2 * s)); ty = (H - H * s) / 2 + (ty - (H / 2 - H / 2 * s)); }
    cam.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${s.toFixed(4)})`;
  }
  // centre of an element in stage pixels (call while cam transform is 'none')
  function centerOf(el) {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }
  function findTarget(root, name) {
    if (!name) return null;
    if (/^[#.\[]/.test(name)) return root.querySelector(name);
    return root.querySelector(`[data-target="${CSS.escape(name)}"]`);
  }

  // ---- cursor ------------------------------------------------------------------------------
  const CURSOR_ARROW = `<svg width="30" height="34" viewBox="0 0 30 34"><path d="M3 2 L3 26 L9.5 20.5 L13.8 30.5 L18 28.6 L13.8 18.9 L22.5 18.6 Z" fill="#111" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`;
  const CURSOR_HAND = `<svg width="30" height="34" viewBox="0 0 30 34"><path d="M10.5 3.2c1.5 0 2.5 1 2.5 2.5v8.2l.4-.1v-1.6c0-1.4 1-2.3 2.3-2.3s2.3.9 2.3 2.3v1.4l.3-.1c0-1.4 1-2.3 2.3-2.3 1.3 0 2.3 1 2.3 2.3v1.4c.2 0 .3-.1.5-.1 1.3 0 2.3 1 2.3 2.3v6.8c0 4.4-3.3 8.6-8.6 8.6h-2.3c-2.9 0-5-1.4-6.6-3.7l-4.6-6.9c-.7-1.1-.4-2.5.6-3.2 1-.7 2.3-.5 3.1.4l2.2 2.5V5.7c0-1.5 1-2.5 2.4-2.5z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  // eased point along a gentle arc from a to b
  function arcPoint(a, b, p, bend = 0.12) {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const cx = mx - dy * bend, cy = my + dx * bend;
    const u = 1 - p;
    return [u * u * a[0] + 2 * u * p * cx + p * p * b[0], u * u * a[1] + 2 * u * p * cy + p * p * b[1]];
  }

  // ---- smooth scroll -----------------------------------------------------------------------
  // Renders at a few earlier times and averages the raw scroll so content growth glides instead of snapping.
  function smoothScroll(t, renderAt, measure, window = 0.24, samples = 5) {
    let acc = 0;
    for (let k = samples - 1; k >= 0; k--) {
      const ts = Math.max(0, t - (window * k) / (samples - 1));
      renderAt(ts); acc += measure();
    }
    return acc / samples; // the final renderAt(t) is left in the DOM
  }

  window.UI = { S, W, H, init, makeWindow, windowMotion, schedule, typed, typeDur, blink, cameraSetup, applyCamera,
    centerOf, findTarget, CURSOR_ARROW, CURSOR_HAND, arcPoint, smoothScroll, rgba, mix, esc, hexToRgb };
})();
