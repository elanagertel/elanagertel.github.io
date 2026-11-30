// ===== Home page: the opening animation and the project gallery =====
// Figma flow: frame 77 (scattered) → 76 ("ELANA GERTEL") → 75 (gallery).
//   - Opening: the scattered black shapes (FLOW_PIECES in home-moves.js) slide into "ELANA GERTEL"
//     from outside the word in a few long straight slides of 0.55s each, like the move to
//     "THE MEMORY LAB" (FLOW_TIMELINE).
//   - Then each letter moves to the gallery as one block, and the project pictures, names and
//     years (ITEMS below) slide in from the edges like puzzle pieces (ITEM_TIMELINE).
//     Before that they wait outside the page.
// All positions are in home units: Figma pixels divided by HOME_SCALE. In Figma the home shapes got
// smaller (like the project titles); here they keep one size (68) and the page draws everything
// HOME_SCALE times as big (.flow in styles.css uses the same number).
const HOME_SCALE = 0.9351;

// Timing (milliseconds) — must match the planning scripts
const START_PAUSE = 300;    // a moment of empty screen before the shapes slide in from the edges
const LAST_SLIDE = 550;     // extra time after the last planned move, before hovering turns on
const STEP_PAUSE = 800;     // pause once "ELANA GERTEL" is complete

// When each part starts: 0 = the opening (74 → 71), 1 = letters and cards into the gallery (71 → 70)
const STEP_STARTS = [0, FLOW_STEP_ENDS[0] + STEP_PAUSE];

// ----- Project pictures and names -----
// at: [x, y] in frames 77, 76, 75 (home units). null = not on the page yet (it slides in from the edge later).
// Pictures: "kind" picks the picture and how it is cropped (see .photo-… in styles.css).
// number / caption: the project's number ("1  /", left of the picture, always shown in the gallery) and
// its name (under it, shown while the picture is hovered). numberAt: where the number sits (Figma frame 80):
// [Figma pixels left of the picture, Figma pixels above its bottom] (its baseline is on the picture's bottom edge) (Figma: frame "MacBook Pro 16' - 80"). The number also shows in the counter.
const ITEMS = [
  // pictures
  // (Figma "MacBook Pro 16 - 80", Nov 2026: Mea Shearim took The Double Family's place, number 5)
  { type: "photo", kind: "mea",     alt: "Mea Shearim", number: 5, caption: "Mea\nShearim", numberAt: [40.54, 12.55], at: [[1705.7, 761.42], [1705.7, 761.42], [1054.42, 634.16]],
    link: "mea-shearim.html", toTitle: "mea" },   // opens the project page (moves: to-mea-moves.js)
  { type: "photo", kind: "cactus",  alt: "The Israeli Cactus", number: 4, caption: "The Israeli\nCactus", numberAt: [40.54, 12.55], at: [[-434.18, 937.87], [-434.18, 937.87], [350.76, 634.16]],
    link: "israeli-cactus.html", toTitle: "cactus" },   // opens the project page (moves: to-cactus-moves.js)
  { type: "photo", kind: "mind",    alt: "The Memory Lab",  number: 1, caption: "The Memory\nLab", numberAt: [39.54, 11.55], at: [[-391.4, 425.62], [-238.76, 389.96], [490.36, 327.82]],
    link: "memory-lab.html", toTitle: "lab" },          // "mind": opens the project page (moves: to-lab-moves.js)
  // (Figma "MacBook Pro 16 - 80", Nov 2026: Mahshuf's picture, 126 × 125, at x 986, y 19)
  { type: "photo", kind: "sense",   alt: "Mahshuf",         number: 2, caption: "Mahshuf", numberAt: [40.59, 12.58], at: [[1764.52, -18.18], [1764.52, -18.18], [1054.42, 20.32]],
    link: "mahshuf.html", toTitle: "mahshuf" },            // opens the project page (moves: to-mahshuf-moves.js)
  // (Figma, Nov 2026: Sense Shopping, number 7, 126 × 126 at x 1249, y 1168)
  { type: "photo", kind: "shop",    alt: "Sense Shopping",  number: 7, caption: "Sense\nShopping", numberAt: [40.54, 12.55], at: [[1578.44, 1454.39], [1578.44, 1454.39], [1335.69, 1249.06]],
    link: "sense.html", toTitle: "sense" },               // opens the project page (moves: to-sense-moves.js)
  { type: "photo", kind: "archive", alt: "Israeli Movie Archive", number: 3, caption: "The Israeli\nMovie Archive", numberAt: [40.54, 12.55], at: [[-349.7, 1797.67], [-349.7, 1797.67], [1335.19, 174.9]],
    link: "israeli-movie-archive.html", toTitle: "archive" },   // opens the project page (moves: to-archive-moves.js)
  // (Figma, Nov 2026: How to Be Pretty, number 6, 126 × 125 at x 328, y 880; The Double Family, number 8)
  { type: "photo", kind: "pretty",  alt: "How to Be Pretty", number: 6, caption: "How to\nbe Pretty", numberAt: [40.54, 12.55], at: [null, null, [350.76, 941.08]],
    link: "how-to-be-pretty.html", toTitle: "pretty" },   // opens the project page (moves: to-pretty-moves.js)
  { type: "photo", kind: "house",   alt: "Double Family",   number: 8, caption: "Double\nFamily", numberAt: [32.54, 19.55], at: [null, null, [689.81, 1614.73]] },

  // project names (width in Figma pixels; text centred inside it). They show in the opening only:
  // in the gallery each picture shows its own caption while hovered (see "caption" above)
  { type: "name", text: "Shintana",          width: 124, at: [[-255.59, 994.55], [-255.59, 994.55], [382.27, 868.32]] },
  { type: "name", text: "Double Families",   width: 192, at: [[1846.86, 808.47], [1846.86, 808.47], [1129.86, 696.56]] },
  { type: "name", text: "The  \nMemory Lab", width: 175, at: [[-217.09, 457.71], [-217.09, 457.71], [564.7, 372.75]],
    finalText: "The  \nMemory\nLab", finalWidth: 118 },
  { type: "name", text: "The  \nMemory Lab", width: 175, at: [[1944.18, 31.01], [1944.18, 31.01], [1194.53, 66.72]],
    finalText: "The  \nMemory\nLab", finalWidth: 118 },
  { type: "name", text: "The  \nMemory\nLab", width: 118, at: [null, null, [567.66, 1174.36]] },
  { type: "name", text: "Double Families",   width: 192, at: [null, null, [818.89, 1657.11]] },

  // years ("2023" next to The Memory Lab waits outside the frame and comes in with the gallery)
  { type: "year", text: "2023", at: [[-94.11, 436.32], [-86.62, 436.32], [632.55, 353.01]] },
  { type: "year", text: "2023", at: [[1994.44, 787.08], [1994.44, 787.08], [1267.32, 676.81]] },
  { type: "year", text: "2023", at: [[-141.16, 963.53], [-141.16, 963.53], [488.42, 839.7]] },
  { type: "year", text: "2023", at: [[2069.3, 14.97], [2069.3, 14.97], [1279.17, 50.92]] }, // comes in with The Memory Lab (top right)
  { type: "year", text: "2023", at: [null, null, [956.35, 1637.36]] },
];

// Which picture file each kind of picture uses
const PHOTO_FILES = {
  "mea": "gallery-mea2.webp?v=2",   // Mea Shearim (Figma "IMG_0924"; ?v=2: its colour brought back up, Nov 30 2026)
  "shop": "gallery-sense2.webp",   // Sense Shopping (Figma "last one maybe 3")
  "pretty": "gallery-pretty.webp",   // How to Be Pretty (Figma "yonatan")
  "house": "gallery-house.webp?v=2",   // ?v=2: the new picture, without its background (Figma, Nov 2026)
  "brain": "gallery-brain.webp",
  "archive": "gallery-archive.webp",   // the new picture (Figma "לפיגמה ץץץ"): the Israeli Movie Archive
  "mind": "gallery-mind.webp",   // the brain picture as Figma shows it here: cropped to its window, more colourful (Nov 30 2026)
  "cactus": "gallery-cactus2.webp",   // the book's front cover (Figma, Nov 2026)
  "sense": "gallery-mahshuf.webp",   // Mahshuf (Figma, Nov 2026; it was gallery-sense.webp)
  "water-a": "gallery-watercolor.webp",
  "water-b": "gallery-watercolor.webp?v=2",   // ?v=2: the poster without its background (Figma, Nov 2026)
};

const flow = document.getElementById("flow");

// Put an element at [x, y] (Figma pixels). The CSS reads --x and --y.
function place(el, point) {
  el.style.setProperty("--x", point[0]);
  el.style.setProperty("--y", point[1]);
}

// Slide an element in one straight line, taking `duration` milliseconds
function slide(el, axis, value, duration) {
  el.style.transitionDuration = duration + "ms";
  el.style.setProperty(axis === 0 ? "--x" : "--y", value);
}

// ----- Create the shapes -----
// Each shape is drawn as an <svg> right in the page (not an <img>), so it can have a thin black
// outline that reaches past its edge: touching shapes then overlap a tiny bit and look merged,
// with no white hairline between them (see .flow-piece in styles.css).
const SVG_NS = "http://www.w3.org/2000/svg";
const pieceElements = FLOW_PIECES.map((piece) => {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "flow-piece");
  svg.setAttribute("aria-hidden", "true");
  svg.style.setProperty("--w", piece.width);
  place(svg, piece.path[0]);
  flow.appendChild(svg);
  return svg;
});

// Load each shape file once (remembered), and copy its outline into an <svg>
const shapeFiles = new Map();
function loadShape(file) {
  if (!shapeFiles.has(file)) {
    shapeFiles.set(file, fetch("images/" + file).then((answer) => answer.text()).then((text) => {
      const source = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
      // close every outline, so the thin outline goes all the way round
      const outlines = [...source.querySelectorAll("path")].map((path) =>
        path.getAttribute("d").replace(/([^Zz\s])\s*M/g, "$1Z M").replace(/([^Zz\s])\s*$/, "$1Z"));
      return { viewBox: source.getAttribute("viewBox"), outlines };
    }));
  }
  return shapeFiles.get(file);
}

async function drawShape(svg, file) {
  const { viewBox, outlines } = await loadShape(file);
  svg.setAttribute("viewBox", viewBox);
  outlines.forEach((d) => {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  });
}

FLOW_PIECES.forEach((piece, i) => drawShape(pieceElements[i], piece.file));

// ----- The counter on the sides (Figma: "0" and "/  07"): how many projects there are, and the
// number of the project picture under the mouse (0 when none) -----
const twoDigits = (n) => String(n).padStart(2, "0");
const foldNow = document.querySelector(".fold-count-now");
const foldTotal = document.querySelector(".fold-count-total");
if (foldTotal) foldTotal.textContent = "/  " + twoDigits(new Set(ITEMS.map((item) => item.number).filter(Boolean)).size);

// ----- Create the pictures, names and years -----
const itemElements = ITEMS.map((item) => {
  let el;
  if (item.type === "photo") {
    // a window that shows part of the picture (the crop comes from Figma); a link if it opens a page
    el = document.createElement(item.link ? "a" : "div");
    if (item.link) el.href = item.link;
    el.className = "flow-photo photo-" + item.kind;
    const crop = document.createElement("div");
    crop.className = "flow-photo-window";
    const img = document.createElement("img");
    img.src = "images/" + PHOTO_FILES[item.kind];
    img.alt = item.alt;
    crop.append(img);   // always sharp (no blur)
    el.appendChild(crop);
    // where the number sits, exactly as in Figma: [how far left of the picture, how far above its bottom]
    if (item.numberAt) {
      el.style.setProperty("--number-x", item.numberAt[0]);
      el.style.setProperty("--number-y", item.numberAt[1]);
    }
    // the number (shown in the gallery) and the name (hidden until the picture is hovered)
    [["flow-photo-caption", item.caption], ["flow-photo-number", item.number && item.number + "  /"]].forEach(([name, text]) => {
      if (!text) return;
      const label = document.createElement("span");
      label.className = name;
      label.setAttribute("aria-hidden", "true");   // the picture's alt already says it
      label.textContent = text;
      el.appendChild(label);
    });
  } else {
    el = document.createElement("p");
    el.className = item.type === "name" ? "flow-name" : "flow-year";
    el.textContent = item.text;
    if (item.width) el.style.setProperty("--w", item.width);
  }
  const first = item.at.find((p) => p !== null);
  place(el, first);
  if (item.at[0] === null) el.classList.add("is-hidden"); // appears later
  flow.appendChild(el);
  return el;
});

// Move every picture/name to its place in frame number `frame` (0 = 77, 1 = 76, 2 = 75)
function glideItemsTo(frame) {
  ITEMS.forEach((item, i) => {
    const el = itemElements[i];
    const point = item.at[frame];
    if (point === null) return;
    place(el, point);
    el.classList.remove("is-hidden");
    // in the gallery, "The Memory Lab" breaks into three lines
    if (frame === 2 && item.finalText) {
      el.textContent = item.finalText;
      el.style.setProperty("--w", item.finalWidth);
    }
  });
}

// Step 3 begins: the pictures, names and years jump (unseen, outside the page) to where they
// start sliding in from — each project card keeps its layout (ITEM_STARTS in home-moves.js)
function getItemsReadyAtEdges() {
  flow.classList.add("no-item-transition");
  ITEMS.forEach((item, i) => {
    const el = itemElements[i];
    place(el, ITEM_STARTS[i]); // (items that don't move start where they already are)
    el.classList.remove("is-hidden");
    // in the gallery, "The Memory Lab" breaks into three lines
    if (item.finalText) {
      el.textContent = item.finalText;
      el.style.setProperty("--w", item.finalWidth);
    }
  });
  void flow.offsetWidth; // let the browser draw the jump before transitions come back
  flow.classList.remove("no-item-transition");
  flow.classList.add("is-step-3"); // from now on they slide like the shapes
}

// ----- Hovering in the gallery (the plans are in hover-moves.js) -----
// Hovering any picture scatters the shapes; a big letter is pushed away by the mouse like a magnet,
// and the letters and cards near it make room. Like a sliding puzzle: each move is one straight slide, and a new move starts only when
// something changes direction. When the mouse leaves a letter, the same moves play backwards;
// when it leaves a picture, everything glides straight home in one quick motion.
// A new hover effect starts only once the previous one is back home.
let wanted = null;      // which effect the mouse asks for now: "scatter" ("mind"), "scatter-N" (picture N),
                        // a letter's plan, or null
let showing = null;     // which effect is out right now (null = the gallery is at rest)
let busy = false;       // true while an effect is moving

function planFor(key) {
  if (key === "scatter") return HOVER_SCATTER;                          // "mind": Figma's scatter
  if (typeof key === "string") return PHOTO_SCATTERS[key.split("-")[1]]; // another picture: its own scatter
  return key;
}

// The mouse and the letters are like magnets that cannot touch: the mouse pushes a letter the way
// the mouse is moving. If the mouse is almost still, the letter moves away from the side it came from.
// If there is no room that way, it tries the two sideways directions, and last the opposite one.
let mouseMove = [0, 0];   // how the mouse moved lately (pixels)
let lastMouse = null;
document.addEventListener("mousemove", (event) => {
  if (lastMouse) {
    // keep a smooth average of the latest movements
    mouseMove = [mouseMove[0] * 0.5 + (event.clientX - lastMouse[0]), mouseMove[1] * 0.5 + (event.clientY - lastMouse[1])];
  }
  lastMouse = [event.clientX, event.clientY];
});

function escapePlan(letter, area, event) {
  let [pushX, pushY] = mouseMove;
  if (Math.hypot(pushX, pushY) < 3) {
    // almost still: push away from where the mouse is
    const box = area.getBoundingClientRect();
    pushX = (box.left + box.width / 2) - event.clientX;
    pushY = (box.top + box.height / 2) - event.clientY;
  }
  const alongX = pushX > 0 ? "right" : "left";
  const alongY = pushY > 0 ? "down" : "up";
  const backX = pushX > 0 ? "left" : "right";
  const backY = pushY > 0 ? "up" : "down";
  const order = Math.abs(pushX) > Math.abs(pushY)
    ? [alongX, alongY, backY, backX]
    : [alongY, alongX, backX, backY];
  const direction = order.find((d) => letter.plans[d]);
  return letter.plans[direction];
}

// Play a plan forwards (out = true) or backwards (back home)
function playPlan(plan, out, done) {
  plan.moves.forEach(([time, kind, i, from, to, duration]) => {
    const el = kind === "p" ? pieceElements[i] : itemElements[i];
    // backwards: each move starts as long before the end as it started after the beginning
    const start = out ? time : plan.total - time - duration;
    const target = out ? to : from;
    setTimeout(() => {
      el.style.transitionDuration = duration + "ms";
      el.style.transitionTimingFunction = plan.ease || "";   // letters: a quick magnet push
      place(el, target);
    }, start);
  });
  setTimeout(done, plan.total);
}

// After hovering a picture: everything goes straight home together, in one quick glide
// (not the puzzle moves backwards)
const RETURN_TIME = 400;   // ms
function glideHome(plan, done) {
  const home = new Map();   // each element's place before the plan moved it: the "from" of its first move
  [...plan.moves].sort((a, b) => a[0] - b[0]).forEach(([time, kind, i, from]) => {
    const el = kind === "p" ? pieceElements[i] : itemElements[i];
    if (!home.has(el)) home.set(el, from);
  });
  home.forEach((point, el) => {
    el.style.transitionDuration = RETURN_TIME + "ms";
    el.style.transitionTimingFunction = "cubic-bezier(0.33, 1, 0.68, 1)";   // quick start, soft stop
    place(el, point);
  });
  setTimeout(done, RETURN_TIME);
}

// A picture's name fades in while the shapes scatter (fully there once they are fully scattered),
// and fades out the same way while they glide back
let hoveredPhoto = null;   // the picture the mouse asked for last
let namedPhoto = null;     // the picture whose name is showing
// The name types itself out, letter by letter, with a still bar that goes away once it is typed
// (like "About Me  /" and "Home  /" in the bar at the top, contact.js)
const NAME_PER_LETTER = 30;   // ms for each letter
function typeName(photo) {
  const caption = photo.querySelector(".flow-photo-caption");
  if (!caption) return;
  if (!caption.dataset.words) caption.dataset.words = caption.textContent;
  const words = caption.dataset.words;
  clearInterval(caption.typeTimer);
  const box = document.createElement("span");
  const bar = document.createElement("span");
  bar.className = "flow-edge-cursor site-nav-bar";
  bar.textContent = "|";
  caption.textContent = "";
  caption.append(box, bar);
  let shown = 0;
  caption.typeTimer = setInterval(() => {
    shown++;
    box.textContent = words.slice(0, shown);
    if (shown >= words.length) { clearInterval(caption.typeTimer); bar.remove(); }
  }, NAME_PER_LETTER);
}
function showName(photo, on, time) {
  if (!photo) return;
  if (on) { typeName(photo); time = 150; }   // it shows at once and types (instead of fading in)
  photo.style.setProperty("--name-fade", time + "ms");
  // in: slow at first, full only at the very end (when the shapes stop); out: the same, backwards
  photo.style.setProperty("--name-ease", on ? "cubic-bezier(0.7, 0, 1, 1)" : "cubic-bezier(0, 0, 0.3, 1)");
  photo.classList.toggle("is-named", on);
  namedPhoto = on ? photo : null;
}

// Bring the gallery to what the mouse asks for, one effect at a time
function updateHover() {
  if (busy || leaving || !flow.classList.contains("is-done")) return;
  if (showing !== null && showing !== wanted) {
    busy = true;
    const backHome = () => { busy = false; showing = null; updateHover(); };
    if (typeof showing === "string") { showName(namedPhoto, false, RETURN_TIME); glideHome(planFor(showing), backHome); }   // after a picture
    else playPlan(planFor(showing), false, backHome);
  } else if (showing === null && wanted !== null) {
    busy = true;
    showing = wanted;
    const plan = planFor(showing);
    if (typeof showing === "string") showName(hoveredPhoto, true, plan.total);
    playPlan(plan, true, () => { busy = false; updateHover(); });
  }
}

function hoverOn(key) { wanted = key; updateHover(); }
function hoverOff(key) { if (wanted === key) wanted = null; updateHover(); }

// Phones: a tap also sends "mouse" events (mouseenter, focus…). Those are ignored right after a finger
// touched the screen (window.touchedJustNow, in mobile.js); taps get their own effects instead.
const byFinger = () => typeof window.touchedJustNow === "function" && window.touchedJustNow();
const photoShow = {};      // each picture's show(on) (below), so a tap can use it too

// Every picture scatters the shapes (also when reached with the keyboard), turns sharp,
// and shows its number and name (and its number in the counter)
ITEMS.forEach((item, i) => {
  if (item.type !== "photo") return;
  const el = itemElements[i];
  function show(on) {
    el.classList.toggle("is-colored", on);
    if (on) hoveredPhoto = el;
    // (once a project is opening, its number stays: the project page starts with the same number)
    if (foldNow && !leaving) foldNow.textContent = on && item.number ? String(item.number) : "0";
    // each picture scatters the shapes its own way ("mind" like Figma)
    const key = typeof PHOTO_SCATTERS !== "undefined" && PHOTO_SCATTERS[i] ? "scatter-" + i : "scatter";
    on ? hoverOn(key) : hoverOff(key);
  }
  // (a tap on a phone also sends these: then they do nothing, see "tapping a picture" below)
  el.addEventListener("mouseenter", () => { if (!byFinger()) show(true); });
  el.addEventListener("mouseleave", () => { if (!byFinger()) show(false); });
  el.addEventListener("focus", () => { if (!byFinger()) show(true); });
  el.addEventListener("blur", () => { if (!byFinger()) show(false); });
  photoShow[i] = show;
});

// ----- Phones: tapping a picture -----
// The first tap does what hovering does (the shapes scatter, the number and name show);
// a second tap on the same picture opens its project (see goToProject below).
// A tap anywhere else puts everything back.
let tappedPhoto = null;    // the picture shown by a tap (its number in ITEMS), or null
function tapPhoto(i) {
  if (tappedPhoto !== null && tappedPhoto !== i) photoShow[tappedPhoto](false);
  tappedPhoto = i;
  photoShow[i](true);
}
document.addEventListener("click", (event) => {
  if (tappedPhoto === null || !byFinger() || event.target.closest(".flow-photo")) return;
  photoShow[tappedPhoto](false);
  tappedPhoto = null;
});

// Every big letter: an invisible area over the letter's place in the gallery feels the mouse.
// It is a little bigger than the letter (the magnet reacts just before they touch), and it stays
// put, so the letter can slide away without the mouse "leaving" it.
const MAGNET_REACH = 12;   // Figma pixels
const TAP_LETTER_TIME = 1600;   // ms a tapped letter stays pushed away (phones)
LETTER_HOVER.forEach((letter) => {
  const area = document.createElement("div");
  area.className = "flow-letter-area";
  const [left, top, right, bottom] = letter.area;
  place(area, [left - MAGNET_REACH, top - MAGNET_REACH]);
  area.style.setProperty("--w", right - left + 2 * MAGNET_REACH);
  area.style.setProperty("--h", bottom - top + 2 * MAGNET_REACH);
  let plan = null;   // the escape this letter is doing (or wants to do) for the mouse
  area.addEventListener("mouseenter", (event) => {
    if (byFinger()) return;
    plan = escapePlan(letter, area, event);
    hoverOn(plan);
    // while it pushes the letter, the mouse drips into a blob (home-cursor.js)
    if (window.blobCursor && flow.classList.contains("is-done") && !leaving) window.blobCursor.drip();
  });
  area.addEventListener("mouseleave", () => {
    if (byFinger()) return;
    hoverOff(plan);
    if (window.blobCursor) window.blobCursor.release();
  });
  // Phones: a tap pushes the letter away from the finger, and after a moment it slides back
  let backTimer = null;
  area.addEventListener("click", (event) => {
    if (!byFinger()) return;
    mouseMove = [0, 0];   // a finger does not "move": the letter is pushed away from where it was tapped
    if (plan) hoverOff(plan);
    plan = escapePlan(letter, area, event);
    hoverOn(plan);
    clearTimeout(backTimer);
    const tapped = plan;
    backTimer = setTimeout(() => hoverOff(tapped), TAP_LETTER_TIME);
  });
  flow.appendChild(area);
});

// ----- Clicking a project picture: the shapes puzzle into its title, then the project page opens -----
// "mind" → "THE MEMORY LAB" (to-lab-moves.js), the cactus → "THE ISRAELI CACTUS" (to-cactus-moves.js),
// the women on the grass → "SENSE" (to-sense-moves.js), the cake (top right) → "ISRAELI MOVIE ARCHIVE" (to-archive-moves.js).
// Pictures, names and years slide out; shapes the title does not need leave through an edge, and the
// missing ones come in from an edge. The project page starts with the title in the same place, so the
// change of page is not seen.
let leaving = false;

// The planned moves into a project's title (null if its file did not load)
function titleMoves(name) {
  if (name === "lab" && typeof TO_LAB !== "undefined") return TO_LAB;
  if (name === "cactus" && typeof TO_CACTUS !== "undefined") return TO_CACTUS;
  if (name === "sense" && typeof TO_SENSE !== "undefined") return TO_SENSE;
  if (name === "archive" && typeof TO_ARCHIVE !== "undefined") return TO_ARCHIVE;
  if (name === "mea" && typeof TO_MEA !== "undefined") return TO_MEA;
  if (name === "mahshuf" && typeof TO_MAHSHUF !== "undefined") return TO_MAHSHUF;
  if (name === "pretty" && typeof TO_PRETTY !== "undefined") return TO_PRETTY;
  return null;
}

function goToProject(event, i) {
  const link = event.currentTarget.href;
  const plan = titleMoves(ITEMS[i].toTitle);
  event.preventDefault();
  if (leaving) return;
  if (!plan || !flow.classList.contains("is-done") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.location.href = link;   // no animation: open the page right away
    return;
  }
  leaving = true;
  // The title is built right where it is on the project page: its middle (titleMid, home units) in the
  // middle of the screen, level with the side names. The page does not move: the title's place in the
  // plan is moved up or down by `shift` (Figma pixels) instead.
  const u = flow.getBoundingClientRect().width / 1440 * HOME_SCALE;   // one home unit
  const shift = (window.innerHeight / 2 + window.scrollY) / u - plan.titleMid;
  flow.classList.add("is-leaving");
  if (window.blobCursor) window.blobCursor.release();   // the mouse is an arrow again
  if (foldNow && ITEMS[i].number) foldNow.textContent = String(ITEMS[i].number);
  // the counter's numbers wait outside the sides; they slide in with the project's arrows (playToTitle)
  [foldNow, foldTotal].filter(Boolean).forEach((el) => {
    const box = el.getBoundingClientRect();
    el.style.transition = "none";
    el.style.translate = el === foldNow ? `${-(box.right + 20)}px 0` : `${window.innerWidth - box.left + 20}px 0`;
  });
  document.body.classList.add("is-opening-project");   // the counter grows to the project page's size
  // the mouse's square goes away while the gallery leaves; it comes back once the title's pieces have come in
  document.documentElement.classList.add("cursor-away");
  // the plan starts from the shapes this picture spreads out (the mouse is on it): make sure they are there
  const key = PHOTO_SCATTERS[i] ? "scatter-" + i : "scatter";
  const ready = () => {
    if (busy) { setTimeout(ready, 50); return; }
    if (showing === key) { playToTitle(plan, link, shift, plan.shrink); return; }
    busy = true;
    const spread = () => { showing = key; playPlan(planFor(key), true, () => { busy = false; playToTitle(plan, link, shift, plan.shrink); }); };
    if (showing === null) spread();
    else if (typeof showing === "string") glideHome(planFor(showing), spread);   // first take back another effect
    else playPlan(planFor(showing), false, spread);
  };
  ready();
}

// shift: how far (Figma pixels, down) the title is built from its place in the plan, so that it is
// built where it is on the project page.
// size: the title is built with the home shapes, a little bigger than the project page's title, so
// once it is built it shrinks to that size around the middle of the screen, and then the page opens
const INTRO_EARLY = 1600;   // ms before the title is built that the texts under it appear (their bars blink a moment, then they type)
function playToTitle(plan, link, shift, size = 1) {
  // the shapes that come in from the edges (they start shifted too, so their way in stays the same)
  const newPieces = plan.newPieces.map((piece) => {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "flow-piece");
    svg.setAttribute("aria-hidden", "true");
    svg.style.setProperty("--w", piece.width);
    place(svg, [piece.start[0], piece.start[1] + shift]);
    flow.appendChild(svg);
    drawShape(svg, piece.file);
    return svg;
  });
  const elementOf = ([kind, n]) => kind === "i" ? itemElements[n]
    : (n < pieceElements.length ? pieceElements[n] : newPieces[n - pieceElements.length]);
  const at = (el) => [parseFloat(el.style.getPropertyValue("--x")), parseFloat(el.style.getPropertyValue("--y"))];

  // The shapes already on the page that go into the title: their last slide up or down is made
  // longer or shorter by `shift` (a shape that only slides sideways gets it in its last slide).
  const moves = plan.moves.map((move) => [...move]);
  plan.bodies.forEach((things, body) => {
    const own = moves.filter((move) => move[1] === body).sort((a, b) => a[0] - b[0]);
    if (things[0][0] !== "p" || things[0][1] >= pieceElements.length) return;
    const [x, y] = at(elementOf(things[0]));
    const end = [x + own.reduce((s, m) => s + m[2], 0), y + own.reduce((s, m) => s + m[3], 0)];
    const intoTitle = end[0] > -10 && end[0] < 1440 / HOME_SCALE && end[1] > -10 && end[1] < 1100 / HOME_SCALE;   // the others leave the page
    if (!intoTitle) return;
    if (!own.length) { moves.push([0, body, 0, shift]); return; }   // already on its spot: only up or down with the title
    const upDown = own.filter((move) => move[2] === 0);
    (upDown.length ? upDown[upDown.length - 1] : own[own.length - 1])[3] += shift;
  });

  // The new shapes wait outside the screen until their first slide brings them in. On a tall screen
  // some would wait inside it, so they are moved back along that slide's line until fully outside,
  // and the slide is made that much longer (like the opening: in from beyond the edge, without stopping).
  const unit = flow.getBoundingClientRect().width / 1440 * HOME_SCALE;   // one home unit, in screen pixels
  const MARGIN = 8;   // screen pixels beyond the edge
  plan.bodies.forEach((things, body) => {
    if (things[0][0] !== "p" || things[0][1] < pieceElements.length) return;
    const first = moves.filter((move) => move[1] === body).sort((a, b) => a[0] - b[0])[0];
    if (!first) return;
    const box = elementOf(things[0]).getBoundingClientRect();
    let extra = 0;   // how far back (home units)
    if (first[3] > 0) extra = (box.bottom + MARGIN) / unit;                        // comes down from the top
    else if (first[3] < 0) extra = (window.innerHeight - box.top + MARGIN) / unit; // comes up from the bottom
    else if (first[2] > 0) extra = (box.right + MARGIN) / unit;                    // comes in from the left
    else if (first[2] < 0) extra = (window.innerWidth - box.left + MARGIN) / unit; // comes in from the right
    if (extra <= 0) return;   // already outside
    const axis = first[2] !== 0 ? 2 : 3, sign = Math.sign(first[axis]);
    things.forEach((thing) => {
      const el = elementOf(thing), [x, y] = at(el);
      el.style.transitionDuration = "0ms";   // jump there (nobody sees it yet)
      place(el, axis === 2 ? [x - sign * extra, y] : [x, y - sign * extra]);
    });
    first[axis] += sign * extra;
  });

  // The things that leave (shapes the title does not need, pictures, names, years) stop on a line
  // that can be inside the screen (page scrolled down, or a tall screen). Their last slide is made
  // longer until they are fully outside, so nothing is left lying in the frame.
  plan.bodies.forEach((things, body) => {
    if (things[0][0] === "p" && things[0][1] >= pieceElements.length) return;   // new shapes go into the title
    const own = moves.filter((move) => move[1] === body).sort((a, b) => a[0] - b[0]);
    if (!own.length) return;
    const [x, y] = at(elementOf(things[0]));
    const dx = own.reduce((s, m) => s + m[2], 0), dy = own.reduce((s, m) => s + m[3], 0);
    // into the title or not: decided from the plan itself (before `shift` moved the title up or down)
    const planned = plan.moves.filter((move) => move[1] === body);
    const px = x + planned.reduce((s, m) => s + m[2], 0), py = y + planned.reduce((s, m) => s + m[3], 0);
    const inTitle = px > -10 && px < 1440 / HOME_SCALE && py > -10 && py < 1100 / HOME_SCALE;
    if (things[0][0] === "p" && inTitle) return;   // goes into the title
    // where the body's box will be on the screen at the end
    const boxes = things.map((thing) => elementOf(thing).getBoundingClientRect()).filter((b) => b.width > 0);
    if (!boxes.length) return;
    const end = { left: Math.min(...boxes.map((b) => b.left)) + dx * unit, right: Math.max(...boxes.map((b) => b.right)) + dx * unit,
                  top: Math.min(...boxes.map((b) => b.top)) + dy * unit, bottom: Math.max(...boxes.map((b) => b.bottom)) + dy * unit };
    const last = own[own.length - 1];
    let extra = 0;   // how much further (home units)
    if (last[3] > 0) extra = (window.innerHeight - end.top + MARGIN) / unit;   // leaves down
    else if (last[3] < 0) extra = (end.bottom + MARGIN) / unit;               // leaves up
    else if (last[2] > 0) extra = (window.innerWidth - end.left + MARGIN) / unit;  // leaves right
    else if (last[2] < 0) extra = (end.right + MARGIN) / unit;                // leaves left
    if (extra <= 0) return;   // already ends outside
    const axis = last[2] !== 0 ? 2 : 3;
    last[axis] += Math.sign(last[axis]) * extra;
  });

  // every slide: the whole body (a shape, or a picture with its name and year) moves together
  moves.forEach(([time, body, dx, dy]) => {
    setTimeout(() => {
      plan.bodies[body].forEach((thing) => {
        const el = elementOf(thing);
        el.style.transitionDuration = plan.slide + "ms";
        el.style.transitionTimingFunction = "";
        place(el, [parseFloat(el.style.getPropertyValue("--x")) + dx, parseFloat(el.style.getPropertyValue("--y")) + dy]);
      });
    }, time);
  });
  // the project page's arrows (to the previous / next project) slide in from the sides while the title is
  // built, and land with it, exactly where they are on the project page
  const arrows = document.createElement("div");
  arrows.className = "project-arrows-preview";
  arrows.setAttribute("aria-hidden", "true");
  ["prev", "next"].forEach((side) => {
    const arrow = document.createElement("span");
    arrow.className = "project-arrow project-arrow-" + side;
    arrow.innerHTML = '<img src="images/project-arrow.svg?v=2" alt="">';
    arrows.appendChild(arrow);
  });
  document.body.appendChild(arrows);
  // the counter's numbers come in with them, from the same sides (they wait outside: goToProject)
  const numbers = [foldNow, foldTotal].filter(Boolean);
  setTimeout(() => {
    arrows.classList.add("is-in");
    numbers.forEach((el) => { el.style.transition = ""; el.style.translate = ""; });
  }, Math.max(0, plan.total - 550));

  // the project page's texts under the title start typing before the title is fully built
  // (type-texts.js draws them where they are on the project page; the project page then goes on typing them)
  let preview = null;
  fetch(link).then((answer) => answer.text()).then((html) => {
    const page = new DOMParser().parseFromString(html, "text/html");
    if (typeof window.typeIntroPreview === "function" && window.matchMedia("(hover: hover)").matches) {
      const texts = [...page.querySelectorAll(".lab-intro")].map((p) => ({
        className: p.className, style: p.getAttribute("style") || "", text: p.textContent.trim() }));
      if (!texts.length) return;
      // the project's own class (e.g. "memory"): it tells the texts how tall the title is, so they stand
      // exactly where they will on the project page
      const main = page.querySelector("main");
      const project = main ? [...main.classList].filter((c) => c !== "lab" && c !== "lab-invert").join(" ") : "";
      const show = () => { if (!preview) preview = window.typeIntroPreview(texts, new URL(link).pathname, project); };
      setTimeout(show, Math.max(0, plan.total - INTRO_EARLY));
    }
  }).catch(() => {});
  // Once the plan is over: wait until every shape has really landed (with many shapes moving at once the
  // browser can start a slide a little late), show the finished title for a moment, then open the page
  const SHRINK = 300;   // ms
  const HOLD = 250;     // ms the finished title stays before the project page opens
  const stillMoving = () => document.getAnimations().some((a) =>
    a instanceof CSSTransition && a.playState === "running" && flow.contains(a.effect.target));
  const whenLanded = (then, waited = 0) => {
    if (stillMoving() && waited < 1500) setTimeout(() => whenLanded(then, waited + 50), 50);
    else then();
  };
  setTimeout(() => whenLanded(() => {
    document.documentElement.classList.remove("cursor-away");   // (the title's pieces are in: the mouse is back)
    setTimeout(() => {
      const box = flow.getBoundingClientRect();
      flow.style.transformOrigin = `${box.width / 2}px ${window.innerHeight / 2 - box.top}px`;
      flow.style.transition = `transform ${SHRINK}ms ease-in-out`;
      flow.style.transform = `scale(${size})`;
    }, HOLD);
    setTimeout(() => { if (preview) preview.save(); window.location.href = link; }, HOLD + (size === 1 ? 0 : SHRINK + 50));
  }), plan.total);
}

// (phones: the first tap on a picture only shows it, see "tapping a picture" above; the second opens it)
ITEMS.forEach((item, i) => {
  if (item.type !== "photo") return;
  itemElements[i].addEventListener("click", (event) => {
    if (byFinger() && tappedPhoto !== i) {
      event.preventDefault();
      if (flow.classList.contains("is-done") && !leaving) tapPhoto(i);
      return;
    }
    if (item.link) goToProject(event, i);
  });
});

// The opening is over: the gallery is ready for hovering
function finishOpening() {
  document.body.classList.remove("nav-waiting");   // (in case it is still waiting)
  flow.classList.remove("is-animating", "is-step-3");
  flow.classList.add("is-done");
  updateHover(); // in case the mouse is already on something
}

// Show the gallery right away (no animation)
function showGallery() {
  pieceElements.forEach((piece, i) => place(piece, FLOW_PIECES[i].path[2]));
  // coming in from another page (or the opening skipped): the top bar types itself out, a word on each beat
  // (after contact.js has prepared the words, which loads after this file)
  NAV_BEATS.forEach((selectors, k) => setTimeout(() => selectors.forEach((sel) => {
    if (window.typeNavIn) window.typeNavIn(document.querySelector(sel));
  }), 100 + k * 150));
  glideItemsTo(2);
  // coming back from a project page: the shapes and pictures slide in from the edges (page-change.js)
  const flowThings = [...flow.querySelectorAll(".flow-piece, .flow-photo, .flow-name, .flow-year")];
  if (window.pageChange && window.pageChange.cameBack()) window.pageChange.slideIn(flowThings, finishOpening);
  else finishOpening();
}

// ----- The big "ELANA GERTEL" in the middle of the screen -----
// The opening is planned for Figma's 1024-high screen. On any other screen height the shapes' up-and-down
// places on the way into the name are all moved by the same amount (nameShift), so the finished name is in
// the middle of the screen. Every shape then makes its own up-or-down slide on the way to the gallery
// (FLOW_TIMELINE, step 2), which takes it to its exact place: no extra movement anywhere.
const NAME_MIDDLE = 512;  // Figma frame 76: the middle of the finished name (the middle of its 1024-high screen)
function nameShift() {
  const homeUnit = flow.clientWidth / 1440 * HOME_SCALE;   // one home unit, in screen pixels
  return (window.innerHeight / 2 - NAME_MIDDLE * flow.clientWidth / 1440) / homeUnit;   // in home units
}

// ----- Into the gallery in three clean movements -----
// When the big name breaks apart, everything moves on the same three beats, one 0.55s slide right after
// the other (planned that way in home-moves.js): the letters, the pictures with their numbers, and the bar
// at the top with the counter.
const BEAT = 550;   // ms: one slide

// The bar at the top and the counter wait outside the screen while the big name is built; then they
// slide in on the three beats (a few on each, not all together): the words of the bar down from the top,
// the counter's two numbers in from the sides.
const NAV_BEATS = [[".flow-contact", ".fold-count-total"], [".site-nav-about", ".site-nav-name"], [".site-nav-home", ".fold-count-now"]];
function slideNavIn() {
  NAV_BEATS.forEach((selectors, k) => {
    setTimeout(() => selectors.forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      el.classList.add("is-in");
      // the words of the top bar type themselves out as they slide in (contact.js), and go on typing a
      // moment after they have landed, so the typing is seen ("Home  /" is short: it was typed while it was
      // still above the screen, and seemed only to slide in)
      const ghost = el.querySelector(".site-nav-ghost");
      const typing = ghost ? ghost.textContent.length * 80 : 0;   // (80 ms a letter, contact.js)
      const wait = Math.max(0, BEAT + 400 - typing);
      if (window.typeNavIn) setTimeout(() => window.typeNavIn(el), wait);
    }), START_PAUSE + STEP_STARTS[1] + k * BEAT);
  });
}

// ----- Play the opening animation -----
// The screen starts empty: every shape waits beyond the edge of the screen, on the line of its first slide,
// and that slide brings it straight in (through where it used to wait, without stopping) and on into the name.
function playOpening() {
  window.scrollTo(0, 0);   // (opened again from lower down the gallery: the opening is at the top of the page)
  const homeUnit = flow.clientWidth / 1440 * HOME_SCALE;
  const shift = nameShift();
  const screenRight = 1440 / HOME_SCALE, screenBottom = window.innerHeight / homeUnit;
  const OUTSIDE = 110;   // home units beyond the edge (more than a shape)
  const stepTwo = STEP_STARTS[1];
  // each shape's first slide on the way into the name
  const firstSlide = FLOW_PIECES.map(() => null);
  FLOW_TIMELINE.forEach(([time, moves]) => {
    if (time >= stepTwo) return;
    moves.forEach(([i, axis, value]) => { if (!firstSlide[i]) firstSlide[i] = { axis, value }; });
  });
  pieceElements.forEach((el, i) => {
    const [x, y] = FLOW_PIECES[i].path[0];
    const first = firstSlide[i];
    let start = [x, y + shift];
    if (first && first.axis === 0) start[0] = first.value > x ? -OUTSIDE : screenRight + OUTSIDE * 0.2;
    else if (first) start[1] = first.value + shift > y + shift ? -OUTSIDE : screenBottom + OUTSIDE * 0.2;
    place(el, start);
  });
  void flow.offsetWidth;   // draw them outside before the slides start

  flow.classList.add("is-animating"); // turns on the CSS transitions

  // the shapes: every planned slide at its time (straight slides; a new one only when a shape turns).
  // On the way into the name the up-and-down places are moved by `shift`; on the way to the gallery not.
  FLOW_TIMELINE.forEach(([time, moves]) => {
    setTimeout(() => {
      moves.forEach(([i, axis, value, duration]) =>
        slide(pieceElements[i], axis, axis === 1 && time < stepTwo ? value + shift : value, duration));
    }, START_PAUSE + time);
  });

  // during the opening everything else waits outside the frame (frame 71 positions)
  setTimeout(() => glideItemsTo(1), START_PAUSE + STEP_STARTS[0]);

  // then they slide in from the edges like puzzle pieces (planned in ITEM_TIMELINE, on the three beats)
  setTimeout(getItemsReadyAtEdges, START_PAUSE + STEP_STARTS[1]);
  ITEM_TIMELINE.forEach(([time, i, axis, value, duration]) => {
    setTimeout(() => slide(itemElements[i], axis, value, duration), START_PAUSE + time);
  });
  slideNavIn();

  const end = START_PAUSE + FLOW_STEP_ENDS[1] + LAST_SLIDE;
  setTimeout(finishOpening, end);
}

// Visitors who asked their device for less motion see the gallery right away, and so does anyone
// coming back from another page through the small name on the edges (index.html?gallery)
// On a phone held upright, the opening waits until the rotate prompt (mobile.js) is gone, so it is not missed.
const skipIntro = new URLSearchParams(window.location.search).has("gallery");
if (skipIntro || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  showGallery();
} else if (window.rotatePrompt) {
  window.rotatePrompt.whenGone(playOpening);
} else {
  playOpening();
}
