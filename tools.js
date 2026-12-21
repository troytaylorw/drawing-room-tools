// Drawing Room: what the buttons and sliders do.
// The angle tool's starting position is A0 below (font, color, turn, eye, depth...). Values run from -1 to 1 for turn and eye, 0 to 1 for depth.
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
  const ACOL = { red: { bg: C.red, ink: C.ink }, cloth: { bg: C.cloth, ink: C.ink }, paper: { bg: C.paper, ink: C.ink }, white: { bg: C.white, ink: C.ink }, ink: { bg: C.ink, ink: C.paper } };
  const colorName = c => ({ [C.red]: "red", [C.cloth]: "cloth", [C.white]: "white", [C.ink]: "ink" }[c] || "paper");
  const MONOSTYLE = { none: "check", door: "door", hatch: "hatch", dots: "dots", key: "key", black: "neg", gray: "gray" };
  const A0 = { font: "birch", color: "red", mode: "in", turn: 0, eye: 0, depth: 0.5, gap: 0.18, track: 0, stretch: false, lines: false };
  const S = { set: "today", fonts: [], lock: Array(11).fill(false), sel: 0, pool: "all", fit: "cap", walls: "fine", empty: "none", bg: "paper", hand: "type", tag: false };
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
  function remember() { try { localStorage.setItem("drawing-room-tools", JSON.stringify({ S, A })); } catch (e) {} }

  // ---------- letter studio ----------
  const look = () => ({ fonts: S.fonts, fit: S.fit, wallK: WALLK[S.walls], empty: S.empty, bg: S.bg, drawn: S.hand === "drawn" ? DRAWN : null });
  const pool = () => S.pool === "old" ? OLD : S.pool === "new" ? NEW : IDS;
  function loadSet(id) { const st = FIGS.setById(id); if (!st) return; S.set = id; S.fonts = st.fonts.slice(); S.lock = Array(11).fill(false); S.fit = st.fit; S.walls = st.wall >= 0.02 ? "bold" : st.wall >= 0.012 ? "medium" : "fine"; S.bg = colorName(st.bg); }
  function step(li, dir) { const P = pool(); let i = P.indexOf(S.fonts[li]); i = i < 0 ? (dir > 0 ? 0 : P.length - 1) : (i + dir + P.length) % P.length; S.fonts[li] = P[i]; S.set = "custom"; }
  function shuffle() { const P = pool(), used = new Set(S.fonts.filter((_, i) => S.lock[i])); for (let li = 0; li < 11; li++) { if (S.lock[li]) continue; let pick, n = 0; do { pick = P[Math.floor(Math.random() * P.length)]; } while (used.has(pick) && ++n < 60); used.add(pick); S.fonts[li] = pick; } S.set = "custom"; }
  function studio(ids) {
    const L = FLY.look(look()), c = 150, m = c * 0.35, W = 4 * c + 2 * m, H = 3 * c + 2 * m + (S.tag ? c * 0.42 : 0);
    let b = DR2.rect(0, 0, W, H, L.bg, ids && "Background") + DR2.grid({ x: m, y: m, c, fonts: S.fonts, fit: S.fit, ink: L.ink, wall: c * L.wallK, empty: S.empty, ids, drawn: L.drawn });
    if (S.tag) b += DR2.grp(DR2.txt("tag", m, m + 3 * c + c * 0.36, c * 0.13, L.ink), ids && "Line_outlined");
    return { svg: DR2.svg(W, H, b, ids ? "" : "Drawing Room in twelve rooms"), W, H, c, m };
  }
  function drawStudio() {
    const r = studio(false), hits = $("#st-hits");
    $("#st-art").innerHTML = r.svg;
    if (!hits.children.length) hits.innerHTML = S.fonts.map((_, li) => `<button type="button" data-li="${li}"></button>`).join("");
    $$("button", hits).forEach(btn => {
      const li = +btn.dataset.li, cc = DR2.cellOf(li), s = btn.style;
      s.left = (r.m + cc[0] * r.c) / r.W * 100 + "%"; s.top = (r.m + cc[1] * r.c) / r.H * 100 + "%"; s.width = r.c / r.W * 100 + "%"; s.height = r.c / r.H * 100 + "%";
      btn.setAttribute("aria-current", li === S.sel ? "true" : "false");
      btn.setAttribute("aria-label", `${DR2.WORD[li]} in ${FD[S.fonts[li]].n}${S.lock[li] ? ", locked" : ". Next typeface"}`);
    });
    $("#st-now").innerHTML = `<b>${DR2.WORD[S.sel]}</b>${esc(FD[S.fonts[S.sel]].n)}${S.lock[S.sel] ? ' <span class="mut">· locked</span>' : ""}`;
    const lk = $("#st-lock"); lk.setAttribute("aria-pressed", S.lock[S.sel] ? "true" : "false"); lk.textContent = S.lock[S.sel] ? "Locked" : "Lock this letter";
    const L = FLY.look(look());
    $("#st-mono").innerHTML = DR2.svg(96, 96, DR2.mono({ s: 96, style: MONOSTYLE[S.empty], D: S.fonts[0], R: S.fonts[7], bg: L.bg, ink: L.ink }), "Monogram from the D and R");
    $("#st-list").innerHTML = S.fonts.map((id, li) => `<li><button type="button" data-li="${li}"${li === S.sel ? ' class="on" aria-current="true"' : ""}><b>${DR2.WORD[li]}</b>${esc(FD[id].n)}${S.lock[li] ? " (locked)" : ""}</button></li>`).join("");
    $("#st-set").value = S.set;
    remember();
  }
  const fontList = () => ["Drawing Room, twelve rooms"].concat(S.fonts.map((id, li) => `${DR2.WORD[li]}  ${FD[id].n}`), [`Letter size: ${S.fit === "fill" ? "fill the room" : "same height"}. Walls: ${S.walls}. Empty room: ${S.empty}. Background: ${S.bg}.`]).join("\n");

  // ---------- angle tool ----------
  function angleSVG(ids) { const col = ACOL[A.color], r = DR2.walk({ font: A.font, w: 1200, h: 540, mode: A.mode, turn: A.turn, eye: A.eye, depth: A.depth, gap: A.gap, track: A.track, stretch: A.stretch, lines: A.lines, pad: 0.07, ink: col.ink, bg: col.bg, ids }); return DR2.svg(1200, 540, r.svg, ids ? "" : "Drawing Room in perspective, in " + FD[A.font].n); }
  const settings = () => `${FD[A.font].n} · turn ${f2(A.turn)} · eye level ${f2(A.eye)} · depth ${f2(A.depth)} · corner space ${f2(A.gap)} · letter spacing ${f2(A.track)} · ${A.mode === "in" ? "walls go away" : "corner comes forward"} · ${A.color}${A.lines ? " · room lines" : ""}${A.stretch ? " · ROOM stretched" : ""}`;
  function drawAngle() { $("#a-art").innerHTML = angleSVG(false); $("#a-read").textContent = settings(); remember(); }
  let raf = 0; const soon = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; drawAngle(); }); };
  function syncAngle() { $("#a-font").value = A.font; ["turn", "eye", "depth", "gap", "track"].forEach(k => { $("#a-" + k).value = A[k]; }); radio("a-mode", A.mode); radio("a-color", A.color); $("#a-lines").checked = A.lines; $("#a-stretch").checked = A.stretch; }
  function syncStudio() { radio("st-pool", S.pool); radio("st-fit", S.fit); radio("st-walls", S.walls); radio("st-empty", S.empty); radio("st-bg", S.bg); radio("st-hand", S.hand); radio("st-tag", S.tag ? "on" : "off"); }

  // ---------- setup ----------
  $("#st-set").innerHTML = FIGS.SETS.map(st => `<option value="${st.id}">${esc(st.name)}</option>`).join("") + `<option value="custom">Your mix</option>`;
  const opt = list => list.map(id => `<option value="${id}">${esc(FD[id].n)}</option>`).join("");
  $("#a-font").innerHTML = `<optgroup label="Old school">${opt(OLD)}</optgroup><optgroup label="Today">${opt(NEW)}</optgroup>`;
  loadSet("today");
  try { const d = JSON.parse(localStorage.getItem("drawing-room-tools") || "{}"); if (d.S) Object.assign(S, d.S); if (d.A) Object.assign(A, d.A); } catch (e) {}
  if (!Array.isArray(S.fonts) || S.fonts.length !== 11 || S.fonts.some(id => !FD[id])) loadSet("today");
  if (!FD[A.font]) A.font = A0.font;
  if (!Array.isArray(S.lock) || S.lock.length !== 11) S.lock = Array(11).fill(false);
  syncStudio(); syncAngle(); drawStudio(); drawAngle();

  $("#st-hits").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const li = +b.dataset.li; S.sel = li; if (!S.lock[li]) step(li, e.shiftKey ? -1 : 1); drawStudio(); });
  $("#st-prev").addEventListener("click", () => { if (S.lock[S.sel]) return toast("This letter is locked"); step(S.sel, -1); drawStudio(); });
  $("#st-next").addEventListener("click", () => { if (S.lock[S.sel]) return toast("This letter is locked"); step(S.sel, 1); drawStudio(); });
  $("#st-lock").addEventListener("click", () => { S.lock[S.sel] = !S.lock[S.sel]; drawStudio(); });
  $("#st-unlock").addEventListener("click", () => { S.lock = Array(11).fill(false); drawStudio(); });
  $("#st-shuffle").addEventListener("click", () => { shuffle(); drawStudio(); });
  $("#st-set").addEventListener("change", e => { if (e.target.value !== "custom") { loadSet(e.target.value); syncStudio(); } drawStudio(); });
  [["st-pool", "pool"], ["st-fit", "fit"], ["st-walls", "walls"], ["st-empty", "empty"], ["st-bg", "bg"], ["st-hand", "hand"]].forEach(([nm, k]) => $$(`input[name="${nm}"]`).forEach(r => r.addEventListener("change", e => { S[k] = e.target.value; drawStudio(); })));
  $$('input[name="st-tag"]').forEach(r => r.addEventListener("change", e => { S.tag = e.target.value === "on"; drawStudio(); }));
  $("#st-list").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; S.sel = +b.dataset.li; drawStudio(); });
  $("#st-copy").addEventListener("click", () => copy(fontList(), "the list of typefaces"));
  $("#st-dl").addEventListener("click", () => save(`Drawing-Room_Twelve-Rooms_${S.set === "custom" ? "Mix" : slug(FIGS.setById(S.set).name)}.svg`, XML + withDesc(studio(true).svg, fontList())));
  ["turn", "eye", "depth", "gap", "track"].forEach(k => $("#a-" + k).addEventListener("input", e => { A[k] = +e.target.value; soon(); }));
  $$('input[name="a-mode"]').forEach(r => r.addEventListener("change", e => { A.mode = e.target.value; soon(); }));
  $$('input[name="a-color"]').forEach(r => r.addEventListener("change", e => { A.color = e.target.value; soon(); }));
  $("#a-lines").addEventListener("change", e => { A.lines = e.target.checked; soon(); });
  $("#a-stretch").addEventListener("change", e => { A.stretch = e.target.checked; soon(); });
  $("#a-font").addEventListener("change", e => { A.font = e.target.value; soon(); });
  const cycle = d => { const L = OLD.concat(NEW), i = L.indexOf(A.font); A.font = L[(i + d + L.length) % L.length]; $("#a-font").value = A.font; drawAngle(); };
  $("#a-prev").addEventListener("click", () => cycle(-1));
  $("#a-next").addEventListener("click", () => cycle(1));
  $("#a-reset").addEventListener("click", () => { ["mode", "turn", "eye", "depth", "gap", "track", "stretch", "lines"].forEach(k => { A[k] = A0[k]; }); syncAngle(); drawAngle(); });
  $("#a-copy").addEventListener("click", () => copy(settings(), "the settings"));
  $("#a-dl").addEventListener("click", () => save(`Drawing-Room_Walk-In_${slug(FD[A.font].n)}.svg`, XML + withDesc(angleSVG(true), "Drawing Room, Walk In: " + settings())));
}
