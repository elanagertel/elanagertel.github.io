// ===== The 404 page: the shapes dash about, but they cannot get out of the screen =====
// "404" breaks apart and its shapes dash about in quick straight slides (across, up or down, like the shapes
// everywhere on the site), most of them heading for an edge of the screen: the left 4 for the left edge, the
// right 4 for the right edge, the 0 for the top and the bottom. But the edges push them away, like the mouse
// pushes the big letters away on the home page (magnets that cannot touch): a shape that comes near an edge
// stops short of it and is knocked back in one quick slide. They never run into one another. After a while
// they puzzle back into "404", stay a moment, and off they go again.
(function () {
  const pieces = [...document.querySelectorAll(".error-piece")];
  if (!pieces.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const SLIDE = 340;                                 // ms for one straight slide (quick, like the home page's)
  const PUSH = 300;                                  // ms for the knock back off an edge (the home page's push)
  const BEAT = 90;                                   // ms: pauses between slides are a few of these
  const HOLD = 700;                                  // ms "404" stays whole
  const OUT_TIME = 4200;                             // ms the shapes dash about before they come back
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
  // (shapes that overlap in "404" itself, by design, are only kept apart where they are going)
  let together = [];
  const free = (i, box, end = box) => busy.every((other, j) => j === i || !other || !hits(together[i][j] ? end : box, other));

  // one straight slide of shape i to `to`, in ms, with an easing
  async function slide(i, to, ms, easing) {
    const from = off[i];
    busy[i] = span(boxAt(i, from), boxAt(i, to));
    const anim = pieces[i].animate([{ translate: `${from[0]}px ${from[1]}px` }, { translate: `${to[0]}px ${to[1]}px` }],
      { duration: ms, easing, fill: "forwards" });
    await anim.finished.catch(() => {});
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

  // a shape dashing about until `until` (ms on the page's clock)
  async function dash(i, until, me) {
    const W = window.innerWidth, H = window.innerHeight, keep = FAR * size;
    const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const goal = heading(i);
    await wait(BEAT * Math.floor(Math.random() * 4));
    while (me === run && performance.now() < until) {
      // mostly towards its edge, sometimes another way
      const order = (Math.random() < 0.6 ? [goal] : []).concat(ways.sort(() => Math.random() - 0.5));
      let moved = false;
      for (const way of order) {
        const length = (0.7 + Math.random() * 1.3) * size;
        const now = boxAt(i, off[i]);
        // room up to the edge that way (it keeps `keep` away from it)
        const room = way[0] > 0 ? W - keep - now.right : way[0] < 0 ? now.left - keep
          : way[1] > 0 ? H - keep - now.bottom : now.top - keep;
        const go = Math.min(length, room);
        const nearEdge = go < length;   // (it would come too near the edge: it stops short and is pushed back)
        if (go > 0.15 * size) {
          const to = [off[i][0] + way[0] * go, off[i][1] + way[1] * go];
          if (!free(i, span(now, boxAt(i, to)), boxAt(i, to))) continue;
          await slide(i, to, SLIDE, nearEdge ? "cubic-bezier(0.3, 0, 0.2, 1)" : EASE);
          moved = true;
        }
        if (nearEdge) {
          // the edge pushes it back, like the mouse pushes a letter on the home page
          const back = (1 + Math.random() * 0.8) * size;
          const to = [off[i][0] - way[0] * back, off[i][1] - way[1] * back];
          if (free(i, span(boxAt(i, off[i]), boxAt(i, to)), boxAt(i, to))) { await slide(i, to, PUSH, PUSHED); moved = true; }
        }
        if (moved) break;
      }
      await wait(BEAT * (moved ? Math.floor(Math.random() * 3) : 2));
    }
  }

  // back to its place in "404", in two straight slides (across then up or down, or the other way round:
  // whichever way is clear of the others; if neither is, it waits a moment and looks again)
  async function home(i, me) {
    for (let tries = 0; me === run && (Math.abs(off[i][0]) > 0.5 || Math.abs(off[i][1]) > 0.5); tries++) {
      const [x, y] = off[i];
      const clear = (corner) => free(i, span(boxAt(i, [x, y]), boxAt(i, corner)), boxAt(i, corner)) && free(i, span(boxAt(i, corner), boxAt(i, [0, 0])), boxAt(i, [0, 0]));
      const corner = [[0, y], [x, 0]].find(clear);
      if (corner || tries > 12) {
        const via = corner || [0, y];
        if (Math.abs(via[0] - x) > 0.5 || Math.abs(via[1] - y) > 0.5) await slide(i, via, SLIDE, EASE);
        if (me === run) await slide(i, [0, 0], SLIDE, EASE);
      } else await wait(BEAT * 2);
    }
  }

  async function loop() {
    const me = ++run;
    pieces.forEach((p) => { p.getAnimations().forEach((a) => a.cancel()); p.style.translate = ""; });
    base = pieces.map((p) => p.getBoundingClientRect());
    off = pieces.map(() => [0, 0]);
    busy = base.map((b) => ({ ...b }));
    together = base.map((a, i) => base.map((b, j) => i !== j && hits(a, b)));
    size = base[0].width;
    while (me === run) {
      await wait(HOLD);
      if (me !== run) return;
      const until = performance.now() + OUT_TIME;
      await Promise.all(pieces.map((_, i) => dash(i, until, me)));
      if (me !== run) return;
      await Promise.all(pieces.map((_, i) => home(i, me)));
    }
  }

  loop();
  let resizeTimer = null;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(loop, 200); });
})();
