// ===== The 404 page: the shapes try to get out of the screen, but they cannot =====
// "404" breaks apart: each shape tries to get out three times (three pulses), each at its own time, so they
// do not all go at once. A try is quick straight slides (across, up or down, like the shapes everywhere on the
// site): a short step to one side, then a dash for its edge (the left 4 for the left edge, the right 4 for the
// right edge, the 0 for the top and the bottom). But the edge pushes it away, like the mouse pushes the big
// letters away on the home page (magnets that cannot touch): it stops short of the edge, is knocked back, and
// slides straight back to its place in "404". They never run into one another. After the three pulses "404"
// stays whole a moment, and it starts again.
(function () {
  const pieces = [...document.querySelectorAll(".error-piece")];
  if (!pieces.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const SLIDE = 340;                                 // ms for one straight slide (quick, like the home page's)
  const PUSH = 300;                                  // ms for the knock back off an edge (the home page's push)
  const BEAT = 90;                                   // ms: pauses between slides are a few of these
  const HOLD = 700;                                  // ms "404" stays whole
  const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";     // slow start, soft stop (the site's slides)
  const PUSHED = "cubic-bezier(0.22, 1, 0.36, 1)";   // quick start, soft stop (the home page's magnet push)
  const FAR = 0.45;                                  // how near an edge a shape may come (in shapes)

  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  let run = 0;          // (a new run starts when the screen changes size; the old one stops)
  let base = [];        // each shape's box in "404" (its place, unmoved)
  let off = [];         // how far each shape is from its place now [x, y]
  let busy = [];        // the box each shape takes up while it moves (where it is, and where it is going)
  let size = 0;

  const boxAt = (i, [x, y]) => ({ left: base[i].left + x, top: base[i].top + y, right: base[i].right + x, bottom: base[i].bottom + y });
  const span = (a, b) => ({ left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) });
  const hits = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  // (shapes that overlap in "404" itself, by design, a curve over a square, are free to move off one another;
  // all the others are kept apart the whole way)
  let together = [];
  const deep = (a, b) => a.left < b.right - 3 && b.left < a.right - 3 && a.top < b.bottom - 3 && b.top < a.bottom - 3;
  const free = (i, box) => busy.every((other, j) => j === i || !other || together[i][j] || !hits(box, other));

  // one straight slide of shape i to `to`, in ms, with an easing
  async function slide(i, to, ms, easing) {
    const me = run;
    const from = off[i];
    busy[i] = span(boxAt(i, from), boxAt(i, to));
    const anim = pieces[i].animate([{ translate: `${from[0]}px ${from[1]}px` }, { translate: `${to[0]}px ${to[1]}px` }],
      { duration: ms, easing, fill: "forwards" });
    await anim.finished.catch(() => {});
    // (the screen changed size meanwhile and everything started again from "404": this slide is over)
    if (me !== run) return;
    off[i] = to;
    pieces[i].style.translate = `${to[0]}px ${to[1]}px`;
    anim.cancel();
    busy[i] = boxAt(i, to);
  }

  // which way shape i would most like to go: its edge (the left 4 left, the right 4 right, the 0 up or down)
  function heading(i) {
    const left = Math.min(...base.map((b) => b.left)), right = Math.max(...base.map((b) => b.right));
    const top = Math.min(...base.map((b) => b.top)), bottom = Math.max(...base.map((b) => b.bottom));
    const middleX = (base[i].left + base[i].right) / 2, middleY = (base[i].top + base[i].bottom) / 2;
    const part = Math.min(2, Math.floor((middleX - left) / ((right - left) / 3)));
    if (part === 0) return [-1, 0];
    if (part === 2) return [1, 0];
    return middleY < (top + bottom) / 2 ? [0, -1] : [0, 1];
  }

  // One try to get out: a short step to one side (across its way out), then a dash straight for its edge; it
  // stops short of the edge, and the edge knocks it back (like the mouse pushes a letter on the home page).
  // If the way is not clear of the others, it waits a moment.
  async function tryOut(i, me) {
    const W = window.innerWidth, H = window.innerHeight, keep = FAR * size;
    const goal = heading(i);
    const room = () => {   // how far it can go towards its edge (keeping `keep` away from it)
      const now = boxAt(i, off[i]);
      return goal[0] > 0 ? W - keep - now.right : goal[0] < 0 ? now.left - keep
        : goal[1] > 0 ? H - keep - now.bottom : now.top - keep;
    };
    // a move to `to`, once its way is clear (it waits a few beats at most, then gives that move up)
    const move = async (to, ms, easing) => {
      for (let tries = 0; tries < 6 && me === run; tries++) {
        if (free(i, span(boxAt(i, off[i]), boxAt(i, to)))) { await slide(i, to, ms, easing); return true; }
        await wait(BEAT);
      }
      return false;
    };
    // 1. a short step to one side
    const side = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.9) * size;
    await move([off[i][0] + goal[1] * side, off[i][1] + goal[0] * side], SLIDE, EASE);
    if (me !== run) return;
    // 2. straight for its edge, stopping short of it...
    const rest = room();
    const reached = rest > 0.15 * size && await move([off[i][0] + goal[0] * rest, off[i][1] + goal[1] * rest], SLIDE, "cubic-bezier(0.3, 0, 0.2, 1)");
    if (me !== run || !reached) return;
    // ...where the edge knocks it back
    const back = (1 + Math.random() * 0.8) * size;
    await move([off[i][0] - goal[0] * back, off[i][1] - goal[1] * back], PUSH, PUSHED);
  }

  // Each shape tries three times (three pulses), each at its own time: out, knocked back by the edge, and
  // straight back to its place in "404", on its own (the others come and go at their own times)
  const PULSES = 3;
  async function pulses(i, me) {
    for (let n = 0; n < PULSES && me === run; n++) {
      await wait(BEAT * (1 + Math.floor(Math.random() * 8)));
      if (me !== run) return;
      await tryOut(i, me);
      await home(i, me);
    }
  }

  // back to its place in "404", in two straight slides (across then up or down, or the other way round:
  // whichever way is clear of the others; if neither is, it waits a moment and looks again)
  async function home(i, me) {
    for (let tries = 0; me === run && (Math.abs(off[i][0]) > 0.5 || Math.abs(off[i][1]) > 0.5); tries++) {
      const [x, y] = off[i];
      const clear = (corner) => free(i, span(boxAt(i, [x, y]), boxAt(i, corner))) && free(i, span(boxAt(i, corner), boxAt(i, [0, 0])));
      const corner = [[0, y], [x, 0]].find(clear);
      // (one slide at a time, looking again before each: the others may have moved in the meantime)
      const straight = Math.abs(x) < 0.5 || Math.abs(y) < 0.5;
      if (straight && (free(i, span(boxAt(i, [x, y]), boxAt(i, [0, 0]))) || tries > 24)) await slide(i, [0, 0], SLIDE, EASE);
      else if (!straight && (corner || tries > 24)) await slide(i, corner || [0, y], SLIDE, EASE);
      else await wait(BEAT * 2);
    }
  }

  async function loop() {
    const me = ++run;
    pieces.forEach((p) => { p.getAnimations().forEach((a) => a.cancel()); p.style.translate = ""; });
    // (plain boxes: a copy of the browser's own box object comes out empty)
    base = pieces.map((p) => { const r = p.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width }; });
    off = pieces.map(() => [0, 0]);
    busy = base.map((b) => ({ ...b }));
    together = base.map((a, i) => base.map((b, j) => i !== j && deep(a, b)));
    size = base[0].width;
    while (me === run) {
      await wait(HOLD);
      if (me !== run) return;
      await Promise.all(pieces.map((_, i) => pulses(i, me)));
    }
  }

  loop();
  let resizeTimer = null;
  let lastSize = [window.innerWidth, window.innerHeight];
  window.addEventListener("resize", () => {
    // (a phone's browser bars change the height a little while scrolling: only a real change starts again)
    if (Math.abs(window.innerWidth - lastSize[0]) < 1 && Math.abs(window.innerHeight - lastSize[1]) < 120) return;
    lastSize = [window.innerWidth, window.innerHeight];
    clearTimeout(resizeTimer); resizeTimer = setTimeout(loop, 200);
  });
})();
