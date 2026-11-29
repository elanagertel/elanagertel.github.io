// ===== The 404 page: the shapes try to leave, but they cannot =====
// The shapes of "404" puzzle out towards the edges of the screen (straight slides, like the shapes everywhere
// on the site: first a little sideways, then straight to the edge). The left 4 heads for the left edge, the
// right 4 for the right edge, and the 0 for the top and the bottom.
// At the edge they get stuck: they cannot pass it. They back off and try again, twice, each time from closer,
// and then they give up and puzzle back into "404". Then it starts again.
(function () {
  const pieces = [...document.querySelectorAll(".error-piece")];
  if (!pieces.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const SLIDE = 550;                                // ms for one straight slide (like the home page)
  const BEAT = 110;                                 // ms: the shapes set off on a few beats, not all together
  const HOLD = 1400;                                // ms "404" stays whole before the shapes try again
  const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";    // slow start, soft stop (the site's slides)
  const INTO_WALL = "cubic-bezier(0.55, 0, 1, 1)";  // faster and faster into the edge, stopped dead
  const OFF_WALL = "cubic-bezier(0, 0, 0.3, 1)";    // a quick knock back off the edge

  let animations = [];

  function start() {
    animations.forEach((a) => a.cancel());   // (measure the shapes in their places)
    const W = window.innerWidth, H = window.innerHeight;
    const boxes = pieces.map((p) => p.getBoundingClientRect());
    const left = Math.min(...boxes.map((b) => b.left)), right = Math.max(...boxes.map((b) => b.right));
    const third = (right - left) / 3;
    const size = boxes[0].width;

    // each shape's way out: its edge, a little step sideways first, and the place where it gets stuck
    const plans = boxes.map((b, i) => {
      const middleX = b.left + b.width / 2, middleY = b.top + b.height / 2;
      const part = Math.min(2, Math.floor((middleX - left) / third));   // 0: the left 4, 1: the 0, 2: the right 4
      const sideways = (0.4 + Math.random() * 1.2) * size;                // the first step: 0.4 to 1.6 shapes
      let step, stuck, back;
      if (part === 0 || part === 2) {
        // across to the left or right edge; the first step up or down (away from the middle of the 4)
        const up = middleY < (Math.min(...boxes.map((x) => x.top)) + Math.max(...boxes.map((x) => x.bottom))) / 2;
        const dy = (up ? -1 : 1) * sideways;
        step = [0, dy];
        stuck = part === 0 ? [-b.left, dy] : [W - b.right, dy];
        back = part === 0 ? [1, 0] : [-1, 0];
      } else {
        // up or down to the top or bottom edge; the first step sideways (away from the middle of the 0)
        const centre = (left + right) / 2;
        const dx = (middleX < centre ? -1 : 1) * sideways;
        const up = middleY < (Math.min(...boxes.map((x) => x.top)) + Math.max(...boxes.map((x) => x.bottom))) / 2;
        step = [dx, 0];
        stuck = up ? [dx, -b.top] : [dx, H - b.bottom];
        back = up ? [0, 1] : [0, -1];
      }
      return { step, stuck, back, delay: BEAT * Math.floor(Math.random() * 4), index: i };
    });

    // the moves of one shape, in ms: [time, place, how it moves on from there]
    function timeline({ step, stuck, back, delay }) {
      const off = (px) => [stuck[0] + back[0] * px, stuck[1] + back[1] * px];   // backed off the edge by px
      const keys = [];
      let t = 0;
      const at = (dt, place, easing) => { t += dt; keys.push([t, place, easing]); };
      at(0, [0, 0], "linear");
      at(HOLD + delay, [0, 0], EASE);        // whole, then off it goes: a step sideways...
      at(SLIDE, step, INTO_WALL);            // ...and straight to the edge,
      at(SLIDE, stuck, "linear");            // where it gets stuck
      at(220, stuck, OFF_WALL);
      at(240, off(0.6 * size), INTO_WALL);   // it backs off and tries again
      at(190, stuck, "linear");              // stuck again
      at(160, stuck, OFF_WALL);
      at(180, off(0.25 * size), INTO_WALL);  // once more, from closer
      at(140, stuck, "linear");              // and stuck
      at(420, stuck, EASE);                  // it gives up and puzzles back into "404"
      at(SLIDE, step, EASE);
      at(SLIDE, [0, 0], "linear");
      return keys;
    }
    const timelines = plans.map(timeline);
    // all of them on one loop, so "404" is whole again before they set off again
    const total = Math.max(...timelines.map((keys) => keys[keys.length - 1][0])) + 3 * BEAT;
    animations = pieces.map((piece, i) => {
      const keys = timelines[i].concat([[total, [0, 0], "linear"]]);
      return piece.animate(keys.map(([time, [x, y], easing]) => ({
        offset: time / total, easing, translate: `${x.toFixed(1)}px ${y.toFixed(1)}px`,
      })), { duration: total, iterations: Infinity });
    });
  }

  start();
  let resizeTimer = null;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(start, 200); });
})();
