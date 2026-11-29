// The project pages' short texts type themselves out (once; they are never erased):
// - the four on the first screen (.lab-intro) a moment after the page opens; they then scroll up and out
//   with the page,
// - the four on the black end (.lab-info) right away, as soon as they start coming onto the screen.
// - every story paragraph (each one scrolls in, sticks at the bottom and builds up with the others): once it
//   has come fully onto the screen; while it comes up only its bar shows, blinking. It types very fast (with a tiny stop
//   after each sentence) and then scrolls up and out with the page as before.
// All the texts of a group type at the same time, each with its own bar; the bar stands still while it
// types and goes away once its text is typed.
// An invisible copy of each text keeps it at its full size, and the line breaks are measured on it first,
// so a word that goes on the next row is typed there from its first letter (it never jumps down).
(function () {
  const PER_LETTER = 30;     // ms between two steps of typing
  const GROUP_TIME = 1000;   // ms for each short text to type out: all of them, long or short, take the same moment
  const FIRST_WAIT = 600;    // ms before the first letter (nothing shows meanwhile)

  // A text's letters and how each one looks: bold (<strong>), oblique (<em>) or plain, and line breaks
  // (<br>) as "\n". The typing keeps these looks, letter by letter.
  function readStyled(el) {
    const parts = [];   // [letters, "b" | "i" | "bi" | ""]
    (function walk(node, look) {
      node.childNodes.forEach((child) => {
        // (line breaks typed in the HTML stay line breaks, like the texts under the title; other spaces are one space)
        if (child.nodeType === 3) parts.push([child.textContent.replace(/[ \t]*\n[ \t]*/g, "\n").replace(/[ \t]+/g, " "), look]);
        else if (child.nodeName === "BR") parts.push(["\n", look]);
        else if (child.nodeName === "STRONG" || child.nodeName === "B") walk(child, look.includes("b") ? look : look + "b");
        else if (child.nodeName === "EM" || child.nodeName === "I") walk(child, look.includes("i") ? look : look + "i");
        else walk(child, look);
      });
    })(el, "");
    let full = parts.map((p) => p[0]).join("");
    const lead = full.length - full.replace(/^\s+/, "").length;
    full = full.trim();
    const looks = [];   // the look of each letter
    parts.forEach(([text, look]) => { for (let i = 0; i < text.length; i++) looks.push(look); });
    return { full, looks: looks.slice(lead, lead + full.length) };
  }
  // the first n letters of a text (with its line breaks), in their looks, as HTML
  const esc = (c) => (c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === "&" ? "&amp;" : c);
  function styledHTML(text, looks, n) {
    let html = "", open = "";
    for (let i = 0; i < n && i < text.length; i++) {
      const look = looks[i] || "";
      if (look !== open) {
        if (open) html += (open.includes("i") ? "</em>" : "") + (open.includes("b") ? "</strong>" : "");
        if (look) html += (look.includes("b") ? "<strong>" : "") + (look.includes("i") ? "<em>" : "");
        open = look;
      }
      html += text[i] === "\n" ? "<br>" : esc(text[i]);
    }
    if (open) html += (open.includes("i") ? "</em>" : "") + (open.includes("b") ? "</strong>" : "");
    return html;
  }
  // shows the first t.shown letters (plain texts as text, styled ones with their looks)
  function show(t) {
    if (t.styled) t.typed.innerHTML = styledHTML(t.withBreaks, t.looks, t.shown);
    else t.typed.textContent = t.withBreaks.slice(0, t.shown);
  }

  function prepare(el) {
    const { full, looks } = readStyled(el);
    const styled = looks.some((look) => look) || full.includes("\n");
    el.setAttribute("aria-label", full.replace(/\n/g, " "));
    el.textContent = "";
    const ghost = document.createElement("span");
    ghost.className = "type-ghost";
    ghost.setAttribute("aria-hidden", "true");
    if (styled) ghost.innerHTML = styledHTML(full, looks, full.length);
    else ghost.textContent = full;
    const live = document.createElement("span");
    live.className = "type-live";
    live.setAttribute("aria-hidden", "true");
    const typed = document.createElement("span");
    const bar = document.createElement("span");
    bar.className = "type-bar flow-edge-cursor";
    bar.textContent = "|";
    live.append(typed, bar);
    el.append(ghost, live);
    el.classList.add("is-waiting");   // nothing shows until it starts
    el.classList.add("is-prepared");  // (until now it was hidden, see "will-type" in styles.css)
    return { el, full, ghost, typed, shown: 0, withBreaks: full, looks, styled };
  }

  // Where the rows break (the space before a word that starts a new row becomes a line break)
  function measure(t) {
    const range = document.createRange();
    // each letter's place in the ghost's text pieces (a styled text has several; its <br>s have none)
    const spots = [];
    (function walk(node) {
      node.childNodes.forEach((child) => {
        if (child.nodeType === 3) for (let k = 0; k < child.textContent.length; k++) spots.push([child, k]);
        else if (child.nodeName === "BR") spots.push(null);
        else walk(child);
      });
    })(t.ghost);
    let out = "", lastTop = null;
    for (let i = 0; i < t.full.length; i++) {
      const ch = t.full[i];
      if (ch === "\n") { out += ch; lastTop = null; continue; }
      if (ch !== " " && spots[i]) {
        range.setStart(spots[i][0], spots[i][1]); range.setEnd(spots[i][0], spots[i][1] + 1);
        const top = range.getBoundingClientRect().top;
        if (lastTop !== null && top > lastTop + 2 && out.endsWith(" ")) out = out.slice(0, -1) + "\n";
        lastTop = top;
      }
      out += ch;
    }
    t.withBreaks = out;
    show(t);
  }

  // Types a group of texts together: each one takes the same moment (GROUP_TIME), however long it is
  // (a long text types more letters at each step).
  // wait: ms before the first letter (the bars stay hidden meanwhile); already: how much is typed right away,
  // from 0 to 1 (the first screen's texts started typing on the home page, while the title was being built)
  function typeGroup(group, wait = FIRST_WAIT, already = 0, onStart) {
    const lettersAt = (t, part) => Math.min(t.full.length, Math.ceil(t.full.length * part));
    group.forEach((t) => {
      t.shown = lettersAt(t, already);
      show(t);
    });
    let begin = null;
    // (no blinking bars while they wait: the bars only show once the letters start coming)
    setTimeout(() => {
      if (onStart) onStart();
      group.forEach((t) => {
        t.el.classList.remove("is-waiting");
        t.el.classList.add(t.shown < t.full.length ? "is-typing" : "is-done");
      });
      begin = Date.now() - already * GROUP_TIME;
      const timer = setInterval(() => {
        let busy = false;
        const part = (Date.now() - begin) / GROUP_TIME;
        group.forEach((t) => {
          if (t.shown < t.full.length) {
            t.shown = Math.max(t.shown, lettersAt(t, part));
            show(t);
            if (t.shown === t.full.length) { t.el.classList.remove("is-typing"); t.el.classList.add("is-done"); }
            else busy = true;
          }
        });
        if (!busy) clearInterval(timer);
      }, PER_LETTER);
    }, wait);
  }

  // ----- Home page: the first screen's texts start typing while the project's title is being built -----
  // home.js calls this with the project page's texts (and where they stand); they are drawn in the same
  // place as on the project page. save() is called just before the project page opens: it remembers how
  // many letters are typed by then, so the project page goes on typing from exactly that letter (the
  // moment the new page takes to open does not make letters jump in).
  const STARTED_KEY = "introTypingStarted";
  window.typeIntroPreview = function (texts, page, project = "") {
    const box = document.createElement("div");
    box.className = "lab-intro-preview " + project;   // the project's class: its title's size (styles.css)
    box.setAttribute("aria-hidden", "true");
    texts.forEach(({ className, style, text }) => {
      const p = document.createElement("p");
      p.className = className;
      p.setAttribute("style", style);   // where it stands: --x, --y and its width --w
      p.textContent = text;
      box.appendChild(p);
    });
    document.body.appendChild(box);
    const group = [...box.children].map(prepare);
    let started = null;
    document.fonts.ready.then(() => {
      group.forEach(measure);
      typeGroup(group, FIRST_WAIT, 0, () => { started = Date.now(); });
    });
    return {
      save() {
        if (started === null) return;
        // how much is typed so far, from 0 to 1 (all of them type together, in the same time)
        const typed = Math.min(1, Math.max(...group.map((t) => t.shown / Math.max(1, t.full.length))));
        try { sessionStorage.setItem(STARTED_KEY, JSON.stringify({ page, typed, at: Date.now() })); } catch (e) {}
      },
    };
  };
  // On the project page: how much of its first-screen texts was already typed on the home page (0 to 1)
  // (null if they did not start there)
  function typedOnHome() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STARTED_KEY) || "null");
      sessionStorage.removeItem(STARTED_KEY);
      if (!saved || saved.page !== location.pathname || Date.now() - saved.at > 15000) return null;
      return saved.typed;
    } catch (e) { return null; }
  }
  const homeTyped = typedOnHome();

  // A story paragraph types on its own, quickly, with a tiny stop after each sentence
  const STORY_STEP = 18;       // ms between two steps (a bit slower, so it can be read as it types)
  const STORY_LETTERS = 2;     // letters typed in each step (6 while it catches up)
  const STORY_SENTENCE = 180;  // ms more after a full stop, a question mark or an exclamation mark
  function typeStory(t) {
    t.started = true;
    t.el.classList.add("is-typing");
    (function next() {
      // once it starts sliding up and out, it catches up (3 times as fast), so it is typed before it leaves
      const leaving = t.el.getBoundingClientRect().bottom < storyPlace() - 20;
      const before = t.shown;
      t.shown = Math.min(t.full.length, t.shown + STORY_LETTERS * (leaving ? 3 : 1));
      show(t);
      if (t.shown >= t.full.length) { t.el.classList.remove("is-typing"); t.el.classList.add("is-done"); return; }
      // a tiny stop if a sentence ended in this step
      const ended = /[.?!] /.test(t.full.slice(before, t.shown + 1));
      setTimeout(next, STORY_STEP + (ended && !leaving ? STORY_SENTENCE : 0));
    })();
  }

  const intro = [...document.querySelectorAll(".lab-intro")].map(prepare);
  // coming from the home page, where these texts had already started typing: they show the letters typed
  // there right away (not only once the fonts are ready), so they never disappear for a moment on the way
  if (homeTyped !== null) intro.forEach((t) => {
    t.shown = Math.min(t.full.length, Math.ceil(t.full.length * homeTyped));
    show(t);
    t.el.classList.remove("is-waiting");
    t.el.classList.add(t.shown < t.full.length ? "is-typing" : "is-done");
  });
  const info = [...document.querySelectorAll(".lab-info")].map(prepare);
  const story = [...document.querySelectorAll(".lab-text-track .lab-text")].map(prepare);   // every story paragraph
  story.forEach((t) => t.el.classList.replace("is-waiting", "is-coming"));   // its bar shows while it comes up
  const all = intro.concat(info, story);
  if (!all.length) return;

  document.fonts.ready.then(() => {
    all.forEach(measure);
    // the first screen: right away, or going on from where it got to on the home page
    if (intro.length && homeTyped !== null) typeGroup(intro, 0, homeTyped);
    // (coming from the black end of the project before: they wait until the black has slid away, page-change.js)
    else if (intro.length) typeGroup(intro, window.introTypingWait || FIRST_WAIT);
    // the black end (the last fold): as soon as its texts start coming onto the screen, with no pause
    if (info.length) {
      const watch = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { watch.disconnect(); typeGroup(info, 0); }
      }, { threshold: 0 });
      info.forEach((t) => watch.observe(t.el));
    }
  });
  window.addEventListener("resize", () => all.forEach(measure));

  // A story paragraph is in its place once its bottom has come up to where it sticks
  // (19.91 Figma pixels above the bottom of the screen, see .lab-text in styles.css)
  function storyPlace() { return window.innerHeight - 19.91 * (document.documentElement.clientWidth / 1440) + 2; }
  function checkStory() {
    story.forEach((t) => {
      if (!t.started && t.el.getBoundingClientRect().bottom <= storyPlace()) typeStory(t);
    });
  }
  if (story.length) {
    document.fonts.ready.then(() => {
      checkStory();
      window.addEventListener("scroll", checkStory, { passive: true });
    });
  }
})();
