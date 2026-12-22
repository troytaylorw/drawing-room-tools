// Drawing Room: drawing code. You shouldn't need to edit this file.
// Drawing Room, round 2: shared drawing code. Pure functions that return SVG strings; no DOM.
// The grid, the empty rooms, the monogram, the hand-drawn letters and the Walk In perspective.
var DR2 = (function () {
  var F = {}, T = { fonts: {}, strings: {} };
  var C = { ink: "#17140F", cloth: "#E3DED3", paper: "#FBF9F4", white: "#FFFFFF", red: "#E4432B", yellow: "#F2B632",
            pink: "#F3A9C2", gray: "#BDB7AC", mid: "#8C867B", blue: "#1F4C9E" };
  var WORD = "DRAWINGROOM";
  function init(fonts, texts) { F = fonts; T = texts || T; }
  function n(v) { return Math.round(v * 100) / 100; }
  function n4(v) { return Math.round(v * 10000) / 10000; }
  function idA(id) { return id ? ' id="' + id + '"' : ""; }
  function rect(x, y, w, h, fill, id) { return '<rect' + idA(id) + ' x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" fill="' + fill + '"/>'; }
  function line(x1, y1, x2, y2, stroke, w, cap) { return '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) + '" stroke="' + stroke + '" stroke-width="' + n(w) + '"' + (cap ? ' stroke-linecap="' + cap + '"' : "") + '/>'; }
  function grp(body, id, extra) { return '<g' + idA(id) + (extra || "") + '>' + body + '</g>'; }
  function svg(w, h, body, title) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n(w) + ' ' + n(h) + '" width="' + n(w) + '" height="' + n(h) + '"' + (title ? ' role="img" aria-label="' + title + '"' : "") + '>' + body + '</svg>';
  }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------- paths ----------
  function parse(d) { var out = [], re = /([MLCZ])([^MLCZ]*)/g, m; while ((m = re.exec(d))) { var s = m[2].trim(); out.push([m[1]].concat(s ? s.split(/[\s,]+/).map(Number) : [])); } return out; }
  function glyph(fid, ch) { return F[fid].g[ch]; }

  // a glyph scaled to fit a box (ink box centered at cx,cy) or by cap height on a baseline
  function placeFit(fid, ch, cx, cy, bw, bh) {
    var g = glyph(fid, ch), b = g.b, w = b[2] - b[0], h = b[3] - b[1], s = Math.min(bw / w, bh / h);
    return { s: s, x: cx - (b[0] + w / 2) * s, y: cy - (b[1] + h / 2) * s, d: g.d };
  }
  function placeCap(fid, ch, cx, by, cap, maxW) {
    var f = F[fid], g = f.g[ch], b = g.b, s = cap / f.cap, w = (b[2] - b[0]) * s;
    if (w > maxW) s *= maxW / w;
    return { s: s, x: cx - (b[0] + (b[2] - b[0]) / 2) * s, y: by, d: g.d };
  }
  function pathAt(p, fill, id, extra) { return '<path' + idA(id) + ' transform="translate(' + n(p.x) + ' ' + n(p.y) + ') scale(' + n4(p.s) + ')" d="' + p.d + '"' + (fill ? ' fill="' + fill + '"' : "") + (extra || "") + '/>'; }

  // ---------- text set from the outlined text atlas ----------
  function textW(id, size) { return T.strings[id].w * size / 1000; }
  function txt(id, x, by, size, fill, align, maxW, gid) {
    var s = T.strings[id], f = T.fonts[s.f], k = size / 1000, w = s.w * k;
    if (maxW && w > maxW) { k *= maxW / w; w = maxW; }
    var x0 = align === "middle" ? x - w / 2 : align === "end" ? x - w : x, body = "";
    for (var i = 0; i < s.t.length; i++) { var g = f.g[s.t[i]]; if (g && g.d) body += '<path transform="translate(' + s.x[i] + ' 0)" d="' + g.d + '"/>'; }
    return '<g' + idA(gid) + ' fill="' + fill + '" transform="translate(' + n(x0) + ' ' + n(by) + ') scale(' + n4(k) + ')">' + body + '</g>';
  }

  // ---------- hand-drawn look (a guest's redrawn letter) ----------
  function flatten(d) { // contours as point lists
    var segs = parse(d), cs = [], cur = null, px = 0, py = 0;
    segs.forEach(function (s) {
      if (s[0] === "M") { cur = [[s[1], s[2]]]; cs.push(cur); px = s[1]; py = s[2]; }
      else if (s[0] === "L") { cur.push([s[1], s[2]]); px = s[1]; py = s[2]; }
      else if (s[0] === "C") { for (var t = 1; t <= 10; t++) { var u = t / 10, v = 1 - u; cur.push([v * v * v * px + 3 * v * v * u * s[1] + 3 * v * u * u * s[3] + u * u * u * s[5], v * v * v * py + 3 * v * v * u * s[2] + 3 * v * u * u * s[4] + u * u * u * s[6]]); } px = s[5]; py = s[6]; }
    });
    return cs;
  }
  function sketch(d, seed, amp, step, style) { // resample each contour, nudge it with smooth noise, and (for a pen line) overshoot the start a little
    var r = rng(seed), out = "";
    flatten(d).forEach(function (pts) {
      if (pts.length < 2) return;
      var L = [0]; for (var i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      var tot = L[L.length - 1]; if (tot < step * 2) return;
      function at(dist) { dist = ((dist % tot) + tot) % tot; var lo = 0, hi = L.length - 1; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (L[m] <= dist) lo = m; else hi = m; }
        var a = pts[lo], b = pts[hi], t = (dist - L[lo]) / ((L[hi] - L[lo]) || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
      var ph = [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28], fr = [1 + Math.floor(r() * 2), 3 + Math.floor(r() * 3), 8 + Math.floor(r() * 5)];
      var N = Math.max(10, Math.round(tot / step)), over = style === "line" ? Math.round(N * (0.05 + r() * 0.06)) : 0, q = [];
      for (var k = 0; k <= N + over; k++) {
        var u = k / N * 6.2832, p = at(k / N * tot), drift = style === "line" && k > N ? (k - N) / Math.max(over, 1) * amp * 1.5 : 0;
        q.push([p[0] + amp * (Math.sin(u * fr[0] + ph[0]) * 0.6 + Math.sin(u * fr[1] + ph[1]) * 0.28 + Math.sin(u * fr[2] + ph[2]) * 0.12) + drift,
                p[1] + amp * (Math.cos(u * fr[0] + ph[3]) * 0.6 + Math.sin(u * fr[1] + ph[0]) * 0.28 + Math.cos(u * fr[2] + ph[1]) * 0.12) + drift * 0.6]);
      }
      if (style !== "line") q.pop();
      out += "M" + q.map(function (p) { return Math.round(p[0]) + " " + Math.round(p[1]); }).join("L") + (style === "line" ? "" : "Z");
    });
    return out;
  }
  var clipN = 0;
  function drawnAt(fid, ch, cx, cy, bw, bh, ink, seed, style) { // a guest's version of the letter: same skeleton, a human hand
    var g = glyph(fid, ch), p = placeFit(fid, ch, cx, cy, bw * 0.92, bh * 0.92), r = rng(seed * 7 + 3), cap = F[fid].cap;
    var rot = (r() - 0.5) * 8, mx = (g.b[0] + g.b[2]) / 2, my = (g.b[1] + g.b[3]) / 2, amp = cap * 0.022, step = cap * 0.024, pen = cap * 0.034;
    var tr = ' transform="translate(' + n(p.x) + ' ' + n(p.y) + ') scale(' + n4(p.s) + ') rotate(' + n(rot) + ' ' + n(mx) + ' ' + n(my) + ')"';
    if (style === "solid") return '<path' + tr + ' d="' + sketch(g.d, seed, amp, step, "solid") + '" fill="' + ink + '"/>';
    var body = '<path d="' + sketch(g.d, seed, amp, step, "line") + '"/>';
    if (style === "double") body += '<path d="' + sketch(g.d, seed + 11, amp * 1.4, step, "line") + '" stroke-width="' + n(pen * 0.5) + '"/>';
    if (style === "hatch") { // pencil shading: loose diagonal strokes clipped to a wobbly copy of the letter
      var id = "dr2clip" + (++clipN) + "_" + seed, h = "", sp = cap * 0.07, x0 = g.b[0] - cap, x1 = g.b[2] + cap;
      for (var x = x0; x < x1; x += sp) h += "M" + Math.round(x + (r() - 0.5) * sp * 0.4) + " " + g.b[3] + "L" + Math.round(x + (g.b[3] - g.b[1]) * 0.7 + (r() - 0.5) * sp * 0.4) + " " + g.b[1];
      body = '<clipPath id="' + id + '"><path d="' + sketch(g.d, seed + 5, amp * 0.6, step, "solid") + '"/></clipPath><path d="' + h + '" clip-path="url(#' + id + ')" stroke-width="' + n(pen * 0.45) + '"/>' + '<path d="' + sketch(g.d, seed, amp * 0.8, step, "line") + '" stroke-width="' + n(pen * 0.6) + '"/>';
    }
    return '<g' + tr + ' fill="none" stroke="' + ink + '" stroke-width="' + n(pen) + '" stroke-linecap="round" stroke-linejoin="round">' + body + '</g>';
  }
  // ---------- the empty room ----------
  function hatch(x, y, c, sp, ink, w) {
    var s = ""; for (var k = sp; k < 2 * c; k += sp) { var a = k <= c ? [0, k, k, 0] : [k - c, c, c, k - c]; s += line(x + a[0], y + a[1], x + a[2], y + a[3], ink, w); }
    return s;
  }
  function room(style, x, y, c, ink, bg, wall) {
    var i = c * 0.12, w = Math.max(wall * 0.5, c * 0.006);
    switch (style) {
      case "black": return rect(x, y, c, c, ink);
      case "gray": return rect(x, y, c, c, C.gray);
      case "white": return rect(x, y, c, c, C.white);
      case "pink": return rect(x, y, c, c, C.pink);
      case "yellow": return rect(x, y, c, c, C.yellow);
      case "key": return '<rect x="' + n(x + i) + '" y="' + n(y + i) + '" width="' + n(c - 2 * i) + '" height="' + n(c - 2 * i) + '" fill="none" stroke="' + ink + '" stroke-width="' + n(w) + '"/>';
      case "hatch": return grp(hatch(x, y, c, c / 11, ink, Math.max(w, c * 0.008)), null);
      case "dots": var s = "", k = c / 8; for (var a = k / 2; a < c; a += k) for (var b = k / 2; b < c; b += k) s += '<circle cx="' + n(x + a) + '" cy="' + n(y + b) + '" r="' + n(c * 0.011) + '"/>'; return grp(s, null, ' fill="' + ink + '"');
      case "x": return line(x + i, y + i, x + c - i, y + c - i, ink, w) + line(x + c - i, y + i, x + i, y + c - i, ink, w);
      case "color": return rect(x, y, c, c, bg);
      case "door": // plan symbol: door hinged at the lower left, swung open into the room
        var hx = x + c * 0.16, hy = y + c, r = c * 0.66, t = Math.max(c * 0.028, wall);
        return rect(hx - t / 2, hy - r, t, r, ink) + '<path d="M' + n(hx) + ' ' + n(hy - r) + 'A' + n(r) + ' ' + n(r) + ' 0 0 1 ' + n(hx + r) + ' ' + n(hy) + '" fill="none" stroke="' + ink + '" stroke-width="' + n(Math.max(w * 0.8, c * 0.007)) + '"/>';
      default: return "";
    }
  }
  function doorGap(c) { return [c * 0.16, c * 0.16 + c * 0.66]; }

  // ---------- Twelve Rooms ----------
  function fillH(fid, ch) { var b = glyph(fid, ch).b, asp = (b[2] - b[0]) / (b[3] - b[1]); return 0.62 + 0.12 * Math.max(0, Math.min(1, (0.95 - asp) / 0.5)); }
  function cellOf(li) { var gi = li < 7 ? li : li + 1; return [gi % 4, Math.floor(gi / 4)]; }
  // o: x,y,c, fonts[11], fit 'fill'|'cap', wall (px), ink, bg (null = none), empty style, ids, hot (letter index), drawn {li: style}, letters (override chars)
  function grid(o) {
    var x = o.x || 0, y = o.y || 0, c = o.c, ink = o.ink || C.ink, wall = o.wall == null ? c * 0.026 : o.wall, s = "", L = "", ids = o.ids;
    if (o.bg && !o.noBg) s += rect(x, y, 4 * c, 3 * c, o.bg, ids && "Background");
    var ex = x + 3 * c, ey = y + c;
    if (o.hot != null) { var hc = cellOf(o.hot); s += rect(x + hc[0] * c, y + hc[1] * c, c, c, o.hotBg || ink, ids && "This_month"); }
    var dark = function (col, row) { return !!o.check && (col + row) % 2 === 0; };
    if (o.check) { var K = ""; for (var rr = 0; rr < 3; rr++) for (var kk = 0; kk < 4; kk++) if (dark(kk, rr)) K += rect(x + kk * c, y + rr * c, c, c, ink); s += grp(K, ids && "Checkerboard"); }
    var eInk = dark(3, 1) ? (o.bg || C.paper) : ink;
    s += grp(o.empty === "color" ? rect(ex, ey, c, c, o.roomC || C.red) : room(o.empty || "none", ex, ey, c, eInk, o.bg, wall), ids && "Empty_room");
    for (var li = 0; li < 11; li++) {
      var cc = cellOf(li), cx = x + cc[0] * c + c / 2, ch = WORD[li], fid = o.fonts[li], col = (o.hot === li || dark(cc[0], cc[1])) ? (o.hotInk || o.bg || C.paper) : (o.dim || ink);
      var nm = ids && ("Letter_" + (li + 1) + "_" + ch + "_" + F[fid].n.replace(/[^A-Za-z0-9]+/g, "_"));
      if (o.drawn && o.drawn[li]) { L += grp(drawnAt(fid, ch, cx, y + cc[1] * c + c / 2, c * 0.7, c * 0.68, col, li * 13 + 5, o.drawn[li]), nm); continue; }
      var p = o.fit === "cap" ? placeCap(fid, ch, cx, y + cc[1] * c + c * (0.5 + (o.capK || 0.56) / 2), c * (o.capK || 0.56), c * 0.8)
                              : placeFit(fid, ch, cx + c * ((o.box && o.box[0]) || 0), y + cc[1] * c + c * (0.5 + ((o.box && o.box[1]) || 0)), c * ((o.box && o.box[2]) || o.wk || 0.8), c * ((o.box && o.box[3]) || o.hk || fillH(fid, ch)));
      L += pathAt(p, col, nm);
    }
    s += grp(L, ids && "Letters");
    if (wall > 0) {
      var W = "", gp = o.empty === "door" ? doorGap(c) : null;
      for (var r = 0; r <= 3; r++) for (var k = 0; k < 4; k++) {
        var yy = y + r * c, x1 = x + k * c, x2 = x1 + c;
        if (gp && r === 2 && k === 3) { W += line(x1, yy, x1 + gp[0], yy, ink, wall, "square") + line(x1 + gp[1], yy, x2, yy, ink, wall, "square"); continue; }
        W += line(x1, yy, x2, yy, ink, wall, "square");
      }
      for (var q = 0; q <= 4; q++) W += line(x + q * c, y, x + q * c, y + 3 * c, ink, wall, "square");
      s += grp(W, ids && "Walls");
    }
    return s;
  }

  // ---------- monogram: D and R with two rooms ----------
  // style: check, door, key, hatch, dots, plan, neg, gray, x, pink
  function mono(o) {
    var x = o.x || 0, y = o.y || 0, S = o.s, h = S / 2, ink = o.ink || C.ink, bg = o.bg || C.paper, st = o.style, s = "", ids = o.ids;
    var dark = st !== "plan" && st !== "neg";
    s += rect(x, y, S, S, bg, ids && "Background");
    if (st === "neg") s += rect(x, y, h, h, ink) + rect(x + h, y + h, h, h, ink);
    if (dark) s += rect(x, y + h, h, h, ink, ids && "Dark_room");
    if (st === "check") { /* the empty room is just empty */ }
    else if (st === "pink") s += rect(x + h, y, h, h, C.pink);
    else if (st === "color") s += rect(x + h, y, h, h, o.roomC || C.red, ids && "Empty_room");
    else if (st !== "plan" && st !== "neg") s += grp(room(st, x + h, y, h, ink, bg, h * 0.02), ids && "Empty_room");
    var lc = st === "neg" ? bg : ink;
    s += pathAt(placeFit(o.D, "D", x + h / 2, y + h / 2, h * 0.76, h * 0.66), lc, ids && "D");
    s += pathAt(placeFit(o.R, "R", x + h * 1.5, y + h * 1.5, h * 0.8, h * 0.64), lc, ids && "R");
    if (st === "plan") { var w = S * 0.018, gp = [h * 0.16, h * 0.82]; // walls with a door from the R room into the empty room
      s += grp('<rect x="' + n(x + w / 2) + '" y="' + n(y + w / 2) + '" width="' + n(S - w) + '" height="' + n(S - w) + '" fill="none" stroke="' + ink + '" stroke-width="' + n(w) + '"/>' +
        line(x + h, y, x + h, y + S, ink, w) + line(x, y + h, x + h + gp[0], y + h, ink, w) + line(x + h + gp[1], y + h, x + S, y + h, ink, w) +
        room("door", x + h, y, h, ink, bg, w * 0.7), ids && "Walls"); }
    return s;
  }

  // ---------- Walk In: the two words on two walls of a room ----------
  // o: font, w,h (canvas), mode 'in' (inside corner: ends big, middle small) | 'out' (outside corner), turn -1..1, eye -1..1, depth 0..1,
  //    gap 0..1.5 (x cap height), track (em), stretch (ROOM as long as DRAWING), pad (fraction), ink, bg, lines (room lines), ids
  function walk(o) {
    var f = F[o.font], cap = f.cap, tr = (o.track || 0) * 1000, mode = o.mode || "in";
    function lay(word, kx) {
      var gs = [], x0 = 1e9, x1 = -1e9;
      for (var i = 0; i < word.length; i++) { var g = f.g[word[i]], ox = kx[i] + i * tr; gs.push({ ch: word[i], g: g, ox: ox }); x0 = Math.min(x0, ox + g.b[0]); x1 = Math.max(x1, ox + g.b[2]); }
      return { gs: gs, x0: x0, x1: x1, L: x1 - x0 };
    }
    var A = lay("DRAWING", f.k1), B = lay("ROOM", f.k2), kB = o.stretch ? A.L / B.L : 1;
    var a = (45 + (o.turn || 0) * 28) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), gap = (o.gap == null ? 0.18 : o.gap) * cap;
    var uL = mode === "in" ? [-ca, -sa] : [-ca, sa], uR = mode === "in" ? [sa, -ca] : [sa, ca];
    var sMaxL = gap + A.L, sMaxR = gap + B.L * kB, q = Math.max(sMaxL * sa, sMaxR * ca), dk = o.depth == null ? 0.5 : o.depth, rho = 1.08 + dk * dk * 4.5;
    var Dc = mode === "in" ? rho * q / (rho - 1) : q / (rho - 1), cy = (o.eye || 0) * cap * 0.85;
    function P(u, s, Y) { var X = s * u[0], Z = Dc + s * u[1]; return [X / Z, -(Y - cy) / Z]; }
    function mapper(wall, word, ox) { // flat glyph point -> screen
      return function (px, py) { var xw = px + ox, Y = -py - cap / 2, s;
        if (wall === "L") s = gap + (word.x1 - xw); else s = gap + (xw - word.x0) * kB;
        return P(wall === "L" ? uL : uR, s, Y); };
    }
    var bb = [1e9, 1e9, -1e9, -1e9], polys = [];
    function grow(p) { if (p[0] < bb[0]) bb[0] = p[0]; if (p[1] < bb[1]) bb[1] = p[1]; if (p[0] > bb[2]) bb[2] = p[0]; if (p[1] > bb[3]) bb[3] = p[1]; }
    function mapGlyph(gl, M) {
      var segs = parse(gl.d), out = [], px = 0, py = 0;
      segs.forEach(function (s) {
        if (s[0] === "M") { var p = M(s[1], s[2]); out.push(["M", p]); grow(p); px = s[1]; py = s[2]; }
        else if (s[0] === "L") { var p2 = M(s[1], s[2]); out.push(["L", p2]); grow(p2); px = s[1]; py = s[2]; }
        else if (s[0] === "C") {
          var P0 = [px, py], P1 = [s[1], s[2]], P2 = [s[3], s[4]], P3 = [s[5], s[6]], len = Math.hypot(P3[0] - P0[0], P3[1] - P0[1]) + Math.hypot(P1[0] - P0[0], P1[1] - P0[1]);
          var nn = len > cap * 0.5 ? 3 : len > cap * 0.15 ? 2 : 1;
          for (var k = 0; k < nn; k++) { // de Casteljau piece [t0,t1]
            var t0 = k / nn, t1 = (k + 1) / nn, Q = sub(P0, P1, P2, P3, t0, t1);
            var c1 = M(Q[1][0], Q[1][1]), c2 = M(Q[2][0], Q[2][1]), e = M(Q[3][0], Q[3][1]); out.push(["C", c1, c2, e]); grow(c1); grow(c2); grow(e);
          }
          px = s[5]; py = s[6];
        } else out.push(["Z"]);
      });
      return out;
    }
    var parts = [];
    A.gs.forEach(function (g) { if (g.g.d) parts.push({ w: "DRAWING", ch: g.ch, segs: mapGlyph(g.g, mapper("L", A, g.ox)) }); });
    B.gs.forEach(function (g) { if (g.g.d) parts.push({ w: "ROOM", ch: g.ch, segs: mapGlyph(g.g, mapper("R", B, g.ox)) }); });
    var extra = [];
    if (o.lines) { var top = cap / 2, bot = -cap / 2, eL = sMaxL * 1.12, eR = sMaxR * 1.12;
      [[uL, eL], [uR, eR]].forEach(function (w) { extra.push([P(w[0], 0, top), P(w[0], w[1], top)]); extra.push([P(w[0], 0, bot), P(w[0], w[1], bot)]); });
      extra.push([P(uL, 0, top * 1.25), P(uL, 0, bot * 1.25)]);
      extra.forEach(function (ln) { grow(ln[0]); grow(ln[1]); }); }
    var W = o.w, H = o.h, pad = o.pad == null ? 0.08 : o.pad, bw = bb[2] - bb[0], bh = bb[3] - bb[1];
    var k = Math.min(W * (1 - 2 * pad) / bw, H * (1 - 2 * pad) / bh), ox = W / 2 - (bb[0] + bw / 2) * k, oy = H / 2 - (bb[1] + bh / 2) * k;
    function X(p) { return n(p[0] * k + ox) + " " + n(p[1] * k + oy); }
    var ink = o.ink || C.ink, s = o.bg ? rect(0, 0, W, H, o.bg, o.ids && "Background") : "", gA = "", gB = "";
    parts.forEach(function (pt, i) {
      var d = pt.segs.map(function (sg) { return sg[0] === "Z" ? "Z" : sg[0] === "C" ? "C" + X(sg[1]) + " " + X(sg[2]) + " " + X(sg[3]) : sg[0] + X(sg[1]); }).join("");
      var el = '<path' + idA(o.ids ? pt.w + "_" + (i + 1) + "_" + pt.ch : null) + ' d="' + d + '"/>';
      if (pt.w === "DRAWING") gA += el; else gB += el;
    });
    s += grp(gA, o.ids && "DRAWING", ' fill="' + ink + '"') + grp(gB, o.ids && "ROOM", ' fill="' + ink + '"');
    if (extra.length) s += grp(extra.map(function (ln) { return '<path d="M' + X(ln[0]) + "L" + X(ln[1]) + '"/>'; }).join(""), o.ids && "Room_lines", ' fill="none" stroke="' + ink + '" stroke-width="' + n(Math.max(0.75, W / 900)) + '"');
    return { svg: s, w: W, h: H, scale: k };
  }
  function sub(P0, P1, P2, P3, t0, t1) { // control points of the cubic between t0 and t1
    function at(t) { var u = 1 - t; return [u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * P3[0], u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * P3[1]]; }
    function dv(t) { var u = 1 - t; return [3 * u * u * (P1[0] - P0[0]) + 6 * u * t * (P2[0] - P1[0]) + 3 * t * t * (P3[0] - P2[0]), 3 * u * u * (P1[1] - P0[1]) + 6 * u * t * (P2[1] - P1[1]) + 3 * t * t * (P3[1] - P2[1])]; }
    var A = at(t0), D = at(t1), d0 = dv(t0), d1 = dv(t1), h = (t1 - t0) / 3;
    return [A, [A[0] + d0[0] * h, A[1] + d0[1] * h], [D[0] - d1[0] * h, D[1] - d1[1] * h], D];
  }

  return { init: init, C: C, F: function () { return F; }, T: function () { return T; }, n: n, rect: rect, line: line, grp: grp, svg: svg, txt: txt, textW: textW,
           placeFit: placeFit, placeCap: placeCap, pathAt: pathAt, grid: grid, mono: mono, room: room, walk: walk, drawnAt: drawnAt, sketch: sketch, cellOf: cellOf, WORD: WORD, rng: rng };
})();
if (typeof module !== "undefined") module.exports = DR2;

// Drawing Room, round 2: invitations built on the room grid, the guests' starting sheet, and the Walk In flyer (uses DR2)
var FLY = (function () {
  var C = DR2.C, n = DR2.n, rect = DR2.rect, txt = DR2.txt;
  function look(L) {
    var dark = L.bg === "ink";
    return { fonts: L.fonts, fit: L.fit || "fill", wallK: L.wallK == null ? 0.026 : L.wallK, empty: L.empty || "none", drawn: L.drawn,
      bg: dark ? C.ink : (C[L.bg] || L.bg || C.paper), ink: dark ? C.paper : C.ink, soft: dark ? "#9C968B" : "#6F695F", dim: dark ? "#4A463F" : "#C4BEB3" };
  }
  function wallsFor(cells, x0, y0, c, ink, w, skipRow) { // walls around merged cells; collinear pieces joined
    var H = {}, V = {}, s = "";
    cells.forEach(function (k) {
      for (var i = 0; i < k.w; i++) { if (k.row !== skipRow) H[k.row + "," + (k.col + i)] = 1; H[(k.row + k.h) + "," + (k.col + i)] = 1; }
      for (var j = 0; j < k.h; j++) { V[k.col + "," + (k.row + j)] = 1; V[(k.col + k.w) + "," + (k.row + j)] = 1; }
    });
    function runs(M, horiz) {
      var by = {}; Object.keys(M).forEach(function (key) { var p = key.split(",").map(Number); (by[p[0]] = by[p[0]] || []).push(p[1]); });
      Object.keys(by).forEach(function (a) { var xs = by[a].sort(function (p, q) { return p - q; }), st = xs[0], pv = xs[0];
        for (var i = 1; i <= xs.length; i++) { if (i < xs.length && xs[i] === pv + 1) { pv = xs[i]; continue; }
          s += horiz ? DR2.line(x0 + st * c, y0 + a * c, x0 + (pv + 1) * c, y0 + a * c, ink, w, "square") : DR2.line(x0 + a * c, y0 + st * c, x0 + a * c, y0 + (pv + 1) * c, ink, w, "square");
          if (i < xs.length) { st = xs[i]; pv = xs[i]; } } });
    }
    runs(H, true); runs(V, false); return s;
  }
  function cellTxt(x, y, c, w, label, lines, L, labelInk) {
    var i = c * 0.075, s = "", ts = c * 0.077, mw = w * c - 2 * i, by = y + c * 0.31;
    if (label) s += txt(label, x + i, y + c * 0.15, c * 0.06, labelInk || L.soft, null, mw);
    lines.forEach(function (id) { if (id === "") { by += c * 0.07; return; } s += txt(id, x + i, by, ts, L.ink, null, mw); by += c * 0.12; });
    return s;
  }
  function tagCell(x, y, c, w, L) {
    var i = c * 0.075, sz = c * 0.15, mw = w * c - 2 * i;
    return txt("tag1", x + i, y + c * 0.3, sz, L.ink, null, mw) + txt("tag2", x + i, y + c * 0.48, sz, L.ink, null, mw) + txt("tag3", x + i, y + c * 0.66, sz, L.ink, null, mw);
  }
  // kind: A floor plan (one evening), B this month's room, C the season. fmt: letter (612 x 792 pt) or post (1080 x 1350 px)
  function plan(o) {
    var L = look(o.look), post = o.fmt === "post", W = post ? 1080 : 612, H = post ? 1350 : 792, c = post ? 255 : 135, x0 = post ? 30 : 36, y0 = post ? 37.5 : 36;
    var wall = Math.max(c * L.wallK, post ? 1.4 : 0.6), ids = o.ids, s = rect(0, 0, W, H, L.bg, ids && "Background"), T = "";
    var g = { x: x0, y: y0, c: c, fonts: L.fonts, fit: L.fit, ink: L.ink, wall: L.wallK > 0 ? wall : 0, empty: L.empty, ids: ids, drawn: L.drawn };
    if (o.kind === "B") { g.hot = o.hot || 0; g.dim = L.dim; g.hotBg = L.ink; g.hotInk = L.bg; }
    if (o.kind === "C") { g.fit = "fill"; g.box = [0, -0.08, 0.5, 0.44]; }
    s += DR2.grid(g);
    if (o.kind === "C") for (var li = 0; li < 11; li++) { var cc = DR2.cellOf(li), cx = x0 + cc[0] * c + c * 0.075, cy = y0 + cc[1] * c;
      T += txt("c_m" + li, cx, cy + c * 0.8, c * 0.062, L.ink) + txt("c_t" + li, cx, cy + c * 0.9, c * 0.062, L.soft, null, c * 0.85); }
    var cells, wl = L.wallK > 0 ? wall : 0;
    if (o.kind === "B") {
      cells = [{ col: 0, row: 3, w: 4, h: 2 }];
      var bx = x0 + c * 0.075, top = y0 + 3 * c;
      T += txt("b_no", bx, top + c * 0.15, c * 0.06, L.soft) + txt("s_topic", bx, top + c * 0.5, c * 0.3, L.ink, null, 4 * c - c * 0.15);
      if (o.tag) T += txt("tag", bx, top + c * 0.72, c * 0.1, L.ink, null, 4 * c - c * 0.15);
      T += txt("bg_when", bx, top + c * 1.62, c * 0.077, L.ink) + txt("bg_where", bx, top + c * 1.74, c * 0.077, L.ink) + txt("bg_bring", bx, top + c * 1.86, c * 0.077, L.soft);
    } else {
      cells = [{ col: 0, row: 3, w: 1, h: 1 }, { col: 1, row: 3, w: 1, h: 1 }, { col: 2, row: 3, w: 1, h: 1 }, { col: 3, row: 3, w: 1, h: 1 }, { col: 0, row: 4, w: 2, h: 1 }, { col: 2, row: 4, w: 2, h: 1 }];
      var y3 = y0 + 3 * c, y4 = y0 + 4 * c, A = o.kind === "A";
      T += cellTxt(x0, y3, c, 1, A ? "a_lwhen" : "c_year", A ? ["a_when1", "a_when2"] : ["c_when1", "a_when2"], L);
      T += cellTxt(x0 + c, y3, c, 1, "a_lwhere", ["a_where1", "a_where2"], L);
      T += cellTxt(x0 + 2 * c, y3, c, 1, "a_ltopic", A ? ["a_topic1", "a_topic2"] : ["c_topic1", "c_topic2"], L);
      T += cellTxt(x0 + 3 * c, y3, c, 1, "a_lbring", ["a_bring1", "a_bring2"], L);
      T += cellTxt(x0, y4, c, 2, "a_lafter", ["a_after1", "a_after2", "", "a_after3", "a_after4"], L);
      if (o.tag) T += tagCell(x0 + 2 * c, y4, c, 2, L);
    }
    if (wl) s += DR2.grp(wallsFor(cells, x0, y0, c, L.ink, wl, 3), ids && "Walls_invitation");
    if (!post && o.kind !== "B") T += txt(o.kind === "A" ? "a_foot" : "c_foot1", x0, y0 + 5 * c + 27, 8.5, L.soft, null, 4 * c);
    s += DR2.grp(T, ids && "Text_outlined");
    return { body: s, w: W, h: H };
  }
  function email(o) { // 600 px wide header: only the logo is an image
    var L = look(o.look), c = 135, m = 30, W = 600, H = 3 * c + 2 * m;
    var body = rect(0, 0, W, H, L.bg, o.ids && "Background") + DR2.grid({ x: m, y: m, c: c, fonts: L.fonts, fit: L.fit, ink: L.ink, wall: L.wallK > 0 ? Math.max(c * L.wallK, 0.6) : 0, empty: L.empty, ids: o.ids, drawn: L.drawn });
    return { body: body, w: W, h: H };
  }
  // the guest's starting sheet: the month's letter as faint outlines in five typefaces, folded in thirds like an exquisite corpse
  function sheet(o) {
    var W = 612, H = 792, ch = o.ch || "D", fonts = o.fonts || ["rockwell", "didot", "futurab", "onyx", "romieb"], names = o.names || ["s_n1", "s_n2", "s_n3", "s_n4", "s_n5"];
    var ink = C.ink, soft = "#6F695F", faint = "#BDB7AC", ids = o.ids, m = 48, sq = 456, sx = (W - sq) / 2, sy = 112, s = rect(0, 0, W, H, C.white, ids && "Background");
    var T = txt("s_title", m, 64, 15, ink) + txt("s_no", m, 83, 9.5, soft);
    var room = '<rect x="' + sx + '" y="' + sy + '" width="' + sq + '" height="' + sq + '" fill="none" stroke="' + ink + '" stroke-width="1.5"/>';
    var guide = "", cap = sq * 0.62;
    fonts.forEach(function (f, i) { var p = DR2.placeCap(f, ch, W / 2, sy + sq / 2 + cap / 2, cap, sq * 0.84);
      guide += '<path transform="translate(' + n(p.x) + ' ' + n(p.y) + ') scale(' + (Math.round(p.s * 1e4) / 1e4) + ')" d="' + p.d + '" fill="none" stroke="' + faint + '" stroke-width="' + n(0.8 / p.s) + '"/>'; });
    var folds = "";
    [1, 2].forEach(function (k) { var y = sy + sq * k / 3;
      folds += '<line x1="' + sx + '" y1="' + n(y) + '" x2="' + (sx + sq) + '" y2="' + n(y) + '" stroke="' + soft + '" stroke-width="0.6" stroke-dasharray="4 4"/>' + DR2.line(sx - 18, y, sx - 6, y, soft, 0.6) + DR2.line(sx + sq + 6, y, sx + sq + 18, y, soft, 0.6);
      T += txt("s_fold", sx - 20, y + 3, 7.5, soft, "end"); });
    var spec = "", sw = sq / 5;
    fonts.forEach(function (f, i) { var cx = sx + sw * i + sw / 2, p = DR2.placeCap(f, ch, cx, sy + sq + 52, 26, sw * 0.6);
      spec += DR2.pathAt(p, ink); T += txt(names[i], cx, sy + sq + 68, 8, soft, "middle"); });
    T += txt("s_topic", m, 666, 17, ink) + txt("s_b0", m, 688, 9.5, ink) + txt("s_b1", m, 703, 9.5, soft) + txt("s_b2", m, 718, 9.5, soft);
    s += DR2.grp(room, ids && "Room") + DR2.grp(guide, ids && "Letter_guides") + DR2.grp(folds, ids && "Folds") + DR2.grp(spec, ids && "Specimens") + DR2.grp(T, ids && "Text_outlined");
    return { body: s, w: W, h: H };
  }
  // Walk In flyer, Letter: the logo across the top, the room in the middle, the facts at the bottom
  function walkFly(o) {
    var W = 612, H = 792, m = 40, sp = o.spec, old = sp.era === "old", ink = sp.ink, ids = o.ids, set = o.set || {};
    var soft = sp.bg === C.red ? ink : (sp.bg === C.ink ? "#9C968B" : "#6F695F");
    var r = DR2.walk({ font: sp.font, w: W - 2 * m, h: 250, mode: set.mode, turn: set.turn, eye: set.eye, depth: set.depth, gap: set.gap, track: set.track, stretch: set.stretch, lines: set.lines, pad: 0.02, ink: ink, ids: ids });
    var s = rect(0, 0, W, H, sp.bg, ids && "Background") + '<g' + (ids ? ' id="Logo"' : "") + ' transform="translate(' + m + ' 52)">' + r.svg + '</g>', T = "";
    if (o.tag) T += txt(old ? "b_tag" : "tag", m, 340, old ? 16 : 14, ink);
    if (old) {
      T += txt("w_when", m, 556, 19, ink) + txt("w_time", m, 580, 19, ink) + txt("w_where1", m, 610, 12, ink) + txt("w_where2", m, 626, 12, ink);
      T += txt("w_b1", m, 656, 10, ink) + txt("w_b2", m, 670, 10, ink) + txt("w_ah", m, 700, 10, ink) + txt("w_a1", m, 715, 9, ink, null, W - 2 * m) + txt("w_a2", m, 728, 9, ink, null, W - 2 * m);
    } else {
      T += txt("m_when1", m, 556, 17, ink) + txt("m_when2", m, 578, 17, ink) + txt("a_where1", m, 608, 11, ink) + txt("m_where2", m, 623, 11, ink);
      T += txt("m_bring1", m, 652, 9.5, ink) + txt("m_bring2", m, 665, 9.5, ink) + txt("m_bring3", m, 678, 9.5, ink);
      T += txt("a_lafter", m, 704, 8.5, soft) + txt("a_after1", m, 718, 9, ink) + txt("a_after2", m, 730, 9, soft) + txt("a_after3", m, 744, 9, ink) + txt("a_after4", m, 756, 9, soft);
    }
    s += DR2.grp(T, ids && "Text_outlined");
    return { body: s, w: W, h: H };
  }
  return { look: look, plan: plan, email: email, sheet: sheet, walkFly: walkFly };
})();
