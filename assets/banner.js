// The moving banner on the first page: a goods train crosses the bridge, its axles load the girder (stress
// contour and a growing fatigue crack), the girder turns white, fire takes over, then everything cools to red.
// Schematic. Drawn in code, so there is no video to download. The still drawing stays if motion is not wanted.
(() => {
  const still = document.querySelector('svg.bridge');
  if (!still) return;
  const T = 21, SPAN = 320, MID = 640, L = MID - SPAN / 2, DECK = 118, TOP = 123, BOT = 146, LOW = 150, PITCH = 104;
  let START = 120, WAGONS = 13;
  const box = document.createElement('div'), cv = document.createElement('canvas'), cx = cv.getContext('2d');
  if (!cx) return;
  box.className = 'strip'; cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', 'Animation: a goods train crosses a steel bridge, stress builds up in the girder, fire heats it until it is white hot, then it cools through orange to red');
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;
  const ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
  // heat colours: dark red, red, orange, yellow, white
  const STOPS = [[0, 110, 8, 6], [.22, 196, 28, 14], [.45, 240, 92, 16], [.66, 255, 168, 48], [.84, 255, 232, 158], [1, 255, 253, 246]];
  const LUT = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) { const v = i / 255; let j = 1; while (STOPS[j][0] < v) j++; const [a, b] = [STOPS[j - 1], STOPS[j]], k = (v - a[0]) / (b[0] - a[0]); for (let c = 0; c < 3; c++) LUT[i * 3 + c] = mix(a[c + 1], b[c + 1], k); }
  const heat = (v, a = 1) => { const i = (clamp(v) * 255 | 0) * 3; return `rgba(${LUT[i]},${LUT[i + 1]},${LUT[i + 2]},${a})`; };
  // smooth repeating noise, made once
  const N = 128, noise = new Float32Array(N * N);
  { let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [g, w] of [[8, .5], [16, .3], [32, .2]]) { const r = Array.from({ length: g * g }, rnd), f = N / g;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / f, Y = y / f, i = X | 0, j = Y | 0, u = (X - i) ** 2 * (3 - 2 * (X - i)), v = (Y - j) ** 2 * (3 - 2 * (Y - j)), q = (a, b) => r[(b % g) * g + a % g];
        noise[y * N + x] += w * mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v); } } }
  const nz = (x, y) => { const X = x - Math.floor(x / N) * N, Y = y - Math.floor(y / N) * N, i = X | 0, j = Y | 0, u = X - i, v = Y - j, i2 = (i + 1) % N, j2 = (j + 1) % N; return mix(mix(noise[j * N + i], noise[j * N + i2], u), mix(noise[j2 * N + i], noise[j2 * N + i2], u), v); };

  // ---- the train: front of the engine along the bridge. Fast in the wide view, slow in the close view ----
  const front = t => { const v1 = 300, v2 = 125, a = 3.4, b = 5.6; let s = v1 * Math.min(t, a); if (t > a) { const k = Math.min(t, b) - a; s += v1 * k + (v2 - v1) * k * k / (2 * (b - a)); } if (t > b) s += v2 * (Math.min(t, 11) - b); if (t > 11) s += (t - 11) * 400; return START + s; };
  const wagon = new Path2D('M0 74h96l-7 30h-82zM96 98h14v4h-14z');
  const engine = new Path2D('M10 104V76q0-6 7-8l14-6h118l14 6q7 2 7 8v28z');
  const glass = new Path2D('M20 72h16v12h-20zM160 72h-16v12h20zM56 72h16v10h-16zM82 72h16v10h-16zM108 72h16v10h-16z');
  const wagonX = (f, i) => f - 170 - 104 - i * PITCH + 4;
  const axles = f => { const o = [30, 44, 58, 122, 136, 150].map(d => f - 170 + d); for (let i = 0; i < WAGONS; i++) for (const d of [16, 30, 66, 80]) o.push(wagonX(f, i) + d); return o; };
  // effect of each wheel close to it, which is what makes the stress cycle as wagons pass
  const local = (ax, x) => { let m = 0; for (const a of ax) m += Math.max(0, 1 - Math.abs(a - x) / 36); return m; };
  // bending moment along one simply supported span, 1 = the heaviest usual loading
  const moment = (ax, l, x) => { let m = 0; const r = x - l; for (const a of ax) { const p = a - l; if (p <= 0 || p >= SPAN) continue; m += p < r ? p * (SPAN - r) : r * (SPAN - p); } return m / SPAN / 640; };

  let W = 0, H = 0, D = 1;
  const css = getComputedStyle(document.documentElement), col = n => css.getPropertyValue(n).trim();
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const DRAW = rgb(col('--draw')), BAND = col('--band');
  const fire = document.createElement('canvas'), fx = fire.getContext('2d'); let img;
  const size = () => { W = box.clientWidth; H = box.clientHeight; D = Math.min(devicePixelRatio || 1, 2); cv.width = W * D; cv.height = H * D; START = MID - W / 2 / (H / 240) - 10; WAGONS = Math.max(8, Math.round((front(11) - 740) / PITCH)); fire.width = Math.max(80, Math.min(360, W / 4 | 0)); fire.height = 88; img = fx.createImageData(fire.width, fire.height); };

  function draw(t) {
    t = ((t % T) + T) % T;
    const base = H / 240, zoomed = clamp(W * .86 / (SPAN * base), 2.05, 3.1);
    const near = ease(t, 3.4, 5.8) * (1 - ease(t, 17.2, 20.4)), z = base * Math.exp(Math.log(zoomed) * near);
    const camX = MID, camY = mix(120, 131, near);
    const f = front(t), ax = axles(f);
    const amp = .62 + .75 * ease(t, 5.5, 10.6);                      // the same wagons, shown with a rising colour scale
    const white = ease(t, 8.9, 11);                               // girder turns white
    const cool = ease(t, 15, 19.6);                                 // 0 = white hot, 1 = cold
    const glow = white * (t < 15 ? 1 : 1 - ease(t, 15, 19.9));       // colour value of the girder
    const seen = white * (1 - ease(t, 18.6, 20.4));                 // how much of that colour is still painted
    const flame = ease(t, 11.2, 13.6) * (1 - ease(t, 15.4, 18.8)), flood = ease(t, 12.4, 14) * (1 - ease(t, 14.8, 16.6));
    const cap = t < 15 ? mix(.62, 1, ease(t, 11.6, 13.8)) : mix(1, .2, ease(t, 14.8, 18.4));
    const sag = 5 * ease(t, 12, 14.6) * (1 - ease(t, 15.4, 19.5));
    const drop = x => { const k = (x - L) / SPAN; return k <= 0 || k >= 1 ? 0 : sag * Math.sin(Math.PI * k); };
    cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H);
    const world = () => cx.setTransform(D * z, 0, 0, D * z, D * (W / 2 - camX * z), D * (H / 2 - camY * z));
    const x0 = camX - W / 2 / z - 5, x1 = camX + W / 2 / z + 5;

    // fire, behind the bridge
    if (flame > .004) {
      const w = fire.width, h = fire.height, p = img.data, sx = 150 / Math.max(300, W * .55) * (W / w), fade = clamp(flame * 5);
      for (let y = 0; y < h; y++) { const up = 1 - y / (h - 1), top = clamp(y / 5), roof = clamp((up - .5) / .5) ** 1.6;
        for (let x = 0; x < w; x++) {
          const n = nz(x * sx * .55, y * .5 + t * 34) * .62 + nz(x * sx * 1.3 + 40, y * .8 + t * 58) * .38, lick = nz(x * sx * .3 + 9, t * 9);
          let v = flame * 1.75 - up * (1.7 - .3 * lick) + (n - .5) * 1.5 + (lick - .5) * .7;
          v = Math.max(v, flood * (1.25 - up * .5 + (n - .5) * .9));
          v -= roof * (2.8 - n * 1.9 - lick * .9);
          const c = clamp(v * .95, 0, cap + (n - .5) * .16), i = (clamp(c) * 255 | 0) * 3, o = (y * w + x) * 4;
          p[o] = LUT[i]; p[o + 1] = LUT[i + 1]; p[o + 2] = LUT[i + 2]; p[o + 3] = 255 * clamp(v * 3.2) * top * top * fade;
        } }
      fx.putImageData(img, 0, 0); cx.imageSmoothingQuality = 'high'; cx.drawImage(fire, 0, 0, W, H);
    }

    world();
    // line colour: blueprint blue, burnt brown against the white fire, red while cooling
    const burnt = clamp(flood * 1.3), warm = seen * (1 - burnt);
    const ink = (a = 1) => `rgba(${DRAW.map((c, i) => Math.round(mix(mix(c, [255, 170, 120][i], warm), [150, 52, 18][i], burnt))).join()},${a})`;
    const lw = n => n / Math.sqrt(z / base);
    const path = (d, w, a = 1) => { cx.beginPath(); d(); cx.lineWidth = lw(w); cx.strokeStyle = ink(a); cx.stroke(); };
    // masts, wire, piers
    path(() => { for (let x = 40 - 160 * Math.ceil((40 - x0) / 160); x < x1; x += 160) { cx.moveTo(x, DECK); cx.lineTo(x, 34); cx.moveTo(x, 44); cx.lineTo(x + 26, 44); cx.moveTo(x, 58); cx.lineTo(x + 26, 44); cx.moveTo(x + 26, 44); cx.quadraticCurveTo(x + 106, 60, x + 186, 44); } }, 1, .75);
    for (let x = 160 + SPAN * Math.floor((x0 - 160) / SPAN); x < x1 + 30; x += SPAN) {
      cx.beginPath(); cx.moveTo(x - 17, 158); cx.lineTo(x + 17, 158); cx.lineTo(x + 40, 420); cx.lineTo(x - 40, 420); cx.closePath();
      cx.globalAlpha = 1 - clamp(flame * 2); cx.fillStyle = BAND; cx.fill(); cx.globalAlpha = 1; path(() => { cx.moveTo(x - 17, 158); cx.lineTo(x - 40, 420); cx.moveTo(x + 17, 158); cx.lineTo(x + 40, 420); for (let y = 178, k = 19; y < 420; y += 20, k += 2) { cx.moveTo(x - k, y); cx.lineTo(x + k, y); } }, 1, .8);
      path(() => { cx.moveTo(x - 24, 158); cx.lineTo(x + 24, 158); cx.moveTo(x - 8, 150); cx.lineTo(x - 8, 158); cx.moveTo(x + 8, 150); cx.lineTo(x + 8, 158); }, 2);
    }

    // stress contour: largest at the flanges in mid-span, nothing at mid-depth
    const rows = 14, dy = (LOW - DECK) / rows, dx = near > .4 ? 4 : 8, ox = W / 2 - camX * z, oy = H / 2 - camY * z;
    const px = x => Math.round((x * z + ox) * D), py = y => Math.round((y * z + oy) * D);
    cx.setTransform(1, 0, 0, 1, 0, 0);
    for (let l = 160 + SPAN * Math.floor((x0 - 160) / SPAN); l < x1; l += SPAN) {
      const own = ax.filter(a => a > l && a < l + SPAN); if (!own.length && seen < .01) continue;
      for (let x = l; x < l + SPAN; x += dx) { if (x + dx < x0 || x > x1) continue;
        const X = x + dx / 2, m = (moment(own, l, X) * .72 + local(own, X) * .22 * Math.min(1, (X - l) / 60, (l + SPAN - X) / 60)) * amp, dr = drop(X);
        const far = 1 - .7 * ease(Math.max(L - X, X - L - SPAN), 0, 190);
        for (let r = 0; r < rows; r++) { const e = Math.abs((r + .5) / rows * 2 - 1);
          let s = m * (.12 + .88 * e); s = Math.floor(s * 11) / 11;      // bands, as in a finite element plot
          const g = glow * far + (nz(x * .5, r * 3 + t * 5) - .5) * .12;
          const v = t < 13 ? mix(Math.min(s, 1), g, white) : g, a = Math.max(t < 13 ? clamp(s * 5) * .95 : 0, clamp(seen * (t < 13 ? 5 : 1.6)) * mix(1, far, clamp((t - 12) / 2)));
          if (a < .02) continue; cx.fillStyle = heat(v, a); const A = px(x), B = py(DECK + r * dy + dr); cx.fillRect(A, B, px(x + dx) - A, py(DECK + (r + 1) * dy + dr) - B); } }
    }
    world();
    // girder lines
    const rail = (y, w) => path(() => { cx.moveTo(x0, y); for (const s of [L]) for (let i = 0; i <= 24; i++) { const x = s + SPAN * i / 24; if (x > x0 && x < x1) cx.lineTo(x, y + drop(x)); } cx.lineTo(x1, y); }, w);
    path(() => { for (let x = 20 * Math.ceil(x0 / 20); x < x1; x += 20) { cx.moveTo(x, TOP + drop(x)); cx.lineTo(x, BOT + drop(x)); } }, 1, .75);
    [DECK, TOP, BOT, LOW].forEach(y => rail(y, 2));

    // fatigue crack from the bottom flange, growing with each wagon
    const cr = ease(t, 6, 11) * (1 - ease(t, 18.5, 20));
    if (cr > .01) { const pts = [[0, 0], [1.6, -3.4], [-.4, -6.2], [1.8, -9.6], [.4, -12.4], [2.4, -15.5]], n = cr * (pts.length - 1), X = MID + 7, Y = LOW + drop(MID);
      cx.beginPath(); cx.moveTo(X, Y); for (let i = 1; i <= Math.ceil(n); i++) { const k = Math.min(1, n - i + 1), a = pts[i - 1], b = pts[i]; cx.lineTo(X + mix(a[0], b[0], k), Y + mix(a[1], b[1], k)); }
      cx.lineJoin = cx.lineCap = 'round'; cx.lineWidth = 1.5; cx.strokeStyle = '#3a0a05'; cx.stroke(); cx.lineCap = 'butt'; }

    // train
    if (f - 170 - WAGONS * PITCH < x1 && t < 14) {
      const wheel = (x, y = 111) => { cx.moveTo(x + 6, y); cx.arc(x, y, 6, 0, 7); };
      cx.fillStyle = '#fff';
      const put = (x, body, wh) => { if (x > x1 || x + 175 < x0) return; cx.save(); cx.translate(x, 0); cx.fill(body); cx.beginPath(); wh.forEach(d => wheel(d)); cx.fill(); cx.restore(); };
      for (let i = 0; i < WAGONS; i++) put(wagonX(f, i), wagon, [16, 30, 66, 80]);
      put(f - 170, engine, [30, 44, 58, 122, 136, 150]);
      cx.save(); cx.translate(f - 170, 0); cx.fillStyle = BAND; cx.fill(glass); cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.stroke(new Path2D('M90 62l-14-8 16-7')); cx.restore();
    }

    cx.setTransform(D, 0, 0, D, 0, 0);
    // stress history at mid-span, drawn from the same axle loads
    const tr = ease(t, 5.2, 6.4) * (1 - ease(t, 10.6, 11.4));
    if (tr > .01) { const w = Math.min(360, W * .62), xr = W / 2 + w / 2, yb = H - 14, hh = H * .13;
      cx.globalAlpha = tr; cx.beginPath(); for (let i = 0; i <= 150; i++) { const tt = t - (150 - i) * .026, q = axles(front(tt)), y = yb - hh * (moment(q, L, MID) * .35 + local(q, MID) * .55); i ? cx.lineTo(xr - w + w * i / 150, y) : cx.moveTo(xr - w, y); }
      cx.strokeStyle = '#ffb37a'; cx.lineWidth = 2; cx.lineJoin = 'round'; cx.stroke(); cx.globalAlpha = 1; }
    // sparks while it burns and cools
    const sp = ease(t, 12, 13) * (1 - ease(t, 17.5, 19));
    if (sp > .01) for (let i = 0; i < 46; i++) { const r = k => { const q = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return q - Math.floor(q); }, life = (t * (.28 + r(1) * .3) + r(2)) % 1, x = (r(3) + Math.sin(life * 7 + i) * .012) * W, y = H * (.95 - life * .95); cx.fillStyle = heat(mix(.9, .3, life) * mix(1, .5, cool), sp * (1 - life) * clamp(y / 40)); cx.beginPath(); cx.arc(x, y, mix(1.7, .7, life), 0, 7); cx.fill(); }
  }

  box.append(cv); still.replaceWith(box); size(); draw(1.6);
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'strip-btn'; box.append(btn);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let playing = false, at = 1.6, last = 0, visible = true, raf = 0;
  const tick = now => { if (!playing || !visible) { raf = 0; return; } if (now - last > 30) { at += Math.min(.1, (now - last) / 1000); last = now; draw(at); } raf = requestAnimationFrame(tick); };
  const go = () => { if (playing && visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const set = on => { playing = on; btn.setAttribute('aria-label', on ? 'Pause the animation' : 'Play the animation'); btn.title = btn.getAttribute('aria-label'); btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${on ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z'}"/></svg>`; go(); };
  btn.onclick = () => set(!playing);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; go(); }).observe(box);
  new ResizeObserver(() => { size(); draw(at); }).observe(box);
  set(!calm && !window.__hold);
  window.bannerDraw = t => { at = t; draw(t); };
})();
