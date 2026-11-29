// ===== Makes pretty-title.js: the title "HOW TO BE PRETTY" (Figma: frame "How to be pretty", Frame 120) =====
// M, A, H and S are the letters of "ISRAELI MOVIE ARCHIVE" (archive-title.js), U the U of "THE ISRAELI CACTUS"
// (cactus-title.js): their pieces and organic shapes, placed where Figma has this title's letters.
// F is not in any title yet: it is the E without its last half piece (like in Figma); it has no organic shape,
// so on hover it stays in its pieces (lab.js).
// Figma draws this title on a 62.34 grid; every piece on the site is one size (63.11), so the places are
// scaled by 63.11 / 62.34 around the middle of the screen (x 720, y 512 of the 1440 × 1024 frame).
// Run from the portfolio folder:  node tools/make-mahshuf-title.mjs
import fs from "fs";

const CELL = 63.1125;
// the letters of a title file, each measured from its top left corner
function lettersOf(file) {
  const src = fs.readFileSync(file, "utf8");
  const { P, O } = new Function(src + "\nreturn { P: TITLE_PIECES, O: ORGANIC_LETTERS };")();
  const names = [...src.slice(src.indexOf("ORGANIC_LETTERS")).matchAll(/^ {2}\/\/ (\w)/gm)].map((m) => m[1]);
  const middle = (o) => {
    const n = o.d.match(/-?\d+(\.\d+)?/g).map(Number);
    const xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
    return [o.x + (Math.min(...xs) + Math.max(...xs)) / 2, o.y + (Math.min(...ys) + Math.max(...ys)) / 2];
  };
  const mids = O.map(middle);
  const groups = O.map(() => []);
  P.forEach((p) => {
    const cx = p[2] + CELL / 2, cy = p[3] + CELL / 2;
    let best = -1, bestD = Infinity;
    // (only letters on the same row)
    mids.forEach((m, i) => { if (Math.abs(m[1] - cy) > CELL * 1.2) return; const d = Math.hypot(m[0] - cx, m[1] - cy); if (d < bestD) { bestD = d; best = i; } });
    if (best >= 0) groups[best].push(p);
  });
  const letters = {};
  names.forEach((n, i) => {
    if (letters[n]) return;
    const g = groups[i], ox = Math.min(...g.map((p) => p[2])), oy = Math.min(...g.map((p) => p[3]));
    letters[n] = { pieces: g.map((p) => [p[0], p[1], p[2] - ox, p[3] - oy]), organic: { x: O[i].x - ox, y: O[i].y - oy, d: O[i].d } };
  });
  return letters;
}
const archive = lettersOf("archive-title.js"), lab = lettersOf("lab-organic.js");
const letters = { H: archive.H, O: lab.O, T: lab.T, B: lab.B, E: archive.E, R: archive.R, Y: lab.Y };
// W and P are in no title yet (they have no organic shape, so on hover they stay in their pieces):
// W (Figma): two whole pieces on top, and four half pieces under them, round at the bottom (two bumps)
letters.W = { organic: null, pieces: [["01", 68, 0, 0], ["01", 68, CELL, 0],
  ["13", 34, 0, CELL], ["06", 34, CELL / 2, CELL], ["13", 34, CELL, CELL], ["06", 34, CELL * 1.5, CELL]] };
// P: the R without its leg (the piece at the bottom right)
letters.P = { organic: null, pieces: letters.R.pieces.filter((p) => !(p[2] > CELL / 2 && p[3] > CELL * 0.9)) };

// the letters' places in Figma (inside Frame 120, which is 784 × 412, on a 62.5 grid)
const FIGMA = [["H", 195.87, 0], ["O", 326.46, 0], ["W", 460.79, 0],
  ["T", 120.79, 143.47], ["O", 251.37, 143.47], ["B", 407.8, 143.47], ["E", 538.38, 143.47],
  ["P", 0, 286.94], ["R", 136.84, 286.94], ["E", 267.42, 286.94], ["T", 398, 286.94], ["T", 528.58, 286.94], ["Y", 659.17, 286.94]];
const K = CELL / 62.5, FW = 784, FH = 411.63;
const pieces = [], organic = [];
FIGMA.forEach(([n, fx, fy]) => {
  const X = 720 + (fx - FW / 2) * K, Y = 512 + (fy - FH / 2) * K, L = letters[n];
  L.pieces.forEach((p) => pieces.push([p[0], p[1], X + p[2], Y + p[3]]));
  if (L.organic) organic.push({ n, x: X + L.organic.x, y: Y + L.organic.y, d: L.organic.d });
});
const f2 = (v) => v.toFixed(2);
const top = Math.min(...pieces.map((p) => p[3]));
fs.writeFileSync("pretty-title.js", `// ===== The title "HOW TO BE PRETTY" (Figma: frame "How to be pretty", Frame 120) =====
// Used by lab.js, which draws the title and makes its letters ooze into organic shapes on hover.
// All positions are in Figma pixels (the frame is 1440 wide). Made by tools/make-pretty-title.mjs: H, E and R
// from "ISRAELI MOVIE ARCHIVE", O, T, B and Y from "THE MEMORY LAB"; W and P are new (no organic shape).

// Each title shape: [shape file number (images/flow-piece-NN.svg), width, x, y]
const TITLE_PIECES = [
${pieces.map((p) => `  [${JSON.stringify(p[0])}, ${p[1]}, ${f2(p[2])}, ${f2(p[3])}],`).join("\n")}
];
const TITLE_TOP = ${f2(top)};   // the top edge of the title (the white copy is drawn from this edge)
// The title's grid is not the same size as the home page's (67.49 per cell):
// each shape is drawn that much bigger or smaller, so touching shapes meet exactly
const TITLE_SCALE = 63.1125 / 67.4928;

// Each letter's organic shape (for the hover): where it is, and its outline (W and P have none)
const ORGANIC_LETTERS = [
${organic.map((o) => `  // ${o.n}\n  { x: ${f2(o.x)}, y: ${f2(o.y)}, d: ${JSON.stringify(o.d)} },`).join("\n")}
];
`);
const xs = pieces.map((p) => p[2]), ys = pieces.map((p) => p[3]);
console.log(Object.entries(letters).map(([k, v]) => k + ":" + v.pieces.length).join(" "), "| pieces", pieces.length,
  "| x", f2(Math.min(...xs)), "-", f2(Math.max(...xs) + CELL), "| y", f2(Math.min(...ys)), "-", f2(Math.max(...ys) + CELL));
