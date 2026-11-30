// ===== Going to the home page or to the About page: things slide out, the new ones slide in =====
// Clicking "Home", "ELANA GERTEL" or "About Me" in the bar at the top makes
// everything on the screen (the shapes, the texts, the pictures) slide out through the nearest edge of
// the screen, straight left, right, up or down (like the shapes always move on the site). Then the new
// page opens, and its shapes and pictures slide in from the nearest edge to their places.
// The bar at the top is on every page: it stays where it is, except on the way home (it slides out too).
// The home page: home.js calls window.pageChange.slideIn() when the gallery is shown.
// The About page: its shapes slide in right away (this file is loaded after about.js).
// A project page reached with an arrow: its title slides in the same way (this file is loaded after lab.js).
(function () {
  const SLIDE = 650;        // ms for one thing to slide out or in
  const SPREAD = 300;       // ms between the first and the last thing starting (from left to right)
  const GAP = 20;           // px past the edge of the screen
  const KEY = "slideInPage";   // remembers (for the next page) which page should slide in, and when
  const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";   // slow start, fast middle, soft stop (like the shapes)
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Which page this is, and the things on it that slide
  const PAGE = document.getElementById("about") ? "about"
    : document.body.classList.contains("lab-page") ? "project" : "home";
  // (phones held upright have their own home page, phone.js: the letters' pieces, the pictures and their
  // texts; and on a project page a copy of the project's number under the title)
  const THINGS = {
    home: ".flow-piece, .flow-photo, .flow-name, .flow-year, .phone-piece, .phone-flow-photo, .phone-grid-text",
    project: ".lab-piece, .lab-intro, .lab-media, .lab-text, .lab-info, .lab-footer-text, .lab > .project-arrow, .lab > .fold-count",
    about: ".about-piece, .about-photo, .about-text, .about-bio",
  };

  // Where it is on the screen (a phone letter's piece is drawn in a box as big as its letter: its own
  // shape tells where the piece really is)
  function boxOf(el) {
    const shape = el.matches(".phone-piece") ? el.querySelector("path") : null;
    return (shape || el).getBoundingClientRect();
  }
  // Is it (partly) on the screen?
  function onScreen(el) {
    const r = boxOf(el);
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
  }
  // The shortest straight way off the screen: [dx, dy] in px
  function wayOut(el) {
    const r = boxOf(el), w = window.innerWidth, h = window.innerHeight;
    const ways = [
      { move: [-(r.right + GAP), 0], room: r.left },        // out on the left
      { move: [w - r.left + GAP, 0], room: w - r.right },   // out on the right
      { move: [0, -(r.bottom + GAP)], room: r.top },        // out at the top
      { move: [0, h - r.top + GAP], room: h - r.bottom },   // out at the bottom
    ];
    return ways.sort((a, b) => a.room - b.room)[0].move;
  }
  // When it starts: the things on the left first (two copies at the same place start together)
  function delayOf(el) {
    const r = boxOf(el);
    return SPREAD * Math.min(1, Math.max(0, (r.left + r.width / 2) / window.innerWidth));
  }
  // Slide from one shift to another (CSS "translate", so it never fights with how the thing is placed)
  function slide(el, from, to, delay) {
    el.style.transition = "none";
    el.style.translate = `${from[0]}px ${from[1]}px`;
    el.getBoundingClientRect();   // (the browser takes the start first)
    el.style.transition = `translate ${SLIDE}ms ${EASE} ${delay}ms`;
    el.style.translate = `${to[0]}px ${to[1]}px`;
  }

  // (the script at the top of the page hid what slides in, or made the screen black: show the page again)
  const arrived = () => document.documentElement.classList.remove("is-arriving");
  const arrivedFromEnd = () => {
    document.documentElement.classList.remove("from-end");
    document.documentElement.style.backgroundColor = "";   // (the script at the top of the page made it black at once)
  };

  window.pageChange = {
    // Did we just come here from another page by sliding out? (only asked once)
    cameBack() {
      try {
        const saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
        sessionStorage.removeItem(KEY);
        const yes = !REDUCED && !!saved && saved.page === PAGE && Date.now() - saved.at < 10000;
        if (!yes) arrived();
        return yes;
      } catch (e) { arrived(); return false; }
    },
    // The things on the screen slide in from the nearest edge; done() once they are in
    slideIn(elements, done) {
      const shown = elements.filter(onScreen);
      // first put them outside the screen at once (so the page never shows them in place first)...
      const starts = shown.map((el) => [el, wayOut(el), delayOf(el)]);
      starts.forEach(([el, from]) => { el.style.transition = "none"; el.style.translate = `${from[0]}px ${from[1]}px`; });
      arrived();   // (now they are outside the screen, they can be shown)
      // ...then, once the page is really on the screen, let them slide in
      requestAnimationFrame(() => requestAnimationFrame(() => {
        starts.forEach(([el, from, delay]) => slide(el, from, [0, 0], delay));
        setTimeout(() => {
          shown.forEach((el) => { el.style.transition = ""; el.style.translate = ""; });
          if (done) done();
        }, SLIDE + SPREAD + 50);
      }));
    },
  };

  // The About page: its shapes slide in as it opens
  if (PAGE === "about" && window.pageChange.cameBack()) {
    window.pageChange.slideIn([...document.querySelectorAll(THINGS.about)]);
  }

  // A project page opened with an arrow (from another project): the old title left in pieces through the
  // nearest edges; the new title comes in the same way, reversed: each piece slides in from its nearest edge
  if (PAGE === "project" && window.pageChange.cameBack()) {
    const slideInProject = () => window.pageChange.slideIn([...document.querySelectorAll(THINGS.project)]);
    // (phones held upright lay the page out once it has loaded, phone.js: measure only after that)
    if (document.documentElement.classList.contains("is-phone-portrait")) {
      window.addEventListener("DOMContentLoaded", () => requestAnimationFrame(slideInProject));
    } else {
      slideInProject();
    }
  }

  // ----- Fetching a page ahead of time -----
  // A page that is likely to be opened next (the next and the previous project, from a project page) is
  // fetched quietly once this page has loaded, with everything it needs before it can show (its styles,
  // scripts and fonts' list): when it is opened, the browser has it all already and shows it at once. (Before,
  // clicking the next project at the black end, nothing happened for a moment while it loaded.)
  const fetched = new Set();
  function prefetch(href) {
    if (!href) return;
    const url = new URL(href, location.href);
    url.hash = "";
    if (url.origin !== location.origin || fetched.has(url.href)) return;
    fetched.add(url.href);
    const get = (u) => {
      const cross = new URL(u, url).origin !== location.origin;
      return fetch(u, cross ? { mode: "no-cors", credentials: "include" } : { credentials: "same-origin" }).catch(() => null);
    };
    get(url.href).then((answer) => answer && answer.ok ? answer.text() : null).then((html) => {
      if (!html) return;
      const doc = new DOMParser().parseFromString(html, "text/html");
      const needs = [...doc.querySelectorAll('link[rel="stylesheet"][href], script[src]')]
        .map((el) => new URL(el.getAttribute("href") || el.getAttribute("src"), url).href);
      needs.forEach((u) => { if (!fetched.has(u)) { fetched.add(u); get(u); } });
    }).catch(() => {});
  }
  window.pageChange.prefetch = prefetch;
  if (PAGE === "project") {
    const ahead = () => document.querySelectorAll(".project-arrow").forEach((arrow) => prefetch(arrow.href));
    const idle = window.requestIdleCallback || ((todo) => setTimeout(todo, 1500));
    if (document.readyState === "complete") idle(ahead); else window.addEventListener("load", () => idle(ahead));
  }

  // ----- Leaving the black end for a white page: the black slides up and away -----
  // From the black end of a project page to a page that is not black (home, About, the previous project…):
  // while everything else slides out through the sides, the black slides up and out through the top of the
  // screen, with the white name on it, and the page behind it is white again. (A copy of the black on the
  // screen does the sliding, at the black end's own level: what lay over the black still lies over it.)
  function blackLeaves() {
    const end = document.querySelector(".lab-footer");
    if (REDUCED || !end) return null;
    const top = Math.max(0, end.getBoundingClientRect().top);
    if (top >= window.innerHeight - 1) return null;
    const layer = document.createElement("div");
    layer.className = "black-leaving";
    layer.setAttribute("aria-hidden", "true");
    layer.style.top = `${top}px`;
    layer.style.zIndex = getComputedStyle(end).zIndex;
    // the white name on it, as it is on the screen
    document.querySelectorAll("#lab-footer-title .lab-piece-white").forEach((el) => {
      const b = el.getBoundingClientRect();
      if (!b.width || b.bottom <= top || b.top >= window.innerHeight) return;
      const copy = el.cloneNode(true);
      copy.removeAttribute("id");
      copy.setAttribute("class", "project-arrive-piece");
      copy.style.cssText = `left:${b.left}px; top:${b.top - top}px; width:${b.width}px; height:${b.height}px`;
      layer.appendChild(copy);
    });
    end.after(layer);
    // the black end itself (and the white name, and the page's black background) are put away under it
    const root = document.documentElement;
    root.classList.add("black-leaving-now");
    root.classList.remove("black-end-showing");
    if (window.setBarColour) window.setBarColour(null);
    if (chin) chin.hidden = true;
    layer.animate([{ translate: "0 0" }, { translate: `0 ${-(window.innerHeight + GAP)}px` }],
      { duration: SLIDE, easing: EASE, fill: "forwards" });
    return { top };   // (where the black began on the screen)
  }

  // ----- Phones: leaving through the open menu, the menu slides up and away -----
  // (like the black end: a copy of the dark menu slides up and out through the top, while the menu itself is
  // closed at once under it. Before, it closed back to the right edge, towards the corner)
  function menuLeaves() {
    const root = document.documentElement, menu = document.querySelector(".phone-menu"), button = document.querySelector(".phone-menu-button");
    if (!menu || !button || !root.classList.contains("phone-menu-open")) return false;
    const copy = menu.cloneNode(true);
    copy.removeAttribute("id");
    copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    copy.setAttribute("aria-hidden", "true");
    copy.style.transition = "none";
    copy.style.clipPath = "none";
    copy.style.pointerEvents = "none";
    menu.after(copy);
    menu.style.transition = "none";   // (the menu itself closes at once, under the copy)
    button.click();
    if (!REDUCED) copy.animate([{ translate: "0 0" }, { translate: `0 ${-(window.innerHeight + GAP)}px` }],
      { duration: SLIDE, easing: EASE, fill: "forwards" });
    return true;
  }

  // Clicking a link in the bar: everything on the screen slides out first, then the page opens
  // (outFirst false: the page opens at once, with no sliding out first; the new page still slides in)
  function slideOutTo(link, page, always = false, outFirst = true) {
    if (!link || (page === PAGE && !always)) return;   // (the link to the page you are on: nothing changes)
    link.addEventListener("click", (event) => {
      // (on a phone the first tap only shows the link's name: mobile.js stops that tap)
      if (event.defaultPrevented || REDUCED) return;
      event.preventDefault();
      if (window.pageChange.leaving) return;   // (already on its way: a second click changes nothing)
      // the right arrow on the black end of a project page: the next project opens under the same black (also
      // when the black end has only come part of the way up: it comes the rest of the way first, nextFromEnd.
      // Before, that took the other way, and the next page came in white, with its things sliding in)
      if (link.classList.contains("project-arrow-next") && blackEndShowing()) { nextFromEnd(link.href); return; }
      if (!outFirst) {
        try { sessionStorage.setItem(KEY, JSON.stringify({ page, at: Date.now() })); } catch (e) {}
        // (from the black end: the black slides up first; what lay hidden under it stays hidden; and the open
        // menu slides up and away)
        const menuLeft = menuLeaves();
        const left = blackLeaves();
        if (left || menuLeft) {
          if (left) document.querySelectorAll(THINGS[PAGE]).forEach((el) => {
            if (!el.matches(".lab > .project-arrow, .lab > .fold-count") && !el.closest(".lab-footer, #lab-white") &&
              onScreen(el) && boxOf(el).top >= left.top - 1) el.style.visibility = "hidden";
          });
          window.pageChange.leaving = true;
          setTimeout(() => { window.location.href = link.href; }, SLIDE + 50);
          return;
        }
        window.location.href = link.href;
        return;
      }
      // (phones: the open menu slides up and away, so the page shows while its things slide out)
      menuLeaves();
      // letters that are organic (or soft) turn back into their pieces at once, so they slide out with the
      // rest (lab.js, about.js); the cursor is the square again
      if (window.resetOrganic) window.resetOrganic();
      if (window.squareCursor) window.squareCursor.organic(false);
      // going home: the bar at the top slides out too (the home page types it back in, home.js / phone.js)
      const NAV = ".site-nav-item, .phone-name";
      // (from the black end: the black slides up, with the white name on it. What lay hidden under the black,
      // like the project's own title on a phone, stays hidden: it does not come out from under it to slide away.
      // The arrows and the numbers lie over the black: they slide out like everything else.)
      const leavingBlack = PAGE === "project" ? blackLeaves() : null;
      const underBlack = (el) => !el.matches(".lab > .project-arrow, .lab > .fold-count") && boxOf(el).top >= leavingBlack.top - 1;
      const things = [...document.querySelectorAll(THINGS[PAGE] + (page === "home" || page === "intro" ? ", " + NAV : ""))].filter(onScreen)
        .filter((el) => {
          if (!leavingBlack) return true;
          if (el.closest(".lab-footer, #lab-white")) return false;
          if (underBlack(el)) { el.style.visibility = "hidden"; return false; }
          return true;
        });
      window.pageChange.leaving = true;
      things.forEach((el) => slide(el, [0, 0], wayOut(el), delayOf(el)));
      try { sessionStorage.setItem(KEY, JSON.stringify({ page, at: Date.now() })); } catch (e) {}
      prefetch(link.href);   // (the page is fetched while things slide out, so it opens at once)
      setTimeout(() => { window.location.href = link.href; }, SLIDE + SPREAD + 50);
    });
  }
  slideOutTo(document.querySelector(".site-nav-home"), "home");
  // "ELANA GERTEL": everything on the screen slides out (on the home page too), then the home page opens with
  // its opening (the intro: the shapes puzzle into the name). "intro" tells the home page it is not one that
  // slides in (it was "home" before, and the home page then kept its shapes hidden for 3 seconds while the
  // opening played: it seemed stuck).
  slideOutTo(document.querySelector(".site-nav-name"), "intro", true);
  slideOutTo(document.querySelector(".site-nav-about"), "about");
  // phones held upright: the links in the menu and the name at the top left (phone.js)
  slideOutTo(document.querySelector(".phone-menu-home"), "home");
  slideOutTo(document.querySelector(".phone-name"), "intro", true);
  // (About Me on the phone: no sliding out, the About page just slides in)
  slideOutTo(document.querySelector(".phone-menu-about"), "about", false, false);
  // the arrows on a project page: to the previous / next project (they slide out the same way)
  document.querySelectorAll(".project-arrow").forEach((arrow) => slideOutTo(arrow, "project", true));
  // ----- From the black end of a project page to the next project -----
  // The right arrow (and the white title, lab.js) opens the next project at once: it opens looking just like
  // the black end you left (black, its name in white, the right arrow); then the black slides up over the
  // title (which stays where it is), uncovering the new page (the bar at the top, the title), and
  // only then do the texts under the title type themselves out (type-texts.js waits introTypingWait).
  const END_KEY = "fromProjectEnd";
  const UP_HOLD = 0;     // ms the black stays before it slides up (none: it starts at once)
  const UP_TIME = 700;   // ms it takes to slide up
  const HANDOVER_KEY = "endTitle";   // the white title on the black, handed over to the next page
  function nextFromEnd(href) {
    if (nextFromEnd.going) return;
    // The black end must fill the screen first: if it has only come part of the way up, the page scrolls on to
    // its end at once (quickly, in one smooth move), and the next project opens right after
    const end = document.querySelector(".lab-footer");
    const left = end ? end.getBoundingClientRect().top : 0;
    const most = document.documentElement.scrollHeight - window.innerHeight;
    if (!REDUCED && left > 1 && window.scrollY < most - 1) {
      nextFromEnd.going = true;
      prefetch(href);
      const from = window.scrollY, time = Math.min(450, 180 + left * 0.4), start = performance.now();
      const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
      (function step(now) {
        const t = Math.min(1, (now - start) / time);
        window.scrollTo(0, from + (most - from) * ease(t));
        if (t < 1) requestAnimationFrame(step);
        else requestAnimationFrame(() => { nextFromEnd.going = false; nextFromEnd(href); });
      })(start);
      return;
    }
    nextFromEnd.going = true;
    // Phones, with Safari's bars shrunk (scrolled down): opening the next page, Safari brings its full address
    // bar back and slides the whole page down with it, and no page can stop that. So first the white name, the
    // arrows, the numbers and the name and menu at the top fade out (FADE_OUT), and Safari's slide moves only
    // plain black; on the next page they fade back in, in their places (fadeIn, below).
    const phone = document.documentElement.classList.contains("is-phone-portrait");
    const small = window.phoneScreen ? window.phoneScreen()[1] : window.innerHeight;
    const faded = !REDUCED && phone && window.innerHeight - small > 1;
    if (!REDUCED) {
      try {
        sessionStorage.setItem(END_KEY, String(Date.now()));
        // the white title and the right arrow, exactly as they are on the screen now: the next page draws them
        // on its black at once, so they never disappear for a moment while it gets ready
        // (without the black end's shift on phones, fold-count.js: the next page draws them where its own are)
        const lift = window.endShift ? window.endShift() : 0;
        const shot = (el) => { const b = el.getBoundingClientRect(); return { html: el.outerHTML, box: [b.left, b.top - lift, b.width, b.height] }; };
        const pieces = [...document.querySelectorAll("#lab-footer-title .lab-piece-white")]
          .filter((el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.bottom > 0 && b.top < window.innerHeight; })
          .map(shot);
        const arrow = document.querySelector(".project-arrow-next img");
        // (phones: the left arrow and the two numbers show on the black end too, fold-count.js)
        const extras = document.documentElement.classList.contains("is-phone-portrait") ? phoneExtras(shot) : [];
        sessionStorage.setItem(HANDOVER_KEY, JSON.stringify({ pieces, arrow: arrow ? shot(arrow) : null, extras, faded }));
      } catch (e) {}
    }
    if (faded) {
      document.documentElement.classList.add("end-fading");
      setTimeout(() => { window.location.href = href; }, FADE_OUT + 30);
      return;
    }
    window.location.href = href;
  }
  const FADE_OUT = 150, FADE_IN = 300;   // ms
  // (on the next page: fades an element in, carrying on from where the fade has got to since the page began:
  // the black layer's copies are made more than once while the page gets ready, and must not start again)
  function fadeIn(el) {
    if (!document.documentElement.classList.contains("arrive-faded") || !el.animate) return;
    const anim = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_IN, easing: "ease", fill: "backwards" });
    anim.currentTime = Math.max(0, performance.now() - (window.arriveFadeAt || performance.now()));
  }
  window.pageChange.nextFromEnd = nextFromEnd;
  // Phones: the left arrow and the two numbers (as they are on the screen), drawn in white on the black, each
  // { html, box, cls } (the next page puts them on its black at once, the script at the top of the page)
  function countHtml(el) {
    const cs = getComputedStyle(el), after = getComputedStyle(el, "::after").content;
    const text = ((el.querySelector(".fold-count-text") || el).textContent +
      (after && after !== "none" && after !== "normal" ? after.replace(/^"|"$/g, "") : ""))
      .replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const style = `display:block; padding:${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft}; ` +
      `font-family:${cs.fontFamily.replace(/"/g, "'")}; font-size:${cs.fontSize}; font-style:${cs.fontStyle}; ` +
      `line-height:${cs.lineHeight}; text-align:${el.matches(".fold-count-total") ? "right" : "left"}`;
    return `<div><span style="${style}">${text}</span></div>`;
  }
  function phoneExtras(shot) {
    const out = [];
    const prev = document.querySelector(".project-arrow-prev:not([hidden]) img");
    if (prev) out.push({ ...shot(prev), cls: "project-arrive-arrow project-arrive-arrow-flip" });
    document.querySelectorAll(".fold-count-now, .fold-count-total").forEach((el) => {
      const b = el.getBoundingClientRect();
      const lift = window.endShift ? window.endShift() : 0;
      if (b.width > 0 && b.right > 0 && b.left < window.innerWidth) out.push({ html: countHtml(el), box: [b.left, b.top - lift, b.width, b.height], cls: "project-arrive-count" });
    });
    return out;
  }
  // Has the black end of a project page (with the next project's name) come up onto the screen?
  function blackEndShowing() {
    const end = document.querySelector(".lab-footer");
    return !!end && end.getBoundingClientRect().top < window.innerHeight - 1;
  }

  // The browser's bars: black while the black end covers the top of the screen (or the black of an arriving
  // page still lies over everything), light otherwise (mobile.js)
  // The page's own background turns black too while the black end covers the screen (styles.css,
  // .black-end-showing): newer phone browsers (Safari on iOS 26) no longer read the bars' colour from
  // theme-color but from the page's background, and the space past the end of the page (when the page is
  // pulled up further than it goes) shows that background too. A light background left a white band above and
  // below the black end.
  // Phones: while the black end fills the bottom of the screen (but not yet the top), a thin black strip lies
  // along the bottom edge (over the black, so it is not seen): Safari colours the bar at the bottom (the
  // address bar) from such a fixed strip, so it is black there too, while the top stays light. (Before, the
  // bottom stayed light until the black reached the top of the screen: a white band under the black.)
  const CHIN = 20;   // px
  let chin = null;
  function barColour() {
    if (document.documentElement.classList.contains("black-leaving-now")) return;   // (the black is sliding away)
    const end = document.querySelector(".lab-footer");
    const endTop = end ? end.getBoundingClientRect().top : Infinity;
    const endCovers = endTop <= 1;
    document.documentElement.classList.toggle("black-end-showing", endCovers);
    if (document.documentElement.classList.contains("is-phone-portrait") && end) {
      if (!chin) {
        chin = document.createElement("div");
        chin.className = "black-end-chin";
        chin.setAttribute("aria-hidden", "true");
        document.body.appendChild(chin);
      }
      chin.hidden = !(endTop <= window.innerHeight - CHIN);
    }
    if (!window.setBarColour) return;
    const black = document.querySelector(".project-arrive:not(.project-arrive-early)");
    const arriving = black && black.getAnimations().some((a) => a.playState === "running" && a.currentTime < UP_TIME * 0.85);
    window.setBarColour(arriving || endCovers ? "#000000" : null);
  }
  if (PAGE === "project") {
    window.addEventListener("scroll", barColour, { passive: true });
    window.addEventListener("load", barColour);
    window.addEventListener("resize", barColour);
  }

  function cameFromEnd() {
    try {
      const at = Number(sessionStorage.getItem(END_KEY) || 0);
      sessionStorage.removeItem(END_KEY);
      const yes = !REDUCED && Date.now() - at < 10000;
      if (!yes) arrivedFromEnd();
      return yes;
    } catch (e) { arrivedFromEnd(); return false; }
  }
  if (PAGE === "project" && cameFromEnd()) {
    // the black, right away (so the page never shows without it)
    const black = document.createElement("div");
    black.className = "project-arrive";
    black.setAttribute("aria-hidden", "true");
    document.body.appendChild(black);
    arrivedFromEnd();   // (the black layer covers the page now)
    // (the early layer from the top of the page: this one is over it now, with the same title)
    document.querySelectorAll(".project-arrive-early").forEach((el) => el.remove());
    window.introTypingWait = UP_HOLD + UP_TIME + 150;

    // right away: the white title and arrow exactly as the page before left them (it handed them over);
    // dress() puts this page's own copies there once it is laid out (in the same places)
    const handed = document.createElement("div");
    try {
      const saved = JSON.parse(sessionStorage.getItem(HANDOVER_KEY) || "null");
      sessionStorage.removeItem(HANDOVER_KEY);
      const put = ({ html, box }, cls) => {
        const holder = document.createElement("div");
        holder.innerHTML = html;
        const el = holder.firstElementChild;
        if (!el) return;
        el.setAttribute("class", cls);
        el.style.cssText = `left:${box[0]}px; top:${box[1]}px; width:${box[2]}px; height:${box[3]}px`;
        handed.appendChild(el);
      };
      if (saved) {
        saved.pieces.forEach((piece) => put(piece, "project-arrive-piece"));
        if (saved.arrow) put(saved.arrow, "project-arrive-arrow");
        (saved.extras || []).forEach((item) => put(item, item.cls));
      }
    } catch (e) {}
    black.appendChild(handed);
    fadeIn(handed);   // (all of them as one: faded one by one, the pieces' overlapping edges showed as thin lines)
    // (the name and the menu button at the top: they were faded out on the page before, fade in here too)
    if (document.documentElement.classList.contains("arrive-faded")) {
      document.querySelectorAll(".phone-name, .phone-menu-button").forEach((el) => {
        if (!el.animate) return;
        const anim = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_IN, easing: "ease", fill: "both" });
        anim.currentTime = Math.max(0, performance.now() - (window.arriveFadeAt || performance.now()));
      });
      setTimeout(() => document.documentElement.classList.remove("arrive-faded"), FADE_IN + 50);
    }

    // on it: this project's name in white, exactly over the page's own title (drawn from its own shapes)
    const phone = document.documentElement.classList.contains("is-phone-portrait");
    function dress() {
      handed.remove();   // (this page's own copies take their place, in the same spots)
      const own = document.createElement("div");   // (they are in one group, which fades in as one)
      black.appendChild(own);
      fadeIn(own);
      const pieces = [...document.querySelectorAll("#lab-first > .lab-piece:not(.lab-piece-white)")];
      const boxes = pieces.map((el) => el.getBoundingClientRect());
      if (boxes.length) {
        const dx = 0, dy = 0;   // (exactly over the page's own title, so it never moves)
        pieces.forEach((el, i) => {
          const b = boxes[i], copy = el.cloneNode(true);
          copy.setAttribute("class", "project-arrive-piece");
          copy.style.cssText = `left:${b.left + dx}px; top:${b.top + dy}px; width:${b.width}px; height:${b.height}px`;
          own.appendChild(copy);
        });
      }
      // the right arrow, white, where this page has it (it stayed on the black end before)
      const arrow = document.querySelector(".project-arrow-next img");
      if (arrow) {
        const b = arrow.getBoundingClientRect(), copy = arrow.cloneNode(true);
        copy.className = "project-arrive-arrow";
        copy.style.cssText = `left:${b.left}px; top:${b.top}px; width:${b.width}px; height:${b.height}px`;
        own.appendChild(copy);
      }
      // (phones: the left arrow and the two numbers too, white, where this page has them)
      if (phone) {
        const prev = document.querySelector(".project-arrow-prev:not([hidden]) img");
        if (prev) {
          const b = prev.getBoundingClientRect(), copy = prev.cloneNode(true);
          copy.className = "project-arrive-arrow project-arrive-arrow-flip";
          copy.style.cssText = `left:${b.left}px; top:${b.top}px; width:${b.width}px; height:${b.height}px`;
          own.appendChild(copy);
        }
        document.querySelectorAll(".fold-count-now, .fold-count-total").forEach((el) => {
          const b = el.getBoundingClientRect(), holder = document.createElement("div");
          holder.innerHTML = countHtml(el);
          const copy = holder.firstElementChild;
          copy.className = "project-arrive-count";
          copy.style.cssText = `left:${b.left}px; top:${b.top}px; width:${b.width}px; height:${b.height}px`;
          own.appendChild(copy);
        });
      }
      // then the black slides up over the title: its edge rises from the bottom of the screen to the top,
      // and the title and the arrow stay where they are (where the black has gone, the page shows)
      black.animate([{ clipPath: "inset(0 0 0% 0)" }, { clipPath: "inset(0 0 100% 0)" }],
        { duration: UP_TIME, delay: UP_HOLD, easing: EASE, fill: "forwards" })
        .finished.then(() => { black.remove(); barColour(); });
      // (the browser's bars turn light as the black's edge passes the top of the screen)
      setTimeout(barColour, UP_HOLD + UP_TIME * 0.85);
    }
    // (phones held upright lay the page out once it has loaded, phone.js: measure only after that)
    if (phone) window.addEventListener("DOMContentLoaded", () => requestAnimationFrame(() => requestAnimationFrame(dress)));
    else dress();
  }
})();


// ===== Measuring (only with "?probe" in the address): why things move on a phone between pages =====
// Shows a small readout at the bottom of the screen and a thin red line where the script sees the top of the
// title (on the black end: the next project's white name; on a first screen: the page's own title). It writes
// down the screen's sizes as they change, and carries what it saw on the black end over to the next page.
// Nothing of this runs without "?probe" (it stays on for the next pages opened in the same tab).
(function () {
  let on = /[?&]probe\b/.test(location.search);
  try { if (on) sessionStorage.setItem("probe", "1"); else on = sessionStorage.getItem("probe") === "1"; } catch (e) {}
  if (!on) return;
  const start = performance.now();
  const out = document.createElement("pre");
  out.style.cssText = "position:fixed;left:4px;right:4px;bottom:4px;z-index:99999;margin:0;padding:4px 6px;font:10px/1.3 monospace;color:#0f0;background:rgba(0,0,0,.8);white-space:pre-wrap;pointer-events:none;max-height:42vh;overflow:hidden";
  const line = document.createElement("div");
  line.style.cssText = "position:fixed;left:0;right:0;top:0;height:0;border-top:1px solid #f00;z-index:99999;pointer-events:none";
  const sized = (h) => { const d = document.createElement("div"); d.style.cssText = `position:fixed;top:0;left:0;width:0;height:${h};visibility:hidden`; document.body.appendChild(d); const v = d.offsetHeight; d.remove(); return v; };
  const log = [];
  let before = "";
  try { before = sessionStorage.getItem("probeBefore") || ""; sessionStorage.removeItem("probeBefore"); } catch (e) {}
  let touch = "";
  document.addEventListener("touchstart", (e) => { const t = e.touches[0]; if (t) touch = ` touch sY-cY=${Math.round(t.screenY - t.clientY)}`; }, { passive: true });
  function titleTop() {
    const end = document.querySelector(".lab-footer");
    const onEnd = end && end.getBoundingClientRect().top < window.innerHeight / 2;
    const sel = onEnd ? "#lab-footer-title .lab-piece-white" : "#lab-first > .lab-piece:not(.lab-piece-white), .project-arrive-piece";
    const tops = [...document.querySelectorAll(sel)].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => r.top);
    return { where: onEnd ? "END" : "TOP", top: tops.length ? Math.min(...tops) : NaN };
  }
  function read() {
    const vv = window.visualViewport || {};
    const t = titleTop();
    const arrow = document.querySelector(".lab > .project-arrow-next");
    const info = null;
    return `${t.where} iH${window.innerHeight} svh${sized("100svh")} lvh${sized("100lvh")} vvH${Math.round(vv.height || 0)} vvTop${Math.round(vv.offsetTop || 0)} sY${Math.round(window.scrollY)} title${Math.round(t.top)} arrow${arrow ? Math.round(arrow.getBoundingClientRect().top) : "-"} scr${screen.height}${touch}` +
      (info ? ` shift${info.shift} rest${info.restTop === null ? "-" : Math.round(info.restTop)} now${info.nowTop === null ? "-" : Math.round(info.nowTop)}` : "");
  }
  function tick() {
    if (!document.body) return;
    if (!out.isConnected) document.body.append(out, line);
    const now = read();
    if (now !== log[log.length - 1]?.text) log.push({ at: Math.round(performance.now() - start), text: now });
    const t = titleTop().top;
    line.style.top = `${isNaN(t) ? -10 : t}px`;
    out.textContent = (before ? "BEFORE (black end): " + before + "\n" : "") + log.slice(-12).map((l) => `${l.at}ms ${l.text}`).join("\n");
    // (what it saw last, for the next page: kept a moment before the page changes)
    try { if (titleTop().where === "END") sessionStorage.setItem("probeBefore", now); } catch (e) {}
  }
  setInterval(tick, 100);
  window.addEventListener("scroll", tick, { passive: true });
  window.addEventListener("resize", tick);
})();
