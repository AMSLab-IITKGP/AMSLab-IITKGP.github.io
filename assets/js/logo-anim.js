/*
 * Animated AMSLab logo.
 * A vector redraw of the lab logo in which the parts move as a real mechanism:
 *  - the "A" is a two-link linkage pinned at the apex; the left foot is a
 *    grounded pivot and the right foot slides against the spring-damper,
 *  - the gear at the left pivot turns with the left link,
 *  - the wave through the "A" travels like an elastic wave,
 *  - the "S" cable flexes and the sensor nodes on the actuators pulse.
 * Replaces the header logo image only when motion is allowed.
 */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  var imgs = document.querySelectorAll('img.lab-logo');
  if (!imgs.length) return;

  var NS = 'http://www.w3.org/2000/svg';
  var C = '#340953';

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // Geometry in the logo's own coordinates (900 x 673 drawing).
  var L = { x: 232, y: 462 };          // grounded left pivot
  var R0 = { x: 628, y: 462 };         // right foot at rest
  var LEN = 438;                       // link length
  var WALL = 748;                      // spring-damper wall
  var GEAR = { x: 130, y: 462 };

  function apexFor(R) {
    var dx = R.x - L.x, dy = R.y - L.y, d = Math.hypot(dx, dy);
    var a = d / 2, h = Math.sqrt(Math.max(0, LEN * LEN - a * a));
    var mx = L.x + dx / 2, my = L.y + dy / 2;
    return { x: mx + h * dy / d, y: my - h * dx / d };
  }

  function build(img) {
    var svg = el('svg', {
      viewBox: '30 30 840 630',
      class: 'lab-logo lab-logo-anim',
      role: 'img',
      'aria-label': img.getAttribute('alt') || 'AMSLab logo',
      width: img.getAttribute('width') || 120,
      height: img.getAttribute('height') || 90
    });
    var g = el('g', { fill: 'none', stroke: C, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);

    // ground under the left pivot
    el('path', { d: 'M226 512 V570 M168 572 H282 M190 600 H250', 'stroke-width': 9 }, g);
    el('path', { d: 'M40 586 Q120 580 205 582 L205 589 Q120 590 40 586 Z', fill: C, stroke: 'none' }, g);

    // "S" cable (tube with dashed core), from the top actuator down to the bottom one
    var sOuter = el('path', { 'stroke-width': 18 }, g);
    var sInner = el('path', { stroke: '#fff', 'stroke-width': 5, 'stroke-dasharray': '14 12' }, g);

    // wave through the "A"
    var wave = el('path', { 'stroke-width': 13 }, g);

    // links
    var linkL = el('line', { 'stroke-width': 17 }, g);
    var linkR = el('line', { 'stroke-width': 17 }, g);
    var sleeveL = el('line', { 'stroke-width': 27 }, g);
    var sleeveR = el('line', { 'stroke-width': 27 }, g);

    // gear at the left pivot: hub, ring, rotating spokes with nodes
    el('line', { x1: GEAR.x, y1: GEAR.y, x2: L.x, y2: L.y, 'stroke-width': 18 }, g);
    var spokes = el('g', {}, g);
    for (var i = 0; i < 12; i++) {
      var a = i * Math.PI / 6;
      el('line', { x1: GEAR.x + 42 * Math.cos(a), y1: GEAR.y + 42 * Math.sin(a), x2: GEAR.x + 58 * Math.cos(a), y2: GEAR.y + 58 * Math.sin(a), 'stroke-width': 6 }, spokes);
      el('circle', { cx: GEAR.x + 68 * Math.cos(a), cy: GEAR.y + 68 * Math.sin(a), r: 9, 'stroke-width': 6, fill: '#fff' }, spokes);
    }
    el('circle', { cx: GEAR.x, cy: GEAR.y, r: 38, 'stroke-width': 9, fill: '#fff' }, g);
    el('circle', { cx: GEAR.x, cy: GEAR.y, r: 20, fill: C, stroke: 'none' }, g);

    // spring and damper wall on the right
    var spring = el('path', { 'stroke-width': 7 }, g);
    el('path', { d: 'M' + WALL + ' 440 V522 M' + WALL + ' 452 L778 452 M' + WALL + ' 470 L772 470 M' + WALL + ' 488 L766 488', 'stroke-width': 7 }, g);

    // pins
    var pinL = el('circle', { cx: L.x, cy: L.y, r: 21, 'stroke-width': 11, fill: '#fff' }, g);
    var pinR = el('circle', { r: 21, 'stroke-width': 11, fill: '#fff' }, g);
    var pinA = el('circle', { r: 19, 'stroke-width': 10, fill: '#fff' }, g);

    // actuators with sensor nodes
    var nodes = [];
    function actuator(x, y, stem) {
      if (stem) el('line', { x1: x, y1: y - 82, x2: x, y2: y - 48, 'stroke-width': 6 }, g);
      el('rect', { x: x - 14, y: y - 20, width: 28, height: 40, 'stroke-width': 6, fill: '#fff' }, g);
      [[-34, -11], [-34, 11], [34, -11], [34, 11]].forEach(function (o) {
        el('line', { x1: x + o[0] * 0.45, y1: y + o[1], x2: x + o[0] * 0.75, y2: y + o[1], 'stroke-width': 5 }, g);
        nodes.push(el('circle', { cx: x + o[0], cy: y + o[1], r: 8, 'stroke-width': 5, fill: '#fff' }, g));
      });
    }
    actuator(674, 152, true);
    actuator(692, 607, false);

    function frame(t) {
      var w = t / 1000;
      // right foot slides against the spring
      var delta = 34 * Math.sin(w * 1.6);
      var R = { x: R0.x + delta, y: R0.y };
      var A = apexFor(R);

      linkL.setAttribute('x1', A.x); linkL.setAttribute('y1', A.y); linkL.setAttribute('x2', L.x); linkL.setAttribute('y2', L.y);
      linkR.setAttribute('x1', A.x); linkR.setAttribute('y1', A.y); linkR.setAttribute('x2', R.x); linkR.setAttribute('y2', R.y);
      function sleeve(s, P, f0, f1) {
        s.setAttribute('x1', A.x + (P.x - A.x) * f0); s.setAttribute('y1', A.y + (P.y - A.y) * f0);
        s.setAttribute('x2', A.x + (P.x - A.x) * f1); s.setAttribute('y2', A.y + (P.y - A.y) * f1);
      }
      sleeve(sleeveL, L, 0.75, 0.82);
      sleeve(sleeveR, R, 0.8, 0.87);
      pinA.setAttribute('cx', A.x); pinA.setAttribute('cy', A.y);
      pinR.setAttribute('cx', R.x); pinR.setAttribute('cy', R.y);

      // gear turns with the left link (geared up 6:1)
      var theta = Math.atan2(A.y - L.y, A.x - L.x) * 180 / Math.PI;
      var theta0 = Math.atan2(apexFor(R0).y - L.y, apexFor(R0).x - L.x) * 180 / Math.PI;
      spokes.setAttribute('transform', 'rotate(' + (6 * (theta - theta0)) + ' ' + GEAR.x + ' ' + GEAR.y + ')');

      // spring between the right foot and the wall
      var x0 = R.x + 26, x1 = WALL - 4, n = 7, d = 'M' + x0 + ' ' + R.y;
      for (var k = 1; k < n; k++) d += ' L' + (x0 + (x1 - x0) * k / n) + ' ' + (R.y + (k % 2 ? -17 : 17));
      d += ' L' + x1 + ' ' + R.y;
      spring.setAttribute('d', d);

      // travelling elastic wave (the "M" across the A)
      var ph = w * 2.2, wd = '';
      for (var xx = 190; xx <= 640; xx += 6) {
        var env = Math.sin(Math.PI * (xx - 185) / 460);
        var yy = 288 - 42 * Math.cos(2 * Math.PI * (xx - 300) / 205 - 1.1 * Math.sin(ph)) * (0.55 + 0.45 * env);
        wd += (wd ? ' L' : 'M') + xx.toFixed(1) + ' ' + yy.toFixed(1);
      }
      wave.setAttribute('d', wd);

      // "S" cable flexes
      var f = 22 * Math.sin(w * 1.6 + 0.8);
      var sd = 'M674 196 C 660 230, 600 250, 565 280' +
               ' C 540 305, 575 345, ' + (640 + f) + ' 365' +
               ' C ' + (760 + f) + ' 395, ' + (860 + f) + ' 440, 835 505' +
               ' C 815 555, 740 565, 702 580';
      sOuter.setAttribute('d', sd);
      sInner.setAttribute('d', sd);
      sInner.setAttribute('stroke-dashoffset', (-w * 30).toFixed(1));

      // sensor nodes pulse in sequence
      nodes.forEach(function (c, i) {
        var on = 0.5 + 0.5 * Math.sin(w * 3 - i * 0.8);
        c.setAttribute('fill', on > 0.85 ? C : '#fff');
      });
    }

    img.replaceWith(svg);
    return frame;
  }

  var frames = [];
  imgs.forEach(function (img) { frames.push(build(img)); });

  var running = false, raf = null;
  function loop(t) {
    frames.forEach(function (f) { f(t); });
    if (running) raf = requestAnimationFrame(loop);
  }
  function start() { if (!running && !document.hidden) { running = true; raf = requestAnimationFrame(loop); } }
  function stop() { running = false; cancelAnimationFrame(raf); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  loop(0);
  start();
})();
