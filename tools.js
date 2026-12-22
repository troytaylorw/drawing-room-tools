// Drawing Room: what the buttons and sliders do.
// The angle tool's starting position is A0 below (font, colors, turn, eye, depth...). Colors are hex codes, like "#E4432B". Values run from -1 to 1 for turn and eye, 0 to 1 for depth.
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const slug = s => String(s).replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const f2 = v => (Math.round(v * 100) / 100).toFixed(2);
  const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';
  const C = DR2.C;
  const WALLK = { bold: 0.026, medium: 0.014, fine: 0.008, none: 0 };
  const DRAWN = { 0: "line", 1: "solid", 2: "double", 3: "hatch", 4: "line", 5: "hatch", 6: "double", 7: "solid", 8: "line", 9: "double", 10: "hatch" };
  const MONOSTYLE = { none: "check", door: "door", hatch: "hatch", dots: "dots", color: "color" };
  const HEX = /^#[0-9a-f]{6}$/i, hex = (v, d) => HEX.test(v || "") ? v.toUpperCase() : d;
  const A0 = { font: "poplar", bgC: "#E4432B", inkC: "#17140F", mode: "in", turn: 0, eye: 0, depth: 0.5, gap: 0.18, track: 0, stretch: false, lines: false };
  // ---------- What someone sees the first time they open the page (or after Start over) ----------
  // The set decides the starting typefaces, letter size, walls, background and letter colors (see sets.js).
  const START = { set: "today", empty: "none", roomC: "#E4432B", check: false, pool: "all" };
  const S = Object.assign({ fonts: [], lock: Array(11).fill(false), sel: 0, fit: "cap", walls: "fine", bgC: "#FBF9F4", inkC: "#17140F" }, START);
  const A = Object.assign({}, A0);
  const FD = window.DRAWING_ROOM_FONTS, TX = window.DRAWING_ROOM_TEXT;
  const IDS = Object.keys(FD), OLD = IDS.filter(id => FD[id].e === "old"), NEW = IDS.filter(id => FD[id].e === "new");
  DR2.init(FD, TX);

  let tt = 0;
  function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 1900); }
  async function copy(text, what) { try { await navigator.clipboard.writeText(text); toast("Copied " + what); } catch (e) { toast("Copying isn’t allowed here"); } }
  const withDesc = (svg, d) => svg.replace(/(<svg[^>]*>)/, "$1<desc>" + esc(d) + "</desc>");
  function save(name, text) { const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" })), a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
  const radio = (name, v) => { const el = document.querySelector(`input[name="${name}"][value="${v}"]`); if (el) el.checked = true; };
  function remember() { try { localStorage.setItem("drawing-room-tools-v3", JSON.stringify({ S, A })); } catch (e) {} }

  // ---------- letter studio ----------
  const pool = () => S.pool === "old" ? OLD : S.pool === "new" ? NEW : IDS;
  function loadSet(id) { const st = FIGS.setById(id); if (!st) return; S.set = id; S.fonts = st.fonts.slice(); S.lock = Array(11).fill(false); S.fit = st.fit; S.walls = st.wall >= 0.02 ? "bold" : st.wall >= 0.012 ? "medium" : "fine"; S.bgC = hex(st.bg, "#FBF9F4"); S.inkC = hex(st.ink, "#17140F"); }
  function step(li, dir) { const P = pool(); let i = P.indexOf(S.fonts[li]); i = i < 0 ? (dir > 0 ? 0 : P.length - 1) : (i + dir + P.length) % P.length; S.fonts[li] = P[i]; S.set = "custom"; }
  function shuffle() { const P = pool(), used = new Set(S.fonts.filter((_, i) => S.lock[i])); for (let li = 0; li < 11; li++) { if (S.lock[li]) continue; let pick, n = 0; do { pick = P[Math.floor(Math.random() * P.length)]; } while (used.has(pick) && ++n < 60); used.add(pick); S.fonts[li] = pick; } S.set = "custom"; }
  function studio(ids) {
    const c = 150, m = c * 0.35, W = 4 * c + 2 * m, H = 3 * c + 2 * m;
    const b = DR2.rect(0, 0, W, H, S.bgC, ids && "Logo_Background") + DR2.grid({ noBg: true, x: m, y: m, c, fonts: S.fonts, fit: S.fit, ink: S.inkC, bg: S.bgC, wall: c * WALLK[S.walls], empty: S.empty, roomC: S.roomC, check: S.check, ids });
    return { svg: DR2.svg(W, H, b, ids ? "" : "Drawing Room in twelve rooms"), body: b, W, H, c, m };
  }
  function drawStudio() {
    const r = studio(false), hits = $("#st-hits");
    $("#st-art").innerHTML = r.svg;
    if (!hits.children.length) hits.innerHTML = S.fonts.map((_, li) => `<button type="button" data-li="${li}"></button>`).join("");
    $$("button", hits).forEach(btn => {
      const li = +btn.dataset.li, cc = DR2.cellOf(li), s = btn.style;
      s.left = (r.m + cc[0] * r.c) / r.W * 100 + "%"; s.top = (r.m + cc[1] * r.c) / r.H * 100 + "%"; s.width = r.c / r.W * 100 + "%"; s.height = r.c / r.H * 100 + "%";
      btn.setAttribute("aria-current", S.hi && li === S.sel ? "true" : "false");
      btn.setAttribute("aria-label", `${DR2.WORD[li]} in ${FD[S.fonts[li]].n}${S.lock[li] ? ", locked" : ". Next typeface"}`);
    });
    $("#st-now").innerHTML = `<b>${DR2.WORD[S.sel]}</b>${esc(FD[S.fonts[S.sel]].n)}${S.lock[S.sel] ? ' <span class="mut">· locked</span>' : ""}`;
    const lk = $("#st-lock"); lk.setAttribute("aria-pressed", S.lock[S.sel] ? "true" : "false"); lk.textContent = S.lock[S.sel] ? "Locked" : "Lock this letter";
    $("#st-mono").innerHTML = DR2.svg(96, 96, DR2.mono({ s: 96, style: MONOSTYLE[S.empty], D: S.fonts[0], R: S.fonts[7], bg: S.bgC, ink: S.inkC, roomC: S.roomC }), "Monogram from the D and R");
    $('.chip[data-to="st-roomc"]').closest(".colors").hidden = S.empty !== "color"; if (S.empty !== "color" && CP.id === "st-roomc") closePanel();
    markSwatches();
    $("#st-list").innerHTML = S.fonts.map((id, li) => `<li><button type="button" data-li="${li}"${li === S.sel ? ' class="on" aria-current="true"' : ""}><b>${DR2.WORD[li]}</b>${esc(FD[id].n)}${S.lock[li] ? " (locked)" : ""}</button></li>`).join("");
    $("#st-set").value = S.set;
    remember();
  }
  // The download: the logo and the small icon side by side in one SVG, each on its own background rectangle,
  // so in Illustrator both rectangles can become artboards (Object > Artboards > Convert to Artboards).
  // The icon sits on a panel as tall as the logo, with the logo's margin, and the typeface list (live text) goes below it.
  function studioFile() {
    const r = studio(true), m = r.m, I = 300, gap = 80, IW = I + 2 * m, ix = r.W + gap, W = ix + IW, H = r.H;
    const icon = DR2.mono({ s: I, style: MONOSTYLE[S.empty], D: S.fonts[0], R: S.fonts[7], bg: S.bgC, ink: S.inkC, roomC: S.roomC, ids: true }).replace(/ id="Background"/, ' id="Square"').replace(/ id="/g, ' id="Icon_');
    const lh = 14.5, y0 = r.H - m - 10 * lh;
    const list = S.fonts.map((id, li) => `<text x="${m}" y="${(y0 + li * lh).toFixed(1)}"><tspan font-weight="700">${DR2.WORD[li]}</tspan><tspan x="${m + 16}">${esc(FD[id].n)}</tspan></text>`).join("");
    return DR2.svg(W, H, `<g id="Logo">${r.body}</g><g id="Icon" transform="translate(${ix} 0)">${DR2.rect(0, 0, IW, H, S.bgC, "Icon_Background")}<g transform="translate(${m} ${m})">${icon}</g><g id="Typefaces" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="10.5" fill="${S.inkC}">${list}</g></g>`, "");
  }
  const fontList = () => ["Drawing Room, twelve rooms"].concat(S.fonts.map((id, li) => `${DR2.WORD[li]}  ${FD[id].n}`), [`Letter size: ${S.fit === "fill" ? "fill the room" : "same height"}. Walls: ${S.walls}. Empty room: ${S.empty}${S.empty === "color" ? " " + S.roomC : ""}. Background: ${S.bgC}${S.check ? ", checkerboard" : ""}. Letters and walls: ${S.inkC}.`]).join("\n");

  // ---------- angle tool ----------
  function angleSVG(ids) { const r = DR2.walk({ font: A.font, w: 1200, h: 540, mode: A.mode, turn: A.turn, eye: A.eye, depth: A.depth, gap: A.gap, track: A.track, stretch: A.stretch, lines: A.lines, pad: 0.07, ink: A.inkC, bg: A.bgC, ids }); return DR2.svg(1200, 540, r.svg, ids ? "" : "Drawing Room in perspective, in " + FD[A.font].n); }
  const settings = () => `${FD[A.font].n} · turn ${f2(A.turn)} · eye level ${f2(A.eye)} · depth ${f2(A.depth)} · corner space ${f2(A.gap)} · letter spacing ${f2(A.track)} · ${A.mode === "in" ? "walls go away" : "corner comes forward"} · background ${A.bgC} · letters ${A.inkC}${A.lines ? " · room lines" : ""}${A.stretch ? " · ROOM stretched" : ""}`;
  function drawAngle() { $("#a-art").innerHTML = angleSVG(false); $("#a-read").textContent = settings(); markSwatches(); remember(); }
  let raf = 0; const soon = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; drawAngle(); }); };
  function syncAngle() { $("#a-font").value = A.font; ["turn", "eye", "depth", "gap", "track"].forEach(k => { $("#a-" + k).value = A[k]; }); radio("a-mode", A.mode); $("#a-lines").checked = A.lines; $("#a-stretch").checked = A.stretch; }
  function syncStudio() { radio("st-pool", S.pool); radio("st-fit", S.fit); radio("st-walls", S.walls); radio("st-empty", S.empty); $("#st-check").checked = S.check; }

  // ---------- colors: each color row (its chip and preset swatches) is tied to one state value ----------
  const PICK = { "st-bgc": [S, "bgC", () => drawStudio()], "st-inkc": [S, "inkC", () => drawStudio()], "st-roomc": [S, "roomC", () => drawStudio()], "a-bgc": [A, "bgC", () => soon()], "a-inkc": [A, "inkC", () => soon()] };
  function markSwatches() { Object.keys(PICK).forEach(id => { const [o, k] = PICK[id], chip = $(`.chip[data-to="${id}"]`); if (chip) { chip.style.setProperty("--c", o[k]); chip.querySelector("span").textContent = o[k]; } $$(`.sw[data-to="${id}"]`).forEach(b => b.setAttribute("aria-pressed", b.dataset.c.toUpperCase() === o[k].toUpperCase() ? "true" : "false")); }); }
  function setColor(id, v, fromPanel) { const [o, k, redraw] = PICK[id]; o[k] = hex(v, o[k]); redraw(); if (!fromPanel && CP.id === id) { fromHex(o[k]); paint(); } }

  // ---------- the color panel: a saturation/brightness field, a hue slider, hex and RGB boxes ----------
  const CP = { id: null, h: 0, s: 0, v: 0, old: "#000000" }, panel = $("#cpanel"), svEl = $(".sv", panel), hueEl = $(".hue", panel);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const toRgb = hx => [1, 3, 5].map(i => parseInt(hx.slice(i, i + 2), 16));
  const toHex = rgb => "#" + rgb.map(x => clamp(Math.round(x), 0, 255).toString(16).padStart(2, "0")).join("").toUpperCase();
  function hsvRgb(h, s, v) { const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5) * 255, f(3) * 255, f(1) * 255]; }
  function fromHex(hx) { const [r, g, b] = toRgb(hx).map(x => x / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = CP.h;
    if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    CP.h = h; CP.s = mx ? d / mx : 0; CP.v = mx; }
  const cur = () => toHex(hsvRgb(CP.h, CP.s, CP.v));
  function paint() { const hx = cur(), rgb = toRgb(hx);
    panel.style.setProperty("--h", `hsl(${CP.h},100%,50%)`);
    Object.assign($(".svk", panel).style, { left: CP.s * 100 + "%", top: (1 - CP.v) * 100 + "%", background: hx });
    $(".huek", panel).style.left = CP.h / 360 * 100 + "%";
    svEl.setAttribute("aria-valuetext", `saturation ${Math.round(CP.s * 100)}%, brightness ${Math.round(CP.v * 100)}%`); hueEl.setAttribute("aria-valuenow", Math.round(CP.h));
    [[".cx", hx], [".cr", rgb[0]], [".cg", rgb[1]], [".cb", rgb[2]]].forEach(([s, v]) => { const el = $(s, panel); if (document.activeElement !== el) el.value = v; });
    $(".old", panel).style.background = CP.old; $(".new", panel).style.background = hx; }
  function push() { paint(); setColor(CP.id, cur(), true); }
  function openPanel(id) { if (CP.id === id) return closePanel(); closePanel(); const chip = $(`.chip[data-to="${id}"]`), [o, k] = PICK[id];
    CP.id = id; CP.old = o[k]; fromHex(o[k]); chip.closest(".colors").appendChild(panel); panel.hidden = false; chip.setAttribute("aria-expanded", "true"); paint(); }
  function closePanel() { if (!CP.id) return; const chip = $(`.chip[data-to="${CP.id}"]`); if (chip) chip.setAttribute("aria-expanded", "false"); panel.hidden = true; CP.id = null; }
  function drag(el, fn) { el.addEventListener("pointerdown", e => { try { el.setPointerCapture(e.pointerId); } catch (x) {} el.focus(); fn(e); const mv = ev => fn(ev), up = () => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerup", up); }; el.addEventListener("pointermove", mv); el.addEventListener("pointerup", up); }); }
  drag(svEl, e => { const r = svEl.getBoundingClientRect(); CP.s = clamp((e.clientX - r.left) / r.width, 0, 1); CP.v = 1 - clamp((e.clientY - r.top) / r.height, 0, 1); push(); });
  drag(hueEl, e => { const r = hueEl.getBoundingClientRect(); CP.h = clamp((e.clientX - r.left) / r.width, 0, 1) * 359.9; push(); });
  svEl.addEventListener("keydown", e => { const d = e.shiftKey ? 0.1 : 0.01, m = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] }[e.key]; if (!m) return; e.preventDefault(); CP.s = clamp(CP.s + m[0], 0, 1); CP.v = clamp(CP.v + m[1], 0, 1); push(); });
  hueEl.addEventListener("keydown", e => { const d = e.shiftKey ? 10 : 1, m = { ArrowLeft: -d, ArrowDown: -d, ArrowRight: d, ArrowUp: d }[e.key]; if (m == null) return; e.preventDefault(); CP.h = (CP.h + m + 360) % 360; push(); });
  $(".cx", panel).addEventListener("input", e => { let v = e.target.value.trim(); if (v[0] !== "#") v = "#" + v; if (HEX.test(v)) { fromHex(v.toUpperCase()); push(); } });
  [".cr", ".cg", ".cb"].forEach(s => $(s, panel).addEventListener("input", () => { const rgb = [".cr", ".cg", ".cb"].map(q => clamp(+$(q, panel).value || 0, 0, 255)); fromHex(toHex(rgb)); push(); }));
  $(".cdone", panel).addEventListener("click", closePanel);
  panel.addEventListener("keydown", e => { if (e.key === "Escape") { const id = CP.id; closePanel(); const c = $(`.chip[data-to="${id}"]`); if (c) c.focus(); } });
  document.addEventListener("pointerdown", e => { if (CP.id && !e.target.closest(".cpanel, .chip, .sw")) closePanel(); });
  $$(".chip").forEach(b => b.addEventListener("click", () => openPanel(b.dataset.to)));

  // ---------- setup ----------
  $("#st-set").innerHTML = FIGS.SETS.map(st => `<option value="${st.id}">${esc(st.name)}</option>`).join("") + `<option value="custom">Your mix</option>`;
  const opt = list => list.map(id => `<option value="${id}">${esc(FD[id].n)}</option>`).join("");
  $("#a-font").innerHTML = `<optgroup label="Old school">${opt(OLD)}</optgroup><optgroup label="Today">${opt(NEW)}</optgroup>`;
  loadSet(START.set);
  try { const d = JSON.parse(localStorage.getItem("drawing-room-tools-v3") || "{}"); if (d.S) Object.assign(S, d.S); if (d.A) Object.assign(A, d.A); } catch (e) {}
  if (!Array.isArray(S.fonts) || S.fonts.length !== 11 || S.fonts.some(id => !FD[id])) loadSet(START.set);
  if (!FD[A.font]) A.font = A0.font;
  S.hi = false; // no red box until a room is clicked
  ["bgC", "inkC", "roomC"].forEach(k => { S[k] = hex(S[k], "#17140F"); }); A.bgC = hex(A.bgC, A0.bgC); A.inkC = hex(A.inkC, A0.inkC);
  if (!["none", "door", "hatch", "dots", "color"].includes(S.empty)) S.empty = "none";
  if (!Array.isArray(S.lock) || S.lock.length !== 11) S.lock = Array(11).fill(false);
  syncStudio(); syncAngle(); drawStudio(); drawAngle();

  $("#st-hits").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const li = +b.dataset.li; S.sel = li; S.hi = true; if (!S.lock[li]) step(li, e.shiftKey ? -1 : 1); drawStudio(); });
  $("#st-prev").addEventListener("click", () => { if (S.lock[S.sel]) return toast("This letter is locked"); S.hi = true; step(S.sel, -1); drawStudio(); });
  $("#st-next").addEventListener("click", () => { if (S.lock[S.sel]) return toast("This letter is locked"); S.hi = true; step(S.sel, 1); drawStudio(); });
  $("#st-lock").addEventListener("click", () => { S.hi = true; S.lock[S.sel] = !S.lock[S.sel]; drawStudio(); });
  $("#st-unlock").addEventListener("click", () => { S.lock = Array(11).fill(false); drawStudio(); });
  $("#st-shuffle").addEventListener("click", () => { shuffle(); drawStudio(); });
  $("#st-set").addEventListener("change", e => { if (e.target.value !== "custom") { loadSet(e.target.value); syncStudio(); } drawStudio(); });
  [["st-pool", "pool"], ["st-fit", "fit"], ["st-walls", "walls"], ["st-empty", "empty"]].forEach(([nm, k]) => $$(`input[name="${nm}"]`).forEach(r => r.addEventListener("change", e => { S[k] = e.target.value; drawStudio(); })));
  $("#st-check").addEventListener("change", e => { S.check = e.target.checked; drawStudio(); });
  $$(".sw").forEach(b => b.addEventListener("click", () => setColor(b.dataset.to, b.dataset.c)));
  $("#st-list").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; S.sel = +b.dataset.li; S.hi = true; drawStudio(); });
  $("#st-copy").addEventListener("click", () => copy(fontList(), "the list of typefaces"));
  $("#st-dl").addEventListener("click", () => save(`Drawing-Room_Twelve-Rooms_${S.set === "custom" ? "Mix" : slug(FIGS.setById(S.set).name)}.svg`, XML + withDesc(studioFile(), fontList() + "\nTwo pieces: the logo, and the small icon (D and R) with the list of typefaces below it. In Illustrator, select both background rectangles, then Object > Artboards > Convert to Artboards.")));
  ["turn", "eye", "depth", "gap", "track"].forEach(k => $("#a-" + k).addEventListener("input", e => { A[k] = +e.target.value; soon(); }));
  $$('input[name="a-mode"]').forEach(r => r.addEventListener("change", e => { A.mode = e.target.value; soon(); }));
  $("#a-lines").addEventListener("change", e => { A.lines = e.target.checked; soon(); });
  $("#a-stretch").addEventListener("change", e => { A.stretch = e.target.checked; soon(); });
  $("#a-font").addEventListener("change", e => { A.font = e.target.value; soon(); });
  const cycle = d => { const L = OLD.concat(NEW), i = L.indexOf(A.font); A.font = L[(i + d + L.length) % L.length]; $("#a-font").value = A.font; drawAngle(); };
  $("#a-prev").addEventListener("click", () => cycle(-1));
  $("#a-next").addEventListener("click", () => cycle(1));
  $("#a-reset").addEventListener("click", () => { ["mode", "turn", "eye", "depth", "gap", "track", "stretch", "lines"].forEach(k => { A[k] = A0[k]; }); syncAngle(); drawAngle(); });
  // Clicking anywhere else on the page (or pressing Escape) hides the red box, to look at the logo as a whole.
  const unhighlight = () => { if (S.hi) { S.hi = false; drawStudio(); } };
  document.addEventListener("pointerdown", e => { if (!e.target.closest("#st-hits, #st-prev, #st-next, #st-lock, #st-list, #st-now")) unhighlight(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !e.target.closest(".cpanel")) unhighlight(); });
  $("#st-start").addEventListener("click", () => { closePanel(); Object.assign(S, START, { sel: 0 }); loadSet(START.set); syncStudio(); drawStudio(); toast("Back to the start"); });
  $("#a-start").addEventListener("click", () => { closePanel(); Object.assign(A, A0); syncAngle(); drawAngle(); toast("Back to the start"); });
  $("#a-copy").addEventListener("click", () => copy(settings(), "the settings"));
  $("#a-dl").addEventListener("click", () => save(`Drawing-Room_Walk-In_${slug(FD[A.font].n)}.svg`, XML + withDesc(angleSVG(true), "Drawing Room, Walk In: " + settings())));
}
