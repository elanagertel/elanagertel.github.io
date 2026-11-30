// ===== Project pages: the counter on the sides, and the arrows to the other projects =====
// The counter (Figma: "3" on the left, "/  07" on the right): this project's number out of all the projects,
// like on the home page; it stays on the screen the whole way down the page.
// The arrows on the first screen lead to the previous and the next project (going round: after the last
// project comes the first).
(function () {
  // The projects in the order of their numbers on the home page (home.js); null = no page yet
  const PROJECTS = [
    "memory-lab.html",               // 1  The Memory Lab
    "mahshuf.html",                  // 2  Mahshuf (it took Sense Shopping's place, Nov 2026)
    "israeli-movie-archive.html",    // 3  The Israeli Movie Archive
    "israeli-cactus.html",           // 4  The Israeli Cactus
    "mea-shearim.html",              // 5  Mea Shearim (The Double Family is not numbered any more)
    "how-to-be-pretty.html",         // 6  How to Be Pretty
    "sense.html",                    // 7  Sense Shopping
    null,                            // 8  The Double Family (no page yet)
  ];
  const twoDigits = (n) => String(n).padStart(2, "0");
  const page = location.pathname.split("/").pop() || "";
  const number = PROJECTS.indexOf(page) + 1;   // this project's number (0 if unknown)

  // ----- The arrows: the nearest projects before and after this one that have a page -----
  function neighbour(step) {
    for (let k = 1; k <= PROJECTS.length; k++) {
      const i = ((number - 1 + step * k) % PROJECTS.length + PROJECTS.length) % PROJECTS.length;
      if (PROJECTS[i] && PROJECTS[i] !== page) return PROJECTS[i];
    }
    return null;
  }
  [[".project-arrow-prev", -1], [".project-arrow-next", 1]].forEach(([selector, step]) => {
    const arrow = document.querySelector(selector);
    const target = number ? neighbour(step) : null;
    if (arrow && target) arrow.href = target;
    else if (arrow) arrow.hidden = true;
  });

  // ----- The counter -----
  const now = document.querySelector(".fold-count-now");
  const total = document.querySelector(".fold-count-total");
  if (!now || !total) return;

  // Each side shows its text in a span; a new text rolls in over the old one
  const ROLL = 450;   // ms
  function show(side, text, forward, animate) {
    const old = side.querySelector(".fold-count-text");
    if (old && old.textContent === text) return;
    const fresh = document.createElement("span");
    fresh.className = "fold-count-text";
    fresh.textContent = text;
    side.textContent = "";
    if (old) side.appendChild(old);
    side.appendChild(fresh);
    if (!old || !animate) { if (old) old.remove(); return; }
    const ease = "cubic-bezier(0.65, 0, 0.35, 1)";
    const from = forward ? "110%" : "-110%";
    fresh.animate([{ translate: `0 ${from}` }, { translate: "0 0" }], { duration: ROLL, easing: ease });
    old.animate([{ translate: "0 0" }, { translate: `0 ${forward ? "-110%" : "110%"}` }], { duration: ROLL, easing: ease })
      .finished.then(() => old.remove());
  }

  // It shows this project's number out of all the projects ("4" and "/  05"), and stays in its place on the
  // side of the screen the whole way down the page (on the phone too).
  now.dataset.project = String(number || 0);
  // (the next project's number: on the phone it shows at the black end, which leads to that project)
  const nextPage = number ? neighbour(1) : null;
  now.dataset.next = nextPage ? String(PROJECTS.indexOf(nextPage) + 1) : now.dataset.project;
  total.dataset.project = "/  " + twoDigits(PROJECTS.length);
  show(now, String(number || 0), true, false);
  show(total, "/  " + twoDigits(PROJECTS.length), true, false);

  // ----- Typing, like the words in the bar at the top (contact.js) -----
  // Hovering a number types it out again, letter by letter, with the same bar (it keeps its own style).
  // (Going from one project to another, the numbers slide out and in with the arrows: page-change.js)
  // An invisible copy keeps its size while it types, so it never jumps (like the bar's words).
  const PER_LETTER = 80;   // ms for each letter (like the bar at the top)
  function typeOut(side, words = side.querySelector(".fold-count-text").textContent) {
    const ghost = document.createElement("span");
    ghost.className = "site-nav-ghost";
    ghost.textContent = words;
    const box = document.createElement("span");
    const bar = document.createElement("span");
    bar.className = "flow-edge-cursor site-nav-bar";
    bar.textContent = "|";
    const live = document.createElement("span");
    live.className = "site-nav-live";
    live.append(box, bar);
    const text = document.createElement("span");
    text.className = "fold-count-text";
    text.append(ghost, live);
    side.textContent = "";
    side.appendChild(text);
    clearInterval(side.typing);
    let shown = 0;
    side.typing = setInterval(() => {
      shown++;
      box.textContent = words.slice(0, shown);
      if (shown >= words.length) {
        clearInterval(side.typing);
        side.typing = null;
        side.textContent = "";   // (typed: back to plain words, the bar goes away)
        const plain = document.createElement("span");
        plain.className = "fold-count-text";
        plain.textContent = words;
        side.appendChild(plain);
      }
    }, PER_LETTER);
  }
  const byFinger = () => typeof window.touchedJustNow === "function" && window.touchedJustNow();
  [now, total].forEach((side) => side.addEventListener("mouseenter", () => {
    if (!byFinger() && !side.typing) typeOut(side);
  }));

  // Hovering the left arrow: the number under it types out the previous project's number ("1"), and types
  // this page's number back when the mouse leaves. (Hovering the right arrow changes nothing: its numbers
  // stay as they are.)
  [[".project-arrow-prev", -1, now, (n) => String(n)]]
    .forEach(([selector, step, side, format]) => {
      const arrow = document.querySelector(selector);
      const target = number ? neighbour(step) : null;
      if (!arrow || !target) return;
      const theirs = format(PROJECTS.indexOf(target) + 1);
      const mine = () => side.dataset.project;
      arrow.addEventListener("mouseenter", () => { if (!byFinger()) typeOut(side, theirs); });
      arrow.addEventListener("mouseleave", () => { if (!byFinger()) typeOut(side, mine()); });
    });
})();


// ===== While scrolling down: the arrows and the numbers leave through the sides =====
// They stay while the short texts under the title scroll out; then, as the page goes on scrolling, the left
// arrow and number slide out through the left edge and the right ones through the right edge (straight
// across, along with the scrolling). When the black end comes up at the bottom of the page, the right arrow
// slides back in (it stays on the black end, to go to the next project).
// Phones: when the black end comes up over the old title, both arrows and both numbers show again, in their
// places, through the black (like the next project's white title: the black's edge uncovers them), with the
// next project's number, as they will be on its page.
(function () {
  const left = [".project-arrow-prev", ".fold-count-now"].map((s) => document.querySelector(s)).filter(Boolean);
  const right = [".project-arrow-next", ".fold-count-total"].map((s) => document.querySelector(s)).filter(Boolean);
  const nextArrow = document.querySelector(".project-arrow-next");
  if (!left.length && !right.length) return;
  const OUT_SCROLL = 260;   // px of scrolling for them to slide all the way out
  const GAP = 20;           // px past the edge of the screen (the slanted numbers lean past their box)
  // where it is when it is in its place: where it is now, less the shift it has now (also halfway through a
  // slide). (Before, it was measured by taking its shift off for a moment: if the page was measured again
  // while they were out (phones do, as the browser's bars hide while scrolling), the slide back in had
  // started and they were measured outside the screen; then they came back, or stopped halfway.)
  function homeBox(el) {
    const r = el.getBoundingClientRect();
    const [x = 0, y = 0] = (getComputedStyle(el).translate.match(/-?[\d.]+/g) || []).map(Number);
    return { left: r.left - x, right: r.right - x, top: r.top - y, bottom: r.bottom - y };
  }
  let start = 0;            // where the short texts have scrolled out (px down the page)

  // where the short texts under the title end (their bottom, down the page), and how far each one has to
  // go to be just outside its edge (measured in its place, not moved)
  const away = new Map();
  function measure() {
    const texts = [...document.querySelectorAll(".lab-intro")];
    start = texts.length ? Math.max(...texts.map((el) => window.introBottom ? window.introBottom(el) : el.getBoundingClientRect().bottom + window.scrollY)) : window.innerHeight;
    [...left, ...right].forEach((el) => {
      const r = homeBox(el);
      away.set(el, left.includes(el) ? -(r.right + GAP) : window.innerWidth - r.left + GAP);
    });
    place();
  }
  // Phones held upright: they do not wait for the short texts. The moment the page is scrolled at all, they
  // slide out through the sides in one slide of their own (like everything on the site: slow start, soft
  // stop), and back in once the page is back at its top.
  const PHONE_SLIDE = "translate 450ms cubic-bezier(0.65, 0, 0.35, 1)";
  const nowNumber = document.querySelector(".fold-count-now");
  // Phones: once Safari's bars have shrunk (scrolling down), the page starts higher on the screen (with the
  // address bar at the top it shrinks to a small label); tapping the next project's arrow brings the full bar
  // back, which pushes everything down. So while the bars are small, the black end's name, arrows and numbers
  // stand that much lower already (window.endShift; the name: styles.css, --end-shift), where they will be
  // once the bar is back, and where the next project's page puts them (it is handed their places without it,
  // page-change.js). When the bar comes back the shift goes at once: on the screen nothing moves.
  // How much: where the page's top is on the screen, from touches (Touch.screenY - clientY), at rest (bars
  // full) and now; or, if touches do not tell, with the address bar at the top: what the screen has grown by,
  // less the bar of buttons at the bottom that has gone (about 79px on an iPhone with no home button).
  let shift = 0, restTop = null, nowTop = null;
  try { restTop = JSON.parse(sessionStorage.getItem("pageTopAtRest") || "null"); } catch (e) {}
  const smallScreen = () => (window.phoneScreen ? window.phoneScreen()[1] : window.innerHeight);
  let largest = null;
  const largeScreen = () => {
    if (largest === null) {
      const d = document.createElement("div");
      d.style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none";
      document.body.appendChild(d); largest = d.offsetHeight; d.remove();
    }
    return largest;
  };
  function noteTouch(event) {
    const t = event.touches && event.touches[0];
    if (!t) return;
    const top = t.screenY - t.clientY;
    if (Math.abs(window.innerHeight - smallScreen()) <= 1) {
      restTop = top;
      try { sessionStorage.setItem("pageTopAtRest", JSON.stringify(top)); } catch (e) {}
    } else nowTop = top;
  }
  document.addEventListener("touchstart", noteTouch, { passive: true });
  document.addEventListener("touchmove", noteTouch, { passive: true });
  const BUTTON_BAR = 79;   // (Safari's bar of buttons at the bottom, with the address bar at the top)
  window.endShift = () => shift;
  window.endShiftInfo = () => ({ shift, restTop, nowTop, grown: window.innerHeight - smallScreen(), large: largeScreen(), screen: screen.height });
  function measureShift() {
    const phone = document.documentElement.classList.contains("is-phone-portrait");
    const grown = window.innerHeight - smallScreen();
    if (!phone || grown <= 1) shift = 0;
    else if (restTop !== null && nowTop !== null && restTop - nowTop > 0.5 && restTop - nowTop <= grown + 1) shift = Math.round(restTop - nowTop);
    else if (Math.max(screen.height, screen.width) - largeScreen() < 90) shift = Math.max(0, Math.round(grown - BUTTON_BAR));   // (the address bar at the top)
    else shift = 0;   // (the address bar at the bottom: the page's top stays where it is)
    document.documentElement.style.setProperty("--end-shift", `${shift}px`);
  }
  // the phone's black end: is it over this one (fully or partly)? Then it shows in its place, cut off where
  // the black has not come yet; the left number is the next project's
  function reveal(el, endTop) {
    const home = homeBox(el);
    const box = { top: home.top + shift, bottom: home.bottom + shift };   // (where it shows on the black end)
    const shown = endTop < box.bottom;
    if (el === nowNumber) {
      const text = el.querySelector(".fold-count-text");
      const want = shown ? el.dataset.next : el.dataset.project;
      if (text && want && text.textContent !== want) text.textContent = want;
    }
    if (!shown) {
      if (el.dataset.revealed) {   // (the black has gone down past it: it goes back out at once, unseen)
        el.dataset.revealed = "";
        el.style.clipPath = "";
        el.style.transition = "none";
        el.style.translate = `${away.get(el) || 0}px 0`;
        el.dataset.out = "1";
      }
      return false;
    }
    el.dataset.revealed = "1";
    el.dataset.out = "";
    el.style.transition = "none";
    el.style.translate = shift ? `0 ${shift}px` : "";
    el.style.clipPath = endTop > box.top ? `inset(${endTop - box.top}px 0 0 0)` : "";
    return true;
  }
  function place() {
    const phone = document.documentElement.classList.contains("is-phone-portrait");
    measureShift();
    const out = phone ? (window.scrollY > 2 ? 1 : 0)
      : Math.min(1, Math.max(0, (window.scrollY - start) / OUT_SCROLL));   // 0 = in place, 1 = out
    // (the black end coming up: the right arrow slides back in, over the last screen's worth of scrolling)
    const end = document.querySelector(".lab-footer");
    const endTop = end ? end.getBoundingClientRect().top : Infinity;
    const back = Math.min(1, Math.max(0, 1 - endTop / window.innerHeight));
    [...left, ...right].forEach((el) => {
      if (phone && reveal(el, endTop)) return;
      const k = el === nextArrow && !phone ? out * (1 - back) : out;
      // (while they follow the scrolling, their own slide (styles.css) is off, so they keep up exactly)
      // (only once they have moved: in place at the top of the page they are left alone, so a slide in
      // from page-change.js is never stopped)
      if (!k && !el.dataset.out) return;
      el.dataset.out = k ? "1" : "";
      if (phone) el.style.transition = PHONE_SLIDE;
      else el.style.transitionProperty = out > 0 ? "none" : "";
      el.style.translate = k ? `${(away.get(el) || 0) * k}px 0` : "";
    });
  }
  window.addEventListener("scroll", place, { passive: true });
  window.addEventListener("resize", place);   // (also when only the height changes: the browser's bars)
  (window.onScreenResize || ((h) => window.addEventListener("resize", h)))(measure);
  window.addEventListener("load", measure);
  measure();
})();
