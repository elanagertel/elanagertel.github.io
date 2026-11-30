// ===== Phones held upright (portrait): the phone version of the site =====
// Figma: "iPhone 16 - 3" (the home page's first screen) and "iPhone 16 - 5" (the menu open).
// On every page:
//   - a small black square at the top right is the menu. Tapping it slides a dark layer over the page from
//     the right, the button turns into a white square (in the same place), and the menu types itself out:
//     "Contact me  /" with the contact details under it, "About Me  /" and "Home  /".
//     The page you are on is oblique. Tapping the square again closes it.
//   - "ELANA GERTEL" (oblique) at the top left (at the bottom while the menu is open); it leads home.
// On the home page:
//   - the first screen: "ELANA GERTEL" in the big black letters, in two rows in the middle; the letters
//     slide in from the sides one after the other, like the pieces of a puzzle;
//   - under it, the projects one under the other: each picture with its number ("1  /") on its left, and
//     its name typing itself out under it once it is on the screen. Tapping a picture opens the project.
// The smallest texts are 16px (Figma); the other sizes keep their proportions to them.
// Nothing here runs on a computer or on a phone held sideways (they keep the big version).
(function () {
  const PHONE = window.matchMedia("(max-width: 900px) and (orientation: portrait)");
  if (!PHONE.matches) {
    // turning the phone upright later: reload, so the phone version is built
    PHONE.addEventListener("change", (event) => { if (event.matches) location.reload(); });
    return;
  }
  PHONE.addEventListener("change", (event) => { if (!event.matches) location.reload(); });
  document.documentElement.classList.add("is-phone-portrait");

  const page = location.pathname.split("/").pop() || "index.html";
  const isHome = page === "index.html";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ----- Typing: a text types itself out letter by letter, with a bar that goes away at the end -----
  // (an invisible copy keeps the text at its full size, so nothing moves while it types)
  function typed(el, words) {
    el.textContent = "";
    const ghost = document.createElement("span");
    ghost.className = "phone-ghost";
    ghost.textContent = words;
    const live = document.createElement("span");
    live.className = "phone-live";
    const box = document.createElement("span");
    const bar = document.createElement("span");
    bar.className = "flow-edge-cursor phone-bar";
    bar.textContent = "|";
    bar.hidden = true;   // (only while it types: alone, before the name, it looked like a stray "/")
    live.append(box, bar);
    el.append(ghost, live);
    el.setAttribute("aria-label", words.replace(/\s+\/\s*$/, "").replace(/\s+/g, " ").trim());
    ghost.setAttribute("aria-hidden", "true");
    live.setAttribute("aria-hidden", "true");
    let timer = null;
    return {
      type(perLetter = 30, wait = 0) {
        clearInterval(timer);
        clearTimeout(el.typeWait);
        box.textContent = "";
        bar.hidden = false;
        let shown = 0;
        if (reduced) { box.textContent = words; bar.hidden = true; return; }
        el.typeWait = setTimeout(() => {
          timer = setInterval(() => {
            shown++;
            box.textContent = words.slice(0, shown);
            if (shown >= words.length) { clearInterval(timer); bar.hidden = true; }
          }, perLetter);
        }, wait);
      },
      clear() { clearInterval(timer); clearTimeout(el.typeWait); box.textContent = ""; bar.hidden = true; },
      show() { clearInterval(timer); clearTimeout(el.typeWait); box.textContent = words; bar.hidden = true; },   // all at once
    };
  }

  // ----- The menu (Figma "iPhone 16 - 5") -----
  const button = document.createElement("button");
  button.type = "button";
  button.className = "phone-menu-button";
  button.setAttribute("aria-label", "Menu");
  button.setAttribute("aria-expanded", "false");

  const menu = document.createElement("nav");
  menu.className = "phone-menu";
  menu.setAttribute("aria-label", "Site");
  menu.hidden = true;
  // (Figma "iPhone 16 - 5", from the top: "Home  /", "About Me  /", "Contact me  /" and its details)
  const LINKS = [
    // ("Home" goes straight to the gallery; the opening only plays from "ELANA GERTEL" at the top left)
    { cls: "phone-menu-home", words: "Home  /", href: "index.html?gallery", here: isHome },
    { cls: "phone-menu-about", words: "About Me  /", href: "about.html", here: page === "about.html" },
    { cls: "phone-menu-contact", words: "Contact me  /" },
    { cls: "phone-menu-line", words: "@elanagertel  /  Instagram", href: "https://www.instagram.com/elanagertel/" },
    { cls: "phone-menu-line", words: "+972-54-262-7915  /  Whatsapp", href: "https://wa.me/972542627915" },
    { cls: "phone-menu-line", words: "gertel.elana@gmail.com", href: "mailto:gertel.elana@gmail.com" },
  ];
  const menuTexts = LINKS.map((link) => {
    const el = document.createElement(link.href ? "a" : "p");
    el.className = "phone-menu-item " + link.cls + (link.here ? " is-here" : "");
    if (link.href) el.href = link.href;
    if (link.href && link.href.startsWith("http")) { el.target = "_blank"; el.rel = "noopener"; }
    if (link.here) el.setAttribute("aria-current", "page");
    menu.appendChild(el);
    return typed(el, link.words);
  });
  // The email address: a tap copies it (it does not open the mail app) and "  /  copied" types itself out
  // after it (like the big version, Figma: Frame 218, Variant2); it goes away when the menu closes
  const mailLink = menu.querySelector('a[href^="mailto:"]');
  let copiedText = null, copiedTimer = null;
  if (mailLink) mailLink.addEventListener("click", (event) => {
    event.preventDefault();
    const address = mailLink.href.replace("mailto:", "");
    if (window.copyText) window.copyText(address);
    else if (navigator.clipboard) navigator.clipboard.writeText(address).catch(() => {});
    // (tapped again: it types itself out again)
    if (!copiedText) {
      copiedText = document.createElement("span");
      copiedText.className = "phone-menu-copied";
      // (inside the typed line, right after the address, so it sits on the same line)
      const live = mailLink.querySelector(".phone-live");
      const bar = live && live.querySelector(".phone-bar");
      if (live) live.insertBefore(copiedText, bar); else mailLink.appendChild(copiedText);
    }
    clearInterval(copiedTimer);
    const words = "  /  copied";
    let shown = 0;
    copiedText.textContent = "";
    copiedTimer = setInterval(() => {
      shown++;
      if (copiedText) copiedText.textContent = words.slice(0, shown);
      if (shown >= words.length || !copiedText) clearInterval(copiedTimer);
    }, 30);
  });

  const name = document.createElement("a");
  name.className = "phone-name";
  name.href = "index.html";
  name.textContent = "ELANA GERTEL";

  document.body.append(menu, button, name);
  // on the home page the name types itself out when the page comes in (at the end of the opening, below)
  const nameText = isHome ? typed(name, "ELANA GERTEL") : null;

  let open = false;
  function setMenu(value) {
    open = value;
    button.setAttribute("aria-expanded", String(open));
    // (the menu is first put on the page, still cut away to nothing, so it can slide in from there)
    if (open && menu.hidden) { menu.hidden = false; menu.getBoundingClientRect(); }
    document.documentElement.classList.toggle("phone-menu-open", open);
    if (window.setBarColour) window.setBarColour(open ? "#07060b" : (document.querySelector(".lab-footer") &&
      document.querySelector(".lab-footer").getBoundingClientRect().top <= 0 ? "#000000" : null));
    if (open) {
      menu.hidden = false;
      // the texts type themselves out once the dark layer has slid in, one group after the other
      // Home, About Me and Contact me are there at once; only the contact details type themselves out
      // (all three together, once the dark layer has slid in)
      menuTexts.forEach((t, i) => (i < 3 ? t.show() : t.type(30, 350)));
    } else {
      if (copiedText) { copiedText.remove(); copiedText = null; }
      menuTexts.forEach((t) => t.clear());
      setTimeout(() => { if (!open) menu.hidden = true; }, reduced ? 0 : 450);
    }
  }
  button.addEventListener("click", () => setMenu(!open));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && open) setMenu(false); });

  // ----- A project page (memory-lab, israeli-cactus, …) -----
  // The big version stacks things while you scroll (pictures sliding over the title, paragraphs sticking).
  // On the phone they simply come one under the other, in the same order:
  //   the first screen (Figma "iPhone 16 - 7"): the title across the whole width, the arrows and the
  //   counter under it, and the short texts; then the pictures and the story paragraphs in the order the
  //   big version shows them, and at the end the black end with the title in white.
  if (document.getElementById("lab")) {
    // the school's text is shorter on the phone (Figma "iPhone 16 - 7": "Bezalel, Academy / of Art and
    // Design"); done now, before type-texts.js gets the texts ready to type
    document.querySelectorAll(".lab-intro").forEach((el) => {
      if (el.textContent.trim().startsWith("Bezalel")) el.textContent = "Bezalel, Academy\nof Art and Design";
    });
    window.addEventListener("DOMContentLoaded", buildProjectPage);
  }
  function buildProjectPage() {
    const lab = document.getElementById("lab");
    if (typeof TITLE_PIECES === "undefined") return;

    // The order of the big version: each picture's and paragraph's place on the page there
    const root = document.documentElement;
    // (measured as on a computer screen: the page 1440 wide)
    root.classList.remove("is-phone-portrait");
    lab.style.width = "1440px";
    const parts = [...lab.querySelectorAll(":scope > .lab-track, :scope > .lab-text-track, :scope > .lab-side-track, :scope > .mea-side-track")]
      .map((el) => ({ el, y: el.getBoundingClientRect().top }));
    lab.style.width = "";
    root.classList.add("is-phone-portrait");
    parts.sort((a, b) => a.y - b.y).forEach((part, i) => { part.el.style.order = 10 + i; });

    // Scrolling past the first screen (Figma "iPhone 16 - 15"): each picture slides up (the first one over
    // the title) and stays in place at the top, the paragraphs scroll on behind it, and the next picture
    // slides up over it (styles.css).
    // Each part is marked with what comes before it, so the distances are right (a paragraph right under a
    // picture starts at y 585; two paragraphs: one empty line between them).
    const isMedia = (el) => el.matches(".lab-track, .lab-side-track, .mea-side-track");
    parts.forEach((part, i) => {
      if (i === 0) return;
      part.el.classList.add(isMedia(parts[i - 1].el) ? "phone-after-media" : "phone-after-text");
    });

    // ----- The small pictures (on the big version: beside a picture, on the right) -----
    // On the phone they come up one at a time into a row at the bottom of the screen (the first on the left,
    // then the middle, then the right), each sticking in its place; they come once their picture has come
    // up and settled. They stay until the next row comes up under them and pushes them up and out (or,
    // the last ones, until the end of the pictures), like on the big version.
    // Each one keeps its place in the page's order (a short stretch of scrolling between one and the next);
    // inside it, a "rail" reaches down to where its row lets go, and the picture sticks to the bottom of the
    // screen for as long as its rail lasts (styles.css: .phone-side).
    const sideTracks = parts.map((part) => part.el).filter((el) => el.matches(".lab-side-track, .mea-side-track"));
    const sideGroups = [];
    parts.forEach((part, i) => {
      if (!part.el.matches(".lab-side-track, .mea-side-track")) return;
      const before = i > 0 && parts[i - 1].el.matches(".lab-side-track, .mea-side-track");
      if (before && sideGroups.length && sideGroups[sideGroups.length - 1].length < 3) sideGroups[sideGroups.length - 1].push(part.el);
      else sideGroups.push([part.el]);
    });
    sideGroups.forEach((group) => group.forEach((track, slot) => {
      track.classList.add("phone-side");
      track.classList.toggle("phone-side-first", slot === 0);
      track.style.setProperty("--slot", slot);
      const rail = document.createElement("div");
      rail.className = "phone-side-rail";
      while (track.firstChild) rail.appendChild(track.firstChild);
      track.appendChild(rail);
      const item = [...rail.children].find((el) => el.matches(".lab-side, img, .mea-side-box"));
      if (item) item.classList.add("phone-side-item");
    }));
    // each row: its pictures all the same height, each as wide as its own shape needs, 8 apart, from the
    // left margin; one height for every row of every page (115 Figma pixels, or less if a row of three
    // would not fit the width)
    const shapeOf = (track) => {
      const item = track.querySelector(".phone-side-item");
      const img = item && (item.matches("img") ? item : item.querySelector("img"));
      const [w, h] = ((img && img.style.aspectRatio) || "").split("/").map(parseFloat);
      if (w && h) return w / h;
      if (img && img.naturalWidth) return img.naturalWidth / img.naturalHeight;
      if (img && img.getAttribute("width")) return img.getAttribute("width") / img.getAttribute("height");
      return 200.1 / 168.3;   // (Mea Shearim's dancing figure: a box of its own shape)
    };
    function sizeRows() {
      const pp = window.innerWidth / 393, room = 358 * pp, gap = 8 * pp;
      // (115: the same height on every project page, as tall as Mea Shearim's widest row of three can be)
      const rowH = Math.min(115 * pp, ...sideGroups.map((group) =>
        (room - gap * (group.length - 1)) / group.reduce((sum, track) => sum + shapeOf(track), 0)));
      sideGroups.forEach((group) => {
        let left = 0;
        group.forEach((track) => {
          // (a picture can be made bigger than the others on its own: data-phone-size on its place, like The
          // Memory Lab's last picture)
          const k = parseFloat(track.dataset.phoneSize) || 1;
          const width = rowH * k * shapeOf(track);
          track.style.setProperty("--item-w", `${width}px`);
          // (and its height, said outright: every small picture on every page is exactly this tall, in
          // every browser, whatever it makes of the picture's own proportions)
          track.style.setProperty("--item-h", `${rowH * k}px`);
          track.style.setProperty("--item-left", `${left}px`);
          left += width + gap;
        });
      });
    }
    if (sideGroups.length) {
      sizeRows();
      (window.onScreenResize || ((h) => window.addEventListener("resize", h)))(sizeRows);
    }
    // ----- Where a small picture overlaps a big one, the overlap shows as its negative -----
    // The small picture lies under the big ones; a copy of it lies over them, as its negative (styles.css), and
    // only the part of the copy over a big picture or video shows. The copy is on a rail of its own, the same
    // as the picture's, so it moves exactly with it. (A small video, like Mea Shearim's dancing figure, has a
    // copy of the video, kept at the same moment as it.)
    const copies = [];
    sideGroups.forEach((group) => group.forEach((track) => {
      const rail = track.querySelector(".phone-side-rail"), item = rail && rail.querySelector(".phone-side-item");
      if (!item || !item.querySelector("img, video") && !item.matches("img")) return;
      const copyRail = rail.cloneNode(false);
      copyRail.classList.add("phone-side-blend");
      const copy = item.cloneNode(true);
      copy.removeAttribute("id");
      copy.setAttribute("aria-hidden", "true");
      copy.querySelectorAll("img").forEach((img) => img.setAttribute("alt", ""));
      if (copy.matches("img")) copy.setAttribute("alt", "");
      copyRail.appendChild(copy);
      track.appendChild(copyRail);
      // (a video: its copy plays the same moment as it, silently)
      const originals = [...item.querySelectorAll("video")];
      copy.querySelectorAll("video").forEach((video, k) => {
        const original = originals[k];
        video.muted = true;
        video.removeAttribute("aria-label");
        const sync = () => {
          if (original.paused) { if (!video.paused) video.pause(); return; }
          if (Math.abs(video.currentTime - original.currentTime) > 0.12) video.currentTime = original.currentTime;
          if (video.paused) { const go = video.play(); if (go) go.catch(() => {}); }
        };
        ["play", "pause", "seeked"].forEach((name) => original.addEventListener(name, sync));
        setInterval(() => { if (copy.style.clipPath !== "inset(100%)") sync(); }, 1000);
      });
      copies.push({ track, rail, copyRail, copy });
    }));
    // (not Mahshuf's turning package, cut out of its background: most of its box is empty, and it has no fixed
    // outline to mask by; the bottle counts by its outline, maskLayer below)
    const bigOnes = parts.map((part) => part.el).filter((el) => el.matches(".lab-track") && !el.querySelector('[data-cut-out]:not([data-cut-out="bottle"])'));
    let blendFrame = 0;
    // (On a phone the page scrolls a frame or two ahead of what a script can see. So the edge of a big picture
    // that is moving away is taken a little further on than it was measured, by twice its last move: the
    // blended copy then never shows past the picture's real edge, where it would flash as a negative.)
    const lastTop = new Map();
    // A picture with see-through parts (the cactus spreads: a book on a transparent background; pictures whose
    // background was erased) only counts where it is drawn: its own shape is the copy's mask (CSS mask, from the
    // picture's file, laid exactly where the picture is drawn, also when it is cropped to fill its box).
    // Mahshuf's turning bottle counts only as the bottle (its outline image, keyed-video.js); the turning
    // package has no fixed outline, so it does not count. A picture not loaded yet shows nothing: it does not
    // count either. Videos and the rest count as their whole box.
    const BOTTLE_OUTLINE = { src: "images/mahshuf-bottle-mask.png?v=3", w: 1080, h: 1446 };
    // where a picture of natural size natW × natH is drawn in its box, with CSS object-fit / object-position
    function drawnIn(b, natW, natH, fit, position, zoom = 1) {
      let w = b.width, h = b.height;
      if (fit === "cover" || fit === "contain" || fit === "scale-down") {
        const k = (fit === "cover" ? Math.max : Math.min)(b.width / natW, b.height / natH) * zoom;
        w = natW * k; h = natH * k;
      } else if (fit === "none") { w = natW; h = natH; }
      const [ax, ay] = (position || "50% 50%").split(" ");
      const along = (value, room) => (value && value.endsWith("%") ? room * parseFloat(value) / 100 : parseFloat(value) || 0);
      return { left: b.left + along(ax, b.width - w), top: b.top + along(ay, b.height - h), w, h };
    }
    function maskLayer(el, r) {
      const b = el.getBoundingClientRect();
      const layer = (src, d) => ({ image: `url("${src}")`, size: `${d.w}px ${d.h}px`, at: `${d.left - r.left}px ${d.top - r.top}px` });
      if (el.matches('[data-cut-out="bottle"]')) {
        const zoom = parseFloat(getComputedStyle(el).getPropertyValue("--zoom")) || 1;
        return layer(BOTTLE_OUTLINE.src, drawnIn(b, BOTTLE_OUTLINE.w, BOTTLE_OUTLINE.h, "cover", "50% 50%", zoom));
      }
      const img = el.matches("img") ? el : el.querySelector("img");
      if (img) {
        if (!img.complete || !img.naturalWidth || !img.currentSrc) return null;
        const cs = getComputedStyle(img);
        return layer(img.currentSrc, drawnIn(img.getBoundingClientRect(), img.naturalWidth, img.naturalHeight, cs.objectFit, cs.objectPosition));
      }
      return { image: "linear-gradient(#000, #000)", size: `${b.width}px ${b.height}px`, at: `${b.left - r.left}px ${b.top - r.top}px` };
    }
    function setMask(copy, layers) {
      const join = (key) => layers.map((layer) => layer[key]).join(", ");
      const style = copy.style;
      style.webkitMaskImage = style.maskImage = layers.length ? join("image") : "";
      style.webkitMaskSize = style.maskSize = layers.length ? join("size") : "";
      style.webkitMaskPosition = style.maskPosition = layers.length ? join("at") : "";
      style.webkitMaskRepeat = style.maskRepeat = layers.length ? "no-repeat" : "";
    }
    function blendOverlaps() {
      blendFrame = 0;
      const H = window.innerHeight;
      // (each picture or video itself, not the whole slot it lies in: a slot can be wider than its picture, and
      // over the page beside the picture the small one must stay as it is)
      const big = bigOnes.flatMap((el) => { const own = [...el.querySelectorAll(".lab-media")]; return own.length ? own : [el]; }).map((el) => {
        const r = el.getBoundingClientRect();
        const moved = lastTop.has(el) ? r.top - lastTop.get(el) : 0;   // (up: less than 0)
        lastTop.set(el, r.top);
        const ahead = Math.min(80, 2 * Math.abs(moved));
        return { el, left: r.left, right: r.right, top: r.top + (moved > 0 ? ahead : 0), bottom: r.bottom - (moved < 0 ? ahead : 0) };
      }).filter((r) => r.bottom > 0 && r.top < H);
      copies.forEach(({ copy }) => {
        const r = copy.getBoundingClientRect();
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        const layers = [];
        if (r.bottom > 0 && r.top < H) big.forEach((b) => {
          const l = Math.max(r.left, b.left), t = Math.max(r.top, b.top), rr = Math.min(r.right, b.right), bb = Math.min(r.bottom, b.bottom);
          if (!(rr > l && bb > t)) return;
          const layer = maskLayer(b.el, r);
          if (!layer) return;   // (nothing drawn there yet)
          x0 = Math.min(x0, l); y0 = Math.min(y0, t); x1 = Math.max(x1, rr); y1 = Math.max(y1, bb);
          layers.push(layer);
        });
        copy.style.clipPath = x1 > x0
          ? `inset(${y0 - r.top}px ${r.right - x1}px ${r.bottom - y1}px ${x0 - r.left}px)` : "inset(100%)";
        setMask(copy, layers);
      });
    }
    if (copies.length) {
      let settle = 0;
      window.addEventListener("scroll", () => {
        if (!blendFrame) blendFrame = requestAnimationFrame(blendOverlaps);
        // (and once more when the scrolling has stopped: then every edge is exactly where it was measured)
        clearTimeout(settle);
        settle = setTimeout(blendOverlaps, 140);
      }, { passive: true });
      window.addEventListener("load", blendOverlaps);
      blendOverlaps();
    }

    // ----- The bottom of the screen: the paragraphs and the rows of small pictures take turns -----
    // There is room for only one of them there: each one comes up, sticks at the bottom, and stays until the
    // next one (a paragraph or a row) comes up under it and pushes it up and out. Each paragraph, like each
    // small picture, lies at the end of a "rail" that reaches down to where the next one starts.
    const textTracks = parts.map((part) => part.el).filter((el) => el.matches(".lab-text-track"));
    textTracks.forEach((track) => {
      const text = track.querySelector(".lab-text");
      if (!text) return;
      const rail = document.createElement("div");
      rail.className = "phone-text-rail";
      rail.appendChild(text);
      track.appendChild(rail);
      track.classList.add("has-rail");
    });
    // the turns, in the page's order: a paragraph, or a row of small pictures
    const turns = [];
    parts.forEach((part) => {
      const el = part.el;
      if (el.matches(".lab-text-track")) turns.push([el]);
      else if (el.classList.contains("phone-side-first")) turns.push(sideGroups.find((group) => group[0] === el));
    });
    // A paragraph never lies on a picture: it waits at the bottom of the screen, under the pictures, and the
    // next big picture, coming up from the bottom, pushes it up and out (it slides away under the pictures
    // above: styles.css). So that there is time to read it first, a paragraph that a big picture comes after
    // keeps TEXT_STAY of a screen of scrolling to itself before that picture comes.
    const TEXT_STAY = 0.45;
    const isBigMedia = (el) => isMedia(el) && !el.classList.contains("phone-side");
    const nextBigMedia = (el) => {
      const i = parts.findIndex((part) => part.el === el);
      const next = parts.slice(i + 1).find((part) => isBigMedia(part.el));
      return next ? next.el : null;
    };
    const flowTop = (el) => {   // (where its picture's top lies in the page before it sticks)
      // (the picture itself: one taller than its box, like the Cactus's book spreads, reaches above the box)
      const pictures = [...el.querySelectorAll(".lab-media")];
      const box = el.getBoundingClientRect().top;
      const above = pictures.length ? Math.min(0, ...pictures.map((pic) => pic.getBoundingClientRect().top - box)) : 0;
      const was = el.style.position;
      el.style.position = "static";
      const top = el.offsetTop;
      el.style.position = was;
      return top + above;
    };
    function placeSideRails() {
      if (!root.classList.contains("is-phone-portrait")) return;
      const H = lab.querySelector(".lab-first-track").offsetHeight || window.innerHeight;   // (the screen: 100svh)
      // (each paragraph keeps its own room in the page, and a while more before whatever comes next, so there
      // is time to read it: before, it only had that when a big picture came next, and a paragraph followed by
      // another one or by small pictures was pushed on at once, so quickly it seemed to be missing)
      textTracks.forEach((track) => {
        const text = track.querySelector(".lab-text");
        const i = parts.findIndex((part) => part.el === track);
        const next = parts[i + 1];
        const stay = next ? TEXT_STAY * H : 0;
        if (text) track.style.height = `${text.offsetHeight + stay}px`;
      });
      const lastPart = parts[parts.length - 1].el;
      // (the last one lets go a little before the pile does: window.phoneEnd, below)
      const end = window.phoneEnd ? window.phoneEnd.sidesOut - lab.offsetTop : lastPart.offsetTop + lastPart.offsetHeight;
      const bottomGap = 20 * (window.innerWidth / 393);   // (a paragraph sticks this far above the bottom)
      turns.forEach((turn, t) => {
        let letGo = t + 1 < turns.length ? turns[t + 1][0].offsetTop : end;
        // (a paragraph: the next big picture pushes it out once its top comes in at the bottom of the screen)
        const picture = turn[0].matches(".lab-text-track") ? nextBigMedia(turn[0]) : null;
        if (picture) letGo = Math.min(letGo, flowTop(picture) - bottomGap);
        turn.forEach((track) => {
          // (at least as tall as what lies on it: a paragraph's rail may end before the room the paragraph
          // keeps, when the next picture reaches above its own box into it)
          // (a row of small pictures: each rail ends at the same place, so the three leave together, the last
          // one too, though it came a while after the others)
          const own = (track.querySelector(".lab-text, .phone-side-item") || track).offsetHeight;
          track.querySelectorAll(".phone-side-rail, .phone-text-rail").forEach((rail) => {
            rail.style.height = `${Math.max(own, letGo - track.offsetTop)}px`;
          });
        });
      });
    }
    if (turns.length) {
      placeSideRails();
      window.addEventListener("load", placeSideRails);
      document.fonts.ready.then(placeSideRails);
      new ResizeObserver(placeSideRails).observe(lab);
    }
    // ----- The end (like the big version) -----
    // Once the last picture has come up and settled (and the last paragraph has gone out at the top), it
    // stays a moment; the last paragraph or row of small pictures leaves first; then all the pictures let go
    // and scroll out together; the project's own title shows on its own for a moment; then the black end
    // comes up.
    // (Measured on the page as it is laid out: where things are before they stick, in page pixels.)
    const media = parts.map((part) => part.el).filter((el) => isMedia(el) && !el.classList.contains("phone-side"));
    const endBlack = lab.querySelector(".lab-footer");   // (the black end)
    const natural = (el) => {   // (an element's place on the page before it sticks)
      const was = el.style.position;
      el.style.position = "relative";
      const top = el.getBoundingClientRect().top + window.scrollY;
      el.style.position = was;
      return top;
    };
    function planEnd() {
      if (!root.classList.contains("is-phone-portrait") || !media.length || !endBlack) return;
      const H = lab.querySelector(".lab-first-track").offsetHeight || window.innerHeight;   // (the screen: 100svh)
      const lastMedia = media[media.length - 1];
      const settled = natural(lastMedia) - (parseFloat(lastMedia.style.top) || 0);   // (when it has stuck)
      // (and the last paragraph, or the last small picture of the last row, has stuck at the bottom for half a
      // screen of scrolling, and then gone out at the top: the last paragraph or row of small pictures leaves
      // first, all the way out, and only then does the pile let go)
      const lastTurn = turns.length ? turns[turns.length - 1] : null;
      const lastOne = lastTurn ? lastTurn[lastTurn.length - 1] : null;
      const lastThing = lastOne && (lastOne.querySelector(".lab-text, .phone-side-item") || lastOne);
      const lastBottom = lastOne ? natural(lastOne) + lastThing.offsetHeight : 0;   // (when it has come in whole)
      const letGo = Math.max(settled + 0.5 * H, lastBottom + 0.6 * H);
      // sidesOut: where the last ones' rails end (they are out of the screen once the page has scrolled there)
      window.phoneEnd = { letGo, sidesOut: letGo - 0.1 * H };
      // the black end: once the whole pile has scrolled off the screen (its lowest picture's bottom has gone
      // out at the top) and the project's own title has shown on its own for a moment, its top comes in at
      // the bottom of the screen
      const lowest = Math.max(...media.map((el) => (parseFloat(el.style.top) || 0) + el.offsetHeight));
      endBlack.style.marginTop = "0px";
      const flowTop = natural(endBlack);
      // (its top on a whole pixel of the page: the page scrolls in whole pixels, so at the very bottom the black
      // then fills the screen exactly; at a part of a pixel a thin light line was left above it)
      const endTop = Math.round(Math.max(flowTop, letGo + lowest + 0.35 * H + H));
      endBlack.style.marginTop = `${endTop - flowTop}px`;
    }
    // (browsers that can tie an animation to the scrolling move the pile themselves, in step with it, so it
    // never shakes: styles.css, --let-go; others get it from here, on every scroll)
    const NATIVE = window.CSS && CSS.supports("animation-timeline: scroll()");
    const letGoPile = () => {
      if (!window.phoneEnd) return;
      if (NATIVE) { lab.style.setProperty("--let-go", `${Math.round(window.phoneEnd.letGo)}px`); lab.classList.add("pile-native"); return; }
      const past = Math.max(0, window.scrollY - window.phoneEnd.letGo);
      media.forEach((el) => { el.style.translate = past ? `0 ${-past}px` : ""; });
    };
    if (media.length && endBlack) {
      lab.classList.add("phone-has-media");
      // (the paragraphs' room first, as the end is measured from the page as it is; then their rails again,
      // as the last one lets go with the end)
      const replan = () => { if (turns.length) placeSideRails(); planEnd(); if (turns.length) placeSideRails(); letGoPile(); };
      window.addEventListener("phone-pictures-placed", replan);
      window.addEventListener("load", replan);
      window.addEventListener("scroll", letGoPile, { passive: true });
      (window.onScreenResize || ((h) => window.addEventListener("resize", h)))(replan);
    }

    // ----- A paragraph pushed out goes away under the pictures, for good -----
    // The next picture pushes a paragraph up, under the pictures that have settled at the top (styles.css:
    // the paragraphs lie under the pictures). So that it does not come out again above them (between them
    // and the name at the top) on its way out, everything of it above their bottom edge is cut off.
    // (Only the pictures that come before the paragraph on the page count: the pile it goes under. The one
    // that pushes it, and one that sticks low under it, like Mahshuf's tall grid, do not.)
    const textEls = textTracks.map((track) => track.querySelector(".lab-text")).filter(Boolean);
    const before = new Map(textEls.map((text) => {
      const i = parts.findIndex((part) => part.el.contains(text));
      return [text, media.filter((track) => parts.findIndex((part) => part.el === track) < i)];
    }));
    const stickTops = new Map();
    const UNDER = 90;   // how far below the pictures a paragraph goes away (Figma phone px: the cactus cover's white margin)
    const readStickTops = () => media.forEach((track) => stickTops.set(track, parseFloat(getComputedStyle(track).top) || 0));
    function hideUnderPile() {
      if (!root.classList.contains("is-phone-portrait")) return;
      const settled = new Map();   // the pictures that have stuck in their place (or are leaving at the end)
      media.forEach((track) => {
        const box = track.getBoundingClientRect();
        if (box.bottom < 0 || box.top > (stickTops.get(track) || 0) + 1) return;
        settled.set(track, Math.max(...[...track.querySelectorAll(".lab-media")].map((pic) => pic.getBoundingClientRect().bottom)));
      });
      textEls.forEach((text) => {
        const box = text.getBoundingClientRect();
        if (box.bottom < 0 || box.top > window.innerHeight) { if (text.style.clipPath) text.style.clipPath = ""; return; }
        const bottoms = before.get(text).filter((track) => settled.has(track)).map((track) => settled.get(track));
        if (!bottoms.length) { if (text.style.clipPath) text.style.clipPath = ""; return; }
        const picture = Math.max(...bottoms);
        // It goes away a little below the pictures, not right at their edge (like on The Israeli Cactus, whose
        // book cover has a white margin of its own): UNDER below them. But never lower than where the paragraph
        // stands while it waits at the bottom of the screen, so a paragraph that is being read is never cut.
        const waits = window.innerHeight - (parseFloat(getComputedStyle(text).bottom) || 0) - text.offsetHeight;
        const line = Math.min(picture + UNDER * window.innerWidth / 393, Math.max(picture, waits - 1));
        const cut = Math.round(line - (line === picture ? 2 : 0) - box.top);   // (2: a hair inside the picture, which covers it anyway)
        text.style.clipPath = cut > 0 ? `inset(${cut}px 0 0 0)` : "";
      });
    }
    if (media.length && textEls.length) {
      readStickTops();
      hideUnderPile();
      window.addEventListener("scroll", hideUnderPile, { passive: true });
      window.addEventListener("load", () => { readStickTops(); hideUnderPile(); });
      window.addEventListener("phone-pictures-placed", () => { readStickTops(); hideUnderPile(); });
      (window.onScreenResize || ((h) => window.addEventListener("resize", h)))(() => { readStickTops(); hideUnderPile(); });
    }

    // The short texts, on the first screen (Figma "iPhone 16 - 7"): the school at the top left, its bottom
    // level with the year's bottom, and the year beside it (x 200, y 607, 12); under them the project's name and the technique side by side
    // (y 628); and the brief and the solution lower down (y 734 and 759). The school and the year are 12;
    // the name, the technique, the brief and the solution 16 (.phone-intro-big in styles.css; the name and
    // the technique bold). Each one is found by its place on the big version (--x, --y).
    root.classList.add("phone-project");

    // the pictures beside a paragraph lie in one row, the same height: each one's share of the row is its
    // width divided by its height (from its aspect-ratio in the page)
    lab.querySelectorAll(".lab-side img").forEach((img) => {
      const [w, h] = (img.style.aspectRatio || "1 / 1").split("/").map(Number);
      img.style.setProperty("--share", w / h);
    });
    lab.querySelectorAll(".lab-intro").forEach((el) => {
      const x = parseFloat(el.style.getPropertyValue("--x")), y = parseFloat(el.style.getPropertyValue("--y"));
      let place, big = false;
      if (x < 200) { place = [18, 628]; big = true; }       // the project's name
      else if (x < 450) place = y < 860 ? [200, 607] : [18, 592];   // the year / the school
      else if (x < 800) { place = [198, 628]; big = true; } // the technique
      else { place = y < 860 ? [18, 734] : [18, 759]; big = true; }   // the brief / the solution
      el.style.setProperty("--px", place[0]);
      el.style.setProperty("--py", place[1]);
      el.classList.toggle("phone-intro-big", big);
      el.classList.toggle("phone-intro-school", x >= 200 && x < 450 && y >= 860);   // (its bottom on the year's bottom, styles.css)
    });

    // The brief and the solution stand one under the other at the bottom of the first screen (Figma: y 734
    // and 759, one line each). On a phone a longer brief takes two lines, and its second line ran into the
    // solution under it; and a long solution reached below the bottom of the screen. So the two are stacked
    // from the bottom up: the solution keeps Figma's place unless it would not fit on the screen (then it
    // moves up until it does), and the brief stands right above it, however many lines it takes, at Figma's
    // distance (5.16).
    // No text may lie on another. If the brief would reach up into the texts over it (the name and the
    // technique), then, in this order: the two go down as far as the screen allows; the texts over them go
    // up as far as the counter under the arrows allows; and on a very small screen, where there is simply
    // not room for it all, the two go down past the bottom edge (they scroll up with the page).
    // (Measured by their places in the page, not on the screen: they may be sliding in just now.)
    const intros = [...lab.querySelectorAll(".lab-intro")];
    const brief = intros.find((el) => el.style.getPropertyValue("--py") === "734");
    const solution = intros.find((el) => el.style.getPropertyValue("--py") === "759");
    const overThem = intros.filter((el) => el !== brief && el !== solution);
    function stackBrief() {
      if (!brief || !solution || !root.classList.contains("is-phone-portrait")) return;
      intros.forEach((el) => { el.style.top = ""; });
      const pp = window.innerWidth / 393, H = window.phoneScreen()[1];
      let top = Math.min(solution.offsetTop, H - 12 - solution.offsetHeight);          // the solution's top
      let above = Math.min(brief.offsetTop, top - 5.16 * pp - brief.offsetHeight);     // the brief's top
      // (the school is moved up by its own height, styles.css: its bottom is where its top is said to be)
      const school = (el) => el.classList.contains("phone-intro-school");
      const bottomOf = (el) => el.offsetTop + (school(el) ? 0 : el.offsetHeight);
      const topOf = (el) => el.offsetTop - (school(el) ? el.offsetHeight : 0);
      let missing = overThem.length ? Math.max(...overThem.map(bottomOf)) + 4 - above : 0;
      if (missing > 0) {
        const down = Math.min(missing, Math.max(0, H - 4 - solution.offsetHeight - top));
        above += down; top += down; missing -= down;
      }
      if (missing > 0) {
        // (the counter: 65 under the middle of the screen, 12px letters; a little room under it)
        const up = Math.min(missing, Math.max(0, Math.min(...overThem.map(topOf)) - (H / 2 + 65 * pp + 15 + 6)));
        if (up > 0) overThem.map((el) => [el, el.offsetTop - up]).forEach(([el, y]) => { el.style.top = `${y}px`; });
        missing -= up;
      }
      if (missing > 0) { above += missing; top += missing; }
      brief.style.top = `${above}px`;
      solution.style.top = `${top}px`;
    }
    stackBrief();
    (window.onScreenResize || ((h) => window.addEventListener("resize", h)))(stackBrief);
    document.fonts.ready.then(stackBrief);

    // The title: lab.js places its pieces on whole pixels of the screen (mobile.js works out where:
    // window.phoneTitle), with its middle in the middle across and at Figma's height; titleBox is its box on
    // the screen. The pictures are sized around it.
    let titleBox = null;
    function placeTitle() {
      if (window.layoutPhoneTitle) titleBox = window.layoutPhoneTitle();
      sizePictures();
    }

    // The pictures' size and place, by their shape (they slide up over the title and stay there, all of them
    // centred on the same spot: the title's middle):
    // - a horizontal one covers all the title (at least as wide as the room between the margins, and tall
    //   enough to hide the title);
    // - a vertical one is as tall as the room allows: from under the name down as far below the middle.
    const ratioOf = (el) => {
      const [a, b] = getComputedStyle(el).aspectRatio.replace("auto", "").split("/").map(parseFloat);
      return a && b ? a / b : a || 1;
    };
    // The part of a picture that is not see-through (the book's spreads have empty space around the book):
    // [left, top, width, height] as parts of the whole picture (0–1), measured once it has loaded
    const seen = new Map();
    function visiblePart(img) {
      if (seen.has(img)) return seen.get(img);
      seen.set(img, [0, 0, 1, 1]);
      if (img.tagName !== "IMG") return seen.get(img);
      const measure = () => {
        try {
          const W = 120, H = Math.max(1, Math.round(W * img.naturalHeight / img.naturalWidth));
          const canvas = document.createElement("canvas");
          canvas.width = W; canvas.height = H;
          const pen = canvas.getContext("2d", { willReadFrequently: true });
          pen.drawImage(img, 0, 0, W, H);
          const data = pen.getImageData(0, 0, W, H).data;
          let x0 = W, y0 = H, x1 = -1, y1 = -1;
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            if (data[(y * W + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
          }
          if (x1 >= x0 && y1 >= y0) seen.set(img, [x0 / W, y0 / H, (x1 - x0 + 1) / W, (y1 - y0 + 1) / H]);
          sizePictures();
        } catch (e) {}
      };
      if (img.complete && img.naturalWidth) measure(); else img.addEventListener("load", measure, { once: true });
      if (img.loading === "lazy") img.loading = "eager";   // (so it can be measured before it comes up)
      return seen.get(img);
    }
    function sizePictures() {
      // (the title's own box, as it was laid out: its pieces may be sliding in or out just now, page-change.js,
      // and measuring them then put the pictures in the wrong place)
      if (!titleBox) return;
      const pp = window.innerWidth / 393;
      const titleTop = titleBox.top, titleBottom = titleBox.top + titleBox.height;
      const titleMid = (titleTop + titleBottom) / 2, titleTall = titleBottom - titleTop + 8 * pp;   // (a little to spare)
      const wide = 358 * pp;                                        // the room between the margins
      const roomTop = 86 * pp;   // (just under the name)
      // Pictures of ONE OBJECT (the cactus book's cover and spreads; the page names them with
      // data-one-scale, and data-one-scale-part says which part of those pictures the object takes up at
      // most: left, top, width, height, 0 to 1, measured from the files) are all drawn at one scale and in
      // one place, like on the big version: the book stays the same size from cover to cover, and each
      // spread covers the one before it completely. (Sized each by its own shape, the upright cover came out
      // taller than the spreads, and its edges kept showing behind every spread after it.)
      const oneScale = lab.dataset.oneScale || "";
      const onePart = (lab.dataset.oneScalePart || "").trim().split(/\s+/).map(Number);
      const oneTracks = oneScale && onePart.length === 4 ? [...lab.querySelectorAll(":scope > " + oneScale)] : [];
      const figmaW = (track) => parseFloat(track.style.getPropertyValue("--w")) || 0;
      const widestOne = oneTracks.reduce((a, b) => (figmaW(b) > figmaW(a) ? b : a), oneTracks[0]);
      lab.querySelectorAll(":scope > .lab-track, :scope > .lab-side-track:not(.phone-side)").forEach((track) => {
        const pics = track.matches(".lab-side-track") ? [...track.querySelectorAll(".lab-side img")] : [track.querySelector(".lab-media")];
        if (!pics[0]) return;
        const one = oneTracks.includes(track) && widestOne.querySelector(".lab-media") && figmaW(track);
        // (one picture: what is seen of it, without its see-through edges; a row of pictures: as wide as
        // all of them side by side, 8 apart)
        const part = one ? onePart : pics.length === 1 ? visiblePart(pics[0]) : [0, 0, 1, 1];
        const ratio = pics.length === 1 ? ratioOf(one ? widestOne.querySelector(".lab-media") : pics[0]) * part[2] / part[3]
          : pics.reduce((sum, el) => sum + ratioOf(el), 0) + (pics.length - 1) * 8 * pp / (225 * pp);
        let w, h, top;   // (the size of what is seen)
        if (ratio >= 1) {
          w = Math.min(window.innerWidth, Math.max(wide, titleTall * ratio));
          h = w / ratio;
          top = titleMid - h / 2;
        } else {
          // (centred on the title's middle too, as tall as the room above that middle allows)
          h = 2 * (titleMid - roomTop);
          w = Math.min(wide, h * ratio);
          h = w / ratio;
          top = titleMid - h / 2;
        }
        // (a picture can be drawn smaller on the phone: data-phone-size, a part of its size, still centred)
        const shrink = parseFloat(track.dataset.phoneSize) || 1;
        if (shrink !== 1) { w *= shrink; h *= shrink; top = titleMid - h / 2; }
        track.style.top = `${top}px`;
        track.style.height = `${h}px`;
        const holder = pics.length > 1 ? track.querySelector(".lab-side") : pics[0];
        // the whole picture is bigger than what is seen, and moved so what is seen fills the spot
        const fullW = w / part[2], fullH = h / part[3];
        // (one object: this picture's own Figma width beside the widest one's, so all share one scale)
        holder.style.width = `${one ? fullW * figmaW(track) / figmaW(widestOne) : fullW}px`;
        holder.style.maxWidth = "none";
        holder.style.flex = "none";
        const dx = (0.5 - (part[0] + part[2] / 2)) * fullW, dy = (0.5 - (part[1] + part[3] / 2)) * fullH;
        holder.style.translate = dx || dy ? `${dx}px ${dy}px` : "";
      });
      // (the pictures have their size and place now: the page measures again what depends on them, like
      // how long the project's small name waits, lab.js)
      window.dispatchEvent(new Event("phone-pictures-placed"));
    }
    placeTitle();
    (window.onScreenResize || ((h) => window.addEventListener("resize", h)))(placeTitle);

    // ----- The counter -----
    // This project's number ("1  /" and "/  05", fold-count.js) stays on the screen, right under the arrows,
    // the whole way down the page (styles.css); at the end the black end covers it (lab.js)

    // At the end: the white title goes into the black end (it lies still there, in white)
    const footer = lab.querySelector(".lab-footer");
    const whiteTitle = document.getElementById("lab-footer-title");
    if (footer && whiteTitle) {
      whiteTitle.style.clipPath = "none";
      footer.appendChild(whiteTitle);
    }
  }

  // ----- The About page: you can also swipe sideways to go on -----
  // The page moves on as you scroll down; on a phone a sideways swipe does the same: swiping to the left
  // moves the words along like scrolling down (back to the right goes back). The words follow the finger
  // (the page moves one pixel for every 3 of scrolling, about.js), and a quick flick glides on a little.
  if (page === "about.html") {
    const PER_PIXEL = 3;   // (SCROLL_PER_PIXEL in about.js)
    let start = null, last = null, sideways = null, speed = 0, glide = 0;
    document.addEventListener("touchstart", (event) => {
      cancelAnimationFrame(glide);
      const t = event.touches[0];
      start = last = [t.clientX, t.clientY, performance.now()];
      sideways = null;
      speed = 0;
    }, { passive: true });
    document.addEventListener("touchmove", (event) => {
      if (!start || open) return;
      const t = event.touches[0];
      const dx = t.clientX - start[0], dy = t.clientY - start[1];
      if (sideways === null && Math.hypot(dx, dy) > 8) sideways = Math.abs(dx) > Math.abs(dy);
      if (!sideways) return;   // (up and down: the page scrolls as usual)
      event.preventDefault();
      const now = performance.now(), step = t.clientX - last[0];
      window.scrollBy(0, -step * PER_PIXEL);
      speed = -step * PER_PIXEL / Math.max(1, now - last[2]);   // (scroll px per ms)
      last = [t.clientX, t.clientY, now];
    }, { passive: false });
    document.addEventListener("touchend", () => {
      if (sideways && Math.abs(speed) > 0.2) {
        let prev = performance.now();
        (function slide(now) {
          const dt = now - prev; prev = now;
          window.scrollBy(0, speed * dt);
          speed *= Math.pow(0.995, dt);   // it slows down
          if (Math.abs(speed) > 0.05) glide = requestAnimationFrame(slide);
        })(prev + 16);
      }
      start = null;
    }, { passive: true });
  }

  // ----- The home page -----
  if (!isHome) return;
  buildHome();
  function buildHome() {
  // Like the big version:
  //   1. the black pieces slide in from the edges and puzzle their way into "ELANA GERTEL"
  //      (Figma "iPhone 16 - 3": two rows in the middle of the screen), each in 2 to 4 straight slides on a beat;
  //   2. it breaks apart in three movements (each moves some letters and some pictures):
  //      E L A N A G go between the pictures, the others out past the edges of the screen (Figma "iPhone 16 - 12");
  //      the pictures slide in from the sides; at the end the numbers and names type themselves out.
  // The page (Figma "iPhone 16 - 12"): the pictures in a zigzag between the letters, each with its number above it and its
  // name under it. Tapping a picture: the letters' pieces come back in from the edges and puzzle into
  // the project's title, then the project page opens.
  // Everything is placed in pixels of the Figma phone (393 wide); p = one of them on this screen.
  const p = window.innerWidth / 393;
  const screenH = window.innerHeight;
  const skip = reduced || new URLSearchParams(location.search).has("gallery");

  const SLIDE = 550;                 // ms for one straight slide (like the big version)
  const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
  const EASE_ON = "cubic-bezier(0.25, 1, 0.5, 1)";   // for a thing already moving: it goes on at speed, and stops softly
  const LETTER = 57.21;              // a letter's size in the name (Figma: 2 × 2 pieces)

  // Places are in Figma phone px, on the page (Figma frame 12)
  const g = (place) => place;

  // The letters, in the order of the name (row, column), and where they stand around the page (Figma
  // "iPhone 16 - 12"): E L A N A G inside the page between the pictures (big, 74), the others pushed out
  // past the edges (size = their Figma size). The last four are extra copies that only wait outside the
  // screen (they are not in the name; their pieces help build the project titles).
  const LETTERS = [
    { file: "phone-e1", row: 0, col: 0, at: [160, 126], size: 74 },
    { file: "phone-l1", row: 0, col: 1, at: [40, 323], size: 74 },
    { file: "phone-a1", row: 0, col: 2, at: [279, 324], size: 74 },
    { file: "phone-n",  row: 0, col: 3, at: [160, 521], size: 74 },
    { file: "phone-a2", row: 0, col: 4, at: [39, 718], size: 74 },
    { file: "phone-g",  row: 1, col: 0, at: [280, 718], size: 74 },
    { file: "phone-e2", row: 1, col: 1, at: [429.8, 496.07], size: 56.99 },
    { file: "phone-r",  row: 1, col: 2, at: [139, 858.31], size: 74 },
    { file: "phone-t",  row: 1, col: 3, at: [-96.1, 560.91], size: 74 },
    { file: "phone-e3", row: 1, col: 4, at: [18.79, 866], size: 74 },
    { file: "phone-l2", row: 1, col: 5, at: [430, 696], size: 56.99 },
    { file: "phone-n",  extra: true, at: [419.5, 103], size: 56.99 },
    { file: "phone-a1", extra: true, at: [429, 364.62], size: 56.99 },
    { file: "phone-a2", extra: true, at: [460, 642], size: 56.99 },
    { file: "phone-g",  extra: true, at: [-90.2, 430.8], size: 74.2 },
  ];
  // The pictures (Figma "iPhone 16 - 12"): place, size, how the picture lies in its window ([left, top,
  // width, height] of the picture, in % of the window, from Figma's crop), the number above it ("1  /")
  // and the name under it (both Helvetica Oblique 12, at their Figma places).
  const PICTURES = [
    // (the brain: its own file, cropped like this window and as colourful as the big screen's picture)
    { file: "gallery-mind-phone.webp", at: [18, 102], size: [117, 122], crop: [0, 0, 100, 100],
      number: 1, numberAt: [18, 81], name: "The Memory Lab", nameAt: [16, 230], href: "memory-lab.html" },
    { file: "gallery-mahshuf.webp", at: [258, 102], size: [117, 116], crop: [0, 0, 100, 100],
      number: 2, numberAt: [258, 81], name: "Mahshuf", nameAt: [257, 224], href: "mahshuf.html" },
    { file: "gallery-archive.webp", at: [138, 300], size: [117, 122], crop: [-25.64, -3.59, 166.45, 103.59],
      number: 3, numberAt: [137, 279], name: "Israeli Movie Archive", nameAt: [138, 428], href: "israeli-movie-archive.html" },
    { file: "gallery-cactus2.webp", at: [18, 496], size: [117, 116], crop: [0, 0, 100, 100],
      number: 4, numberAt: [18, 475], name: "The Israeli Cactus", nameAt: [16, 625], href: "israeli-cactus.html" },
    // (Mea Shearim took The Double Family's place, like on the big screen: Figma "MacBook Pro 16 - 80")
    { file: "gallery-mea2.webp?v=2", at: [258, 496], size: [117, 116], crop: [0, 0, 100, 100],
      number: 5, numberAt: [258, 475], name: "Mea Shearim", nameAt: [256, 618], href: "mea-shearim.html" },
    { file: "gallery-pretty.webp", at: [138, 694], size: [117, 116], crop: [0, 0, 100, 100],
      number: 6, numberAt: [139, 672], name: "How to be Pretty", nameAt: [137, 815], href: "how-to-be-pretty.html" },
  ];
  const PAGE_H = 852;   // the page's height (Figma frame 12; the letters below it stay hidden)

  // The scrolling box (the whole screen) and the gallery in it
  const home = document.createElement("section");
  home.className = "phone-home";
  home.setAttribute("aria-label", "Projects");
  const flowBox = document.createElement("div");
  flowBox.className = "phone-flow";
  flowBox.style.width = 393 * p + "px";   // (as wide as the screen: what lies outside it is cut off)
  flowBox.style.height = PAGE_H * p + "px";
  home.appendChild(flowBox);

  // Where each letter stands in the name (Figma Frame 220: rows of 57.2 letters, 2.75 apart, 9.16 between
  // the rows, the second row 357 wide and the first centred over it; the name's middle 41.67% + 5.8 down)
  const nameMid = [393 / 2, (screenH / p) * 0.4167 + 5.8];
  function namePlace(l) {
    const rowW = l.row === 0 ? 5 * LETTER + 4 * 2.75 : 6 * LETTER + 5 * 2.75;
    const x = nameMid[0] - rowW / 2 + l.col * (LETTER + 2.75);
    const y = nameMid[1] - (2 * LETTER + 9.16) / 2 + l.row * (LETTER + 9.16);
    return [x, y];
  }

  // ----- The letters: one <svg> each, every piece in its own group (so each piece can slide) -----
  const SVG_NS = "http://www.w3.org/2000/svg";
  function readSvg(file) {
    return fetch("images/" + file + ".svg").then((r) => r.text())
      .then((text) => new DOMParser().parseFromString(text, "image/svg+xml").documentElement);
  }
  // Each letter is a box; each of its pieces is its own small drawing (as big as the letter, showing only
  // that piece), so every piece can slide on its own (this also works in Safari on the iPhone)
  const letters = LETTERS.map((l) => {
    const el = document.createElement("div");
    el.className = "phone-flow-letter";
    el.setAttribute("aria-hidden", "true");
    flowBox.appendChild(el);
    return { ...l, el, pieces: [], scale: l.size / LETTER };
  });
  const ready = Promise.all(letters.map((l) => {
    const files = l.file === "phone-g" ? ["phone-g-base", "phone-g-corner"] : [l.file];
    return Promise.all(files.map(readSvg)).then((svgs) => {
      svgs.forEach((svg, k) => {
        svg.querySelectorAll("path").forEach((path) => {
          const piece = document.createElementNS(SVG_NS, "svg");
          piece.setAttribute("class", "phone-piece");
          piece.setAttribute("viewBox", `0 0 ${LETTER} ${LETTER}`);
          const copy = document.createElementNS(SVG_NS, "path");
          copy.setAttribute("d", path.getAttribute("d"));
          // (the G's small square lies in its bottom right quarter)
          if (k === 1) copy.setAttribute("transform", "translate(28.61 28.62)");
          piece.appendChild(copy);
          l.el.appendChild(piece);
          l.pieces.push(piece);
        });
      });
    });
  }));
  // a piece's outline (to measure it)
  const shapeIn = (piece) => piece.querySelector("path");

  // Put a letter at [x, y] (Figma phone px, on the page) at a size (1 = the name's 57.2)
  const at = ([x, y], size) => `translate(${x * p}px, ${y * p}px) scale(${size})`;
  const put = (l, place, size) => { l.el.style.transform = at(place, size); };

  // ----- The pictures, numbers and names -----
  const pictures = PICTURES.map((pr) => {
    const item = document.createElement(pr.href ? "a" : "div");
    item.className = "phone-flow-photo";
    if (pr.href) item.href = pr.href;
    const [x, y] = g(pr.at);
    item.style.left = x * p + "px";
    item.style.top = y * p + "px";
    item.style.setProperty("--pic-w", pr.size[0] * p + "px");
    item.style.setProperty("--pic-h", pr.size[1] * p + "px");
    const window_ = document.createElement("span");
    window_.className = "phone-photo-window";
    const picture = document.createElement("img");
    picture.src = "images/" + pr.file;
    picture.alt = pr.name;
    picture.style.left = pr.crop[0] + "%";
    picture.style.top = pr.crop[1] + "%";
    picture.style.width = pr.crop[2] + "%";
    picture.style.height = pr.crop[3] + "%";
    window_.appendChild(picture);
    item.appendChild(window_);
    flowBox.appendChild(item);
    // the number above it and the name under it (they type themselves out at the end of the opening)
    const textEls = [];   // (the number and the name themselves: they move with their picture)
    const texts = [[pr.number + "  /", pr.numberAt], [pr.name, pr.nameAt]].map(([words, [tx, ty]]) => {
      const text = document.createElement("span");
      text.className = "phone-grid-text";
      text.setAttribute("aria-hidden", "true");
      text.style.left = tx * p + "px";
      text.style.top = ty * p + "px";
      flowBox.appendChild(text);
      textEls.push(text);
      const typer = typed(text, words);
      typer.clear();
      return typer;
    });
    const entry = { item, texts, textEls, pr };
    // Tapping a picture: the letters' pieces build the project's title, then the project opens
    item.addEventListener("click", (event) => {
      event.preventDefault();
      if (!home.classList.contains("is-done") || leaving || !pr.href) return;
      goToProject(entry);
    });
    // it waits outside the screen on the side it is nearest to, and slides in from there
    const fromLeft = x + pr.size[0] / 2 < 393 / 2;
    entry.outside = fromLeft ? -(x + pr.size[0] + 40) * p : (393 - x + 40) * p;
    return entry;
  });

  document.body.appendChild(home);

  // ----- Scrolling the page: a letter moves and pushes the others round the grid (Figma "iPhone 16 - 12"
  // → "iPhone 16 - 14") -----
  // The page is a grid of 3 columns and 4 rows; each place holds a picture (with its number and name) or a
  // big letter. Each step of scrolling turns one part of the grid one place round, like a sliding puzzle:
  // a letter moves and pushes everything in that part round in a ring. The part changes from step to step
  // (the top, the middle, the bottom, small squares of four places in different spots…), so the whole grid
  // keeps shifting, not only in two halves. Scrolling up turns them back, one step at a time.
  const COLS = [76, 197, 317], ROWS = [163, 361, 557, 755];   // the places' middles (Figma phone px)
  const byFile = (file) => letters.find((l) => l.file === file && !l.extra);
  const byNumber = (n) => pictures.find((ph) => ph.pr.number === n);
  // what stands in each place at the start (Figma "iPhone 16 - 12"), row by row: place = row * 3 + column
  const START = [
    byNumber(1), byFile("phone-e1"), byNumber(2),
    byFile("phone-l1"), byNumber(3), byFile("phone-a1"),
    byNumber(4), byFile("phone-n"), byNumber(5),
    byFile("phone-a2"), byNumber(6), byFile("phone-g"),
  ];
  const cell = (row, col) => row * 3 + col;
  // a ring of two whole rows (from the row "top" down), going round: top row to the right, then back
  const band = (top) => [cell(top, 0), cell(top, 1), cell(top, 2), cell(top + 1, 2), cell(top + 1, 1), cell(top + 1, 0)];
  // a small ring of four places (a square of 2 × 2, its top-left place at row, col)
  const square = (row, col) => [cell(row, col), cell(row, col + 1), cell(row + 1, col + 1), cell(row + 1, col)];
  // the parts that turn, one per step, in this order (then the order starts again)
  const TURNS = [band(0), band(1), band(2), square(1, 0), square(0, 1), band(1), square(2, 1), square(1, 1), square(0, 0), square(2, 0)];
  // where everything stands after some steps: each step moves what is in each place of its ring one place on
  function placesAfter(count) {
    const places = START.slice();
    for (let k = 0; k < count; k++) {
      const ring = TURNS[k % TURNS.length];
      const last = places[ring[ring.length - 1]];
      for (let i = ring.length - 1; i > 0; i--) places[ring[i]] = places[ring[i - 1]];
      places[ring[0]] = last;
    }
    return places;
  }
  const STEP_TIME = 550;   // ms (a straight slide, like the shapes everywhere)
  let steps = 0;           // how many steps the grid has turned (0 = as at the start)
  function placeGrid() {
    const places = placesAfter(steps);
    places.forEach((thing, place) => {
      if (!thing) return;
      const home = START.indexOf(thing);
      const dx = (COLS[place % 3] - COLS[home % 3]) * p, dy = (ROWS[Math.floor(place / 3)] - ROWS[Math.floor(home / 3)]) * p;
      const els = thing.el ? [thing.el] : [thing.item, ...thing.textEls];   // (a picture with its number and name)
      const to = dx || dy ? `${dx}px ${dy}px` : "";
      const now = performance.now();
      els.forEach((el) => {
        if (el.gridTo === to) return;   // (it is not sent anywhere new: left alone)
        // A thing that is still sliding when it is sent on to its next place keeps its speed and only stops
        // softly at the end (before, every new slide began from a standstill, so on a longer scroll the
        // letters and pictures kept stopping short and starting again: they looked stuck, then jumped).
        const sliding = now < (el.gridUntil || 0);
        el.style.transition = `translate ${STEP_TIME}ms ${sliding ? EASE_ON : EASE}`;
        el.style.translate = to;
        el.gridTo = to;
        el.gridUntil = now + STEP_TIME;
      });
      if (thing.item) thing.gridMove = [dx, dy];
    });
  }
  // one step for every stretch of scrolling (a swipe up = scrolling down = a step on; down = back)
  const STEP_SCROLL = 70;   // px of finger or wheel movement for one step
  let gathered = 0, lastStep = 0;
  function scrolled(amount) {
    if (!home.classList.contains("is-done") || leaving) return;   // (not during the opening or going to a project)
    gathered += amount;
    const now = performance.now();
    // (a new step only once the slide before it has all but arrived: starting it sooner made pictures and
    // letters cross over each other on the way, in the middle of their slides)
    if (Math.abs(gathered) < STEP_SCROLL || now - lastStep < STEP_TIME * 0.85) return;
    const step = gathered > 0 ? 1 : -1;
    gathered = 0;
    if (steps + step < 0) return;   // (back at the start: it stays)
    steps += step;
    lastStep = now;
    placeGrid();
  }
  let touchY = null;
  home.addEventListener("touchstart", (event) => { touchY = event.touches[0].clientY; gathered = 0; }, { passive: true });
  home.addEventListener("touchmove", (event) => {
    if (touchY === null) return;
    const y = event.touches[0].clientY;
    scrolled(touchY - y);
    touchY = y;
  }, { passive: true });
  home.addEventListener("touchend", () => { touchY = null; }, { passive: true });
  home.addEventListener("wheel", (event) => scrolled(event.deltaY), { passive: true });

  let leaving = false;

  // ----- Tapping a picture: the pieces puzzle into the project's title, then the project page opens -----
  // The title is built exactly where the project page shows it (Figma "iPhone 16 - 7": across the width,
  // its middle 37.5% + 15.3 down the screen, its letters 52.51 wide), so the page opens with it in place.
  // Each place in the title is taken by the nearest piece. First the letters spread where they stand (like
  // the big version when the mouse is on a picture) while the pictures slide out; then each title piece goes
  // on into its place in two straight slides (across, then up or down). Pieces that are not needed leave
  // through the nearest side, and if the title needs more pieces than there are, the others come in from the sides.
  const TITLE_FILES = {
    "memory-lab.html": "lab-organic.js",
    "israeli-cactus.html": "cactus-title.js",
    "israeli-movie-archive.html": "archive-title.js",
    "sense.html": "sense-title.js",
    "mea-shearim.html": "mea-title.js",
    "mahshuf.html": "mahshuf-title.js",
    "how-to-be-pretty.html": "pretty-title.js",
  };
  const PROJECT_COUNT = 8;   // (all the projects, like the counter on the project pages: fold-count.js)

  // ----- Which shape a piece is -----
  // The home letters and the titles are made of the same shapes (images/flow-piece-NN.svg, pieces.js). A
  // piece's shape is found by trying 8 × 8 points spread over its box: which of them are inside it. The
  // shape whose points match best (and which is as wide for its height) is the one. Shapes that look the
  // same (two files of one shape) count as one kind.
  const SAMPLES = 8;
  function pointsInside(path) {
    const box = path.getBBox(), point = path.ownerSVGElement.createSVGPoint();
    let inside = "";
    for (let j = 0; j < SAMPLES; j++) for (let i = 0; i < SAMPLES; i++) {
      point.x = box.x + (i + 0.5) / SAMPLES * box.width;
      point.y = box.y + (j + 0.5) / SAMPLES * box.height;
      inside += path.isPointInFill(point) ? "1" : "0";
    }
    return { inside, ratio: box.width / box.height };
  }
  let shapeList = null;
  function shapes() {   // (each shape's points, worked out once)
    if (shapeList) return shapeList;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;overflow:hidden";
    document.body.appendChild(svg);
    shapeList = Object.keys(PIECE_SHAPES).map((file) => {
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", PIECE_SHAPES[file].outlines.join(" "));
      svg.appendChild(path);
      return { number: file.match(/(\d+)\.svg$/)[1], ...pointsInside(path) };
    });
    svg.remove();
    return shapeList;
  }
  const differ = (a, b) => [...a.inside].reduce((n, c, k) => n + (c !== b.inside[k] ? 1 : 0), 0);
  const sameSide = (a, b) => Math.abs(Math.log(a.ratio / b.ratio)) < 0.25;
  function shapeNumberOf(path) {
    const own = pointsInside(path);
    let best = null, fewest = Infinity;
    shapes().forEach((shape) => {
      if (!sameSide(own, shape)) return;
      const n = differ(own, shape);
      if (n < fewest) { fewest = n; best = shape.number; }
    });
    return best;
  }
  const kinds = {};
  function shapeKind(number) {   // (the first shape that looks just like it)
    if (!number) return null;
    if (!(number in kinds)) {
      const list = shapes(), me = list.find((shape) => shape.number === number);
      const twin = me && list.find((shape) => sameSide(me, shape) && differ(me, shape) <= 1);
      kinds[number] = twin ? twin.number : number;
    }
    return kinds[number];
  }
  // (each title is read once and kept; all of them are read as soon as the gallery is ready, so a tap on a
  // picture answers at once, also on a slow connection. The pieces' outlines come from pieces.js.)
  const titles = {};
  function readTitle(href) {   // the project's title (the same file the project page draws it from)
    if (!titles[href]) titles[href] = fetch(TITLE_FILES[href]).then((r) => r.text())
      .then((text) => new Function(text + "\nreturn { pieces: TITLE_PIECES, scale: TITLE_SCALE };")());
    return titles[href];
  }
  const readAllTitles = () => Object.keys(TITLE_FILES).forEach((href) => readTitle(href).catch(() => { delete titles[href]; }));
  (window.requestIdleCallback || ((todo) => setTimeout(todo, 1200)))(readAllTitles);

  async function goToProject(entry) {
    leaving = true;
    home.classList.add("is-leaving");
    const href = entry.pr.href;
    if (window.pageChange && window.pageChange.prefetch) window.pageChange.prefetch(href);   // (it opens at once after)
    let title;
    try { title = await readTitle(href); } catch (e) { location.href = href; return; }
    // First the letters spread a little, like the big version when the mouse is on a picture (the pictures
    // stay, and no piece touches them); then the pieces go straight on into the title, while the pictures
    // slide out to their sides (their numbers and names go away) with the pieces that are not needed
    const SPREAD_TIME = 450;      // ms (the big version's spread takes 450)
    const OUT_AT = SPREAD_TIME;   // when the pictures leave
    const BUILD_AT = SPREAD_TIME; // when the pieces set off into the title
    // (where the pictures are: the spread keeps clear of them; it may touch their numbers and names)
    const keepClear = pictures.map((ph) => ph.item.getBoundingClientRect());
    pictures.forEach((ph, k) => {
      setTimeout(() => ph.texts.forEach((t) => t.clear()), OUT_AT);
      // Each picture leaves through the side of the screen it is nearest to NOW: scrolling turns the grid, so
      // a picture can stand in another column than the one it started in (leaving by its first place's side
      // left some of them standing on the screen while the title was built).
      const now = keepClear[k];
      const shift = getComputedStyle(ph.item).translate;   // (where it is at this moment, even in mid-slide)
      const [gx, gy] = shift && shift !== "none" ? shift.split(" ").map(parseFloat).concat(0) : [0, 0];
      const W = window.innerWidth;
      const out = now.left + now.width / 2 < W / 2 ? -(now.right + 40 * p) : W - now.left + 40 * p;
      ph.item.animate([{ translate: `${gx}px ${gy}px` }, { translate: `${gx + out}px ${gy}px` }],
        { duration: SLIDE, delay: OUT_AT, easing: EASE, fill: "both" });
    });

    // Where each title piece goes on the screen: exactly where the project page draws it (the same
    // function places it there, mobile.js: on whole pixels, the same size and place), so when the page
    // opens the title is simply there and nothing moves or changes.
    const W = window.innerWidth, H = window.innerHeight;
    const targets = window.phoneTitle(title.pieces, title.scale, ...window.phoneScreen()).boxes;

    // the pieces on the screen now, and the nearest one for each place in the title
    const sources = [];
    letters.forEach((l) => {
      const mine = l.pieces.map((piece) => {
        const r = shapeIn(piece).getBoundingClientRect();
        return { piece, scale: l.scale, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, used: false };
      });
      // (the middle of its letter: the pieces spread away from it)
      const mx = mine.reduce((sum, src) => sum + src.x, 0) / (mine.length || 1);
      const my = mine.reduce((sum, src) => sum + src.y, 0) / (mine.length || 1);
      mine.forEach((src) => { src.mid = [mx, my]; sources.push(src); });
    });
    planSpread();
    // Each place in the title is taken by a piece of the very same shape (the home letters and the titles are
    // made of the same shapes), so it keeps its shape the whole way and fits its place exactly. The pairs are
    // made nearest first (the shortest ways first, so the pieces' ways cross as little as they can); a place
    // that no piece on the screen has the shape for gets one from outside the screen.
    sources.forEach((src) => { src.shape = shapeKind(shapeNumberOf(shapeIn(src.piece))); });
    const pairs = [];
    targets.forEach((t, i) => {
      const kind = shapeKind(title.pieces[i][0]), tx = t.x + t.w / 2, ty = t.y + t.h / 2;
      sources.forEach((src) => { if (src.shape === kind) pairs.push([Math.hypot(src.x - tx, src.y - ty), i, src]); });
    });
    pairs.sort((a, b) => a[0] - b[0]);
    const from = [], fromScale = [];
    pairs.forEach(([, i, src]) => {
      if (fromScale[i] || src.used) return;
      src.used = true;
      from[i] = [src.x, src.y];
      fromScale[i] = src;
    });
    targets.forEach((t, i) => {
      if (fromScale[i]) return;
      const tx = t.x + t.w / 2, ty = t.y + t.h / 2;
      from[i] = [tx < W / 2 ? -60 : W + 60, ty];   // (no piece of its shape on the screen: from the side)
    });

    // The spread is like the big version when the mouse is on a picture: every piece of the letters on the
    // screen makes one short straight slide (one or two pieces' width, across or up or down), all at once.
    // Then, after a moment, the pieces that are not needed leave through the nearest side (with the
    // pictures), and once they are out the title's pieces go on into the title in two more slides (across,
    // then up or down), setting off on a few beats (pieces waiting outside the screen come straight in).
    const BEAT = 110, BEATS = 4;
    // The spread, like the big version when the mouse is on a picture: in each letter one or two pieces
    // slide one or two pieces' width (straight across, or up or down) into an empty spot next to the letter,
    // so the letter turns into a new shape on the same grid; each piece that moved still touches another
    // piece of its letter (at a side or a corner), none lies on a picture or on another piece, and all of
    // them stay on the screen. (Worked out once for all the pieces, before anything moves.)
    function planSpread() {
      const box = (src, [nx, ny]) => [nx - src.w / 2, ny - src.h / 2, nx + src.w / 2, ny + src.h / 2];
      const apart = (a, b, gap) => a[2] <= b[0] - gap || a[0] >= b[2] + gap || a[3] <= b[1] - gap || a[1] >= b[3] + gap;
      const touch = (a, b) => !apart(a, b, 0.5);   // (side by side, or corner to corner)
      sources.forEach((src) => { src.spread = [src.x, src.y]; });
      const spotOf = (o) => box(o, o.spread);
      const free = (b, self) => b[0] >= 0 && b[1] >= 0 && b[2] <= W && b[3] <= H
        && keepClear.every((k) => apart(b, [k.left, k.top, k.right, k.bottom], 4))
        && sources.every((o) => o === self || (apart(b, box(o, [o.x, o.y]), -0.5) && apart(b, spotOf(o), -0.5)));
      const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]);
      // the letters' pieces, letter by letter (the pieces of one letter share its middle)
      const byLetter = new Map();
      sources.forEach((src) => {
        const key = src.mid.join();
        if (!byLetter.has(key)) byLetter.set(key, []);
        byLetter.get(key).push(src);
      });
      shuffle([...byLetter.values()]).forEach((mine) => {
        const onScreen = mine.filter((src) => src.x >= 0 && src.x <= W && src.y >= 0 && src.y <= H);
        if (onScreen.length < 2) return;
        const moving = shuffle(onScreen).slice(0, Math.random() < 0.5 ? 1 : 2);
        moving.forEach((src) => {
          const cell = LETTER * p * (src.scale || 1) / 2;   // one piece's width
          const ways = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]).flatMap(([dx, dy]) =>
            shuffle([1, 2]).map((n) => [src.x + dx * n * cell, src.y + dy * n * cell]));
          const ok = ways.find((at) => {
            const b = box(src, at);
            return free(b, src) && mine.some((o) => o !== src && touch(b, spotOf(o)));
          });
          if (ok) src.spread = ok;
        });
      });
    }
    const spreadFrom = (at, src) => (src && src.spread ? src.spread : at);

    // the title's pieces, in a layer over the screen, each starting where its piece was
    const layer = document.createElement("div");
    layer.className = "phone-title-build";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    let end = 0;
    targets.forEach((t, i) => {
      // (the title's own piece, drawn exactly as the project page draws it)
      const svg = window.titlePiece(title.pieces[i][0], t, "phone-title-piece");
      layer.appendChild(svg);
      const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
      const [sx, sy] = spreadFrom(from[i], fromScale[i]);
      const delay = Math.floor(Math.random() * BEATS) * BEAT;
      const total = BUILD_AT + delay + 2 * SLIDE;
      const at = (ms) => ms / total;
      const src = fromScale[i];
      if (!src) {
        // (a piece from outside the screen: the title's own piece comes straight in, as big as the home
        // page's letters' pieces at first, and slowly shrinking to the title's size, like the others)
        const homeScale = sources.length ? sources.map((o) => o.scale).sort((a, b) => a - b)[sources.length >> 1] : 1;
        const big = LETTER * homeScale / 52.513;   // (a home page letter's piece / a title letter's piece)
        const move = ([x, y], offset, k = 1) => ({ transform: `translate(${x - cx}px, ${y - cy}px) scale(${k})`, offset, easing: EASE });
        svg.animate([
          move(from[i], 0, big),
          move(from[i], at(BUILD_AT + delay), big),
          move([cx, from[i][1]], at(BUILD_AT + delay + SLIDE), (1 + big) / 2),   // across (half way to its size)
          move([cx, cy], 1),                                               // up or down, into the title
        ], { duration: total, fill: "backwards" });
        end = Math.max(end, total);
        return;
      }
      // A letter's piece is the title's piece itself (the same shape): it starts exactly over the letter's
      // piece (as big as it, in the letters' black), then the spread, then across, then up or down into its
      // place, slowly taking the title's size and colour the whole way (nothing changes when it arrives)
      src.piece.style.visibility = "hidden";
      svg.classList.add("is-from-home");   // (black at first, the title's colour on the way: styles.css)
      const big = (src.w / t.w + src.h / t.h) / 2;   // (its size on the home page, in the title's size)
      const step = ([x, y], offset, k = 1) => ({ transform: `translate(${x - cx}px, ${y - cy}px) scale(${k})`, offset, easing: EASE });
      svg.animate([
        step([src.x, src.y], 0, big),
        step([sx, sy], at(SPREAD_TIME), big),                              // the spread
        step([sx, sy], at(BUILD_AT + delay), big),                         // (it sets off on its beat)
        step([cx, sy], at(BUILD_AT + delay + SLIDE), (1 + big) / 2),       // across (half way to its size)
        step([cx, cy], 1),                                                 // up or down, into the title
      ], { duration: total, fill: "backwards" });
      end = Math.max(end, total);
    });

    // The project page's arrows and its numbers ("1  /" and "/  08") slide in from the sides while the title
    // is built, and land with it, exactly where the project page has them (styles.css: .phone-arrows-preview)
    const extras = document.createElement("div");
    extras.className = "phone-arrows-preview";
    extras.setAttribute("aria-hidden", "true");
    extras.innerHTML = `
      <span class="preview-arrow preview-arrow-prev"><img src="images/project-arrow.svg?v=2" alt=""></span>
      <span class="preview-arrow preview-arrow-next"><img src="images/project-arrow.svg?v=2" alt=""></span>
      <p class="preview-count preview-count-now">${entry.pr.number}  /</p>
      <p class="preview-count preview-count-total">/  ${String(PROJECT_COUNT).padStart(2, "0")}</p>`;
    document.body.appendChild(extras);
    [...extras.children].forEach((el) => {
      const box = el.getBoundingClientRect();
      const out = box.left + box.width / 2 < W / 2 ? -(box.right + 20) : W - box.left + 20;
      el.animate([{ translate: `${out}px 0` }, { translate: "0 0" }],
        { duration: SLIDE, delay: Math.max(0, end - SLIDE), easing: EASE, fill: "backwards" });
    });

    // the pieces that are not needed spread too, then leave through the nearest side
    sources.filter((src) => !src.used).forEach((src) => {
      const [sx, sy] = spreadFrom([src.x, src.y], src);
      const out = sx < W / 2 ? -(sx + 80) : (W - sx + 80);
      const total = OUT_AT + SLIDE;
      const local = (dx, dy, ms) => ({ translate: `${dx / src.scale}px ${dy / src.scale}px`, offset: ms / total, easing: EASE });
      src.piece.animate([
        local(0, 0, 0),
        local(sx - src.x, sy - src.y, SPREAD_TIME),
        local(sx - src.x, sy - src.y, OUT_AT),                             // (with the pictures)
        local(sx - src.x + out, sy - src.y, total),
      ], { duration: total, fill: "forwards" });
    });
    // the finished title stays a moment, then the project page opens (with the title in the same place)
    await wait(end + 250);
    location.href = href;
  }

  // ----- The opening -----
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  ready.then(async () => {
    if (reduced) {   // (less motion asked for: straight to the pictures)
      letters.forEach((l) => put(l, g(l.at), l.scale));
      pictures.forEach((ph) => ph.texts.forEach((t) => t.show()));
      if (nameText) nameText.show();
      home.classList.add("is-done");
      return;
    }
    if (skip) {
      // Coming back through "Home" (index.html?gallery): no puzzle; like the big version, every piece of
      // the letters on the screen and every picture slides in from the nearest edge of the screen
      // (the things on the left first), then the numbers and names type themselves out
      home.classList.add("is-opening", "is-ready");   // (is-ready: the letters show)
      letters.forEach((l) => put(l, g(l.at), l.scale));
      // (like page-change.js, but each piece is measured by its own shape: a piece is drawn in a box as
      // big as its letter, and the letter is scaled, so its slide is in the letter's own pixels)
      const IN_TIME = 650, IN_SPREAD = 300, GAP = 20;   // (page-change.js: SLIDE, SPREAD, GAP)
      const W = window.innerWidth, H = window.innerHeight;
      const things = letters.flatMap((l) => l.pieces.map((piece) => ({ el: piece, box: shapeIn(piece), scale: l.scale })))
        .concat(pictures.map((ph) => ({ el: ph.item, box: ph.item, scale: 1 })));
      things.forEach(({ el, box, scale }) => {
        const r = box.getBoundingClientRect();
        if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) return;   // (only what is on the screen)
        const ways = [
          { move: [-(r.right + GAP), 0], room: r.left }, { move: [W - r.left + GAP, 0], room: W - r.right },
          { move: [0, -(r.bottom + GAP)], room: r.top }, { move: [0, H - r.top + GAP], room: H - r.bottom },
        ];
        const [dx, dy] = ways.sort((a, b) => a.room - b.room)[0].move;
        const delay = IN_SPREAD * Math.min(1, Math.max(0, (r.left + r.width / 2) / W));
        el.animate([{ translate: `${dx / scale}px ${dy / scale}px` }, { translate: "0 0" }],
          { duration: IN_TIME, delay, easing: EASE, fill: "backwards" });
      });
      await wait(IN_TIME + IN_SPREAD + 50);
      pictures.forEach((ph) => ph.texts.forEach((t) => t.type(30, 0)));
      if (nameText) nameText.type(80, 0);   // (the name at the top left, like the bar on the big version)
      home.classList.remove("is-opening");
      home.classList.add("is-done");
      return;
    }
    const named = letters.filter((l) => !l.extra);   // the letters of the name (the extras just wait outside)
    letters.forEach((l) => l.extra ? put(l, g(l.at), l.scale) : put(l, namePlace(l), 1));
    pictures.forEach((ph) => { ph.item.style.translate = ph.outside + "px 0"; });
    home.classList.add("is-opening");

    // Like the big version, everything moves in straight slides of SLIDE ms, one right after the other,
    // on a beat (every 110 ms); a shape turns only between slides. `slides` turns a path (a list of
    // places) into such a movement: each part is one slide, slow at the start and soft at the end.
    const BEAT = 110;
    const slides = (path) => path.map((place, k) => ({
      transform: place, offset: k / (path.length - 1), easing: EASE,
    }));
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const away = () => (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 110);   // a sideways step

    // 1. The puzzle (like the big version): every piece waits outside the screen, on the line of its
    //    first slide, and comes in with 2 to 4 straight slides (across, up or down, turning between
    //    them) into its place in the name. Most set off together, the others a few beats later.
    const all = [];
    named.forEach((l) => {
      const [lx, ly] = namePlace(l);
      l.pieces.forEach((piece) => all.push({ piece, lx, ly }));
    });
    const START_PAUSE = 300;
    const screenFigmaH = screenH / p;
    const px_ = ([x, y]) => `translate(${x * p}px, ${y * p}px)`;   // (Figma phone px → screen px)
    let puzzleEnd = 0;
    all.forEach(({ piece, lx, ly }) => {
      // the path, from the end back to the start: [0, 0] is its place in the name
      const count = pick([2, 2, 3, 3, 3, 4]);
      let axis = Math.random() < 0.5 ? 0 : 1;   // the last slide: 0 across, 1 up or down
      const path = [[0, 0]];
      for (let k = 1; k < count; k++) {
        const [x, y] = path[0];
        path.unshift(axis === 0 ? [x + away(), y] : [x, y + away()]);
        axis = 1 - axis;
      }
      // the first slide comes straight in from beyond the nearest edge on its line
      const [x, y] = path[0], beyond = 40 + Math.random() * 60;
      if (axis === 0) path.unshift([lx + x < 393 / 2 ? -(lx + LETTER + beyond) : 393 - lx + beyond, y]);
      else path.unshift([x, ly + y < screenFigmaH / 2 ? -(ly + LETTER + beyond) : screenFigmaH - ly + beyond]);
      const delay = Math.random() < 0.6 ? 0 : (1 + Math.floor(Math.random() * 9)) * BEAT;
      const duration = (path.length - 1) * SLIDE;
      piece.animate(slides(path.map(px_)), { duration, delay: START_PAUSE + delay, fill: "backwards" });
      puzzleEnd = Math.max(puzzleEnd, START_PAUSE + delay + duration);
    });
    home.classList.add("is-ready");   // (the pieces are placed: show them)
    await wait(puzzleEnd + 400);      // (a short moment with the whole name)

    // 2. It breaks apart, like the big version: three movements, one right after the other (each one
    //    slide long), and each movement moves some letters and some pictures.
    //    - The letters move as blocks, in two slides each (across, then up or down) to their places:
    //      the top row (E L A N A) in movements 1 and 2, the bottom row (G E R T E L) in 2 and 3.
    //      They grow (or shrink) to their size gradually along both slides (drawn as many small steps,
    //      so the size changes smoothly).
    //    - The pictures slide in from the nearest side, in one slide each, in the movement given in
    //      BEATS (picture number: 0 = first movement).
    const BEATS = { 1: 0, 2: 1, 3: 2, 4: 2, 5: 0, 6: 1 };
    const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);   // slow start, soft stop
    const STEPS = 30;
    named.forEach((l) => {
      const from = namePlace(l), to = g(l.at), mid = [to[0], from[1]];
      const frames = [];
      for (let k = 0; k <= STEPS; k++) {
        const t = k / STEPS;
        const [a, b, part] = t < 0.5 ? [from, mid, ease(t * 2)] : [mid, to, ease(t * 2 - 1)];
        const place = [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
        frames.push({ transform: at(place, 1 + (l.scale - 1) * ease(t)) });
      }
      const delay = l.row === 0 ? 0 : SLIDE;
      l.el.animate(frames, { duration: 2 * SLIDE, delay, easing: "linear", fill: "backwards" });
      put(l, to, l.scale);
    });
    const slideIn = (el, out, beat) => {
      el.animate([{ translate: out + "px 0" }, { translate: "0 0" }],
        { duration: SLIDE, delay: beat * SLIDE, easing: EASE, fill: "backwards" });
      el.style.translate = "";
    };
    pictures.forEach((ph) => {
      slideIn(ph.item, ph.outside, BEATS[ph.pr.number]);
    });
    await wait(3 * SLIDE);
    // 3. Once everything is in place, the numbers and names type themselves out
    pictures.forEach((ph) => ph.texts.forEach((t) => t.type(30, 0)));
    if (nameText) nameText.type(80, 0);   // (the name at the top left, like the bar on the big version)
    home.classList.remove("is-opening");
    home.classList.add("is-done");
  });
  }
})();
