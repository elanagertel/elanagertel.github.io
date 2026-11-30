// ===== Project pages ("The Memory Lab", "The Israeli Cactus") =====
// Draws the project title with the same black shapes as the home page, and again in white at the
// bottom of the page. Clicking the first screen scrolls down to the pictures (they slide up over the
// title, which stays). All positions are in Figma pixels (the frame is 1440 wide).
// Each page loads its own title first: TITLE_PIECES, TITLE_TOP, TITLE_SCALE and ORGANIC_LETTERS
// (lab-organic.js for The Memory Lab, cactus-title.js for The Israeli Cactus).

const SVG_NS = "http://www.w3.org/2000/svg";

// Put an element at [x, y] (Figma pixels). The CSS reads --x and --y.
function place(el, point) {
  el.style.setProperty("--x", point[0]);
  el.style.setProperty("--y", point[1]);
}

// ----- Create the shapes: the black title at the top (and, later, the white one at the bottom) -----
// Each shape is an <svg> right in the page, so it gets the same thin outline as on the home page
// (touching shapes look merged, with no white line between them).
// The black title goes in the first screen (which stays while you scroll). The white title is the NEXT
// project's title (Figma "Israeli Movie Archive", the end: black, with "THE ISRAELI CACTUS" in white);
// it lies in the same place as this one and only shows over the black end (see "The white title" below).
const titleShapes = [];
const footerTitle = document.getElementById("lab-footer-title");

// The outlines come from pieces.js (loaded before this file), so the title is drawn right away,
// before the page is first shown: coming from the home page, the title is simply there.
function drawShape(shape) {
  const { viewBox, outlines } = PIECE_SHAPES[shape.file];
  shape.svg.setAttribute("viewBox", viewBox);
  outlines.forEach((d) => {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    shape.svg.appendChild(path);
  });
}

// Make the shapes of a title (pieces: [shape number, width, x, y] in Figma pixels)
function makeShapes(pieces, scale, white) {
  pieces.forEach(([number, width, x, y], index) => {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", white ? "flow-piece lab-piece lab-piece-white" : "flow-piece lab-piece");
    svg.setAttribute("aria-hidden", "true");
    svg.style.setProperty("--w", width * scale);
    place(svg, white ? [x, y - TITLE_TOP] : [x, y]);
    (white ? footerTitle : document.getElementById("lab-first")).appendChild(svg);
    // (number, index: which shape it is and its place in the title's list, for the phone's layout below)
    const shape = { svg, file: "flow-piece-" + number + ".svg", number, index, white, x, y, width: width * scale };
    drawShape(shape);
    titleShapes.push(shape);
  });
}
makeShapes(TITLE_PIECES, TITLE_SCALE, false);

// ----- Phones held upright: the title stands on whole pixels -----
// On the phone the pieces are not placed by --x and --y: mobile.js (window.phoneTitle) works out a box of
// whole pixels on the screen for every piece, so no piece ever stands at a part of a pixel (which draws it
// soft, and a little out of line with its neighbours). The first screen covers the whole screen there, so
// a piece's box is simply its place on the screen.
// phoneLay.black: this page's title; phoneLay.white: the white title on the black end (the next project's
// name), exactly where that project's own page will draw it, so opening it nothing moves.
const ON_PHONE = document.documentElement.classList.contains("is-phone-portrait") && typeof window.phoneTitle === "function";
const phoneLay = { black: null, white: null };
let whitePieces = null;        // the white title: { pieces, scale }
const morphSetUps = [];        // (the letters' tap areas and organic shapes are made again after a new layout)
function layPhoneTitle() {
  if (!ON_PHONE) return null;
  const [W, H] = window.phoneScreen();
  phoneLay.black = window.phoneTitle(TITLE_PIECES, TITLE_SCALE, W, H);
  titleShapes.filter((shape) => !shape.white)
    .forEach((shape) => window.fitTitlePiece(shape.svg, shape.number, phoneLay.black.boxes[shape.index]));
  if (whitePieces) {
    phoneLay.white = window.phoneTitle(whitePieces.pieces, whitePieces.scale, W, H);
    titleShapes.filter((shape) => shape.white)
      .forEach((shape) => window.fitTitlePiece(shape.svg, shape.number, phoneLay.white.boxes[shape.index]));
  }
  morphSetUps.forEach((again) => again());
  return phoneLay.black;
}
window.layoutPhoneTitle = layPhoneTitle;   // (phone.js asks for it again when the screen's width changes)
layPhoneTitle();

// A title's box (Figma pixels): left, top, right, bottom
function titleBox(pieces, scale) {
  const boxes = pieces.map(([number, width, x, y]) => {
    const [, , vw, vh] = PIECE_SHAPES["flow-piece-" + number + ".svg"].viewBox.split(/[\s,]+/).map(Number);
    return [x, y, x + width * scale, y + width * scale * vh / vw];
  });
  return [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])),
          Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))];
}

// The title's middle (Figma y), measured from its shapes: the CSS puts it in the middle of the
// screen, level with the side names
const titleTop = Math.min(...TITLE_PIECES.map(([n, w, x, y]) => y));
const titleBottom = Math.max(...TITLE_PIECES.map(([number, width, x, y]) => {
  const [, , vw, vh] = PIECE_SHAPES["flow-piece-" + number + ".svg"].viewBox.split(/[\s,]+/).map(Number);
  return y + width * TITLE_SCALE * vh / vw;
}));
document.getElementById("lab").style.setProperty("--title-mid", (titleTop + titleBottom) / 2);

// ----- The texts under the title scroll out first: everything else waits until they have left -----
// --intro-out: how far you scroll until the lowest of them has left the top of the screen (plus a
// short pause). The CSS starts everything after the first screen that much lower (see styles.css).
// (They stay in the same place on the page whatever --intro-out is, so they can be measured any time.)
const INTRO_PAUSE = 30;   // px of scrolling between the texts leaving and the next thing coming

// ----- The project's small name (bottom left of the first screen) waits, then goes up -----
// It stays where it is while the other texts under the title scroll up and out, and while the first
// picture comes up from the bottom of the screen; when the picture's top edge reaches the name's top
// edge, the name goes up with the page, level with the top of the picture.
// The browser does this itself, in step with the scroll (styles.css: a scroll-driven animation that runs
// for --title-wait of scrolling, so it never shakes); browsers that cannot do that get it from here
// instead (--hold, moved on every scroll). (It is moved with "transform", so page-change.js can still
// slide it in and out with "translate".)
// On the phone held upright it does not wait: it scrolls up with the other texts under the title.
const smallTitle = document.querySelector(".lab > .lab-intro-italic");
let titleWait = 0;   // px of scrolling it waits (measured below)
const onPhone = () => document.documentElement.classList.contains("is-phone-portrait");
const titleHeld = () => onPhone() ? 0 : Math.min(Math.max(window.scrollY, 0), titleWait);   // how far it is held down now
const SCROLL_DRIVEN = window.CSS && CSS.supports("animation-timeline: scroll()");
function holdTitle() {
  if (!smallTitle) return;
  smallTitle.style.setProperty("--hold", titleHeld() + "px");
}
if (smallTitle) {
  window.addEventListener("scroll", holdTitle, { passive: true });
  (window.onScreenResize || ((h) => window.addEventListener("resize", h)))(holdTitle);
}
// where a text under the title is on the page without the wait (its bottom)
const introBottomNow = (el) => el.getBoundingClientRect().bottom + window.scrollY - (el === smallTitle ? titleHeld() : 0);
// where it ends once it has scrolled away (the small name: held down the whole wait)
window.introBottom = (el) => introBottomNow(el) + (el === smallTitle ? titleWait : 0);

// --intro-out: how far you scroll until the first picture may come up: when the small name starts going up
// (the other texts have left the top of the screen), plus a short pause. The CSS starts everything after
// the first screen that much lower (see styles.css).
function placeIntroOut() {
  const intros = [...document.querySelectorAll(".lab-intro")];
  if (!intros.length) return;
  const others = intros.filter((el) => el !== smallTitle);
  const lab = document.getElementById("lab");
  // the first picture comes up once the other texts have left the top of the screen, plus a short pause
  const out = Math.max(...(others.length ? others : intros).map(introBottomNow));
  lab.style.setProperty("--intro-out", Math.round(out + INTRO_PAUSE) + "px");
  // the small name waits until the first picture's top edge reaches its own top edge
  // (both measured where they are on the page, without any scrolling or waiting)
  titleWait = 0;
  // (the first picture you scroll to: on the phone the parts are put in the big version's order, phone.js)
  const tracks = [...document.querySelectorAll("#lab > .lab-track")];
  const firstTrack = document.documentElement.classList.contains("is-phone-portrait")
    ? tracks.sort((a, b) => (parseFloat(a.style.order) || 0) - (parseFloat(b.style.order) || 0))[0]
    : tracks[0];
  if (smallTitle && firstTrack) {
    // (measured where it is before it sticks: its sticky boxes are unstuck for a moment)
    const picture = firstTrack.querySelector("img, video") || firstTrack;
    const unstuck = [];
    for (let el = picture; el && el !== firstTrack.parentElement; el = el.parentElement) {
      if (getComputedStyle(el).position === "sticky") { unstuck.push([el, el.style.position]); el.style.position = "static"; }
    }
    let pictureTop = picture.getBoundingClientRect().top + window.scrollY;
    unstuck.forEach(([el, was]) => { el.style.position = was; });
    // a picture without a background (data-visible-top: how far down its file, in pixels, what you see
    // starts): the name lines up with the top of what you see. (It fills its box like "object-fit: cover".)
    const visibleTop = Number(picture.dataset.visibleTop || 0);
    if (document.documentElement.classList.contains("is-phone-portrait")) {
      // (on the phone, phone.js makes the track exactly the part of the picture you see: its top)
      const unstuckTrack = [];
      if (getComputedStyle(firstTrack).position === "sticky") { unstuckTrack.push(firstTrack.style.position); firstTrack.style.position = "static"; }
      pictureTop = firstTrack.getBoundingClientRect().top + window.scrollY;
      if (unstuckTrack.length) firstTrack.style.position = unstuckTrack[0];
    } else if (visibleTop) {
      const boxW = picture.clientWidth, boxH = picture.clientHeight;
      const fileW = Number(picture.getAttribute("width")), fileH = Number(picture.getAttribute("height"));
      const scale = Math.max(boxW / fileW, boxH / fileH);
      pictureTop += (boxH - fileH * scale) / 2 + visibleTop * scale;
    }
    const nameTop = smallTitle.getBoundingClientRect().top + window.scrollY - titleHeld();
    titleWait = Math.max(0, Math.round(pictureTop - nameTop));
    // (the phone held upright: it does not wait at all; it scrolls up with the other texts)
    if (onPhone()) titleWait = 0;
  }
  lab.style.setProperty("--title-wait", titleWait + "px");
  holdTitle();
}
placeIntroOut();
document.fonts.ready.then(placeIntroOut);
window.addEventListener("phone-pictures-placed", placeIntroOut);   // (the phone has arranged its pictures, phone.js)
(window.onScreenResize || ((h) => window.addEventListener("resize", h)))(placeIntroOut);

// ----- The white title only shows over the black end -----
// While you scroll, everything of it above the top of the black end is cut off,
// so the title turns white exactly where the black end passes behind it.
const whiteLayer = document.getElementById("lab-white");
if (whiteLayer) {
  const footer = document.querySelector(".lab-footer");
  // The white title is the next project's name, so this project's black title must not show
  // through around it: everything of the black title below the top of the black end is cut off.
  // (phones held upright: the same; their name and menu button at the top are covered too)
  const keepBlack = false;
  const blackParts = () => keepBlack ? [] : document.querySelectorAll(
    "#lab-first > .lab-piece:not(.lab-piece-white), #lab-first > .lab-morph:not(.lab-morph-white)");
  const cutWhite = () => {
    // (phones held upright: nothing to cut, the black end simply lies over the title)
    if (document.documentElement.classList.contains("is-phone-portrait")) return;
    const footerTop = footer.getBoundingClientRect().top;
    const cut = footerTop - whiteLayer.getBoundingClientRect().top;
    whiteLayer.style.clipPath = `inset(${Math.max(0, cut)}px 0 0 0)`;
    // the counter and the left arrow belong to the project, not to the black end with the next project's
    // name: they stay where they are, and the black end comes up over them and covers them (only the right
    // arrow stays: on the black it leads to the next project). (Everything of them below the top of the black
    // end is cut off, like the black title.) The bar at the top stays on the screen the whole time: over the
    // black it shows white.
    const covered = keepBlack ? [] : [...document.querySelectorAll(".fold-count, .project-arrow-prev")];
    [...blackParts(), ...covered].forEach((el) => {
      const box = el.getBoundingClientRect();
      const below = box.bottom - footerTop;   // how much of it lies over the black end
      el.style.clipPath = below > 0 ? `inset(0 0 ${Math.min(below, box.height + 1)}px 0)` : "";
    });
  };
  window.addEventListener("scroll", cutWhite, { passive: true });
  (window.onScreenResize || ((h) => window.addEventListener("resize", h)))(cutWhite);
  cutWhite();
}

// ----- Clicking the first screen scrolls down until the first picture is in the middle -----
// (a page without pictures yet scrolls down to its black end instead)
// (only from the first screen: further down the page the title's screen still lies behind everything, and a
// click or tap on an empty spot there used to pull the whole page back up to the first picture)
document.getElementById("lab-first-screen").addEventListener("click", () => {
  const firstPicture = document.querySelector(".lab-media");
  if (firstPicture && firstPicture.getBoundingClientRect().top < window.innerHeight * 0.6) return;   // (it has come up already)
  if (!firstPicture && window.scrollY > window.innerHeight * 0.5) return;
  if (firstPicture) firstPicture.scrollIntoView({ behavior: "smooth", block: "center" });
  else window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
});

// ----- Hovering a letter: its shapes ooze into the letter's organic shape, like slime -----
// (The organic letters are in the page's title file: ORGANIC_LETTERS.)
// Each shape's outline and its letter's organic outline are turned into the same number of points;
// every point slides from one outline to the other, so the shapes melt into the organic letter
// (all shapes of a letter end up as the same organic shape, on top of each other).
// Like slime: the change starts where the mouse touched the letter and oozes outward, and while it
// changes the shapes melt together like liquid (a "goo" filter: soften, then cut sharp again);
// the melting fades out as the letter arrives, so it ends crisp on the organic shape.
// The holes (O, R, A, B) grow in from their middle. Each letter reacts on its own and stays
// organic for a moment after the mouse leaves, so a quick sweep leaves a few organic together.
const MORPH_POINTS = 120;   // points on each outline
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const MORPH_TIME = REDUCED ? 1 : 1100;   // ms for a whole letter to change
const OOZE_SPREAD = 0.3;                 // how much later the far points start (part of the time)
const STAY_TIME = 700;                   // ms a letter stays organic after the mouse leaves
const GOO = 7;                           // how soft the shapes melt together halfway (Figma pixels)
const TAP_STAY_TIME = 900;               // phones: ms a tapped letter stays organic before it oozes back

// The project's picture inside the organic letters is turned off: a hovered letter just turns organic,
// with no picture in it. (To bring it back: use the page's data-organic-picture here instead of null.
// It showed the picture from the home page inside a letter while it was organic, Figma "Frame 219".)
const ORGANIC_PICTURE = null;
const PICTURE_BOX = [297, 96, 846, 832];   // Figma pixels: x, y, width, height

// Phones: a tap also sends "mouse" events; they are ignored right after a finger touched the screen (mobile.js)
const byFinger = () => typeof window.touchedJustNow === "function" && window.touchedJustNow();

// A hidden <svg> to measure outlines in
const measureSvg = document.createElementNS(SVG_NS, "svg");
measureSvg.setAttribute("class", "lab-measure");
document.body.appendChild(measureSvg);

// Points along an outline (d), the same distance apart all the way round, turned into page positions by
// toPage([x, y]). Worked out here rather than by the browser (its getPointAtLength is so slow that measuring
// a title's outlines took most of a second, and the page waited for it before it showed: going from one
// project to the next felt slow, and on some browsers the screen went white meanwhile). The outline is
// followed in many small straight steps (each curve in 32), and the points are then taken at equal distances
// along them. (The outlines use M, L, H, V, C and Z, in absolute positions.)
const CURVE_STEPS = 32;
const flattened = new Map();   // (each outline is followed only once)
function flatten(d) {
  if (flattened.has(d)) return flattened.get(d);
  const tokens = d.match(/[MLHVCZmlhvcz]|-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || [];
  const line = [];   // [x, y, distance from the start]
  let i = 0, cmd = "M", x = 0, y = 0, sx = 0, sy = 0, total = 0;
  const num = () => parseFloat(tokens[i++]);
  const to = (nx, ny, move) => {
    if (!move && line.length) total += Math.hypot(nx - x, ny - y);
    x = nx; y = ny;
    line.push([x, y, total]);
  };
  while (i < tokens.length) {
    if (/[A-Za-z]/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === "M") { to(ox + num(), oy + num(), true); sx = x; sy = y; cmd = rel ? "l" : "L"; }
    else if (C === "L") to(ox + num(), oy + num());
    else if (C === "H") to(ox + num(), y);
    else if (C === "V") to(x, oy + num());
    else if (C === "C") {
      const x0 = x, y0 = y, x1 = ox + num(), y1 = oy + num(), x2 = ox + num(), y2 = oy + num(), x3 = ox + num(), y3 = oy + num();
      for (let k = 1; k <= CURVE_STEPS; k++) {
        const t = k / CURVE_STEPS, u = 1 - t;
        to(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
           u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3);
      }
    } else if (C === "Z") { to(sx, sy); }
    else i++;   // (anything else: skipped)
  }
  const result = { line, total };
  flattened.set(d, result);
  return result;
}
function outlinePoints(d, toPage) {
  const { line, total } = flatten(d);
  const points = [];
  let k = 1;
  for (let n = 0; n < MORPH_POINTS; n++) {
    const want = (total * n) / MORPH_POINTS;
    while (k < line.length - 1 && line[k][2] < want) k++;
    const a = line[k - 1] || line[0], b = line[k] || a, span = b[2] - a[2];
    const t = span > 0 ? Math.min(1, Math.max(0, (want - a[2]) / span)) : 0;
    points.push(toPage([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]));
  }
  return points;
}

// Which way an outline goes round (clockwise or not)
function turning(points) {
  let area = 0;
  points.forEach((p, i) => { const q = points[(i + 1) % points.length]; area += p[0] * q[1] - q[0] * p[1]; });
  return Math.sign(area);
}

// Line up the target's points with the shape's points (same direction, nearest starting point),
// so every point travels as little as possible
function lineUp(from, to) {
  if (turning(from) !== turning(to)) to = [...to].reverse();
  let best = 0, bestCost = Infinity;
  for (let shift = 0; shift < to.length; shift++) {
    let cost = 0;
    for (let i = 0; i < from.length; i++) {
      const q = to[(i + shift) % to.length];
      cost += (from[i][0] - q[0]) ** 2 + (from[i][1] - q[1]) ** 2;
    }
    if (cost < bestCost) { bestCost = cost; best = shift; }
  }
  return from.map((_, i) => to[(i + best) % to.length]);
}

function pathFrom(points) {
  return "M" + points.map((p) => p[0].toFixed(2) + " " + p[1].toFixed(2)).join("L") + "Z";
}

// Thick and gooey: a slow start and a soft stop, never past the shape
function ooze(p) {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  return p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
}
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// Every title's letters, so they can all turn back into their pieces at once (when the page slides out:
// page-change.js calls window.resetOrganic, so no organic letter stays behind on the screen)
const morphResets = [];
window.resetOrganic = () => morphResets.forEach((reset) => reset());

function setUpMorph(white, organicLetters) {
  const container = white ? footerTitle : document.getElementById("lab-first");
  // Phones held upright: the title's pieces stand on whole pixels of the screen (phoneLay, above), so
  // everything here is worked out in the screen's own pixels too: `lay` says where each letter is.
  const lay = ON_PHONE ? (white ? phoneLay.white : phoneLay.black) : null;
  const top = lay ? 0 : white ? TITLE_TOP : 0;   // the white title's box starts at the title's top edge
  const size = lay ? lay.unit : 1;               // one Figma pixel, in the drawing's own units
  const made = [];                               // what is added to the page here (taken away if it is made again)

  // the drawing that shows the reshaping (on top of the shapes, in the same place);
  // it covers the title's band only (y 255 to 775), so it never makes the page longer
  const drawing = document.createElementNS(SVG_NS, "svg");
  drawing.setAttribute("class", white ? "lab-morph lab-morph-white" : "lab-morph");
  if (lay) {
    // (the phone: it covers the screen, one unit for one pixel)
    const [W, H] = window.phoneScreen();
    drawing.setAttribute("viewBox", `0 0 ${W} ${H}`);
    Object.assign(drawing.style, { left: "0px", top: "0px", width: W + "px", height: H + "px" });
  } else {
    drawing.setAttribute("viewBox", "0 255 1440 520");
    drawing.style.top = `calc(${255 - top} * var(--u))`;
  }
  drawing.setAttribute("aria-hidden", "true");
  container.appendChild(drawing);
  made.push(drawing);

  const defs = document.createElementNS(SVG_NS, "defs");
  drawing.appendChild(defs);

  // the picture as a fill (black title only): it lies where Figma puts it, whatever part of it a letter covers
  const pictureId = white ? null : "organic-picture";
  if (ORGANIC_PICTURE && pictureId) {
    const pattern = document.createElementNS(SVG_NS, "pattern");
    pattern.setAttribute("id", pictureId);
    pattern.setAttribute("patternUnits", "userSpaceOnUse");
    const [px, py, pw, ph] = PICTURE_BOX;
    [["x", px], ["y", py], ["width", pw], ["height", ph]].forEach(([k, v]) => pattern.setAttribute(k, v));
    const image = document.createElementNS(SVG_NS, "image");
    image.setAttribute("href", ORGANIC_PICTURE);
    image.setAttribute("width", pw);
    image.setAttribute("height", ph);
    image.setAttribute("preserveAspectRatio", "xMidYMid slice");
    pattern.appendChild(image);
    defs.appendChild(pattern);
  }

  // the organic letters: outer outline and holes, in page positions
  const letters = organicLetters.map((organic, n) => {
    const parts = organic.d.split(/(?=M)/).map((part) => part.trim());
    const inFigma = ([x, y]) => [organic.x + x, organic.y + y];
    let toPage = inFigma;
    if (lay) {
      // (the phone: the organic letter goes where its letter's pieces are on the screen)
      const points = outlinePoints(parts[0], inFigma);
      const piece = lay.nearest([points.reduce((a, p) => a + p[0], 0) / points.length, points.reduce((a, p) => a + p[1], 0) / points.length]);
      toPage = (point) => lay.place(piece, inFigma(point));
    }
    const outer = outlinePoints(parts[0], toPage);
    const middle = [outer.reduce((a, p) => a + p[0], 0) / outer.length, outer.reduce((a, p) => a + p[1], 0) / outer.length];
    // the letter's own goo filter: blur the shapes, then make the edge sharp again, so touching
    // parts flow into each other like drops of liquid
    const filterId = (white ? "goo-white-" : "goo-") + n;
    const filter = document.createElementNS(SVG_NS, "filter");
    filter.setAttribute("id", filterId);
    filter.setAttribute("x", "-30%"); filter.setAttribute("y", "-30%");
    filter.setAttribute("width", "160%"); filter.setAttribute("height", "160%");
    const blur = document.createElementNS(SVG_NS, "feGaussianBlur");
    blur.setAttribute("in", "SourceGraphic");
    blur.setAttribute("stdDeviation", "0");
    const sharpen = document.createElementNS(SVG_NS, "feColorMatrix");
    sharpen.setAttribute("type", "matrix");
    sharpen.setAttribute("values", "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -11");
    filter.append(blur, sharpen);
    defs.appendChild(filter);
    const group = document.createElementNS(SVG_NS, "g");
    drawing.appendChild(group);
    return { outer, middle, holeOutlines: parts.slice(1).map((part) => outlinePoints(part, toPage)),
             shapes: [], holes: [], t: 0, target: 0, from: middle, leaveTimer: null, group, blur, filterId };
  });

  // Which letter each shape belongs to. The shapes that touch each other make one letter of the title (in
  // Figma pixels, where the letters stand well apart); each letter takes the organic letter that covers most
  // of it. A letter that has no organic letter (like PRETTY's P) simply stays as it is on hover, all of it.
  // (Before, each shape went to the organic letter whose middle was nearest: so a shape of a letter without
  // an organic letter of its own could be swallowed by its neighbour, like the W's piece by the O.)
  const mine = titleShapes.filter((shape) => shape.white === white);
  const boxOf = (shape) => {
    const [, , vw, vh] = PIECE_SHAPES[shape.file].viewBox.split(/[\s,]+/).map(Number);
    return [shape.x, shape.y, shape.x + shape.width, shape.y + shape.width * vh / vw];
  };
  const owner = mine.map((_, i) => i);
  const root = (i) => { while (owner[i] !== i) i = owner[i] = owner[owner[i]]; return i; };
  const boxes = mine.map(boxOf);
  boxes.forEach((a, i) => boxes.forEach((b, j) => {
    if (j > i && a[0] <= b[2] + 1 && b[0] <= a[2] + 1 && a[1] <= b[3] + 1 && b[1] <= a[3] + 1) owner[root(i)] = root(j);
  }));
  const blocks = new Map();   // each letter of the title: its box (Figma pixels)
  boxes.forEach((b, i) => {
    const k = root(i), was = blocks.get(k);
    blocks.set(k, was ? [Math.min(was[0], b[0]), Math.min(was[1], b[1]), Math.max(was[2], b[2]), Math.max(was[3], b[3])] : b.slice());
  });
  const organicBoxes = organicLetters.map((organic) => {
    const points = outlinePoints(organic.d.split(/(?=M)/)[0].trim(), ([x, y]) => [organic.x + x, organic.y + y]);
    return [Math.min(...points.map((p) => p[0])), Math.min(...points.map((p) => p[1])), Math.max(...points.map((p) => p[0])), Math.max(...points.map((p) => p[1]))];
  });
  const letterOf = new Map();
  blocks.forEach((b, k) => {
    const overlap = (o) => Math.max(0, Math.min(b[2], o[2]) - Math.max(b[0], o[0])) * Math.max(0, Math.min(b[3], o[3]) - Math.max(b[1], o[1]));
    let best = -1, most = 0.3 * (b[2] - b[0]) * (b[3] - b[1]);   // (it must cover at least a third of it)
    organicBoxes.forEach((o, n) => { if (overlap(o) > most) { most = overlap(o); best = n; } });
    if (best >= 0) letterOf.set(k, letters[best]);
  });

  // every shape: its own outline, and the same number of points on its letter's organic outline
  mine.forEach((shape, i) => {
    const letter = letterOf.get(root(i));
    if (!letter) return;   // (its letter has no organic shape: it stays as it is)
    // (its drawing's own box, from pieces.js: on the phone the <svg> is cut to the shape instead)
    const [vx, vy, vw] = PIECE_SHAPES[shape.file].viewBox.split(/[\s,]+/).map(Number);
    const scale = shape.width / vw;
    const inFigma = ([x, y]) => [shape.x + (x - vx) * scale, shape.y + (y - vy) * scale];
    const toPage = lay ? (point) => lay.place(shape.index, inFigma(point)) : inFigma;
    const d = [...shape.svg.querySelectorAll("path")].map((path) => path.getAttribute("d")).join(" ");
    const from = outlinePoints(d, toPage);
    const path = document.createElementNS(SVG_NS, "path");
    path.style.visibility = "hidden";
    letter.group.appendChild(path);
    // the same outline again, filled with the picture, on top (it fades in as the letter turns organic)
    let picture = null;
    if (ORGANIC_PICTURE && pictureId) {
      picture = document.createElementNS(SVG_NS, "path");
      picture.style.fill = `url(#${pictureId})`;   // (a style, so it wins over the black fill in styles.css)
      picture.style.stroke = `url(#${pictureId})`;   // its edge too, so no plain black outline is left
      picture.style.mixBlendMode = "hard-light";      // Figma: "Hard light" over the black letter
      picture.style.visibility = "hidden";
      letter.group.appendChild(picture);
    }
    letter.shapes.push({ svg: shape.svg, path, picture, from, to: lineUp(from, letter.outer) });
  });
  // the holes, drawn in the background colour on top
  letters.forEach((letter) => letter.holeOutlines.forEach((points) => {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("class", "lab-morph-hole");
    path.style.visibility = "hidden";
    drawing.appendChild(path);
    const mx = points.reduce((a, p) => a + p[0], 0) / points.length, my = points.reduce((a, p) => a + p[1], 0) / points.length;
    letter.holes.push({ path, points, middle: [mx, my] });
  }));

  // how much later each point starts: the further from where the mouse touched, the later
  function delays(letter) {
    const all = letter.shapes.flatMap((s) => s.from);
    const far = Math.max(...all.map((p) => Math.hypot(p[0] - letter.from[0], p[1] - letter.from[1])), 1);
    letter.shapes.forEach((s) => {
      s.delay = s.from.map((p) => OOZE_SPREAD * Math.hypot(p[0] - letter.from[0], p[1] - letter.from[1]) / far);
    });
  }

  function draw(letter) {
    const showing = letter.t > 0;
    // the melting: none at the start and the end, strongest halfway
    const goo = GOO * size * Math.sin(Math.PI * letter.t) ** 0.8;
    if (goo > 0.05) {
      letter.blur.setAttribute("stdDeviation", goo.toFixed(2));
      letter.group.setAttribute("filter", `url(#${letter.filterId})`);
    } else {
      letter.group.removeAttribute("filter");
    }
    letter.shapes.forEach((s) => {
      s.svg.classList.toggle("is-reshaping", showing);   // the real shape hides while reshaping
      s.path.style.visibility = showing ? "visible" : "hidden";
      if (s.picture) s.picture.style.visibility = showing ? "visible" : "hidden";
      if (!showing) return;
      const d = pathFrom(s.from.map((p, i) => {
        // each point runs its own part of the time: it starts later the further it is
        const e = ooze(clamp01((letter.t * (1 + OOZE_SPREAD) - s.delay[i]) / 1));
        return [p[0] + (s.to[i][0] - p[0]) * e, p[1] + (s.to[i][1] - p[1]) * e];
      }));
      s.path.setAttribute("d", d);
      if (s.picture) {
        s.picture.setAttribute("d", d);
        s.picture.style.opacity = ooze(letter.t).toFixed(3);   // the more organic, the more picture
      }
    });
    letter.holes.forEach(({ path, points, middle }) => {
      const e = ooze(clamp01((letter.t * (1 + OOZE_SPREAD) - OOZE_SPREAD * 0.6) / 1));
      path.style.visibility = showing && e > 0 ? "visible" : "hidden";
      path.setAttribute("d", pathFrom(points.map((p) => [middle[0] + (p[0] - middle[0]) * e, middle[1] + (p[1] - middle[1]) * e])));
    });
  }

  // play every letter that is changing; one animation loop for the whole title
  let last = null, running = false;
  function frame(now) {
    const step = last === null ? 0 : (now - last) / MORPH_TIME;
    last = now;
    let busy = false;
    letters.forEach((letter) => {
      if (letter.t === letter.target) return;
      letter.t = letter.target > letter.t ? Math.min(letter.target, letter.t + step) : Math.max(letter.target, letter.t - step);
      draw(letter);
      if (letter.t !== letter.target) busy = true;
    });
    if (busy) requestAnimationFrame(frame);
    else { running = false; last = null; }
  }
  const reset = () => letters.forEach((letter) => {
    clearTimeout(letter.leaveTimer);
    letter.target = 0;
    letter.t = 0;
    draw(letter);
  });
  morphResets.push(reset);
  function goTo(letter, value) {
    letter.target = value;
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  // each letter has its own spot that feels the mouse: around its shapes and its organic shape
  letters.forEach((letter) => {
    const pts = letter.shapes.flatMap((s) => s.from).concat(letter.outer);
    const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]));
    const y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
    const area = document.createElement("div");
    area.className = "lab-title-hover";
    if (lay) {
      // (the phone: its box on the screen, in pixels)
      Object.assign(area.style, { left: x0 + "px", top: y0 + "px", width: x1 - x0 + "px", height: y1 - y0 + "px" });
    } else {
      place(area, [x0, y0 - top]);
      area.style.setProperty("--w", x1 - x0);
      area.style.setProperty("--h", y1 - y0);
    }
    container.appendChild(area);
    made.push(area);
    function oozeFrom(event) {
      clearTimeout(letter.leaveTimer);
      if (letter.t === 0) {
        // the ooze starts where the mouse came in (in page positions)
        const box = area.getBoundingClientRect();
        letter.from = [x0 + ((event.clientX - box.left) / box.width) * (x1 - x0), y0 + ((event.clientY - box.top) / box.height) * (y1 - y0)];
        delays(letter);
      }
      goTo(letter, 1);
    }
    // it stays organic for a moment, then oozes back
    function oozeBackSoon(wait) {
      clearTimeout(letter.leaveTimer);
      letter.leaveTimer = setTimeout(() => goTo(letter, 0), wait);
    }
    // (a tap on a phone also sends mouseenter/mouseleave: then they do nothing, the tap is handled below)
    // (the square cursor turns organic with the letter, and back into the square when the mouse leaves: cursor.js)
    area.addEventListener("mouseenter", (event) => {
      if (byFinger()) return;
      oozeFrom(event);
      if (window.squareCursor) window.squareCursor.organic(true);
    });
    area.addEventListener("mouseleave", () => {
      if (byFinger()) return;
      oozeBackSoon(STAY_TIME);
      if (window.squareCursor) window.squareCursor.organic(false);
    });
    area.addEventListener("click", (event) => {
      // the white title at the end (the next project's name) opens the next project, also with a finger
      if (white && nextPage) {
        // (the black stays and slides up on the next page: page-change.js)
        if (window.pageChange && window.pageChange.nextFromEnd) window.pageChange.nextFromEnd(nextPage);
        else location.href = nextPage;
        return;
      }
      if (byFinger()) {
        // Phones: a tap makes the letter ooze from where the finger touched it; a moment later it oozes back
        oozeFrom(event);
        oozeBackSoon(MORPH_TIME + TAP_STAY_TIME);
        return;
      }
      // the first screen's title still scrolls down when clicked (it lies over the big button)
      if (!white) document.getElementById("lab-first-screen").click();
    });
  });
  // (to take all of it away again, when the title is laid out anew: morphTitle below)
  return {
    remove() {
      reset();
      morphResets.splice(morphResets.indexOf(reset), 1);
      made.forEach((el) => el.remove());
    },
  };
}

// A title's organic letters: made, or made again in its new place (the phone, when the screen's width changes)
const morphs = {};
function morphTitle(white, organicLetters) {
  const key = white ? "white" : "black";
  if (morphs[key]) morphs[key].remove();
  morphs[key] = setUpMorph(white, organicLetters);
  morphs[key].organic = organicLetters;
}
morphSetUps.push(() => Object.keys(morphs).forEach((key) => morphTitle(key === "white", morphs[key].organic)));

// Hovering the title: its letters ooze into organic shapes
morphTitle(false, ORGANIC_LETTERS);   // the black title (first screen)

// ----- The white title at the end: the next project's name -----
// The projects in order (like the arrows, fold-count.js): after the last one comes the first.
// Each has its page and its title file (the same file its own page draws its title from).
const NEXT_PROJECT = {
  "memory-lab.html": ["mahshuf.html", "mahshuf-title.js"],
  "mahshuf.html": ["israeli-movie-archive.html", "archive-title.js"],
  "sense.html": ["memory-lab.html", "lab-organic.js"],
  "israeli-movie-archive.html": ["israeli-cactus.html", "cactus-title.js"],
  "israeli-cactus.html": ["mea-shearim.html", "mea-title.js"],
  "mea-shearim.html": ["how-to-be-pretty.html", "pretty-title.js"],
  "how-to-be-pretty.html": ["sense.html", "sense-title.js"],
};
const thisPage = location.pathname.split("/").pop() || "";
const [nextPage, nextTitleFile] = NEXT_PROJECT[thisPage] || [null, null];

// read the next project's title file (its TITLE_PIECES, TITLE_SCALE and ORGANIC_LETTERS)
function readNextTitle() {
  return fetch(nextTitleFile).then((r) => r.text()).then((text) => new Function(text +
    "\nreturn { pieces: TITLE_PIECES, scale: TITLE_SCALE, organic: ORGANIC_LETTERS };")());
}

// (phones held upright too: their black end at the bottom of the page shows the next project's name)
// The white title's pieces and organic letters. On the big version it is moved by [dx, dy] (Figma pixels).
// On the phone it is laid out like every title (layPhoneTitle, above): on whole pixels, exactly where its own
// page draws it. There it is fixed on the screen and the black end shows only what lies over it (styles.css:
// clip-path), so as the black comes up it uncovers the name, which stands still, and when the next project
// opens the title does not move at all. (No script moves it while scrolling: on a phone that would shake.)
function addWhiteTitle(pieces, scale, organic, dx = 0, dy = 0) {
  if (ON_PHONE) {
    makeShapes(pieces, scale, true);
    whitePieces = { pieces, scale };
    phoneLay.white = null;
    const [W, H] = window.phoneScreen();
    phoneLay.white = window.phoneTitle(pieces, scale, W, H);
    titleShapes.filter((shape) => shape.white)
      .forEach((shape) => window.fitTitlePiece(shape.svg, shape.number, phoneLay.white.boxes[shape.index]));
    morphTitle(true, organic);
    return;
  }
  makeShapes(pieces.map(([n, w, x, y]) => [n, w, x + dx, y + dy]), scale, true);
  morphTitle(true, organic.map((letter) => ({ ...letter, x: letter.x + dx, y: letter.y + dy })));
}
if (footerTitle && !nextPage) {
  addWhiteTitle(TITLE_PIECES, TITLE_SCALE, ORGANIC_LETTERS);
} else if (footerTitle) {
  readNextTitle().then((next) => {
    // its middle goes up or down to where this title's middle is (the middle of the screen at the end of
    // the page); across, it stays where its own page has it (so opening the next page, it does not move)
    const [, t0, , b0] = titleBox(TITLE_PIECES, TITLE_SCALE);
    const [, t1, , b1] = titleBox(next.pieces, next.scale);
    addWhiteTitle(next.pieces, next.scale, next.organic, 0, (t0 + b0) / 2 - (t1 + b1) / 2);
  }).catch(() => {
    // (if it cannot be read: this project's own title, as before)
    addWhiteTitle(TITLE_PIECES, TITLE_SCALE, ORGANIC_LETTERS);
  });
  // (the white title, and the right arrow that stays on the screen, lead to the next project)
}
