/* Live PCB background. The parts and their drilled holes stay put; the traces never do: each one grows out of a
   part (or a via), holds for a while, is pulled away from its tail, and is then routed again along a new path.
   Traces run on a 6 unit grid in 45 degree steps and never cross or touch each other. */
(function () {
  // close in value on purpose: holes, pads and traces sit together as one quiet grey layer
  var FACE = '#DCDEE3', SHADE = '#B3B7BF', LINE = '#9BA0A7', WALL = '#B9B3A8', BORE = '#7E838B', RING = '#A9ADB4', PAD = '#9A9EA5';
  var G = 6, M = 3;                                   // grid pitch, cells kept outside the screen on every side
  var SPEED = 12, HOLD = [3, 8];                   // cells per second, seconds a finished trace stays
  var DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], E = 0, S = 2, W = 4, N = 6;
  var box = document.querySelector('.bg'), ct = document.getElementById('traces'), cp = document.getElementById('parts');
  var t = ct.getContext('2d'), p = cp.getContext('2d');
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var vw, vh, u, cols, rows, wall, used, via, diag, nets, last = 0, raf = 0;

  // Keep the same component layout at every density. Add free routes last.
  var levels = { sparse: .28, medium: .6, original: 1, dense: 2.2 };
  var level = new URLSearchParams(location.search).get('pcb');
  if (!Object.prototype.hasOwnProperty.call(levels, level)) level = 'medium';
  box.dataset.density = level;
  if (level === 'original') { SPEED = 26; HOLD = [.8, 4.5]; }
  var rnd = Math.random, pick = function (a) { return a[Math.floor(rnd() * a.length)]; };
  var at = function (i, j) { return (j + M) * (cols + 2 * M) + i + M; };
  var px = function (i) { return i * G; };
  var inside = function (i, j) { return i > -M && j > -M && i < cols + M - 1 && j < rows + M - 1; };
  var off = function (c) { return c[0] < 0 || c[1] < 0 || c[0] >= cols || c[1] >= rows; };
  var free = function (i, j) { return inside(i, j) && !wall[at(i, j)] && !used[at(i, j)]; };
  function viaOk(c) {
    if (c[0] < 1 || c[1] < 1 || c[0] > cols - 2 || c[1] > rows - 2) return false;
    for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) if (via[at(c[0] + a, c[1] + b)]) return false;
    var x = px(c[0]) * u / vw;                        // keep holes off the divider lines
    return Math.abs(x * 4 - Math.round(x * 4)) / 4 * vw > 5;
  }
  // each grid square remembers which way a diagonal runs through it, so two traces can not form an X
  function square(c, d) { return at(Math.min(c[0], c[0] + d[0]), Math.min(c[1], c[1] + d[1])); }
  function canStep(c, k) {
    var d = DIRS[k];
    if (!free(c[0] + d[0], c[1] + d[1])) return false;
    return !(d[0] && d[1] && diag[square(c, d)]);
  }
  function step(net, path, k) {
    var c = path[path.length - 1], d = DIRS[k], q = [c[0] + d[0], c[1] + d[1]];
    used[at(q[0], q[1])] = 1; net.cells.push(at(q[0], q[1]));
    if (d[0] && d[1]) { var s = square(c, d); diag[s] = 1; net.diags.push(s); }
    path.push(q);
  }

  /* Route a bundle: all its traces take the same turns, so they stay side by side. */
  function route(src) {
    var net = { src: src, cells: [], diags: [], vias: [], paths: src.pts.map(function (c) { return [c]; }) };
    var ok = src.pts.every(function (c) { return !used[at(c[0], c[1])] && (src.part || free(c[0], c[1])); });
    if (!ok) return null;
    src.pts.forEach(function (c) { used[at(c[0], c[1])] = 1; net.cells.push(at(c[0], c[1])); });
    var main = src.dir, d = main, run = 0, i, max = src.lo + rnd() * (src.hi - src.lo);
    for (i = 0; i < src.lead; i++) net.paths.forEach(function (q) { step(net, q, main); });
    while (net.paths[0].length < max) {
      if (run >= 6 && rnd() < .03) main = (main + pick([7, 1])) % 8;
      var opts = [], L = (main + 1) % 8, R = (main + 7) % 8;
      if (run >= 4 && rnd() < (d === main ? .12 : .4)) opts = d === main ? (rnd() < .5 ? [L, R] : [R, L]) : [main];
      opts = opts.concat([d, main], rnd() < .5 ? [L, R] : [R, L]);
      var go = opts.filter(function (o) {
        var turn = Math.abs((o - d + 12) % 8 - 4);
        return turn <= 1 && net.paths.every(function (q) { return canStep(q[q.length - 1], o); });
      })[0];
      if (go === undefined) break;
      run = go === d ? run + 1 : 1; d = go;
      for (i = 0; i < net.paths.length; i++) {
        if (!canStep(net.paths[i][net.paths[i].length - 1], d)) { drop(net); return null; }
        step(net, net.paths[i], d);
      }
      if (net.paths.every(function (q) { return off(q[q.length - 1]); })) break;
    }
    var good = net.paths[0].length > src.lead + 7 && net.paths.every(function (q) {
      var e = q[q.length - 1], s = q[0];
      return (off(e) || viaOk(e)) && (src.part || off(s) || viaOk(s));
    });
    if (!good) { drop(net); return null; }
    net.paths.forEach(function (q) {
      (src.part ? [q[q.length - 1]] : [q[0], q[q.length - 1]]).forEach(function (c) {
        if (!off(c)) { via[at(c[0], c[1])] = 1; net.vias.push(at(c[0], c[1])); }
      });
    });
    net.len = net.paths[0].length - 1;
    net.head = net.tail = 0; net.hold = HOLD[0] + rnd() * (HOLD[1] - HOLD[0]); net.speed = SPEED * (.7 + rnd() * .7);
    return net;
  }
  function drop(net) {
    net.cells.forEach(function (c) { used[c] = 0; });
    net.diags.forEach(function (c) { diag[c] = 0; });
    net.vias.forEach(function (c) { via[c] = 0; });
  }
  function loose() {                                  // a bundle that belongs to no part: via to via, or off the screen
    var k = pick([E, S, W, N, S, N, 1, 3, 5, 7]), n = pick([1, 1, 2, 3, 4]), i = 2 + Math.floor(rnd() * (cols - 8)), j = 2 + Math.floor(rnd() * (rows - 8)), pts = [];
    for (var m = 0; m < n; m++) pts.push(k === E || k === W ? [i, j + m] : [i + m, j]);
    return { pts: pts, dir: k, lead: 0, lo: 14, hi: 60 };
  }
  function spawn(slot) {                              // a slot is one place in the picture that always tries to hold a bundle
    for (var k = 0; k < (slot.src ? 3 : 8); k++) {
      var net = route(slot.src || loose());
      if (net) { slot.net = net; return; }
    }
    slot.net = null; slot.wait = .4 + rnd() * 1.5;
  }

  /* ---- parts ---- */
  function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  function hole(x, y, r) { dot(p, x, y, r + .5, '#fff'); dot(p, x, y, r, WALL); dot(p, x + r * .1, y + r * .1, r * .87, BORE); }
  function keep(x0, y0, x1, y1) {
    for (var i = Math.ceil(x0 / G); i <= x1 / G; i++) for (var j = Math.ceil(y0 / G); j <= y1 / G; j++) if (inside(i, j)) wall[at(i, j)] = 1;
  }
  function src(pts, dir, lead) { nets.push({ src: { pts: pts, dir: dir, lead: lead, lo: 22, hi: 110, part: 1 } }); }
  function rect(x, y, w, h) {
    p.fillStyle = '#fff'; p.fillRect(x - .5, y - .5, w + 1, h + 1);
    p.fillStyle = PAD; p.fillRect(x, y, w, h);
    p.fillStyle = 'rgba(255,255,255,.16)';
    for (var k = w * h / 5; k > 0; k--) p.fillRect(x + rnd() * (w - .8), y + rnd() * (h - .4), .8, .4);
  }
  function line(f) { p.strokeStyle = LINE; p.lineWidth = .55; p.beginPath(); f(); p.stroke(); }
  var parts = {
    pins: function (i, j, c, r) {
      for (var a = 0; a < c; a++) for (var b = 0; b < r; b++) hole(px(i + 3 * a), px(j + 3 * b), 4.6);
      keep(px(i) - 8, px(j) - 8, px(i + 3 * c - 3) + 8, px(j + 3 * r - 3) + 8);
      var right = i > cols / 2;
      for (b = 1; b < r - 1; b += 3) src([[right ? i : i + 3 * c - 3, j + 3 * b]], right ? W : E, 2);
    },
    header: function (i, j, c, r) {
      for (var a = 0; a < c; a++) for (var b = 0; b < r; b++) hole(px(i + 3 * a), px(j + 3 * b), 4.6);
      var x = px(i) - 10, y = px(j) - 10, X = px(i + 3 * c - 3) + 10, Y = px(j + 3 * r - 3) + 10;
      line(function () { p.rect(x, y, X - x, Y - y); });
      keep(x, y, X, Y);
      for (a = 0; a < c; a++) { src([[i + 3 * a, j]], N, 2); src([[i + 3 * a, j + 3 * r - 3]], S, 2); }
    },
    chip: function (i, j, n) {
      var x = px(i), y = px(j), h = 3 * n + 6, r = Math.round(h / G), m = (n - 1) / 2, a, o = [];
      rect(x - h + 7, y - h + 7, 2 * h - 14, 2 * h - 14);
      for (a = -m; a <= m; a++) {
        [-1, 1].forEach(function (s) { rect(x + a * G - 1.6, y + s * h - 2.5, 3.2, 5); rect(x + s * h - 2.5, y + a * G - 1.6, 5, 3.2); });
        o.push(a);
      }
      keep(x - h - 3, y - h - 3, x + h + 3, y + h + 3);
      for (a = 0; a < n; a += 3) {
        var q = o.slice(a, a + 3);
        src(q.map(function (k) { return [i + k, j - r]; }), N, 2); src(q.map(function (k) { return [i + k, j + r]; }), S, 2);
        src(q.map(function (k) { return [i - r, j + k]; }), W, 2); src(q.map(function (k) { return [i + r, j + k]; }), E, 2);
      }
    },
    button: function (i, j) {
      var x = px(i), y = px(j);
      line(function () {
        [-1, 1].forEach(function (s) { p.moveTo(x + s * 19, y - 11); p.lineTo(x + s * 19, y + 11); p.moveTo(x - 14, y + s * 21.5); p.lineTo(x + 14, y + s * 21.5); });
        p.moveTo(x + 10, y); p.arc(x, y, 10, 0, 7);
      });
      [-18, 18].forEach(function (a) { [-18, 18].forEach(function (b) { hole(x + a, y + b, 3.6); }); });
      keep(x - 22, y - 24, x + 22, y + 24);
      src([[i - 3, j - 3]], W, 1); src([[i + 3, j + 3]], E, 1);
    }
  };
  // positions as fractions of the screen; the rest are sizes
  var TALL = [['pins', .03, .28, 2, 16], ['pins', .905, .43, 2, 16], ['header', .57, .2, 7, 1], ['button', .74, .315], ['chip', .41, .46, 5], ['header', .13, .8, 3, 2]];
  var WIDE = [['pins', .014, .29, 3, 16], ['pins', .958, .3, 3, 16], ['header', .57, .4, 10, 1], ['header', .19, .6, 3, 2], ['button', .775, .43], ['button', .825, .43],
    ['chip', .6, .66, 9], ['chip', .83, .66, 5], ['header', .33, .88, 6, 1]];

  function build() {
    vw = box.clientWidth; vh = box.clientHeight;
    var tall = vh > vw, dpr = Math.min(window.devicePixelRatio || 1, 3);
    u = tall ? Math.min(Math.max(vw / 400, .9), 1.7) : Math.max(vw / 1320, .8);
    cols = Math.ceil(vw / u / G) + 1; rows = Math.ceil(vh / u / G) + 1;
    var n = (cols + 2 * M) * (rows + 2 * M);
    wall = new Uint8Array(n); used = new Uint8Array(n); via = new Uint8Array(n); diag = new Uint8Array(n); nets = [];
    [ct, cp].forEach(function (c) { c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr); });
    [t, p].forEach(function (c) { c.setTransform(dpr * u, 0, 0, dpr * u, 0, 0); c.lineCap = c.lineJoin = 'round'; });
    (tall ? TALL : WIDE).forEach(function (a) {
      parts[a[0]].apply(null, [Math.round(a[1] * cols), Math.round(a[2] * rows)].concat(a.slice(3)));
    });
    var count = Math.round(cols * rows / 900);
    var target = Math.round(count * levels[level]);
    for (var k = 0; k < count; k++) nets.push({});
    // open on a finished picture: every trace somewhere in its life already
    nets.sort(function () { return rnd() - .5; });
    for (var extra = count; extra < target; extra++) nets.push({});
    nets.forEach(function (s) {
      spawn(s);
      if (s.net) { s.net.head = rnd() < .75 ? s.net.len : rnd() * s.net.len; s.net.hold *= rnd(); }
    });
    // Keep component traces, releasing unused free routes after the common layout.
    var visible = target;
    nets = nets.filter(function (slot) {
      if (slot.src || visible-- > 0) return true;
      if (slot.net) drop(slot.net);
      return false;
    });
  }

  /* ---- drawing ---- */
  function trail(c, q, a, b) {                         // the part of path q between lengths a and b
    var i = Math.floor(a), f = a - i, k;
    if (b - a < .05) return;
    var n = q[Math.min(i + 1, q.length - 1)];
    c.moveTo(px(q[i][0] + (n[0] - q[i][0]) * f), px(q[i][1] + (n[1] - q[i][1]) * f));
    for (k = i + 1; k <= b; k++) c.lineTo(px(q[k][0]), px(q[k][1]));
    k = Math.floor(b); f = b - k;
    if (f > 0 && q[k + 1]) c.lineTo(px(q[k][0] + (q[k + 1][0] - q[k][0]) * f), px(q[k][1] + (q[k + 1][1] - q[k][1]) * f));
  }
  function paint() {
    t.clearRect(0, 0, vw / u, vh / u);
    var live = nets.filter(function (s) { return s.net; }).map(function (s) { return s.net; });
    t.beginPath();
    live.forEach(function (n) { n.paths.forEach(function (q) { trail(t, q, n.tail, n.head); }); });
    t.lineWidth = 1.7;
    t.save(); t.translate(.3, .3); t.strokeStyle = SHADE; t.stroke(); t.restore();
    t.strokeStyle = FACE; t.stroke();
    live.forEach(function (n) {
      n.paths.forEach(function (q) {
        // a via opens when its trace arrives and closes once the trace has gone
        if (!n.src.part) drill(q[0], Math.min(1, n.head / 2) * (n.tail > 0 ? Math.max(0, 1 - n.tail / 2) : 1));
        drill(q[q.length - 1], Math.min(1, Math.max(0, n.head - n.len + 2) / 2) * Math.min(1, (n.len - n.tail) / 2));
      });
    });
  }
  function drill(c, k) {
    if (k <= 0 || off(c)) return;
    var x = px(c[0]), y = px(c[1]);
    dot(t, x, y, 2.75 * k, RING); dot(t, x, y, 2.35 * k, '#fff'); dot(t, x, y, 1.6 * k, BORE);
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (now - last < 30) return;                      // about 30 frames a second is plenty and saves battery
    var dt = Math.min((now - last) / 1000, .1); last = now;
    nets.forEach(function (s) {
      var n = s.net;
      if (!n) { if ((s.wait -= dt) <= 0) spawn(s); return; }
      if (n.head < n.len) n.head = Math.min(n.len, n.head + n.speed * dt);
      else if (n.hold > 0) n.hold -= dt;
      else if ((n.tail += n.speed * 1.4 * dt) >= n.len) { drop(n); s.net = null; s.wait = rnd() * .8; }
    });
    paint();
  }
  function start() {
    cancelAnimationFrame(raf); build(); paint();
    if (!still.matches) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  start();
  still.addEventListener && still.addEventListener('change', start);
  var wait;
  addEventListener('resize', function () {            // phone browser bars change the height a little: ignore that
    clearTimeout(wait);
    wait = setTimeout(function () { if (box.clientWidth !== vw || Math.abs(box.clientHeight - vh) > 4) start(); }, 200);
  });
})();

