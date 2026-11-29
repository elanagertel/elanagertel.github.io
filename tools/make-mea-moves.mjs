// ===== Makes a to-*-moves.js plan: from the home gallery into a project's title =====
// For any project:  node tools/make-mea-moves.mjs <picture kind> <title file> <plan file> <plan name>
//   e.g.  node tools/make-mea-moves.mjs mahshuf mahshuf-title.js to-mahshuf-moves.js TO_MAHSHUF
// (with nothing after it, it makes Mea Shearim's: mea mea-title.js to-mea-moves.js TO_MEA)
// The same kind of plan as to-archive-moves.js (read by home.js, playToTitle):
// - the pictures, names and years slide out through the nearest edge, all at once;
// - each shape on the page that the title needs (the same shape file) goes to its place in two straight
//   slides (across, then up or down), setting off on a few beats; the nearest free shape takes each place;
// - shapes the title does not need leave through the nearest edge; missing shapes come in from an edge.
// It starts where the shapes are after hovering the Mea Shearim picture (its scatter, PHOTO_SCATTERS),
// because a click on the picture always comes after that.
// Positions are in home units (Figma pixels / HOME_SCALE). Run from the portfolio folder:
//   node tools/make-mea-moves.mjs
import fs from "fs";
const [KIND = "mea", TITLE_FILE = "mea-title.js", OUT = "to-mea-moves.js", NAME = "TO_MEA"] = process.argv.slice(2);

const HOME_SCALE = 0.9351;
const SLIDE = 550, BEAT = 110;
const load = (file, names) => new Function(fs.readFileSync(file, "utf8") + `\nreturn { ${names} };`)();
const { FLOW_PIECES } = load("home-moves.js", "FLOW_PIECES");
const { PHOTO_SCATTERS } = load("hover-moves.js", "PHOTO_SCATTERS");
const { TITLE_PIECES } = load(TITLE_FILE, "TITLE_PIECES");
// the gallery's pictures, names and years (home.js ITEMS: their place in the gallery is at[2])
const homeSrc = fs.readFileSync("home.js", "utf8");
const ITEMS = new Function(homeSrc.slice(homeSrc.indexOf("const ITEMS = ["), homeSrc.indexOf("];", homeSrc.indexOf("const ITEMS = [")) + 2) + "\nreturn ITEMS;")();
const MEA = ITEMS.findIndex((item) => item.toTitle === KIND || item.kind === KIND);   // (the clicked picture)

// where each shape is now: its gallery place, moved by the Mea Shearim picture's scatter
const now = FLOW_PIECES.map((piece) => [...piece.path[2]]);
(PHOTO_SCATTERS[MEA] || { moves: [] }).moves.forEach(([, kind, n, , to]) => { if (kind === "p") now[n] = [...to]; });

// the title's places, in home units
const targets = TITLE_PIECES.map(([number, width, x, y]) => ({ file: `flow-piece-${number}.svg`, width, at: [x / HOME_SCALE, y / HOME_SCALE] }));
const W = 1440 / HOME_SCALE, H = 1024 / HOME_SCALE;
// (each shape's own height: half shapes are half as tall, images/flow-piece-NN.svg)
const heightOf = (file) => { const svg = fs.readFileSync("images/" + file, "utf8"); const m = svg.match(/height="([\d.]+)"/); return m ? +m[1] / 68 * 67.49 : 67.49; };
const tops = targets.map((t) => t.at[1]), bottoms = targets.map((t) => t.at[1] + heightOf(t.file));
const titleMid = (Math.min(...tops) + Math.max(...bottoms)) / 2;

// each place takes the nearest free shape of its kind (the farthest places choose first, so the
// near ones are not all taken by far-away shapes)
const used = new Set();
const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const order = targets.map((t, i) => i).sort((a, b) => targets[b].at[1] - targets[a].at[1]);
order.forEach((i) => {
  const t = targets[i];
  let best = -1;
  FLOW_PIECES.forEach((piece, n) => {
    if (used.has(n) || piece.file !== t.file) return;
    if (best < 0 || dist(now[n], t.at) < dist(now[best], t.at)) best = n;
  });
  if (best >= 0) { used.add(best); t.from = best; }
});

const bodies = [], moves = [], newPieces = [];
const addBody = (things) => bodies.push(things) - 1;
// the nearest edge from a point: [dx, dy] far enough to be outside (home.js makes it longer if needed)
const outward = ([x, y]) => {
  const ways = [[-(x + 150), 0, x], [W - x + 150, 0, W - x], [0, -(y + 150), y], [0, H - y + 150, H - y]];
  return ways.sort((a, b) => a[2] - b[2])[0];
};

// 1. the pictures, names and years leave at once
ITEMS.forEach((item, n) => {
  const at = item.at[2];
  if (!at) return;
  const [dx, dy] = outward(at);
  moves.push([0, addBody([["i", n]]), Math.round(dx * 100) / 100, Math.round(dy * 100) / 100]);
});
// 2. the shapes the title does not need leave through the nearest edge, on the first beats
FLOW_PIECES.forEach((piece, n) => {
  if (used.has(n)) return;
  const [dx, dy] = outward(now[n]);
  moves.push([BEAT * (n % 3), addBody([["p", n]]), Math.round(dx * 100) / 100, Math.round(dy * 100) / 100]);
});
// 3. the title's shapes: across, then up or down (the farther they have to go, the earlier they set off)
const far = Math.max(...targets.filter((t) => t.from !== undefined).map((t) => dist(now[t.from], t.at)), 1);
targets.forEach((t, i) => {
  let start, from, body;
  if (t.from !== undefined) {
    from = now[t.from];
    body = addBody([["p", t.from]]);
    start = BEAT * Math.round(3 * (1 - dist(from, t.at) / far));
  } else {
    // a missing shape: comes in from the nearest side, level with its place
    const left = t.at[0] < W / 2;
    from = [left ? -150 : W + 150, t.at[1]];
    newPieces.push({ file: t.file, width: t.width, start: from.map((v) => Math.round(v * 100) / 100) });   // (half pieces are 34 wide)
    body = addBody([["p", FLOW_PIECES.length + newPieces.length - 1]]);
    start = BEAT * 2;
  }
  const dx = Math.round((t.at[0] - from[0]) * 100) / 100, dy = Math.round((t.at[1] - from[1]) * 100) / 100;
  if (dx) moves.push([start, body, dx, 0]);
  if (dy) moves.push([dx ? start + SLIDE : start, body, 0, dy]);
});

const total = Math.max(...moves.map((m) => m[0] + SLIDE));
const plan = { total, slide: SLIDE, titleMid: Math.round(titleMid * 100) / 100, shrink: 1.0, bodies, newPieces, moves };
fs.writeFileSync(OUT, `// ===== From the gallery to the project's title (${TITLE_FILE}; made by tools/make-mea-moves.mjs, not written by hand) =====
// When the project's picture is clicked: pictures, names and years slide out; shapes puzzle into the
// project title; shapes the title does not need leave through an edge, and missing ones come in from an edge.
// Same format as to-archive-moves.js (positions in home units; moves: [start (ms), body, sideways, up/down]).
const ${NAME} = ${JSON.stringify(plan)};
`);
console.log("title places", targets.length, "| from the page", targets.filter((t) => t.from !== undefined).length,
  "| new", newPieces.length, "| leaving shapes", FLOW_PIECES.length - used.size, "| total", total, "ms | titleMid", plan.titleMid);
