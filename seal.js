/* Orgram 3D Wax Seal (WebGL 1 height-map lighting + 2D fallback).
   Exposes window.Seal = { mount(canvas, opts) } -> { setLight(x, y), render(), destroy() }. */
(() => {
  "use strict";

  const DPR = () => Math.min(2, window.devicePixelRatio || 1);
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)");
  const COARSE = matchMedia("(pointer: coarse)");
  const NOGL = new URLSearchParams(location.search).has("nogl");
  const RING_TEXT = "OWNER · SOURCE · APPROVER · WHO MAY SEE · ";

  let heightPromise = null;
  let heightCanvas = null;

  function waxRadius(R, t) {
    return R * (1 + 0.035 * Math.sin(5 * t + 1.3) + 0.02 * Math.sin(11 * t + 0.4) + 0.012 * Math.sin(23 * t));
  }

  function traceWax(ctx, C, R) {
    ctx.beginPath();
    for (let i = 0; i <= 256; i++) {
      const a = (i / 256) * Math.PI * 2;
      const r = waxRadius(R, a);
      const x = C + Math.cos(a) * r;
      const y = C + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawRingText(ctx, C, R, fontPx) {
    ctx.font = `600 ${fontPx}px "Instrument Sans", ui-sans-serif, system-ui, sans-serif`;
    ctx.textBaseline = "middle";
    const rad = 0.645 * R;
    const chars = [...RING_TEXT];
    let totalW = 0;
    const widths = chars.map((ch) => {
      const w = ctx.measureText(ch).width;
      totalW += w;
      return w;
    });
    const track = (Math.PI * 2 * rad - totalW) / chars.length;
    let a = -Math.PI / 2;
    for (let i = 0; i < chars.length; i++) {
      const w = widths[i];
      ctx.save();
      ctx.translate(C, C);
      ctx.rotate(a + (w / 2) / rad + Math.PI / 2);
      ctx.fillText(chars[i], -w / 2, -rad + 0.034 * R);
      ctx.restore();
      a += (w + track) / rad;
    }
  }

  function buildHeightMap() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");
    const C = 512, R = 400;

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 1024, 1024);

    // 1. Wax body
    ctx.filter = "blur(10px)";
    ctx.fillStyle = "#FFFFFF";
    traceWax(ctx, C, R);
    ctx.fill();

    // 2. Pressed face
    ctx.filter = "blur(4px)";
    ctx.fillStyle = "#9E9E9E";
    ctx.beginPath();
    ctx.arc(C, C, 0.8 * R, 0, Math.PI * 2);
    ctx.fill();

    // 3. Raised rim
    ctx.filter = "blur(1.5px)";
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 0.028 * R;
    ctx.beginPath();
    ctx.arc(C, C, 0.75 * R, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Ring text
    ctx.filter = "blur(1px)";
    ctx.fillStyle = "#FFFFFF";
    drawRingText(ctx, C, R, 0.068 * R);

    // 5. Inner ring
    ctx.filter = "blur(1px)";
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 0.02 * R;
    ctx.beginPath();
    ctx.arc(C, C, 0.52 * R, 0, Math.PI * 2);
    ctx.stroke();

    // 6. Orgram mark in centre
    ctx.filter = "blur(1.5px)";
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 0.075 * R;
    ctx.beginPath();
    ctx.arc(C, C, 0.21 * R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(C + 0.25 * R, C - 0.25 * R, 0.07 * R, 0, Math.PI * 2);
    ctx.fill();

    ctx.filter = "none";
    heightCanvas = c;
    return c;
  }

  function ensureHeightMap() {
    if (heightCanvas) return Promise.resolve(heightCanvas);
    if (heightPromise) return heightPromise;
    const fontWait = document.fonts && document.fonts.load
      ? Promise.race([
          document.fonts.load('600 40px "Instrument Sans"').catch(() => {}),
          new Promise((r) => setTimeout(r, 600)),
        ])
      : Promise.resolve();
    heightPromise = fontWait.then(() => buildHeightMap());
    return heightPromise;
  }

  function draw2DFallback(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = DPR();
    const cssW = Math.min(420, canvas.clientWidth || 168);
    const cssH = Math.min(420, canvas.clientHeight || cssW);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const C = cssW / 2;
    const R = Math.min(cssW, cssH) * 0.39;

    // Wax body
    ctx.fillStyle = "#C8102E";
    traceWax(ctx, C, R);
    ctx.fill();

    const drawRelief = (ox, oy, strokeCol, fillCol) => {
      ctx.save();
      ctx.translate(ox, oy);
      // Pressed face ring
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 0.028 * R;
      ctx.beginPath();
      ctx.arc(C, C, 0.75 * R, 0, Math.PI * 2);
      ctx.stroke();

      // Ring text
      ctx.fillStyle = fillCol;
      drawRingText(ctx, C, R, 0.068 * R);

      // Inner ring
      ctx.lineWidth = 0.02 * R;
      ctx.beginPath();
      ctx.arc(C, C, 0.52 * R, 0, Math.PI * 2);
      ctx.stroke();

      // Orgram mark
      ctx.lineWidth = 0.075 * R;
      ctx.beginPath();
      ctx.arc(C, C, 0.21 * R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(C + 0.25 * R, C - 0.25 * R, 0.07 * R, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Sunken face tint
    ctx.fillStyle = "rgba(110, 7, 23, 0.24)";
    ctx.beginPath();
    ctx.arc(C, C, 0.8 * R, 0, Math.PI * 2);
    ctx.fill();

    drawRelief(1.5, 1.5, "#7A0A1C", "#7A0A1C");
    drawRelief(-1, -1, "#F05A6E", "#F05A6E");
    drawRelief(0, 0, "#B30E29", "#B30E29");
  }

  const VS = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = vec2(aPos.x * .5 + .5, .5 - aPos.y * .5);
      gl_Position = vec4(aPos, 0., 1.);
    }
  `;

  const FS = `
    precision highp float;
    uniform sampler2D uH;
    uniform vec2 uLight;
    varying vec2 vUv;
    float h(vec2 p) { return texture2D(uH, p).r; }
    void main() {
      float e = 1. / 1024., hc = h(vUv);
      float dx = h(vUv + vec2(e, 0.)) - h(vUv - vec2(e, 0.));
      float dy = h(vUv + vec2(0., e)) - h(vUv - vec2(0., e));
      vec3 n = normalize(vec3(-dx * 7., -dy * 7., 1.));
      vec3 L = normalize(vec3(uLight, .9)), H = normalize(L + vec3(0., 0., 1.));
      float diff = max(dot(n, L), 0.), spec = pow(max(dot(n, H), 0.), 48.) * .55;
      vec3 col = mix(vec3(.43, .03, .09), vec3(.784, .063, .18), diff);
      col *= mix(.78, 1., smoothstep(.55, 1., hc));
      col += spec * vec3(1., .86, .82) + pow(1. - n.z, 2.) * .35 * vec3(1., .29, .36);
      col += (fract(sin(dot(vUv * 1024., vec2(12.9898, 78.233))) * 43758.5453) - .5) * .03;
      float a = smoothstep(.02, .10, hc);
      gl_FragColor = vec4(col * a, a);
    }
  `;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function mount(canvas, opts = {}) {
    canvas.setAttribute("aria-hidden", "true");
    const lightMode = opts.light || "pointer";
    const loop = opts.loop || window.OrgramLoop || null;
    let destroyed = false;
    let gl = null;
    let tex = null;
    let uLightLoc = null;
    let texReady = false;
    let fallback = NOGL;

    let curX = -0.5, curY = 0.6;
    let tgtX = -0.5, tgtY = 0.6;
    let lastDrawnX = 99, lastDrawnY = 99;
    let lastPointerTime = -99999;
    let forceDraw = true;
    let loopHandle = null;

    if (!fallback) {
      try {
        gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
      } catch {
        gl = null;
      }
      if (!gl) fallback = true;
    }

    if (gl && !fallback) {
      const vs = compile(gl, gl.VERTEX_SHADER, VS);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FS);
      const prog = vs && fs ? gl.createProgram() : null;
      if (prog) {
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
      }
      if (!prog || !gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        fallback = true;
        gl = null;
      } else {
        gl.useProgram(prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const aPos = gl.getAttribLocation(prog, "aPos");
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        uLightLoc = gl.getUniformLocation(prog, "uLight");
        gl.uniform1i(gl.getUniformLocation(prog, "uH"), 0);

        ensureHeightMap().then((hCanvas) => {
          if (destroyed || !gl || gl.isContextLost()) return;
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, hCanvas);
          texReady = true;
          forceDraw = true;
          render();
          if (loopHandle) loopHandle.wake();
        });
      }
    }

    function sizeCanvas() {
      if (destroyed) return;
      if (fallback) {
        draw2DFallback(canvas);
        return;
      }
      const dpr = DPR();
      const cssW = Math.min(420, canvas.clientWidth || 168);
      const cssH = Math.min(420, canvas.clientHeight || cssW);
      if (!cssW || !cssH) return;
      const bw = Math.round(cssW * dpr);
      const bh = Math.round(cssH * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      if (gl) {
        gl.viewport(0, 0, bw, bh);
        forceDraw = true;
        render();
      }
    }

    function render() {
      if (destroyed) return;
      if (fallback) {
        draw2DFallback(canvas);
        return;
      }
      if (!gl || !texReady || gl.isContextLost()) return;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uLightLoc, curX, curY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      lastDrawnX = curX;
      lastDrawnY = curY;
      forceDraw = false;
    }

    function setLight(x, y) {
      const len = Math.hypot(x, y);
      if (len > 0.85) {
        x = (x / len) * 0.85;
        y = (y / len) * 0.85;
      }
      tgtX = x;
      tgtY = y;
      if (lightMode === "fixed" || REDUCED.matches) {
        curX = x;
        curY = y;
        forceDraw = true;
        render();
      } else if (loopHandle) {
        loopHandle.wake();
      }
    }

    const onPointerMove = (e) => {
      if (destroyed || fallback || REDUCED.matches || lightMode === "fixed") return;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = (e.clientX - cx) / 400;
      const dy = (e.clientY - cy) / 400;
      lastPointerTime = performance.now();
      setLight(dx, dy);
    };

    const onContextLost = (e) => {
      e.preventDefault();
      fallback = true;
      gl = null;
      draw2DFallback(canvas);
    };

    canvas.addEventListener("webglcontextlost", onContextLost);
    if (lightMode === "pointer" && !COARSE.matches) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }

    const ro = "ResizeObserver" in window ? new ResizeObserver(sizeCanvas) : null;
    if (ro) ro.observe(canvas);
    sizeCanvas();

    if (fallback && document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (!destroyed) draw2DFallback(canvas); });
    }

    const tick = (now) => {
      if (destroyed || fallback || !texReady) return false;
      if (lightMode === "fixed" || REDUCED.matches) {
        if (forceDraw) render();
        return false;
      }
      const idleOrbit = COARSE.matches || (now - lastPointerTime > 4000);
      if (idleOrbit) {
        const a = now * 0.00025;
        tgtX = 0.6 * Math.cos(a);
        tgtY = 0.6 * Math.sin(a);
      }
      curX += (tgtX - curX) * 0.08;
      curY += (tgtY - curY) * 0.08;
      const moved = Math.hypot(curX - lastDrawnX, curY - lastDrawnY) > 0.002;
      if (forceDraw || moved) {
        render();
        return true;
      }
      return idleOrbit;
    };

    if (loop && !fallback) {
      loopHandle = loop.add(canvas, tick);
      loopHandle.wake();
    }

    return {
      setLight,
      render,
      destroy() {
        destroyed = true;
        if (ro) ro.disconnect();
        if (loopHandle) loopHandle.remove();
        window.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("webglcontextlost", onContextLost);
        if (gl) {
          gl.getExtension("WEBGL_lose_context")?.loseContext();
          gl = null;
        }
      },
    };
  }

  window.Seal = { mount };
})();
