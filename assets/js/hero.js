/*
 * AMSLab home page animation.
 * Three short scenes drawn on a canvas, one for each research theme:
 *   1. The lab's original picture, with a slow zoom
 *   2. A bistable thin shell snapping between its two curved shapes, with its energy landscape
 *   3. A rover whose coiled composite boom deploys a camera mast (from the lab photo)
 *   4. A solar sail whose four booms stretch out a membrane (from the lab photo)
 *   5. A reconfigurable "rotating squares" lattice that expands and contracts
 * Plays only while on screen. Visitors who turn off animations see a still frame.
 */
(function () {
  var canvas = document.getElementById('hero-canvas');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');

  var COLORS = {
    ink: '#111827',
    muted: '#6b7280',
    grid: '#e5e7eb',
    accent: '#8b0000',
    accentSoft: 'rgba(139,0,0,0.12)',
    blue: '#0077cc',
    blueSoft: 'rgba(0,119,204,0.12)',
    bg: '#f3f4f6'
  };

  var SCENES = [
    { title: 'Adaptive structures at AMSLab', text: 'Shell-based mechanisms, deployable booms and the rigs we test them on.', draw: drawPhoto, still: 0 },
    { title: 'Bistable thin shell', text: 'A thin composite shell snaps between two stable curved shapes through an unstable saddle. Colours show out-of-plane displacement.', draw: drawShell, still: 0.27 },
    { title: 'Deployable rover mast', text: 'A coiled composite boom extends a camera mast from a planetary rover.', draw: drawRover, still: 0.58 },
    { title: 'Solar sail deployment', text: 'Four booms unfold to stretch a thin membrane sail around a small satellite.', draw: drawSail, still: 0.6 },
    { title: 'Reconfigurable structures', text: 'Mechanisms that change shape and properties on demand.', draw: drawLattice, still: 0.5 }
  ];
  var SCENE_MS = 8000, FADE_MS = 700;

  var titleEl = document.getElementById('hero-title');
  var textEl = document.getElementById('hero-text');
  var dots = Array.prototype.slice.call(document.querySelectorAll('.hero-dots button'));

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, dpr = 1;
  var current = 0, sceneStart = 0, running = false, visible = true, rafId = null, pausedAt = 0;

  function resize() {
    var rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!running) render(performance.now());
  }

  function setScene(i, now) {
    current = (i + SCENES.length) % SCENES.length;
    sceneStart = now;
    if (titleEl) titleEl.textContent = SCENES[current].title;
    if (textEl) textEl.textContent = SCENES[current].text;
    dots.forEach(function (d, k) { d.setAttribute('aria-current', k === current ? 'true' : 'false'); });
  }

  function render(now) {
    var t = now - sceneStart;
    if (!reduce && t > SCENE_MS) { setScene(current + 1, now); t = 0; }
    ctx.clearRect(0, 0, W, H);
    // Still frame for reduced motion: pick a moment that shows each idea clearly.
    var local = reduce ? SCENES[current].still * SCENE_MS : t;
    ctx.globalAlpha = reduce ? 1 : Math.min(1, t / FADE_MS, (SCENE_MS - t) / FADE_MS);
    SCENES[current].draw(local / SCENE_MS);
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (!running) return;
    render(now);
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (running || reduce || !visible || document.hidden) return;
    running = true;
    var now = performance.now();
    if (pausedAt) sceneStart += now - pausedAt;
    pausedAt = 0;
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    if (!running) return;
    running = false;
    pausedAt = performance.now();
    cancelAnimationFrame(rafId);
  }

  // ---------- helpers ----------
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function seg(p, a, b) { return Math.max(0, Math.min(1, (p - a) / (b - a))); }

  function label(txt, x, y, color, align) {
    ctx.fillStyle = color || COLORS.muted;
    ctx.font = '500 ' + Math.max(11, W * 0.026) + 'px Inter, sans-serif';
    ctx.textAlign = align || 'center';
    ctx.fillText(txt, x, y);
  }

  function arrow(x1, y1, x2, y2, color) {
    var a = Math.atan2(y2 - y1, x2 - x1), h = W * 0.022;
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = Math.max(2, W * 0.006);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45));
    ctx.lineTo(x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45));
    ctx.closePath(); ctx.fill();
  }

  function clamp(x, y, flip) {
    // little hatched support
    var s = W * 0.04;
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); ctx.stroke();
    ctx.lineWidth = 1;
    for (var k = -s; k < s; k += s / 3) {
      ctx.beginPath(); ctx.moveTo(x, y + k); ctx.lineTo(x + (flip ? 1 : -1) * s * 0.4, y + k + s * 0.3); ctx.stroke();
    }
  }

  // ---------- snap-through timing shared by the shell scene ----------
  // State variable x runs from +1 (arched up) to -1 (arched down).
  function snapState(p) {
    // 0-.12 hold up, .12-.3 push down slowly, .3-.36 snap, .36-.5 hold,
    // .5-.62 hold down, .62-.8 push up, .8-.86 snap back, rest hold.
    if (p < 0.12) return { x: 1, push: 0 };
    if (p < 0.30) { var a = ease(seg(p, 0.12, 0.30)); return { x: 1 - 0.55 * a, push: a }; }
    if (p < 0.36) { var b = ease(seg(p, 0.30, 0.36)); return { x: 0.45 - 1.45 * b, push: 1 - b, snapping: true }; }
    if (p < 0.62) return { x: -1, push: 0 };
    if (p < 0.80) { var c = ease(seg(p, 0.62, 0.80)); return { x: -1 + 0.55 * c, push: -c }; }
    if (p < 0.86) { var d = ease(seg(p, 0.80, 0.86)); return { x: -0.45 + 1.45 * d, push: -(1 - d), snapping: true }; }
    return { x: 1, push: 0 };
  }

  // ---------- scene: original lab picture with a slow zoom ----------
  var photo = new Image();
  photo.addEventListener('load', function () { if (!running) render(performance.now()); });
  photo.src = canvas.getAttribute('data-photo') || 'assets/images/web/lab-photo.webp';

  function drawPhoto(p) {
    if (!photo.complete || !photo.naturalWidth) return;
    var iw = photo.naturalWidth, ih = photo.naturalHeight;
    var base = Math.min(W / iw, H / ih) * 0.96;
    var z = 1 + 0.07 * ease(p);                 // gentle zoom in
    var sc = base * z;
    var dw = iw * sc, dh = ih * sc;
    var px = (W - dw) / 2 + W * 0.02 * Math.sin(p * Math.PI);  // slight drift
    var py = (H - dh) / 2 - H * 0.015 * ease(p);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.drawImage(photo, px, py, dw, dh);
    ctx.restore();
  }

  // Approximation of the 'turbo' colour map (Google, Apache 2.0), t in [0,1] -> RGB 0-255
  function turbo(t) {
    t = Math.max(0, Math.min(1, t));
    var r = 0.13572138 + t * (4.61539260 + t * (-42.66032258 + t * (132.13108234 + t * (-152.94239396 + t * 59.28637943))));
    var g = 0.09140261 + t * (2.19418839 + t * (4.84296658 + t * (-14.18503333 + t * (4.27729857 + t * 2.82956604))));
    var b = 0.10667330 + t * (12.64194608 + t * (-60.58204836 + t * (110.36276771 + t * (-89.90310912 + t * 27.34824973))));
    return [255 * Math.max(0, Math.min(1, r)), 255 * Math.max(0, Math.min(1, g)), 255 * Math.max(0, Math.min(1, b))];
  }

  // ---------- scene: bistable thin shell + energy landscape ----------
  function drawShell(p) {
    var s = snapState(p);
    // Cross-ply style bistable shell: state 1 is curved along one direction,
    // state 2 along the other with opposite sign; the path between passes
    // through an unstable saddle shape.
    var x = s.x, k0 = 0.75;
    var kx = k0 * (1 + x) / 2, ky = -k0 * (1 - x) / 2;
    var S = W * 0.21, cx = W * 0.45, cy = H * 0.33, ZMAX = 0.25 * k0;
    var c30 = Math.cos(Math.PI / 6), s30 = 0.5;
    function P(u, v) {
      var z = 0.5 * (kx * u * u + ky * v * v) - 0.25 * (kx + ky);
      return [cx + (u - v) * c30 * S, cy + (u + v) * s30 * S * 0.75 - z * S];
    }
    var n = 14, quads = [];
    for (var i = 0; i < n; i++) {
      for (var j = 0; j < n; j++) {
        var u0 = -1 + 2 * i / n, u1 = -1 + 2 * (i + 1) / n, v0 = -1 + 2 * j / n, v1 = -1 + 2 * (j + 1) / n;
        var um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
        // surface normal for shading
        var nx = -kx * um, ny = -ky * vm, nz = 1, nl = Math.hypot(nx, ny, nz);
        var light = (0.5 * nx + 0.3 * ny + 0.8 * nz) / nl / Math.hypot(0.5, 0.3, 0.8);
        var zq = 0.5 * (kx * um * um + ky * vm * vm) - 0.25 * (kx + ky);
        quads.push({ d: um + vm, pts: [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], l: light, z: zq });
      }
    }
    quads.sort(function (a, b) { return a.d - b.d; });
    quads.forEach(function (q) {
      var l = Math.max(0, Math.min(1, q.l));
      var c = turbo(0.5 + q.z / (2 * ZMAX)), sh = 0.72 + 0.28 * l;
      ctx.fillStyle = 'rgb(' + Math.round(c[0] * sh) + ',' + Math.round(c[1] * sh) + ',' + Math.round(c[2] * sh) + ')';
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(q.pts[0][0], q.pts[0][1]);
      for (var m = 1; m < 4; m++) ctx.lineTo(q.pts[m][0], q.pts[m][1]);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    });

    // colour bar
    var bx = W * 0.9, by0 = H * 0.12, bh = H * 0.36, bwid = W * 0.028;
    for (var yb = 0; yb < bh; yb++) {
      var cc = turbo(1 - yb / bh);
      ctx.fillStyle = 'rgb(' + Math.round(cc[0]) + ',' + Math.round(cc[1]) + ',' + Math.round(cc[2]) + ')';
      ctx.fillRect(bx, by0 + yb, bwid, 1.5);
    }
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1; ctx.strokeRect(bx, by0, bwid, bh);
    label('+w', bx + bwid / 2, by0 - H * 0.015, COLORS.ink);
    label('\u2212w', bx + bwid / 2, by0 + bh + H * 0.035, COLORS.ink);
    ctx.save(); ctx.translate(bx - W * 0.018, by0 + bh / 2); ctx.rotate(-Math.PI / 2);
    label('Out-of-plane displacement', 0, 0, COLORS.muted); ctx.restore();

    // push arrow at the centre of the shell
    if (Math.abs(s.push) > 0.02) {
      var c = P(0, 0), dir = s.push > 0 ? 1 : -1, L = H * 0.08 * Math.abs(s.push) + H * 0.03;
      arrow(c[0], c[1] - dir * (L + H * 0.02), c[0], c[1] - dir * H * 0.012, COLORS.blue);
    }
    var shape = Math.abs(x) > 0.9 ? (x > 0 ? 'Stable state 1' : 'Stable state 2') : 'Saddle (unstable)';
    label(shape, W * 0.45, H * 0.055, COLORS.ink);

    // energy landscape E(x) = (x^2 - 1)^2
    var ex0 = W * 0.14, ex1 = W * 0.86, ey = H * 0.88, eh = H * 0.24;
    function ex(x) { return ex0 + (ex1 - ex0) * (x + 1.35) / 2.7; }
    function ey_(x) { var e = (x * x - 1) * (x * x - 1); return ey - eh * Math.min(e, 1.25) / 1.25; }
    ctx.fillStyle = COLORS.accentSoft;
    ctx.beginPath(); ctx.moveTo(ex(-1.35), ey);
    for (var j = 0; j <= 90; j++) { var xx = -1.35 + 2.7 * j / 90; ctx.lineTo(ex(xx), ey_(xx)); }
    ctx.lineTo(ex(1.35), ey); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2;
    ctx.beginPath();
    for (var k = 0; k <= 90; k++) { var x2 = -1.35 + 2.7 * k / 90; if (k === 0) ctx.moveTo(ex(x2), ey_(x2)); else ctx.lineTo(ex(x2), ey_(x2)); }
    ctx.stroke();
    // axis
    ctx.strokeStyle = COLORS.grid; ctx.beginPath(); ctx.moveTo(ex0, ey + 1); ctx.lineTo(ex1, ey + 1); ctx.stroke();

    // ball follows the state (x = +1 is drawn on the right well)
    var bx = ex(s.x), by = ey_(s.x) - W * 0.018;
    ctx.fillStyle = COLORS.blue;
    ctx.beginPath(); ctx.arc(bx, by, W * 0.018, 0, Math.PI * 2); ctx.fill();

    label('Energy', ex0, ey - eh - H * 0.02, COLORS.muted, 'left');
    label('Stable state 2', ex(-1), ey + H * 0.06);
    label('Stable state 1', ex(1), ey + H * 0.06);
    label('Saddle', ex(0), ey_(0) - H * 0.03);
  }

  // ---------- scene: rover with a deployable mast (from the lab photo) ----------
  function drawRover(p) {
    // drive in 0-0.18, deploy 0.22-0.5, hold, retract 0.65-0.9
    var drive = ease(seg(p, 0, 0.18));
    var d = p < 0.22 ? 0 : p < 0.5 ? ease(seg(p, 0.22, 0.5)) : p < 0.65 ? 1 : p < 0.9 ? 1 - ease(seg(p, 0.65, 0.9)) : 0;
    var gy = H * 0.86;
    var rx = W * (0.18 + 0.22 * drive) - W * 0.1 * (1 - drive);
    var bw = W * 0.34, bh = H * 0.1, by = gy - H * 0.16;
    var wr = W * 0.042;

    // ground
    ctx.strokeStyle = COLORS.grid; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, gy + 1); ctx.lineTo(W, gy + 1); ctx.stroke();

    // wheels (rotate while driving)
    var spin = drive * 6 * Math.PI;
    [0.08, 0.5, 0.92].forEach(function (f) {
      var wx = rx + bw * f, wy = gy - wr;
      ctx.strokeStyle = '#555'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(rx + bw * (f < 0.5 ? 0.2 : 0.8), by + bh); ctx.stroke();
      ctx.fillStyle = '#d1d5db'; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (var t = 0; t < 6; t++) {
        var a = spin + t * Math.PI / 3;
        ctx.beginPath(); ctx.moveTo(wx + wr * 0.45 * Math.cos(a), wy + wr * 0.45 * Math.sin(a));
        ctx.lineTo(wx + wr * Math.cos(a), wy + wr * Math.sin(a)); ctx.stroke();
      }
    });

    // body, camera and side box
    ctx.fillStyle = '#f3f4f6'; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.rect(rx, by, bw, bh); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath(); ctx.rect(rx + bw * 0.55, by - bh * 0.45, bw * 0.35, bh * 0.45); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx + bw * 0.4, by); ctx.lineTo(rx + bw * 0.4, by - bh * 0.7); ctx.stroke();
    ctx.beginPath(); ctx.rect(rx + bw * 0.33, by - bh * 0.95, bw * 0.14, bh * 0.25); ctx.fill(); ctx.stroke();

    // coiled boom inside the body (spiral unwinds as the mast rises)
    var hubX = rx + bw * 0.17, hubY = by + bh * 0.5, hubR = bh * 0.18;
    var turns = 3.2 * (1 - d) + 0.3, pitch = bh * 0.05, rot = -d * 3.2 * Math.PI * 2;
    ctx.strokeStyle = COLORS.accent; ctx.lineWidth = Math.max(2, W * 0.006);
    ctx.beginPath();
    var steps = Math.ceil(turns * 50);
    for (var i = 0; i <= steps; i++) {
      var th = (i / steps) * turns * Math.PI * 2;
      var r = hubR + pitch * (turns - th / (Math.PI * 2));
      var X = hubX + r * Math.cos(rot + th), Y = hubY + r * Math.sin(rot + th);
      if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
    }
    ctx.stroke();

    // mast rising from the body, with a tip camera
    var Lmax = by - H * 0.1, L = Lmax * d;
    var mx = hubX;
    ctx.strokeStyle = COLORS.accent; ctx.lineWidth = Math.max(4, W * 0.013); ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(mx, by); ctx.lineTo(mx, by - L); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
    for (var yy = by - 6; yy > by - L; yy -= 8) {
      ctx.beginPath(); ctx.moveTo(mx - W * 0.006, yy); ctx.lineTo(mx + W * 0.006, yy - 4); ctx.stroke();
    }
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath(); ctx.arc(mx, by - L - W * 0.012, W * 0.014, 0, Math.PI * 2); ctx.fill();

    // cross-section inset
    var cx = W * 0.8, cy = H * 0.2, cr = W * 0.07;
    ctx.strokeStyle = COLORS.grid; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.stroke();
    var open = 0.15 + 0.85 * d;
    ctx.strokeStyle = COLORS.accent; ctx.lineWidth = Math.max(3, W * 0.008);
    ctx.beginPath();
    ctx.moveTo(cx - cr * 0.75, cy);
    ctx.quadraticCurveTo(cx, cy - cr * 0.9 * open, cx + cr * 0.75, cy);
    ctx.quadraticCurveTo(cx, cy + cr * 0.9 * open, cx - cr * 0.75, cy);
    ctx.stroke();
    label('Boom cross-section', cx, cy + cr + H * 0.045);
    label(d > 0.5 ? 'Mast deployed' : 'Mast coiled', cx, cy + cr + H * 0.09, COLORS.ink);
  }

  // ---------- scene: solar sail deployment (from the lab photo) ----------
  function drawSail(p) {
    var d = p < 0.08 ? 0 : p < 0.5 ? ease(seg(p, 0.08, 0.5)) : p < 0.68 ? 1 : p < 0.94 ? 1 - ease(seg(p, 0.68, 0.94)) : 0;
    var cx = W * 0.5, cy = H * 0.47;
    var Lmax = W * 0.4, L = W * 0.05 + (Lmax - W * 0.05) * d;
    var spinA = -0.5 + 0.25 * Math.sin(p * Math.PI * 2) + Math.PI / 4;
    var tips = [];
    for (var k = 0; k < 4; k++) {
      var a = spinA + k * Math.PI / 2;
      tips.push([cx + L * Math.cos(a), cy + L * Math.sin(a) * 0.92]);
    }

    // membrane: edges sag inward when slack, pull nearly straight when taut
    var sag = 0.55 - 0.4 * d;
    ctx.beginPath();
    ctx.moveTo(tips[0][0], tips[0][1]);
    for (var i = 0; i < 4; i++) {
      var A = tips[i], B = tips[(i + 1) % 4];
      var mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
      ctx.quadraticCurveTo(mx + (cx - mx) * sag, my + (cy - my) * sag, B[0], B[1]);
    }
    ctx.closePath();
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, L);
    g.addColorStop(0, 'rgba(156,163,175,0.55)');
    g.addColorStop(1, 'rgba(229,231,235,0.35)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 1.2; ctx.stroke();

    // four booms with a lattice texture
    tips.forEach(function (t) {
      ctx.strokeStyle = '#374151'; ctx.lineWidth = Math.max(4, W * 0.011);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(t[0], t[1]); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
      var len = Math.hypot(t[0] - cx, t[1] - cy), ux = (t[0] - cx) / len, uy = (t[1] - cy) / len;
      for (var s = 6; s < len; s += 7) {
        var px = cx + ux * s, py = cy + uy * s;
        ctx.beginPath(); ctx.moveTo(px - uy * 3, py + ux * 3); ctx.lineTo(px + uy * 3 + ux * 3, py - ux * 3 + uy * 3); ctx.stroke();
      }
    });

    // satellite bus with two solar wings
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(spinA - Math.PI / 4);
    var pw = W * 0.09, ph = W * 0.032;
    ctx.fillStyle = COLORS.blueSoft; ctx.strokeStyle = COLORS.blue; ctx.lineWidth = 1.2;
    [-1, 1].forEach(function (sd) {
      ctx.beginPath(); ctx.rect(sd > 0 ? W * 0.03 : -W * 0.03 - pw, -ph / 2, pw, ph); ctx.fill(); ctx.stroke();
      for (var c = 1; c < 4; c++) {
        var x0 = (sd > 0 ? W * 0.03 : -W * 0.03 - pw) + pw * c / 4;
        ctx.beginPath(); ctx.moveTo(x0, -ph / 2); ctx.lineTo(x0, ph / 2); ctx.stroke();
      }
    });
    ctx.fillStyle = '#e5e7eb'; ctx.strokeStyle = COLORS.ink;
    ctx.beginPath(); ctx.rect(-W * 0.03, -W * 0.03, W * 0.06, W * 0.06); ctx.fill(); ctx.stroke();
    ctx.restore();

    label(d > 0.6 ? 'Sail deployed' : 'Sail stowed', W * 0.5, H * 0.93, COLORS.ink);
  }

  // ---------- scene 3: rotating-squares lattice ----------
  function drawLattice(p) {
    var th = (Math.PI / 4.4) * ease(0.5 - 0.5 * Math.cos(p * Math.PI * 2));
    var n = 5, a = W * 0.105;
    var pitch = a * (Math.cos(th) + Math.sin(th));
    var cx = W / 2, cy = H * 0.47;
    var off = (n - 1) / 2;
    for (var i = 0; i < n; i++) {
      for (var j = 0; j < n; j++) {
        var x = cx + (i - off) * pitch, y = cy + (j - off) * pitch;
        var sgn = (i + j) % 2 === 0 ? 1 : -1;
        ctx.save();
        ctx.translate(x, y); ctx.rotate(sgn * th);
        ctx.fillStyle = sgn > 0 ? COLORS.accent : '#a83232';
        ctx.globalAlpha *= 0.92;
        ctx.fillRect(-a / 2, -a / 2, a, a);
        ctx.restore();
      }
    }
    // hinges where neighbouring squares meet
    ctx.fillStyle = '#fff'; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.5;
    for (var i2 = 0; i2 < n; i2++) {
      for (var j2 = 0; j2 < n; j2++) {
        var x2 = cx + (i2 - off) * pitch, y2 = cy + (j2 - off) * pitch;
        var r = ((i2 + j2) % 2 === 0 ? 1 : -1) * th;
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (c) {
          var hx = x2 + (a / 2) * (c[0] * Math.cos(r) - c[1] * Math.sin(r));
          var hy = y2 + (a / 2) * (c[0] * Math.sin(r) + c[1] * Math.cos(r));
          ctx.beginPath(); ctx.arc(hx, hy, Math.max(2, W * 0.006), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
      }
    }
    // overall size bracket
    var half = off * pitch + a * 0.5 * (Math.cos(th) + Math.sin(th));
    ctx.strokeStyle = COLORS.blue; ctx.lineWidth = 2;
    var yb = cy + half + H * 0.05;
    ctx.beginPath(); ctx.moveTo(cx - half, yb - 6); ctx.lineTo(cx - half, yb + 6); ctx.moveTo(cx - half, yb); ctx.lineTo(cx + half, yb); ctx.moveTo(cx + half, yb - 6); ctx.lineTo(cx + half, yb + 6); ctx.stroke();
    var grow = Math.round(((Math.cos(th) + Math.sin(th)) - 1) * 100);
    label('Width +' + grow + '%', cx, yb + H * 0.05, COLORS.ink);
  }

  // ---------- wiring ----------
  dots.forEach(function (d, k) {
    d.addEventListener('click', function () {
      var now = performance.now();
      setScene(k, now);
      if (!running) { if (pausedAt) pausedAt = now; render(now); }
    });
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) start(); else stop();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  window.addEventListener('resize', resize);

  setScene(0, performance.now());
  resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!running) render(performance.now()); });
  start();
})();
