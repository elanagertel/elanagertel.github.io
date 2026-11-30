// ===== The project videos (YouTube) =====
// The links are kept in projects.json (not in the page): each project lists its videos, in order.
// A page marks where each video goes with <div class="lab-youtube" data-video="1"> (1 = the project's first
// video, 2 = the second…); this file puts the YouTube player there.
// - It is as wide as the content column (the place's own width) and as tall as the video's proportion
//   ("ratio" in projects.json, like "16:9").
// - It just plays, like a moving picture: by itself, silent and on a loop, with no YouTube controls, title
//   or play button on it (the mouse does not reach it). Until YouTube really plays it, a still of the video
//   lies over the player, so YouTube's paused or loading screen is never seen (the player itself stays
//   visible under it: browsers do not start a video that cannot be seen). Because it loops, it never ends,
//   so YouTube never shows other suggested videos after it.
// - "zoom" in projects.json: a little bigger than its box, so a thin black edge in the video itself is cut off.
// - youtube-nocookie.com: YouTube's privacy-friendly address (no tracking cookies until it is played).
//
// HOW SHARP IT IS. YouTube decides by itself how sharp a video it sends, and nothing in the link can ask for
// more (the old "vq=hd1080" does nothing any more). It goes by two things: how big the player is, and how
// fast the connection is. So this file does four things:
// 1. The player is made bigger than its place and drawn smaller (it looks the same, but YouTube sends a
//    sharper video).
// 2. It listens to what the player says it is playing ("hd1080", "large"…). If that is less than the pixels
//    of this screen need, although YouTube has a sharper one, the player is made bigger still. (If it is far
//    sharper than the screen can show, it is made a little smaller: lighter for a phone.)
// 3. A video only loads when you scroll near it, and only plays while it is near the screen: so the one you
//    are looking at gets the connection, instead of sharing it with others further down the page.
// 4. YouTube sends the first seconds of a video soft and then sharpens. The still covers that the first
//    time; but going round again, those soft first seconds would play again. So if a video began soft, its
//    second round is loaded afresh (the connection's speed is known by then, so it begins sharp), and from
//    then on every round is sharp from its first frame.
(function () {
  // ----- The site's own video files (not YouTube): they play only while they are on the screen -----
  // (a phone does this by itself; a computer goes on playing a video nobody sees. The cut-out videos are
  // looked after by keyed-video.js.)
  const own = [...document.querySelectorAll(".lab-video-box:not([data-cut-out]) video")];
  if (own.length && "IntersectionObserver" in window) {
    const watch = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { const start = entry.target.play(); if (start) start.catch(() => {}); }
      else entry.target.pause();
    }));
    own.forEach((video) => watch.observe(video));
  }

  const places = [...document.querySelectorAll(".lab-youtube")];
  if (!places.length) return;
  const project = location.pathname.split("/").pop().replace(/\.html$/, "");
  // the video's id from a YouTube link
  // (youtu.be/ID, youtube.com/watch?v=ID, youtube.com/shorts/ID or an embed link)
  const idOf = (url) => (url.match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([\w-]{11})/) || [])[1];

  // YouTube tells the page what its player is doing (messages from the player, with enablejsapi=1): the
  // player only shows once it is really playing; if it ever stops (the end of a round), it starts again
  // (test mode: the page's address ends with ?debug: no still over the videos, and a label on each one
  // saying what YouTube's player reports, to see why a video does not play or how sharp it is)
  const DEBUG = /[?&]debug\b/.test(location.search);
  const frames = [];
  window.youtubeFrames = frames;   // (the sound, at the end of this file, turns their sound on and off)
  const SHOW_AFTER = 3500;   // ms after it starts playing (YouTube's buttons are gone by then)
  const SHARP_WAIT = 8000;   // ms: the longest the still waits for the video to get sharp before it shows anyway
  const FALLBACK = 9000;     // ms: if the player never answers, it shows anyway
  const JUDGE_AFTER = 5000;  // ms of playing before the page decides whether it is sharp enough

  // ----- How sharp -----
  // YouTube's names for how sharp a video is, and what they mean: the length of the picture's shorter side
  // in pixels ("hd1080": 1920 × 1080)
  const SHARP = { tiny: 144, small: 240, medium: 360, large: 480, hd720: 720, hd1080: 1080, hd1440: 1440, hd2160: 2160, highres: 4320 };
  const STEPS = [144, 240, 360, 480, 720, 1080, 1440, 2160];
  const DPR = window.devicePixelRatio || 1;
  const PHONE = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  const MOST = PHONE ? 1080 : 1440;        // never ask for more than this (a phone's screen shows no more)
  const BIGGEST = PHONE ? 1920 : 2560;     // the biggest a player is ever made (its longer side, px)
  // how sharp this place needs its video: its shorter side in the screen's real pixels, on YouTube's ladder
  function wanted(frame) {
    const need = Math.min(frame.shown[0], frame.shown[1]) * DPR;
    return Math.min(MOST, STEPS.find((step) => step >= need * 0.9) || MOST);
  }
  const sharpNow = (frame) => SHARP[frame.quality] || 0;
  // the sharpest this video has at all (YouTube tells), never more than what is wanted
  const best = (frame) => {
    const has = (frame.levels || []).map((name) => SHARP[name] || 0);
    return has.length ? Math.min(wanted(frame), Math.max(...has)) : wanted(frame);
  };

  // ----- The player's size and place -----
  // The video in its place: as wide as the place, in its own proportion ("cover": as big as needed to fill the
  // whole box, centred: the edges are cut off), --zoom times bigger. And always a little bigger still, so it
  // reaches EDGE px past every side of its place: at the very edge of a video there is often a thin dark line
  // (in the video itself, or where the player's size is rounded to whole pixels), and it must never show.
  const EDGE = 3;   // px
  function geometry(place, [rw, rh], cover, zoom) {
    const w = place.clientWidth, h = place.clientHeight;
    if (!w || !h) return null;
    let fw = w, fh = (w * rh) / rw;
    if (cover && fh < h) { fh = h; fw = (h * rw) / rh; }
    const scale = Math.max(zoom, (w + 2 * EDGE) / fw, (h + 2 * EDGE) / fh);
    return { w, h, fw, fh, scale };
  }
  // The still over the player until it plays: YouTube's picture of the video, laid exactly over the video
  // (YouTube's pictures are 16:9, or 4:3 for the smaller one: a video of another shape lies in them between
  // black bars, which would show as two black borders; so the picture is made as much bigger as its bars
  // are, and they fall outside the place). An upright video has a picture in its own shape (oardefault).
  function placeStill(still, g, [rw, rh], id) {
    if (!g || still.dataset.own) return;
    const r = rw / rh;
    const size = (k) => (r < k ? `${g.fh * k}px ${g.fh}px` : `${g.fw}px ${g.fw / k}px`);   // (a picture of shape k)
    still.style.background = r < 1
      ? `#000 url(https://i.ytimg.com/vi/${id}/oardefault.jpg) center / ${g.fw}px ${g.fh}px no-repeat`
      : `url(https://i.ytimg.com/vi/${id}/maxresdefault.jpg) center / ${size(16 / 9)} no-repeat, ` +
        `#000 url(https://i.ytimg.com/vi/${id}/hqdefault.jpg) center / ${size(4 / 3)} no-repeat`;
    still.style.scale = g.scale;
  }
  function fit(frame) {
    const g = geometry(frame.place, frame.ratio, frame.cover, frame.zoom);
    if (!g) return;
    const { w, h, fw, fh } = g, zoom = g.scale;
    placeStill(frame.still, g, frame.ratio, frame.videoId);
    frame.shown = [fw * zoom, fh * zoom];
    const grow = Math.max(1, Math.min(frame.grow, BIGGEST / Math.max(fw, fh)));
    Object.assign(frame.style, {
      position: "absolute", left: "0px", top: "0px", maxWidth: "none",
      width: `${Math.round(fw * grow)}px`, height: `${Math.round(fh * grow)}px`, transformOrigin: "0 0",
      transform: `translate(${(w - fw * zoom) / 2}px, ${(h - fh * zoom) / 2}px) scale(${zoom / grow})`,
    });
  }
  // Is it sharp enough? Asked once it has played a while. If not, and YouTube has a sharper one, the player
  // grows to the size at which YouTube sends what this screen needs (a little more than 85% of that
  // picture's own size), and the question is asked again later. If it is far sharper than the screen can
  // show (a waste of the connection, and heavy for a phone), the player shrinks a little.
  function judge(frame) {
    if (!frame.shown || !frame.quality || !frame.playingSince) return;
    const now = performance.now();
    if (now - frame.playingSince < JUDGE_AFTER || now < (frame.judgeAgain || 0) || frame.judged >= 3) return;
    const g = geometry(frame.place, frame.ratio, frame.cover, frame.zoom);
    if (!g) return;
    const want = best(frame), longer = Math.max(g.fw, g.fh), shorter = Math.min(g.fw, g.fh);
    if (sharpNow(frame) < want) {
      // (first to the size worked out; if that was not enough, as for an upright video in a wide player,
      // a quarter bigger each time it is asked again)
      const most = BIGGEST / longer, needed = (want * 0.9) / shorter;
      // (a phone only goes to the size worked out, no further: a still bigger player would be heavy for it)
      const to = Math.min(most, frame.grow < needed - 0.05 ? needed : PHONE ? frame.grow : frame.grow * 1.25);
      if (to > frame.grow + 0.01) { frame.grow = to; resize(frame); }
    } else if (sharpNow(frame) >= wanted(frame) * 2.9 && frame.grow > 1.3) {
      frame.grow = Math.max(1.25, frame.grow / 1.5);
      resize(frame);
    }
    frame.judged = (frame.judged || 0) + 1;
    frame.judgeAgain = now + 6000;
  }

  // A player that changes size shows YouTube's title and buttons for a few seconds (on a phone, its whole
  // panel): the still covers it again meanwhile, and goes away once they have faded (show(), below)
  function resize(frame) {
    fit(frame);
    frame.veilUntil = performance.now() + SHOW_AFTER;
    if (frame.shownNow) { frame.shownNow = false; frame.still.classList.remove("is-gone"); }
  }

  function playing(frame) {
    frames.push(frame);
    // ask the player to tell us about itself (YouTube's own way of listening, without its script). The player
    // only hears it once it is ready, so the page asks again and again until it answers.
    const ask = () => { try { frame.contentWindow.postMessage(JSON.stringify({ event: "listening", id: frames.indexOf(frame) }), "*"); } catch (e) {} };
    frame.addEventListener("load", () => {
      ask();
      frame.askTimer = setInterval(() => { if (frame.answered) clearInterval(frame.askTimer); else ask(); }, 250);
    });
    // (just in case the player never answers at all, it shows after a while anyway)
    setTimeout(() => { if (!frame.answered) frame.still.classList.add("is-gone"); }, FALLBACK);
  }
  const command = (frame, func, args = []) => { try { frame.contentWindow.postMessage(JSON.stringify({ event: "command", func, args }), "*"); } catch (e) {} };
  // (silent, unless the mouse is over it: then with its sound, see the end of this file)
  function play(frame) { command(frame, frame.wantSound ? "unMute" : "mute"); command(frame, "playVideo"); }
  window.youtubeCommand = command;
  // The still goes away once the video has played a while (YouTube's buttons are gone) AND it is as sharp
  // as it is going to be (or, on a slow connection, after a longer wait: it shows anyway)
  function show(frame) {
    if (!frame.playingSince || frame.shownNow || frame.veilAfterPlay || performance.now() < (frame.veilUntil || 0)) return;
    const played = performance.now() - frame.playingSince;
    if (played < SHOW_AFTER) return;
    if (sharpNow(frame) < best(frame) && played < SHARP_WAIT) return;
    frame.shownNow = true;
    frame.still.classList.add("is-gone");
  }
  function hide(frame) {   // the still lies over it again (it is paused, or loading afresh)
    frame.playingSince = null;
    frame.shownNow = false;
    frame.still.classList.remove("is-gone");
  }
  // every half second: the videos near the screen that are not playing are started (not started yet, or
  // stopped without saying so, as a browser can do: no word of its time for a moment); the ones playing are
  // judged, and shown when they are ready
  setInterval(() => frames.forEach((frame) => {
    if (!frame.answered) return;
    if (frame.onScreen && (!frame.playingSince || performance.now() - (frame.lastTick || 0) > 1500)) play(frame);
    judge(frame);
    show(frame);
    if (DEBUG && frame.label && frame.shown) frame.label.textContent = `${frame.quality || "?"} (wants ${wanted(frame)}, has ${(frame.levels || []).filter((n) => n !== "auto").join(" ")}) player ${frame.offsetWidth}×${frame.offsetHeight}, shown ${Math.round(frame.shown[0])}×${Math.round(frame.shown[1])} @${DPR}`;
  }), 500);

  window.addEventListener("message", (event) => {
    if (!/youtube(-nocookie)?\.com$/.test(new URL(event.origin).hostname)) return;
    let data;
    try { data = JSON.parse(event.data); } catch (e) { return; }
    const frame = frames.find((f) => f.contentWindow === event.source);
    if (!frame || !data) return;
    frame.answered = true;
    const info = data.info || {};
    const state = info.playerState !== undefined ? info.playerState : null;
    if (typeof info.duration === "number" && info.duration > 0) frame.duration = info.duration;
    if (Array.isArray(info.availableQualityLevels) && info.availableQualityLevels.length) frame.levels = info.availableQualityLevels;
    if (typeof info.playbackQuality === "string" && SHARP[info.playbackQuality]) {
      frame.quality = info.playbackQuality;
      // (how it began, and the sharpest it got: if it began softer than it got, its first seconds are soft)
      if (frame.playingSince && !frame.began) frame.began = frame.quality;
      frame.top = Math.max(frame.top || 0, SHARP[frame.quality]);
    }
    // The loop, done here instead of by YouTube: a second before the end (YouTube only tells the time every
    // so often, so it never gets to the very end) it jumps back to the start and keeps playing, so YouTube's
    // end, loading or replay screens never come up (only the footage shows)
    // (YouTube says the time only every so often: so near the end, the jump is set on a clock of its own,
    // for 0.4 s before the end. Left to YouTube, the end came first, and YouTube's own restart showed its
    // title and buttons over the video.)
    if (typeof info.currentTime === "number") frame.lastTick = performance.now();
    const loop = () => {
      if (performance.now() - (frame.loopedAt || 0) < 1500) return;
      frame.loopedAt = performance.now();
      if (frame.began && (frame.top || 0) > SHARP[frame.began] && !frame.fresh) {
        // (it began soft, see 4. at the top: this once, the still covers it and it is loaded afresh)
        frame.fresh = true;
        hide(frame);
        command(frame, "loadVideoById", [{ videoId: frame.videoId, startSeconds: 0 }]);
        command(frame, frame.wantSound ? "unMute" : "mute");
      } else {
        // (YouTube shows its title and buttons for a few seconds whenever a video starts again, however it is
        // sent back: the still covers it meanwhile)
        if (frame.shownNow) { frame.shownNow = false; frame.still.classList.remove("is-gone"); }
        frame.veilUntil = performance.now() + SHOW_AFTER + 500;
        command(frame, "seekTo", [0, true]);
        command(frame, "playVideo");
      }
    };
    if (typeof info.currentTime === "number" && frame.duration) {
      const left = frame.duration - info.currentTime;
      clearTimeout(frame.loopTimer);
      if (left < 0.6) loop();
      else if (left < 4) frame.loopTimer = setTimeout(loop, (left - 0.4) * 1000);
    }
    // (if YouTube ever ends or restarts it by itself after all, the still covers it until its buttons have gone)
    if ((state === 0 || state === 5 || (state === -1 && frame.playingSince)) && frame.shownNow) {
      frame.shownNow = false;
      frame.still.classList.remove("is-gone");
      frame.veilAfterPlay = true;
    }
    if (state === 1 && frame.veilAfterPlay) { frame.veilAfterPlay = false; frame.veilUntil = performance.now() + SHOW_AFTER; }
    // 1 = playing: YouTube still shows its buttons for a moment after it first starts, so the still covers it
    // until then (show(), above)
    if (state === 1 && !frame.playingSince) {
      frame.playingSince = performance.now();
      if (frame.quality && !frame.began) frame.began = frame.quality;
      if (!frame.onScreen) command(frame, "pauseVideo");   // (it started by itself, far out of sight)
    }
    // paused (the page pauses a video that has scrolled far out of sight; when it starts again YouTube shows
    // its buttons for a moment): the still covers it again until it has played a while. (Buffering or the
    // jump back to the start do not bring it back: they are part of the footage playing.)
    if (state === 2) hide(frame);
    if (state !== null && state !== 1 && state !== 3 && frame.onScreen) play(frame);
  });

  fetch("projects.json?v=20261130a").then((r) => r.json()).then((projects) => {
    const videos = (projects[project] && projects[project].videos) || [];
    places.forEach((place) => {
      const video = videos[Number(place.dataset.video) - 1];
      const id = video && idOf(video.url);
      if (!id) return;
      const [rw, rh] = (video.ratio || "16:9").split(":").map(Number);
      const cover = video.fit === "cover";   // ("cover": it fills a box of its own shape, cropped, like a picture)
      if (!cover) {
        // its height from its proportion: the place's track gets the new height (--h), so the page's own
        // rules (the pile, the phone's sizes) follow it
        const track = place.closest(".lab-track") || place;
        const w = parseFloat(getComputedStyle(track).getPropertyValue("--w")) || 850;
        track.style.setProperty("--h", (w * rh / rw).toFixed(2));
      }
      // a still of the video shows until it plays: the page's own still, or YouTube's sharpest one
      // (maxresdefault, with the smaller one under it in case there is none); it goes away once the video plays
      const still = document.createElement("div");
      still.className = "lab-youtube-still";
      if (place.style.background) { still.style.background = place.style.background; still.dataset.own = "1"; }
      place.appendChild(still);
      const sizeStill = () => placeStill(still, geometry(place, [rw, rh], cover, video.zoom || 1), [rw, rh], id);
      sizeStill();

      // The player itself is only made when the video comes near the screen (a screen and a half away), so
      // a page with several videos does not load them all at once
      let frame = null;
      function make() {
        frame = document.createElement("iframe");
        // (no controls and no keyboard: it is a moving picture; enablejsapi: so we hear what it is doing)
        const options = `autoplay=1&mute=1&loop=1&playlist=${id}&rel=0&playsinline=1` +
          `&controls=0&disablekb=1&iv_load_policy=3&fs=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
        frame.src = `https://www.youtube-nocookie.com/embed/${id}?${options}`;
        frame.title = video.title || "Video";
        frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        frame.setAttribute("allowfullscreen", "");
        frame.className = "lab-youtube-frame" + (cover ? " is-cover" : "");
        Object.assign(frame, { place, still, videoId: id, ratio: [rw, rh], cover, zoom: video.zoom || 1, grow: 2, onScreen: false });
        place.insertBefore(frame, still);
        fit(frame);
        if (DEBUG) {
          still.style.display = "none";
          frame.style.pointerEvents = "auto";
          frame.label = document.createElement("p");
          frame.label.textContent = "player has not answered yet";
          frame.label.style.cssText = "position:absolute;left:0;top:0;z-index:9;margin:0;padding:4px 6px;background:#ff0;color:#000;font:11px/1.3 monospace;max-width:100%";
          place.appendChild(frame.label);
        }
        playing(frame);
      }
      // (near: on the screen, or within a screen and a half of it. A video plays while it is near, so by the
      // time you reach it, it is already running and sharp; further away it is paused.)
      const near = () => {
        const r = place.getBoundingClientRect(), H = window.innerHeight;
        const on = r.width > 0 && r.bottom > -1.5 * H && r.top < 2.5 * H;
        if (!frame && on) make();
        if (!frame || on === frame.onScreen) return;
        frame.onScreen = on;
        if (on) play(frame); else command(frame, "pauseVideo");
      };
      near();
      window.addEventListener("scroll", near, { passive: true });
      window.addEventListener("resize", () => { if (frame) fit(frame); else sizeStill(); near(); });
      window.addEventListener("phone-pictures-placed", () => { if (frame) fit(frame); else sizeStill(); near(); });
      window.addEventListener("load", () => { if (!frame) sizeStill(); });
      window.addEventListener("load", near);
    });
    // (phones size their pictures themselves, phone.js: let them measure again with the videos' heights;
    // big screens need nothing, and measuring everything again there made the texts blink once)
    if (document.documentElement.classList.contains("is-phone-portrait")) window.dispatchEvent(new Event("resize"));
  }).catch(() => {});
})();


// ===== Sound: while the mouse is over a video, it plays with its sound =====
// Every video plays silently; with the mouse over it (on a computer), its sound comes on, and it goes silent
// again when the mouse leaves it. (Phones have no mouse: their videos stay silent.)
// Browsers only let a page make sound once the visitor has clicked on the site (Chrome also counts the click
// that opened this page from another page of the site). Before that, turning a video's sound on would stop
// the video: so a tiny silent sound is tried first, and only if the browser plays it does the video's sound
// come on. (A click on the page lets it: then the sound comes on at once, if the mouse is over a video.)
(function () {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const SILENT = "data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA";
  let allowed = false, trying = null;
  function canSound() {
    if (allowed) return Promise.resolve(true);
    if (!trying) {
      const test = new Audio(SILENT);
      trying = test.play().then(() => { test.pause(); allowed = true; return true; }, () => false)
        .finally(() => { trying = null; });
    }
    return trying;
  }

  // the videos: YouTube's players (youtube.js, above) and the site's own video files
  const own = [...document.querySelectorAll(".lab-media video")];
  const targets = () => [...(window.youtubeFrames || []).map((frame) => ({ box: frame.place, frame })),
    ...own.map((video) => ({ box: video.closest(".lab-media") || video, video }))];
  function setSound(target, on) {
    if (target.frame) {
      target.frame.wantSound = on;
      const command = window.youtubeCommand;
      if (command) { command(target.frame, on ? "unMute" : "mute"); if (on) command(target.frame, "setVolume", [100]); }
    } else {
      target.video.muted = !on;
      if (on) target.video.volume = 1;
    }
  }

  let mouse = null, over = null;
  // which video is under the mouse (by where it is on the screen: also when something lies over it)
  function under() {
    if (!mouse) return null;
    return targets().find(({ box }) => {
      const r = box.getBoundingClientRect();
      return r.width > 0 && mouse[0] >= r.left && mouse[0] <= r.right && mouse[1] >= r.top && mouse[1] <= r.bottom;
    }) || null;
  }
  function update(again) {
    const now = under();
    const same = now && over && (now.frame ? now.frame === over.frame : now.video === over.video);
    if (same && !again) return;
    if (over && !same) setSound(over, false);
    over = now;
    if (!now) return;
    canSound().then((ok) => {
      const still = over && (now.frame ? now.frame === over.frame : now.video === over.video);
      if (ok && still) setSound(now, true);
    });
  }
  document.addEventListener("mousemove", (event) => { mouse = [event.clientX, event.clientY]; update(false); });
  window.addEventListener("scroll", () => update(false), { passive: true });
  // (a click makes sound possible: try again at once)
  document.addEventListener("mousedown", () => setTimeout(() => update(true), 0));
  // (the mouse left the window: silent)
  document.documentElement.addEventListener("mouseleave", () => { mouse = null; update(false); });
})();
