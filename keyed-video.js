// ===== A video without its background (Mahshuf's turning package) =====
// The video file plays hidden; on every new frame its object is cut out and drawn on a canvas in its place,
// so only the object shows, on the page's own background.
// How the object is found: a small copy of the frame is "flooded" from its edges through the pixels that look
// like the background (grey: almost no colour); what the flood cannot reach is the object (with everything
// inside it, like the dark print on the box). That shape, smoothed, cuts the object out of the full frame.
// The canvas shows the video like "object-fit: cover", --zoom times bigger (like Figma's crop).
(function () {
  const boxes = [...document.querySelectorAll(".lab-video-box[data-cut-out]")];
  if (!boxes.length) return;
  const STEP = 4;        // the small copy is 4 times smaller (fast enough for every frame)
  const MAX_GREY = 16;   // a pixel whose colours differ by less than this is background-like (grey)

  boxes.forEach((box) => {
    const video = box.querySelector("video");
    const canvas = document.createElement("canvas");
    canvas.className = "lab-video-cut";
    box.appendChild(canvas);
    box.classList.add("is-cut-out");
    const out = canvas.getContext("2d");
    const small = document.createElement("canvas");
    const sx = small.getContext("2d", { willReadFrequently: true });
    const mask = document.createElement("canvas");
    const mx = mask.getContext("2d");
    let seen = true;

    function draw() {
      const W = video.videoWidth, H = video.videoHeight;
      if (!W || !seen) return;
      // the small copy and the flood from its edges
      const w = Math.round(W / STEP), h = Math.round(H / STEP);
      if (small.width !== w) { small.width = w; small.height = h; }
      sx.drawImage(video, 0, 0, w, h);
      const img = sx.getImageData(0, 0, w, h), d = img.data;
      const isBackground = new Uint8Array(w * h);
      const todo = [];
      for (let x = 0; x < w; x++) todo.push(x, (h - 1) * w + x);
      for (let y = 0; y < h; y++) todo.push(y * w, y * w + w - 1);
      while (todo.length) {
        const i = todo.pop();
        if (isBackground[i]) continue;
        const p = i * 4, r = d[p], g = d[p + 1], b = d[p + 2];
        if (Math.max(r, g, b) - Math.min(r, g, b) >= MAX_GREY) continue;   // (has colour: the object)
        isBackground[i] = 1;
        const x = i % w;
        if (x > 0) todo.push(i - 1);
        if (x < w - 1) todo.push(i + 1);
        if (i >= w) todo.push(i - w);
        if (i < w * (h - 1)) todo.push(i + w);
      }
      // the object, one small pixel thinner all round, so no rim of the old background shows at its edges
      for (let i = 0; i < w * h; i++) {
        const x = i % w;
        const edge = isBackground[i] || (x > 0 && isBackground[i - 1]) || (x < w - 1 && isBackground[i + 1]) ||
          (i >= w && isBackground[i - w]) || (i < w * (h - 1) && isBackground[i + w]);
        d[i * 4 + 3] = edge ? 0 : 255;
      }
      sx.putImageData(img, 0, 0);

      // the part of the frame that shows in the box (like object-fit: cover, --zoom times bigger)
      const bw = box.clientWidth, bh = box.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(bw * dpr) || canvas.height !== Math.round(bh * dpr)) {
        canvas.width = Math.round(bw * dpr); canvas.height = Math.round(bh * dpr);
      }
      const zoom = parseFloat(getComputedStyle(box).getPropertyValue("--zoom")) || 1;
      const scale = Math.max(bw / W, bh / H) * zoom;
      const cw = bw / scale, ch = bh / scale, cx = (W - cw) / 2, cy = (H - ch) / 2;
      // the shape, smoothed, then the frame through it
      if (mask.width !== canvas.width) { mask.width = canvas.width; mask.height = canvas.height; }
      mx.clearRect(0, 0, mask.width, mask.height);
      mx.filter = `blur(${(1.5 * dpr).toFixed(1)}px)`;
      mx.drawImage(small, cx / STEP, cy / STEP, cw / STEP, ch / STEP, 0, 0, mask.width, mask.height);
      mx.filter = "none";
      out.clearRect(0, 0, canvas.width, canvas.height);
      out.globalCompositeOperation = "source-over";
      out.drawImage(mask, 0, 0);
      out.globalCompositeOperation = "source-in";
      out.drawImage(video, cx, cy, cw, ch, 0, 0, canvas.width, canvas.height);
    }

    // on every new frame of the video (or, in browsers without that, on every screen refresh)
    if ("requestVideoFrameCallback" in video) {
      const onFrame = () => { draw(); video.requestVideoFrameCallback(onFrame); };
      video.requestVideoFrameCallback(onFrame);
    } else {
      const onTick = () => { draw(); requestAnimationFrame(onTick); };
      requestAnimationFrame(onTick);
    }
    // (only while it is on the screen)
    new IntersectionObserver((entries) => { seen = entries[0].isIntersecting; if (seen) draw(); }).observe(box);
  });
})();
