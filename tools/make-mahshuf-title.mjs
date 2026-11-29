// ===== Makes mahshuf-title.js: the title "MAHSHUF" (Figma: frame "Mahshuf", Frame 114) =====
// M, A, H and S are the letters of "ISRAELI MOVIE ARCHIVE" (archive-title.js), U the U of "THE ISRAELI CACTUS"
// (cactus-title.js): their pieces and organic shapes, placed where Figma has this title's letters.
// F is not in any title yet: it is the E without its last half piece (like in Figma); its organic shape is the
// E's without the bottom arm.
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
const archive = lettersOf("archive-title.js"), cactus = lettersOf("cactus-title.js");
const letters = { M: archive.M, A: archive.A, H: archive.H, S: archive.S, U: cactus.U };
// F: the E without the half piece at the bottom of its right column
// Its organic shape is the E's organic shape without its bottom arm (Figma has no organic F): the E's
// outline, but below the middle arm it goes straight down the stem to the bottom
const F_OUTLINE = "M 73.14 90.98 C 73.1 106 75 124 67 135 C 61 142 32 138.5 10.62 132.96 C 8.33 131.01 6.52 124.1 7.34 120.61 C 14.21 90.76 11.56 60.78 1.29 32.28 C -2.45 21.91 2.21 12.61 11.46 7.45 C 26.94 -1.15 44.05 -1.42 61.45 2.2 C 71.34 4.24 81.04 6.08 88.65 13.86 C 86.19 24.91 72.21 30.73 71.62 40.5 C 71.03 50.26 85.35 57.93 85.08 66.69 C 84.81 75.44 73.17 81.34 73.14 90.98 Z";
letters.F = { pieces: archive.E.pieces.filter((p) => !(p[2] > CELL / 2 && p[3] > CELL * 1.25)),
  organic: { x: archive.E.organic.x, y: archive.E.organic.y, d: F_OUTLINE } };

// the letters' left edges in Figma (inside Frame 114, which is 908.35 × 124.69)
const FIGMA = [["M", 0], ["A", 130.1943], ["H", 260.3887], ["S", 390.583], ["H", 520.7773], ["U", 650.9717], ["F", 783.6596]];
const K = CELL / 62.34375, FW = 908.3473, FH = 124.6875;
const pieces = [], organic = [];
FIGMA.forEach(([n, fx]) => {
  const X = 720 + (fx - FW / 2) * K, Y = 512 - (FH / 2) * K, L = letters[n];
  L.pieces.forEach((p) => pieces.push([p[0], p[1], X + p[2], Y + p[3]]));
  if (L.organic) organic.push({ n, x: X + L.organic.x, y: Y + L.organic.y, d: L.organic.d });
});
const f2 = (v) => v.toFixed(2);
const top = Math.min(...pieces.map((p) => p[3]));
fs.writeFileSync("mahshuf-title.js", `// ===== The title "MAHSHUF" (Figma: frame "Mahshuf", Frame 114) =====
// Used by lab.js, which draws the title and makes its letters ooze into organic shapes on hover.
// All positions are in Figma pixels (the frame is 1440 wide). Made by tools/make-mahshuf-title.mjs: M, A, H
// and S from "ISRAELI MOVIE ARCHIVE", U from "THE ISRAELI CACTUS", F from the E (its organic shape: the E's without the bottom arm).

// Each title shape: [shape file number (images/flow-piece-NN.svg), width, x, y]
const TITLE_PIECES = [
${pieces.map((p) => `  [${JSON.stringify(p[0])}, ${p[1]}, ${f2(p[2])}, ${f2(p[3])}],`).join("\n")}
];
const TITLE_TOP = ${f2(top)};   // the top edge of the title (the white copy is drawn from this edge)
// The title's grid is not the same size as the home page's (67.49 per cell):
// each shape is drawn that much bigger or smaller, so touching shapes meet exactly
const TITLE_SCALE = 63.1125 / 67.4928;

// Each letter's organic shape (for the hover): where it is, and its outline
const ORGANIC_LETTERS = [
${organic.map((o) => `  // ${o.n}\n  { x: ${f2(o.x)}, y: ${f2(o.y)}, d: ${JSON.stringify(o.d)} },`).join("\n")}
];
`);
const xs = pieces.map((p) => p[2]), ys = pieces.map((p) => p[3]);
console.log(Object.entries(letters).map(([k, v]) => k + ":" + v.pieces.length).join(" "), "| pieces", pieces.length,
  "| x", f2(Math.min(...xs)), "-", f2(Math.max(...xs) + CELL), "| y", f2(Math.min(...ys)), "-", f2(Math.max(...ys) + CELL));
