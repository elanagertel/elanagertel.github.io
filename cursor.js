// ===== The cursor: a small square piece (Figma: a square 31 × 31) that can turn organic =====
// On every page the mouse is a small square, like one of the site's pieces. It is drawn with "exclusion"
// (white, blended): dark on the light page, light where it is over something dark. Its middle is on the mouse.
// While the mouse is on a letter of a project title that turns organic (lab.js calls squareCursor.organic(true)),
// the square oozes into a liquid blob, like the letter: its soft bumps keep swelling, shrinking and drifting
// around it, it trails a little behind the mouse and stretches the way it moves. When the mouse leaves the
// letter (organic(false)), it oozes back into the square.
// On the project pages it is an arrow pointing down instead, except over something that can be clicked,
// where it turns into the smaller square, like everywhere else, and over the black end at the bottom, where
// it is the square again.
// It is a small drawing (an <svg> with one white shape), not a cut-out box, so no edge of a box ever shows.
// Phones and tablets without a mouse keep no cursor at all.
(function () {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const BOX = 160;          // the drawing's size (screen pixels): room for the blob to wobble and stretch
  const cursor = document.createElementNS(SVG_NS, "svg");
  cursor.setAttribute("class", "square-cursor");
  cursor.setAttribute("aria-hidden", "true");
  cursor.setAttribute("viewBox", `0 0 ${BOX} ${BOX}`);
  cursor.setAttribute("width", BOX);
  cursor.setAttribute("height", BOX);
  const shape = document.createElementNS(SVG_NS, "path");
  cursor.appendChild(shape);
  document.body.appendChild(cursor);
  document.documentElement.classList.add("has-square-cursor");   // (the normal arrow hides, styles.css)

  const half = () => (31 * window.innerWidth / 1440) / 2;   // half the square's side (31 Figma px of 1440)
  const POINTS = 72;        // points around the outline
  const BUMPS = 6;          // soft bumps of the blob
  const OOZE_TIME = reduced ? 1 : 750;   // ms from square to blob (and back)
  const FOLLOW = 0.28;      // as a blob it follows the mouse a little behind, like liquid (0–1 each frame)

  // the blob's own shape: soft bumps, each swelling and shrinking at its own pace and slowly drifting
  // around the blob, so it never holds one shape (a new set every time it turns into a blob)
  let bumps = [];
  function newShape() {
    bumps = Array.from({ length: BUMPS }, (_, k) => ({
      angle: (k / BUMPS) * Math.PI * 2 + (Math.random() - 0.5),
      drift: (Math.random() < 0.5 ? -1 : 1) * (0.0004 + Math.random() * 0.0007),   // radians per ms
      size: 0.16 + Math.random() * 0.3,
      speed: 0.002 + Math.random() * 0.003,
      phase: Math.random() * Math.PI * 2,
      width: 2 + Math.random() * 3,   // how wide the bump is (bigger = narrower)
    }));
  }
  function blobRadius(angle, time) {
    let r = 1;
    bumps.forEach((b) => {
      const at = b.angle + (reduced ? 0 : b.drift * time);
      const near = Math.max(0, Math.cos(angle - at)) ** b.width;
      const swell = reduced ? 1 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * b.speed + b.phase));
      r += b.size * swell * near;
    });
    return r * (reduced ? 1 : 1 + 0.06 * Math.sin(time * 0.003));   // (and the whole blob breathes)
  }
  const ooze = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

  // On the project pages the cursor at rest is not the square but the project pages' arrow (the triangle
  // of the arrows to the other projects, as big as they are: 21.92 × 43.84 of 1440), turned to point down,
  // the way the page goes. It oozes into the blob over a letter and back into the arrow, like the square.
  // (only the project pages: the About page has the same page style, but keeps the square; and the black end
  // at the bottom of a project page has the square again, checkClickable below)
  const ARROW = document.body.classList.contains("lab-page") && !!document.querySelector(".lab-first-screen");
  const blackEnd = ARROW ? document.querySelector(".lab-footer") : null;
  const arrowSize = () => 43.84 * window.innerWidth / 1440;   // (its wide side, at the top; half as tall)
  // Over something that can be clicked (a link, the arrows…) it is not the arrow but the smaller square,
  // like on the other pages: `sq` goes from 0 (the arrow) to 1 (the square) while it changes shape.
  // (On the other pages it is always the square: 1.)
  let sq = ARROW ? 0 : 1, sqTarget = sq;
  const SQUARE_TIME = reduced ? 1 : 250;   // ms from the arrow to the square (the time it takes to shrink)
  // how far the square's edge is from its middle, in the direction `a`
  function squareEdge(a) { return half() / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); }
  // how far the resting shape's edge is from its middle, in the direction `a` (the arrow, the square,
  // or on the way from one to the other)
  function restEdge(a) {
    const m = ooze(sq);
    if (m >= 1) return squareEdge(a);
    if (m <= 0) return arrowEdge(a);
    return arrowEdge(a) * (1 - m) + squareEdge(a) * m;
  }
  // how far the arrow's edge is from its middle, in the direction `a`
  function arrowEdge(a) {
    const w = arrowSize() / 2, h = arrowSize() / 4;   // (half its width, half its height)
    const corners = [[-w, -h], [w, -h], [0, h]];
    const dx = Math.cos(a), dy = Math.sin(a);
    let nearest = Infinity;
    corners.forEach(([x1, y1], k) => {   // (where the line from the middle crosses each side)
      const [x2, y2] = corners[(k + 1) % 3], ex = x2 - x1, ey = y2 - y1;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) return;
      const along = (x1 * ey - y1 * ex) / den, at = (x1 * dy - y1 * dx) / den;
      if (along > 0 && at >= 0 && at <= 1) nearest = Math.min(nearest, along);
    });
    return nearest;
  }

  // The outline: each point between the resting shape's edge and the blob's edge (t: 0 = the square, or
  // the arrow; 1 = blob), the blob stretched along the way it moves
  function outline(t, time, stretch, along) {
    const h = half(), c = BOX / 2, e = ooze(t);
    if (e === 0 && sq === 0) {   // exactly the arrow, pointing down
      const w = arrowSize() / 2, ah = arrowSize() / 4;
      return `M${c - w} ${c - ah}H${c + w}L${c} ${c + ah}Z`;
    }
    if (e === 0 && sq === 1) return `M${c - h} ${c - h}H${c + h}V${c + h}H${c - h}Z`;   // exactly the square
    const points = [];
    for (let i = 0; i < POINTS; i++) {
      const a = (i / POINTS) * Math.PI * 2 + Math.PI / 4;   // (a point on each corner of the square)
      const square = restEdge(a);
      const blob = h * 1.05 * blobRadius(a, time);
      const r = square + (blob - square) * e;
      // stretch: longer along the movement, a little thinner across it (only as a blob)
      const s = stretch * e;
      const x0 = Math.cos(a) * r, y0 = Math.sin(a) * r;
      const u = x0 * Math.cos(along) + y0 * Math.sin(along), v = -x0 * Math.sin(along) + y0 * Math.cos(along);
      const u2 = u * (1 + s), v2 = v * (1 - s * 0.45);
      points.push([c + u2 * Math.cos(along) - v2 * Math.sin(along), c + u2 * Math.sin(along) + v2 * Math.cos(along)]);
    }
    // smooth: joined by short curves through the middles
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const start = mid(points[POINTS - 1], points[0]);
    let d = `M${start[0].toFixed(2)} ${start[1].toFixed(2)}`;
    points.forEach((p, i) => {
      const m = mid(p, points[(i + 1) % POINTS]);
      d += `Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${m[0].toFixed(2)} ${m[1].toFixed(2)}`;
    });
    return d + "Z";
  }

  let mouse = [-500, -500], pos = [-500, -500], speed = [0, 0];
  let t = 0, target = 0, running = false, last = 0;
  function place() { cursor.style.transform = `translate(${pos[0] - BOX / 2}px, ${pos[1] - BOX / 2}px)`; }
  function frame(time) {
    const dt = last ? Math.min(50, time - last) : 16;
    last = time;
    t = target > t ? Math.min(1, t + dt / OOZE_TIME) : Math.max(0, t - dt / OOZE_TIME);
    sq = sqTarget > sq ? Math.min(1, sq + dt / SQUARE_TIME) : Math.max(0, sq - dt / SQUARE_TIME);
    // as a blob it trails behind the mouse like liquid; as a square it sits right on it
    const follow = 1 - (1 - FOLLOW) * ooze(t);
    const next = [pos[0] + (mouse[0] - pos[0]) * follow, pos[1] + (mouse[1] - pos[1]) * follow];
    speed = [next[0] - pos[0], next[1] - pos[1]];
    pos = next;
    const stretch = reduced ? 0 : Math.min(0.55, Math.hypot(speed[0], speed[1]) / 22);
    shape.setAttribute("d", outline(t, time, stretch, Math.atan2(speed[1], speed[0])));
    place();
    if (t === 0 && target === 0 && sq === sqTarget) { running = false; last = 0; return; }   // at rest
    requestAnimationFrame(frame);
  }
  shape.setAttribute("d", outline(0, 0, 0, 0));

  // Going to another page: the new page shows the square right where the mouse was (it remembers it),
  // so the cursor never disappears between pages until the mouse moves again
  const SAVED = "cursorAt";
  try {
    const saved = JSON.parse(sessionStorage.getItem(SAVED) || "null");
    if (saved && Date.now() - saved.at < 10000) {
      mouse = [saved.x, saved.y]; pos = [...mouse]; place();
      cursor.classList.add("is-on");
    }
  } catch (e) {}
  window.addEventListener("pagehide", () => {
    try { sessionStorage.setItem(SAVED, JSON.stringify({ x: mouse[0], y: mouse[1], at: Date.now() })); } catch (e) {}
  });

  // When the mouse is not used for a moment, the cursor goes away; it comes back as soon as it moves
  const IDLE = 2500;   // ms
  let idleTimer = null;
  const awake = () => {
    cursor.classList.add("is-on");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => cursor.classList.remove("is-on"), IDLE);
  };
  if (cursor.classList.contains("is-on")) awake();   // (shown where the mouse was on the page before)

  document.addEventListener("mousemove", (event) => {
    // (scrolling can send a "move" with the mouse still in the same spot: that does not wake it)
    const still = event.clientX === mouse[0] && event.clientY === mouse[1];
    mouse = [event.clientX, event.clientY];
    if (!running) { pos = [...mouse]; place(); }   // (the square: right on the mouse)
    if (!still) awake();
  });
  document.addEventListener("mousedown", awake);
  // it hides while the mouse is outside the window
  document.documentElement.addEventListener("mouseleave", () => cursor.classList.remove("is-on"));
  window.addEventListener("resize", () => { if (!running) shape.setAttribute("d", outline(0, 0, 0, 0)); });

  // A smaller square (over the contact details): the same square, shrunk round its middle
  const SMALL_SQUARE = 0.5;   // its size, compared with the normal square
  shape.style.transformOrigin = `${BOX / 2}px ${BOX / 2}px`;
  shape.style.transition = reduced ? "none" : "scale 250ms cubic-bezier(0.65, 0, 0.35, 1)";

  // Over anything that can be clicked (a link, a button, a picture that opens a project, the arrows,
  // "Contact me"…) the cursor is the smaller square. (The whole first screen of a project page is a button
  // that scrolls down: it does not count, or the cursor would always be small there.)
  const CLICKABLE = "a[href], button:not(.lab-first-screen), [role='button'], .flow-photo, .project-arrow, .flow-contact, .flow-contact-line, .site-nav-item, label, select, summary";
  let onClickable = false, onSmall = false, checking = false;
  // On the project pages: the square over something that can be clicked, the arrow everywhere else
  function restAsSquare(on) {
    if (!ARROW || (on ? 1 : 0) === sqTarget) return;
    sqTarget = on ? 1 : 0;
    if (!running) { running = true; requestAnimationFrame(frame); }
  }
  // what is under the mouse right now (also when something moves under a still mouse, like the arrows
  // sliding out and back in while scrolling): checked on every move of the mouse and every scroll
  let onEnd = false;
  function checkClickable() {
    checking = false;
    const under = mouse[0] < 0 ? null : document.elementFromPoint(mouse[0], mouse[1]);
    const now = !!(under && under.closest && under.closest(CLICKABLE));
    // (the black end of a project page: the mouse is below its top edge)
    const end = !!blackEnd && mouse[1] >= 0 && mouse[1] >= blackEnd.getBoundingClientRect().top;
    if (now === onClickable && end === onEnd) return;
    onClickable = now;
    onEnd = end;
    shape.style.scale = now || onSmall ? String(SMALL_SQUARE) : "";
    restAsSquare(now || onSmall || end);
  }
  const checkSoon = () => { if (!checking) { checking = true; requestAnimationFrame(checkClickable); } };
  document.addEventListener("mousemove", checkSoon);
  window.addEventListener("scroll", checkSoon, { passive: true });
  document.addEventListener("mouseover", checkSoon);

  window.squareCursor = {
    // true: shrink into the smaller square; false: back to the normal size
    small(on) {
      onSmall = on;
      shape.style.scale = on || onClickable ? String(SMALL_SQUARE) : "";
      restAsSquare(on || onClickable || onEnd);
    },
    // true: ooze into a blob (with a letter turning organic); false: back into the square
    organic(on) {
      if (on && t === 0) newShape();
      target = on ? 1 : 0;
      if (!running) { running = true; requestAnimationFrame(frame); }
    },
  };
})();
