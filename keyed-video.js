// ===== Videos without their background (Mahshuf's turning bottle and turning package) =====
// The video file plays hidden; on every new frame the object is cut out of it and drawn on a canvas in its
// place, so only the object shows, on whatever lies behind it. The cutting is done by the graphics card
// (WebGL), for every pixel of the full-size frame, so the edge is sharp and does not shake.
// How the object is found (data-cut-out on the box):
// - "package": the package is the only thing with colour (tan) on a grey background. A small copy of each
//   frame is "flooded" from its edges through the grey pixels: what the flood cannot reach is the package,
//   with everything inside it (like its dark print). Inside that shape the package is solid; along its edge,
//   each full-size pixel is kept by how much colour it has (grey = background), so the edge is exact.
// - "bottle": the camera does not move and the bottle turns in place, so its outline stays the same: it is
//   an image (images/mahshuf-bottle-mask.png: the glass found row by row on many frames put together, the
//   pump's stem, ring and collar drawn exactly). Only the top of the pump turns (its spout points left,
//   then right): there, on every frame, the black pump is kept by its darkness (the wall around it is
//   lighter).
// The canvas shows the video like "object-fit: cover", --zoom times bigger (like Figma's crop).
(function () {
  const boxes = [...document.querySelectorAll(".lab-video-box[data-cut-out]")];
  if (!boxes.length) return;

  // The top of the bottle's pump, where the spout turns, in parts of the frame (the video is 1080 × 1446):
  // [left, top, right, bottom]; and its middle, always there
  const HEAD = [380 / 1080, 365 / 1446, 760 / 1080, 440 / 1446];   // (the spout's tip dips a little lower)
  const HUB = [501 / 1080, 392 / 1446, 575 / 1080, 413 / 1446];
  const BOTTLE_OUTLINE = "images/mahshuf-bottle-mask.png";

  const VERTEX = `
    attribute vec2 corner;
    varying vec2 place;
    void main() { place = corner; gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0); }`;
  const FRAGMENT = `
    precision mediump float;
    varying vec2 place;
    uniform sampler2D frame;
    uniform sampler2D shape;
    uniform vec4 crop;          // the part of the frame shown: left, top, width, height (0 to 1)
    uniform int mode;           // 0: package, 1: bottle
    uniform vec4 head, hub;
    float inside(vec4 r, vec2 p) { return step(r.x, p.x) * step(p.x, r.z) * step(r.y, p.y) * step(p.y, r.w); }
    void main() {
      vec2 p = crop.xy + vec2(place.x, 1.0 - place.y) * crop.zw;
      vec3 c = texture2D(frame, p).rgb;
      float colour = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
      float light = (c.r + c.g + c.b) / 3.0;
      float a;
      if (mode == 0) {
        vec2 s = texture2D(shape, p).rg;   // r: surely inside, g: near the package
        a = max(s.r, s.g * smoothstep(0.045, 0.095, colour));
      } else {
        float outline = texture2D(shape, p).a;   // the bottle's outline (the same on every frame)
        float black = inside(head, p) * max(1.0 - smoothstep(0.04, 0.07, light), inside(hub, p));
        a = max(outline, black);
      }
      gl_FragColor = vec4(c * a, a);
    }`;

  boxes.forEach((box) => {
    const video = box.querySelector("video");
    const mode = box.dataset.cutOut === "bottle" ? 1 : 0;
    const canvas = document.createElement("canvas");
    canvas.className = "lab-video-cut";
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true });
    if (!gl) return;   // (no WebGL: the video simply shows as it is)
    box.appendChild(canvas);
    box.classList.add("is-cut-out");

    const compile = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); return s; };
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const where = (name) => gl.getUniformLocation(program, name);
    gl.uniform1i(where("mode"), mode);
    gl.uniform1i(where("frame"), 0);
    gl.uniform1i(where("shape"), 1);
    gl.uniform4f(where("head"), HEAD[0], HEAD[1], HEAD[2], HEAD[3]);
    gl.uniform4f(where("hub"), HUB[0], HUB[1], HUB[2], HUB[3]);
    const texture = (unit) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const frameTexture = texture(0), shapeTexture = texture(1);
    // (the bottle: its outline image, once it has loaded)
    let ready = mode === 0;
    if (mode === 1) {
      const outline = new Image();
      outline.onload = () => {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, shapeTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, outline);
        ready = true;
        draw();
      };
      outline.src = BOTTLE_OUTLINE + "?v=3";
    }

    // (the package's shape: the flood on a small copy of the frame)
    const STEP = 4;
    const small = document.createElement("canvas");
    const sx = small.getContext("2d", { willReadFrequently: true });
    function packageShape(W, H) {
      const w = Math.round(W / STEP), h = Math.round(H / STEP);
      if (small.width !== w) { small.width = w; small.height = h; }
      sx.drawImage(video, 0, 0, w, h);
      const img = sx.getImageData(0, 0, w, h), d = img.data;
      const grey = new Uint8Array(w * h);
      const todo = [];
      for (let x = 0; x < w; x++) todo.push(x, (h - 1) * w + x);
      for (let y = 0; y < h; y++) todo.push(y * w, y * w + w - 1);
      while (todo.length) {
        const i = todo.pop();
        if (grey[i]) continue;
        const k = i * 4, r = d[k], g = d[k + 1], b = d[k + 2];
        if (Math.max(r, g, b) - Math.min(r, g, b) >= 16) continue;
        grey[i] = 1;
        const x = i % w;
        if (x > 0) todo.push(i - 1);
        if (x < w - 1) todo.push(i + 1);
        if (i >= w) todo.push(i - w);
        if (i < w * (h - 1)) todo.push(i + w);
      }
      // r: surely the package (two small pixels in from its edge); g: near it (two out)
      const near = (i, reach, want) => {
        const x = i % w, y = (i - x) / w;
        for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) { if (want) return true; continue; }
          if (!!grey[yy * w + xx] === want) return true;
        }
        return false;
      };
      for (let i = 0; i < w * h; i++) {
        d[i * 4] = !grey[i] && !near(i, 2, true) ? 255 : 0;
        d[i * 4 + 1] = !grey[i] || near(i, 2, false) ? 255 : 0;
        d[i * 4 + 2] = 0;
        d[i * 4 + 3] = 255;
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, shapeTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    }

    let seen = true;
    function draw() {
      const W = video.videoWidth, H = video.videoHeight;
      if (!W || !seen || !ready) return;
      const bw = box.clientWidth, bh = box.clientHeight;
      if (!bw || !bh) return;
      // the part of the frame that shows in the box (like object-fit: cover, --zoom times bigger)
      const zoom = parseFloat(getComputedStyle(box).getPropertyValue("--zoom")) || 1;
      const scale = Math.max(bw / W, bh / H) * zoom;
      const cw = bw / scale / W, ch = bh / scale / H;
      // As sharp as the screen is (a phone has 3 real pixels for each pixel of the page: it used to be drawn
      // for 2 at most, and stretched, which made it soft there), but never with more pixels than the video
      // itself has for this part (that would only be slower, not sharper).
      const dpr = Math.min(window.devicePixelRatio || 1, 3, Math.max(1, 1 / scale));
      if (canvas.width !== Math.round(bw * dpr) || canvas.height !== Math.round(bh * dpr)) {
        canvas.width = Math.round(bw * dpr); canvas.height = Math.round(bh * dpr);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4f(where("crop"), (1 - cw) / 2, (1 - ch) / 2, cw, ch);
      if (mode === 0) packageShape(W, H);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, frameTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // on every new frame of the video (or, in browsers without that, on every screen refresh)
    if ("requestVideoFrameCallback" in video) {
      const onFrame = () => { draw(); video.requestVideoFrameCallback(onFrame); };
      video.requestVideoFrameCallback(onFrame);
    } else {
      const onTick = () => { draw(); requestAnimationFrame(onTick); };
      requestAnimationFrame(onTick);
    }
    // (only while it is on the screen: out of sight the video itself is paused too, so it costs nothing)
    new IntersectionObserver((entries) => {
      seen = entries[0].isIntersecting;
      if (seen) { const start = video.play(); if (start) start.catch(() => {}); draw(); }
      else video.pause();
    }).observe(box);
  });
})();
