// ===== Phones: shared helpers for every page =====
// 1. touchedJustNow(): tells the other scripts whether the last tap was a finger (not a mouse).
//    A phone also sends "mouse" events after every tap (mouseenter, mouseleave, focus…), so the hover
//    effects use this to tell a real mouse from a finger, and give fingers their own tap effects.
// 2. The rotate prompt (turned off: phones held upright now get their own version, phone.js). It used to ask
//    the visitor to turn the phone sideways.
// 3. The small names on the edges (ELANA / GERTEL): on a phone the first tap shows "home|" / "about me|",
//    a second tap opens the link.
// This file is loaded before the page's other scripts, so they can use window.touchedJustNow and
// window.rotatePrompt. Nothing here changes anything for a computer with a mouse.

(function () {
  // ----- 0. "The screen changed size": only when its width changes, on a touch screen -----
  // On a phone the address bar hides and shows while scrolling: the screen gets a little taller or shorter.
  // Measuring everything again each time made things jump, so on a touch screen the page's scripts only
  // measure again when the width changes (the phone is turned). (A computer: every change, as before.)
  const touchScreen = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  window.onScreenResize = (handler) => {
    let width = window.innerWidth;
    window.addEventListener("resize", (event) => {
      // (a "resize" sent by the page's own scripts, after they changed the page, always counts)
      if (touchScreen && event.isTrusted && window.innerWidth === width) return;
      width = window.innerWidth;
      handler();
    });
  };

  // ----- 0a. The colour of the browser's own bars (on a phone: around the page; in some browsers the tab bar) -----
  // The page's light colour (theme-color in each page), but black while the black end of a project fills the
  // screen or the next project opens under it, and dark while the phone's menu is open: so the bars always
  // match what is under them (a light bar over the black end looked like a white band, and flashed as the
  // next project opened)
  const LIGHT = "#f8f9f4";
  window.setBarColour = (colour) => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && meta.getAttribute("content") !== (colour || LIGHT)) meta.setAttribute("content", colour || LIGHT);
  };

  // ----- 0b. Coming back with the browser's Back button (or a swipe back on a phone) -----
  // A browser can bring a page back exactly as it was left, without loading it again: with everything slid
  // out of the screen, or with a project's title built over the home page, and nothing can be pressed.
  // So a page that comes back like that is loaded again, clean, and its things slide in from the edges
  // (page-change.js). The home page comes back straight to the gallery, without its opening.
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    document.documentElement.style.visibility = "hidden";   // (never show the page as it was left)
    const home = document.body.classList.contains("home-page");
    try {
      const page = document.getElementById("about") ? "about" : document.body.classList.contains("lab-page") ? "project" : "home";
      sessionStorage.setItem("slideInPage", JSON.stringify({ page, at: Date.now() }));
    } catch (e) {}
    if (home) location.replace("index.html?gallery");
    else location.reload();
  });

  // ----- 0c. A project's title on a phone held upright: every piece on whole pixels -----
  // The same title is drawn in three places: on the project page's first screen (lab.js), on the home page
  // when a picture is tapped and the pieces build it (phone.js), and in white on the black end of the project
  // before it (lab.js). All three ask this one function where the pieces go, so the title never moves or
  // changes when the page changes.
  // Why whole pixels: a piece drawn at a part of a pixel is drawn soft, and browsers round such places each in
  // their own way (an iPhone moves each piece to the nearest whole pixel on its own), which left the pieces of
  // a letter a little out of line with each other. So the title is laid out like its Figma grid, in whole
  // pixels: every piece is a number of half cells wide and tall (a half cell is a whole number of pixels), each
  // letter is a block of such cells, and the gaps between letters and rows are whole pixels too.
  // pieces: [shape number, width, x, y] in Figma pixels (the page's title file), scale: its TITLE_SCALE;
  // W, H: the screen's width and height (window.phoneScreen()).
  // Gives back: boxes (each piece's place on the screen: x, y, w, h), the title's own box (left, top, width,
  // height), and place(piece number, [x, y]): where a Figma point of that piece's letter is on the screen.

  // The screen: its width, and its height while the browser's bars show ("100svh": it does not change when
  // the address bar hides, so nothing jumps while scrolling)
  window.phoneScreen = () => {
    let probe = document.getElementById("phone-screen-probe");
    if (!probe) {
      probe = document.createElement("div");
      probe.id = "phone-screen-probe";
      probe.style.cssText = "position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
      (document.body || document.documentElement).appendChild(probe);
    }
    return [window.innerWidth, probe.offsetHeight || window.innerHeight];
  };

  // The thin outline round every piece (so touching pieces look merged): on a phone it is one real pixel of
  // the screen past each edge, however sharp the screen is (styles.css uses --piece-stroke)
  const screenPixel = 1 / (window.devicePixelRatio || 1);
  document.documentElement.style.setProperty("--piece-stroke", `${(2 * screenPixel).toFixed(4)}px`);

  const HALF_CELL = 33.7465;   // half a cell in a piece's own drawing (images/flow-piece-NN.svg: 67.49 of its 68)
  // a piece's size in half cells, from its drawing's box ("0 0 68 34" is 2 across and 1 down)
  function pieceCells(number) {
    const [, , vw, vh] = PIECE_SHAPES["flow-piece-" + number + ".svg"].viewBox.split(/[\s,]+/).map(Number);
    return [Math.round(vw / 34), Math.round(vh / 34)];
  }

  window.phoneTitle = function (pieces, scale, W, H) {
    const p = W / 393;
    const ideal = 52.513 / 126.225 * p;      // screen pixels for one Figma pixel (Figma "iPhone 16 - 7": letters 52.51 wide)
    const halfF = HALF_CELL * scale;         // half a cell, in Figma pixels
    // half a cell on the screen: a whole number of pixels (the outline adds one screen pixel to each side of
    // a letter, so the letter as it is seen comes out at Figma's width)
    let half = Math.max(2, Math.round((2 * halfF * ideal - screenPixel) / 2));
    // a gap between two letters or two rows, in whole pixels (the outlines take two screen pixels of it)
    const gap = (f) => (f > 0.5 ? Math.max(1, Math.round(f * ideal + 2 * screenPixel)) : Math.round(f * unit));
    // (the pieces are the same size in every title, so the size is set by the screen alone: the widest
    // title there can be, seven whole letters in a row like MAHSHUF, must still fit with a little room)
    while (half > 2 && 28 * half + 6 * Math.max(1, Math.round(5.58 * ideal + 2 * screenPixel)) > W - 2 * Math.round(3 * p)) half--;
    const unit = half / halfF;               // screen pixels for one Figma pixel inside a letter

    const list = pieces.map(([number, , x, y], i) => {
      const [cols, rows] = pieceCells(number);
      return { i, number, x, y, cols, rows, r: x + cols * halfF, b: y + rows * halfF, letter: i };
    });
    // the letters: pieces that touch each other belong together
    const find = (k) => { while (list[k].letter !== k) k = list[k].letter = list[list[k].letter].letter; return k; };
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
      const A = list[a], B = list[b];
      if (A.r < B.x - 1 || B.r < A.x - 1 || A.b < B.y - 1 || B.b < A.y - 1) continue;
      list[find(a)].letter = find(b);
    }
    const letters = new Map();
    list.forEach((piece) => {
      const key = find(piece.i);
      if (!letters.has(key)) letters.set(key, { x: Infinity, y: Infinity, r: -Infinity, b: -Infinity, pieces: [] });
      const l = letters.get(key);
      l.x = Math.min(l.x, piece.x); l.y = Math.min(l.y, piece.y); l.r = Math.max(l.r, piece.r); l.b = Math.max(l.b, piece.b);
      l.pieces.push(piece);
    });
    // the rows: letters at the same height, from left to right
    const rows = [];
    [...letters.values()].sort((a, b) => a.y - b.y).forEach((l) => {
      const row = rows[rows.length - 1];
      if (row && l.y < row.b - (l.b - l.y) / 2) { row.letters.push(l); row.y = Math.min(row.y, l.y); row.b = Math.max(row.b, l.b); }
      else rows.push({ letters: [l], y: l.y, b: l.b });
    });
    const cells = (f) => Math.round(f / halfF) * half;   // a length of whole half cells, on the screen
    let top = 0;
    rows.forEach((row, k) => {
      row.letters.sort((a, b) => a.x - b.x);
      if (k) top += gap(row.y - rows[k - 1].b);
      row.top = top;
      let left = 0;
      row.letters.forEach((l, n) => {
        if (n) left += gap(l.x - row.letters[n - 1].r);
        l.left = left;
        l.top = row.top + cells(l.y - row.y);
        left += cells(l.r - l.x);
      });
      row.x = row.letters[0].x; row.r = row.letters[row.letters.length - 1].r;
      row.width = left;
      top += cells(row.b - row.y);
    });
    // across, the rows keep the way they line up in Figma with the widest one: the same left edge, the same
    // middle, or the same right edge (and otherwise the same distance from its left edge)
    const widest = rows.reduce((a, b) => (b.r - b.x > a.r - a.x ? b : a));
    rows.forEach((row) => {
      if (Math.abs(row.x - widest.x) < 1) row.left = 0;
      else if (Math.abs((row.x + row.r) / 2 - (widest.x + widest.r) / 2) < 1.6) row.left = Math.round((widest.width - row.width) / 2);
      else if (Math.abs(row.r - widest.r) < 1) row.left = widest.width - row.width;
      else row.left = Math.round((row.x - widest.x) * unit);
    });
    const minLeft = Math.min(...rows.map((row) => row.left));
    const width = Math.max(...rows.map((row) => row.left + row.width)) - minLeft, height = top;
    // on the screen: its middle in the middle across, and 37.5% + 15.3 down the screen (Figma "iPhone 16 - 7"),
    // or higher for a tall title, so its bottom stays 40px above the arrows
    const left0 = Math.round((W - width) / 2) - minLeft;
    const top0 = Math.round(Math.min(H * 0.375 + 15.3 * p, H * 0.5 + 20 * p - 40 - height / 2) - height / 2);
    const boxes = [], home = [];
    rows.forEach((row) => row.letters.forEach((l) => l.pieces.forEach((piece) => {
      const lx = left0 + row.left + l.left, ly = top0 + l.top;
      boxes[piece.i] = { x: lx + cells(piece.x - l.x), y: ly + cells(piece.y - l.y), w: piece.cols * half, h: piece.rows * half };
      home[piece.i] = [l.x, l.y, lx, ly];
    })));
    return {
      boxes, half, unit, width, height, left: left0 + minLeft, top: top0,
      // where a Figma point of piece i's letter is on the screen
      place: (i, [x, y]) => [home[i][2] + (x - home[i][0]) * unit, home[i][3] + (y - home[i][1]) * unit],
      // the piece whose letter is nearest to a Figma point (to place things that belong to a letter)
      nearest: ([x, y]) => list.reduce((best, piece) => {
        const d = Math.hypot((piece.x + piece.r) / 2 - x, (piece.y + piece.b) / 2 - y);
        return d < best[1] ? [piece.i, d] : best;
      }, [0, Infinity])[0],
    };
  };

  // One piece of a title, drawn to fill a box of whole pixels exactly (its drawing's own box is a hair
  // bigger than the shape in it, so here the box is cut to the shape)
  window.titlePiece = function (number, box, className) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    PIECE_SHAPES["flow-piece-" + number + ".svg"].outlines.forEach((d) => {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    });
    if (className) svg.setAttribute("class", className);
    svg.setAttribute("aria-hidden", "true");
    window.fitTitlePiece(svg, number, box);
    return svg;
  };
  window.fitTitlePiece = function (svg, number, box) {
    const [cols, rows] = pieceCells(number);
    svg.setAttribute("viewBox", `0 0 ${HALF_CELL * cols} ${HALF_CELL * rows}`);
    svg.setAttribute("preserveAspectRatio", "none");
    Object.assign(svg.style, { left: box.x + "px", top: box.y + "px", width: box.w + "px", height: box.h + "px" });
  };

  // ----- 1. Was the last tap a finger? -----
  let lastTouch = 0;
  document.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" || event.pointerType === "pen") lastTouch = Date.now();
  }, true);   // "true": we hear it before anyone else
  // true for about 1.5 seconds after a finger touched the screen (the "mouse" events a tap sends come right after)
  window.touchedJustNow = () => Date.now() - lastTouch < 1500;

  // A phone or a small tablet held in the hand: a touch screen with no mouse, and a small screen
  const isPhone = window.matchMedia("(hover: none) and (pointer: coarse)").matches &&
                  Math.min(window.screen.width, window.screen.height) < 600;
  if (isPhone) document.documentElement.classList.add("is-phone");

  // ----- 2. The rotate prompt -----
  const portrait = window.matchMedia("(orientation: portrait)");
  const waiting = [];   // things to do once the prompt is gone (the home page's opening waits for it)

  const prompt = document.createElement("div");
  prompt.className = "rotate-prompt";
  prompt.setAttribute("role", "dialog");
  prompt.setAttribute("aria-label", "Turn your phone sideways");
  // Figma "phone first dcreen": a black upright rectangle of six square pieces (2 across, 3 down) that
  // puzzles its way to lying on its side (3 across, 2 down) and back, and the text in the middle of the screen
  prompt.innerHTML = `
    <div class="rotate-puzzle" aria-hidden="true">
      <span class="rotate-piece" data-piece="A" style="--c: 0; --r: 0"></span>
      <span class="rotate-piece" data-piece="B" style="--c: 1; --r: 0"></span>
      <span class="rotate-piece" data-piece="C" style="--c: 0; --r: 1"></span>
      <span class="rotate-piece" data-piece="D" style="--c: 1; --r: 1"></span>
      <span class="rotate-piece" data-piece="E" style="--c: 0; --r: 2"></span>
      <span class="rotate-piece" data-piece="F" style="--c: 1; --r: 2"></span>
    </div>
    <p class="rotate-prompt-text" aria-label="Rotate your screen for this experience">
      <span class="rotate-prompt-ghost" aria-hidden="true">Rotate your screen for this experience |</span>
      <span class="rotate-prompt-live" aria-hidden="true"><span class="rotate-prompt-typed"></span><span class="flow-edge-cursor"> |</span></span>
    </p>`;

  // ----- The puzzle: upright → on its side → upright, again and again -----
  // Squares (in whole squares): A B / C D / E F upright. Each step slides one piece straight into an empty
  // square, so pieces never overlap. On its side the pieces fill the bottom two rows of three squares;
  // then the whole shape glides half a square left to be centred. Then everything plays backwards.
  const PUZZLE_STEPS = [
    ["F", 1, 0],    // bottom right slides right
    ["D", 0, 1],    // middle right drops into its place
    ["B", 1, 0],    // top right slides right
    ["A", 1, 0],    // top left slides right…
    ["A", 0, 1],    // …and down into the middle
    ["B", 0, 1],    // the far right one drops down
    ["E", -1, 0],   // bottom left slides out to the left…
    ["C", 0, 1],    // …the one above it drops into its place…
    ["E", 0, -1],   // …and it goes up…
    ["E", 1, 0],    // …and back in, above it
  ];
  const STEP_MS = 300, HOLD_UPRIGHT = 1000, HOLD_SIDE = 1100, GLIDE_MS = 400;
  function startPuzzle() {
    const box = prompt.querySelector(".rotate-puzzle");
    const pieces = {};
    box.querySelectorAll(".rotate-piece").forEach((el) => { pieces[el.dataset.piece] = el; });
    const cell = pieces.A.offsetWidth;
    if (!cell || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // the whole timeline: hold, the steps, glide left, hold, glide back, the steps backwards
    const there = STEP_MS * PUZZLE_STEPS.length;
    const total = HOLD_UPRIGHT + there + GLIDE_MS + HOLD_SIDE + GLIDE_MS + there;
    const at = (ms) => ms / total;
    const frames = {};   // each piece's keyframes
    const pos = {};
    Object.keys(pieces).forEach((k) => { pos[k] = [0, 0]; frames[k] = [{ offset: 0, transform: "translate(0px, 0px)" }]; });
    const key = (k, ms) => frames[k].push({ offset: at(ms), transform: `translate(${pos[k][0] * cell}px, ${pos[k][1] * cell}px)`, easing: "ease-in-out" });
    let t = HOLD_UPRIGHT;
    PUZZLE_STEPS.forEach(([k, dx, dy]) => { key(k, t); pos[k][0] += dx; pos[k][1] += dy; key(k, t + STEP_MS); t += STEP_MS; });
    t += GLIDE_MS + HOLD_SIDE + GLIDE_MS;
    [...PUZZLE_STEPS].reverse().forEach(([k, dx, dy]) => { key(k, t); pos[k][0] -= dx; pos[k][1] -= dy; key(k, t + STEP_MS); t += STEP_MS; });
    Object.keys(pieces).forEach((k) => {
      frames[k].push({ offset: 1, transform: "translate(0px, 0px)" });
      frames[k].forEach((f, i) => { if (i && f.offset < frames[k][i - 1].offset) f.offset = frames[k][i - 1].offset; });
      pieces[k].getAnimations().forEach((a) => a.cancel());
      pieces[k].animate(frames[k], { duration: total, iterations: Infinity });
    });
    // the glide: half a square left while it lies on its side
    const sideStart = HOLD_UPRIGHT + there;
    box.getAnimations().forEach((a) => a.cancel());
    box.animate([
      { offset: 0, transform: "translateX(0px)" },
      { offset: at(sideStart), transform: "translateX(0px)", easing: "ease-in-out" },
      { offset: at(sideStart + GLIDE_MS), transform: `translateX(${-cell / 2}px)` },
      { offset: at(sideStart + GLIDE_MS + HOLD_SIDE), transform: `translateX(${-cell / 2}px)`, easing: "ease-in-out" },
      { offset: at(sideStart + 2 * GLIDE_MS + HOLD_SIDE), transform: "translateX(0px)" },
      { offset: 1, transform: "translateX(0px)" },
    ], { duration: total, iterations: Infinity });

    // The sentence types itself out while the pieces go from upright to sideways, stays while it lies on
    // its side, and erases itself while they go back (the bar stands still while it types or erases)
    const words = "Rotate your screen for this experience";
    const text = prompt.querySelector(".rotate-prompt-text");
    const typed = prompt.querySelector(".rotate-prompt-typed");
    const glide = box.getAnimations()[0];
    const backStart = sideStart + 2 * GLIDE_MS + HOLD_SIDE;
    cancelAnimationFrame(startPuzzle.frame);
    (function follow() {
      const ms = (glide.currentTime || 0) % total;
      let part = 0;   // how much of the sentence shows (0 to 1)
      if (ms >= HOLD_UPRIGHT && ms < sideStart) part = (ms - HOLD_UPRIGHT) / there;
      else if (ms >= sideStart && ms < backStart) part = 1;
      else if (ms >= backStart) part = 1 - (ms - backStart) / there;
      const n = Math.round(Math.max(0, Math.min(1, part)) * words.length);
      if (typed.textContent.length !== n) typed.textContent = words.slice(0, n);
      text.classList.toggle("is-typing", part > 0 && part < 1);
      startPuzzle.frame = requestAnimationFrame(follow);
    })();
  }

  // The prompt is no longer shown: phones held upright get their own version of the site (phone.js)
  const PROMPT_ON = false;
  function isShowing() {
    return PROMPT_ON && isPhone && portrait.matches;
  }
  function update() {
    const showing = isShowing();
    document.documentElement.classList.toggle("rotate-prompt-open", showing);
    if (!showing) waiting.splice(0).forEach((todo) => todo());
  }
  // while it shows, a finger on it does not scroll the page under it
  prompt.addEventListener("touchmove", (event) => event.preventDefault(), { passive: false });

  if (PROMPT_ON && isPhone) {
    document.body.appendChild(prompt);
    portrait.addEventListener("change", update);   // turning the phone shows or hides it
    update();
    startPuzzle();
    window.addEventListener("resize", startPuzzle);   // the squares' size follows the screen
  }

  // For the other scripts: is it showing, and "do this once it is gone"
  window.rotatePrompt = {
    isShowing,
    whenGone(todo) { if (isShowing()) waiting.push(todo); else todo(); },
  };

  // ----- 3. The small names on the edges: first tap shows the text, second tap opens the link -----
  const CLOSE_AFTER = 3000;   // ms: the text hides again if there is no second tap
  document.querySelectorAll(".flow-edge").forEach((edge) => {
    let closeTimer = null;
    edge.addEventListener("click", (event) => {
      if (!window.touchedJustNow() || edge.classList.contains("is-open")) return;   // a mouse, or the second tap: open the link
      event.preventDefault();
      document.querySelectorAll(".flow-edge.is-open").forEach((other) => other.classList.remove("is-open"));
      edge.classList.add("is-open");
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => edge.classList.remove("is-open"), CLOSE_AFTER);
    });
  });
  // a tap anywhere else hides the text again
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".flow-edge")) {
      document.querySelectorAll(".flow-edge.is-open").forEach((edge) => edge.classList.remove("is-open"));
    }
  });
})();
