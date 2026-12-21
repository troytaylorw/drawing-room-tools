// Drawing Room: the sets in the letter studio's "Start from a set" menu.
// To change a set, edit its name, or the 11 typeface ids in its fonts list (in order: D R A W I N G R O O M).
// The typeface ids are listed at the top of letters.js. Keep the quotes and commas as they are.
var FIGS = (function () {
  var C = DR2.C;
  var SETS = [
    { id: "wood", name: "Wood type", era: "old", fit: "fill", bg: C.cloth, ink: C.ink, wall: 0.026,
      fonts: ["blackoak", "mesquite", "futurab", "modern20", "latin", "didotb", "rosewood", "rockwell", "onyx", "cooper", "birch"],
      note: "Round 1, now without the pink: poster faces from the 1800s, a different one in every room." },
    { id: "playbill", name: "Playbill", era: "old", fit: "fill", bg: C.cloth, ink: C.ink, wall: 0.026,
      fonts: ["birch", "blackoak", "onyx", "poplar", "latin", "rosewood", "bernard", "playbill", "haett", "modern20", "mesquite"],
      note: "Only wood type and Victorian display faces, like one old handbill." },
    { id: "then", name: "Then and now", era: "mix", fit: "fill", bg: C.paper, ink: C.ink, wall: 0.014,
      fonts: ["blackoak", "rosewood", "birch", "playbill", "futurab", "optima", "gilll", "romieb", "druk", "mont", "eduli"],
      note: "The rows run through time: wood type on top, mid-century modern in the middle, type of today below. The empty room is what comes next." },
    { id: "today", name: "Specimen today", era: "new", fit: "cap", bg: C.paper, ink: C.ink, wall: 0.008,
      fonts: ["romieb", "mont", "druk", "eduli", "fgcb", "frt", "gmono", "frbi", "mill1", "monu", "glaser"],
      note: "Type of our own time: heavy and hairline, serif and grotesk, a mono, a plotter line and a revival of Milton Glaser's stencil, all at one height." },
    { id: "serif", name: "Serifs", era: "new", fit: "cap", bg: C.white, ink: C.ink, wall: 0.008,
      fonts: ["didot", "bodonii", "edub", "romiel", "didoti", "keroine", "frb", "edul", "bodoni", "frbi", "romieb"],
      note: "Only high-contrast serifs, upright and italic. The most editorial." },
    { id: "grotesk", name: "Grotesks", era: "new", fit: "cap", bg: C.paper, ink: C.ink, wall: 0.008,
      fonts: ["monu", "fgl", "druk", "mont", "fgcb", "hostx", "futuram", "dinc", "geistt", "fenul", "avul"],
      note: "Only sans serifs, from compressed to extra wide and from hairline to ultra." },
    { id: "weight", name: "Light and heavy", era: "new", fit: "cap", bg: C.ink, ink: C.paper, wall: 0.008,
      fonts: ["frb", "fri", "frb", "frt", "frt", "frbi", "fri", "frbi", "frt", "frb", "fri"],
      note: "One family, Fraunces, in hairline, italic and black. Fraunces is free to use." },
    { id: "drafting", name: "Drafting room", era: "new", fit: "cap", bg: C.white, ink: C.ink, wall: 0.008,
      fonts: ["mill3", "copl", "mill1", "gmono", "dinc", "fgmono", "futuram", "glaser", "mill1", "avul", "mill3"],
      note: "Plotter lines, engraved capitals, mono and stencil: the lettering on architects' drawings." }
  ];
  function setById(id) { for (var i = 0; i < SETS.length; i++) if (SETS[i].id === id) return SETS[i]; }
  function gridFig(set, c, o) {
    o = o || {}; var m = o.m == null ? c * 0.35 : o.m, W = 4 * c + 2 * m, H = 3 * c + 2 * m;
    var body = DR2.rect(0, 0, W, H, set.bg, o.ids && "Background") + DR2.grid({ x: m, y: m, c: c, fonts: set.fonts, fit: set.fit, ink: set.ink, wall: c * set.wall, empty: o.empty || "none", ids: o.ids, hot: o.hot, drawn: o.drawn, hotBg: o.hotBg, hotInk: o.hotInk });
    return o.raw ? { body: body, w: W, h: H } : DR2.svg(W, H, body, "Drawing Room, " + set.name);
  }
  var MONOS = [
    { id: "check", name: "Checkerboard", note: "The empty room is simply empty: two letters and one black square." },
    { id: "door", name: "Door", note: "The room gets a door, drawn the way an architect draws one on a plan." },
    { id: "plan", name: "Floor plan", note: "Walls only, with a door between two rooms. No solid black at all." },
    { id: "hatch", name: "Poché", note: "Hatching, the architect's fill for cut walls, in place of a color." },
    { id: "dots", name: "Graph paper", note: "The empty room is a sheet of dot-grid paper, ready to draw on." },
    { id: "key", name: "Keyline", note: "A thin square inside the room: a frame waiting for a picture." },
    { id: "x", name: "Placeholder", note: "An empty picture frame to designers, open space to architects. Some may read it as closed." },
    { id: "neg", name: "Negative", note: "The letters reversed out of black, with the other two rooms open." },
    { id: "gray", name: "Gray", note: "A tone instead of a color: safe, and the least of an idea." }
  ];
  function monoFig(style, S, o) {
    o = o || {}; var body = DR2.mono({ s: S, style: style, D: o.D || "century", R: o.R || "rockwell", bg: o.bg || C.paper, ink: o.ink, ids: o.ids });
    return o.raw ? { body: body, w: S, h: S } : DR2.svg(S, S, body, "Monogram, " + style);
  }
  function avatarFig(style, S, o) { // as an Instagram profile picture: a circle
    o = o || {}; var k = 0.68, m = S * (1 - k) / 2, bg = o.bg || C.paper;
    var body = '<circle cx="' + S / 2 + '" cy="' + S / 2 + '" r="' + S / 2 + '" fill="' + bg + '"/><g transform="translate(' + m + ' ' + m + ')">' + DR2.mono({ s: S * k, style: style, D: o.D || "century", R: o.R || "rockwell", bg: bg, ink: o.ink }) + '</g>';
    return DR2.svg(S, S, body, "Monogram as a profile picture");
  }
  var WALKS = [
    { font: "birch", bg: C.red, ink: C.ink, era: "old", note: "The red one you liked. Condensed Western wood type." },
    { font: "poplar", bg: C.red, ink: C.ink, era: "old", note: "Fat gothic wood type, the closest to the Public Theater." },
    { font: "rockwell", bg: C.cloth, ink: C.ink, era: "old", note: "A 1930s slab serif, heavy and even." },
    { font: "haett", bg: C.cloth, ink: C.ink, era: "old", note: "A condensed grotesque, heavy and plain." },
    { font: "glou", bg: C.cloth, ink: C.ink, era: "old", note: "Round 1's face. The calmest of the old ones." },
    { font: "bernard", bg: C.red, ink: C.ink, era: "old", note: "Heavy condensed serif, 1920s." },
    { font: "playbill", bg: C.ink, ink: C.paper, era: "old", note: "Italian wood type: thick serifs, thin stems." },
    { font: "onyx", bg: C.cloth, ink: C.ink, era: "old", note: "A condensed Didone, elegant and very tall." },
    { font: "fgcb", bg: C.paper, ink: C.ink, era: "new", note: "A condensed grotesk: the same energy, drawn today." },
    { font: "futurac", bg: C.red, ink: C.ink, era: "new", note: "Futura, condensed and extra bold: the red version, a century later." },
    { font: "monu", bg: C.ink, ink: C.paper, era: "new", note: "A contemporary grotesk at its heaviest." },
    { font: "fenul", bg: C.paper, ink: C.ink, era: "new", note: "Compressed and fine. Sophisticated, a little fashion." },
    { font: "didot", bg: C.white, ink: C.ink, era: "new", note: "Hairline serifs; the perspective makes them sparkle." },
    { font: "edul", bg: C.paper, ink: C.ink, era: "new", note: "An ultralight contemporary serif." },
    { font: "frb", bg: C.paper, ink: C.ink, era: "new", note: "A soft, heavy serif with some warmth. Free to use." },
    { font: "glaser", bg: C.white, ink: C.ink, era: "new", note: "A stencil, broken into pieces like walls on a plan." }
  ];
  function walkFig(spec, W, H, o) {
    o = o || {}; var r = DR2.walk({ font: spec.font, w: W, h: H, mode: o.mode || "in", turn: o.turn || 0, eye: o.eye || 0, depth: o.depth == null ? 0.5 : o.depth, gap: o.gap == null ? 0.18 : o.gap, track: o.track || 0, stretch: o.stretch, pad: o.pad, ink: spec.ink, bg: spec.bg, lines: o.lines, ids: o.ids });
    return o.raw ? { body: r.svg, w: W, h: H } : DR2.svg(W, H, r.svg, "Drawing Room in " + DR2.F()[spec.font].n);
  }
  return { SETS: SETS, setById: setById, gridFig: gridFig, MONOS: MONOS, monoFig: monoFig, avatarFig: avatarFig, WALKS: WALKS, walkFig: walkFig };
})();
