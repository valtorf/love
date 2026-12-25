const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const stage = $('#stage'), R = Math.random, TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const LAST = 7, HOLD = 3600;
let cur = 1, busy = false, scene3d = null, factTimer = 0, fact = 0;

const facts = [
  ['100+', 'спектаклей, опер и балетов одел с головы до ног'],
  ['25', 'стран, где ставили его работы'],
  ['12', 'лет вёл «Модный приговор»'],
  ['10 000+', 'старинных нарядов и вещиц в\u00a0личной коллекции'],
];
function showFact(i) {
  clearTimeout(factTimer);
  if (cur !== 3) return;
  fact = i % facts.length;
  $('#cap').textContent = (scene3d ? '' : facts[fact][0] + ' ') + facts[fact][1];
  $$('#bars i').forEach((b, k) => {
    b.className = ''; void b.offsetWidth;
    b.className = k < fact ? 'done' : k === fact ? 'now' : '';
    b.style.setProperty('--t', HOLD + 'ms');
  });
  scene3d?.number(facts[fact][0], fact);
  factTimer = setTimeout(() => showFact(fact + 1), HOLD);
}

// letters of the show title try on a few typefaces before they settle
let looks = [];
$$('[data-w]').forEach(e => e.insertAdjacentHTML('afterbegin', [...e.dataset.w].map(l => `<u>${l}</u>`).join('')));
function dress() {
  looks.forEach(clearTimeout); looks = [];
  const all = $$('[data-w] u'); all.forEach(u => { u.className = ''; u.style.cssText = ''; });
  if (calm) return;
  const em = parseFloat(getComputedStyle(all[0]).fontSize), width = all.map(u => u.offsetWidth / em);
  const tries = ['Lobster', '"Playfair Display"', '"Poiret One"', '"Yeseva One"', ''];
  all.forEach((u, i) => {
    u.className = 'wait'; u.style.width = width[i] + 'em';
    tries.forEach((f, k) => looks.push(setTimeout(() => {
      const z = f ? .8 : 1; u.className = f ? '' : 'hit';
      u.style.cssText = `font-family:${f || 'inherit'};font-size:${z}em;width:${width[i] / z}em;line-height:${.86 / z};color:${f ? ['#ffc800', '#0b0b0b', '#fff', '#ffc800'][(k + i) % 4] : 'inherit'}`;
    }, 550 + i * 90 + k * 170)));
  });
}

function go(n, x, y) {
  if (busy) return;
  busy = true;
  const a = $('#s' + cur), b = $('#s' + n);
  a.classList.remove('on', 'in'); a.classList.add('out');
  b.style.setProperty('--x', x + 'px'); b.style.setProperty('--y', y + 'px');
  b.classList.add('on', 'in');
  cur = n;
  document.body.style.background = b.dataset.bg;
  $('meta[name=theme-color]').content = b.dataset.bg;
  b.focus({ preventScroll: true });
  scene3d?.enter(n);
  if (n === 4) dress(); else { looks.forEach(clearTimeout); }
  if (n === 3) showFact(0); else clearTimeout(factTimer);
  setTimeout(() => { a.classList.remove('out'); b.classList.remove('in'); busy = false; }, 900);
}
stage.addEventListener('click', e => {
  const q = stage.getBoundingClientRect(), b = e.target.closest('button');
  let x = e.clientX - q.left, y = e.clientY - q.top;
  if (b) {
    if (!e.detail) { const r = b.getBoundingClientRect(); x = r.right - 30 - q.left; y = r.top + r.height / 2 - q.top; }
    return go(cur % LAST + 1, x, y);
  }
  if (cur === 3) showFact(fact + 1);
  if (cur === 5) scene3d?.splash(x, y);
});

/* ---------- 3D and dots ---------- */
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

async function start() {
  const T = await import('three');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const { makeProps } = await import('./props.js?v=8');
  const [faceImg, posterImg] = await Promise.all([load('vassiliev.png'), load('poster.jpg')]);

  const gl = new T.WebGLRenderer({ canvas: $('#gl'), alpha: true, antialias: true });
  gl.toneMapping = T.NeutralToneMapping;
  const DPR = Math.min(devicePixelRatio || 1, 2.5);
  gl.setPixelRatio(DPR);
  const world = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 10, 6000);
  world.environment = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .03).texture;
  const sun = new T.DirectionalLight(0xffffff, 2.2); sun.position.set(-1, 1.6, 1.8); world.add(sun);

  let W = 1, H = 1;
  // slots in the page decide where 3D things sit; one unit is one css pixel
  const slot = id => {
    const e = $(id), s = e.parentElement, was = s.style.display; s.style.display = 'flex';
    const q = stage.getBoundingClientRect(), r = e.getBoundingClientRect(); s.style.display = was;
    return { x: r.left - q.left + r.width / 2 - W / 2, y: H / 2 - (r.top - q.top) - r.height / 2, w: r.width, h: r.height };
  };

  /* dotted skins: lobes of dot columns, big in the middle of each lobe */
  function skin(lobes, ground, ink, k = 1) {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
    const g = c.getContext('2d'); g.fillStyle = ground; g.fillRect(0, 0, 2048, 1024); g.fillStyle = ink;
    const lw = 2048 / lobes, cols = [[0, .125], [.205, .062], [-.205, .062], [.315, .036], [-.315, .036], [.39, .022], [-.39, .022], [.445, .013], [-.445, .013]];
    for (let l = 0; l < lobes; l++) for (const [off, r0] of cols) {
      const x = (l + .5 + off) * lw; let v = .03;
      while (v < .97) {
        const s = Math.sin(v * Math.PI), r = lw * r0 * k;
        const ry = r * s + .8;
        v += ry * 1.17 / 1024;
        g.beginPath(); g.ellipse(x, v * 1024, r, ry, 0, 0, TAU); g.fill();
        v += ry * 1.17 / 1024 + .001;
      }
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 8;
    return t;
  }
  const gloss = o => new T.MeshPhysicalMaterial({ roughness: .28, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .75, ...o });
  const ball = new T.SphereGeometry(1, 96, 64);
  const gold = new T.MeshStandardMaterial({ color: 0xe9e9ee, metalness: 1, roughness: .22 });

  /* baubles hang from a pivot above the screen and swing */
  function bauble(mat) {
    const pivot = new T.Group(), body = new T.Group(), s = new T.Mesh(ball, mat);
    const cap = new T.Mesh(new T.CylinderGeometry(.13, .15, .17, 40), gold); cap.position.y = 1.05;
    const ring = new T.Mesh(new T.TorusGeometry(.075, .016, 12, 32), gold); ring.position.y = 1.19;
    const cord = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 8), new T.MeshBasicMaterial({ color: 0xffffff }));
    body.add(s, cap, ring); pivot.add(body, cord); world.add(pivot);
    return { pivot, body, s, cord, x: 0, y: 900, r: 1, a: (R() - .5) * .3, w: 0, spin: .25, tx: 0, ty: 900, tr: 1, vy: 0 };
  }
  const yellow = bauble(gloss({ map: skin(12, '#ffc800', '#0b0b0b') }));
  const chrome = bauble(new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: .04 }));
  const black = bauble(gloss({ map: skin(10, '#0b0b0b', '#ffffff', .8) }));
  const red = bauble(gloss({ color: 0xd3100c, roughness: .15 }));
  const all = [yellow, chrome, black, red];
  function hang(b, x, y, r) { if (x == null) { b.ty = H * .5 + 420; return; } b.tx = x * W - W / 2; b.ty = H / 2 - y; b.tr = r; if (b.y > H * .5 + 300) { b.x = b.tx; b.r = r; b.w = (R() - .5) * 2.4; } }

  /* pumpkin */
  const LOBES = 11, pg = new T.SphereGeometry(1, 330, 120), pa = pg.attributes.position, uv = pg.attributes.uv;
  for (let i = 0; i < pa.count; i++) {
    const u = uv.getX(i), v = uv.getY(i), sv = Math.sin(v * Math.PI);
    const rib = Math.abs(Math.sin(u * LOBES * Math.PI)) ** .55, k = 1 - .17 * (1 - rib) * Math.min(1, sv * 1.6);
    let x = pa.getX(i) * k, y = pa.getY(i) * .8, z = pa.getZ(i) * k; const rho = Math.hypot(x, z);
    y -= .24 * Math.exp(-((rho / .3) ** 2)) * Math.sign(y);
    pa.setXYZ(i, x, y, z);
  }
  pg.computeVertexNormals();
  const pumpkin = new T.Group();
  pumpkin.add(new T.Mesh(pg, gloss({ map: skin(LOBES, '#ffc800', '#0b0b0b', 1.05), roughness: .2 })));
  const curve = new T.CatmullRomCurve3([[0, .5, 0], [0, .68, 0], [.03, .86, 0], [.13, 1.04, 0]].map(p => new T.Vector3(...p)));
  const stemMat = gloss({ map: skin(5, '#0b0b0b', '#ffc800', .9) });
  const sg = new T.TubeGeometry(curve, 40, .13, 32), sp = sg.attributes.position, tmp = new T.Vector3();
  for (let i = 0; i < sp.count; i++) { const t = Math.floor(i / 33) / 40, c = curve.getPointAt(t), f = 1 + 1.5 * (1 - t) ** 5 + .25 * t ** 4; tmp.fromBufferAttribute(sp, i).sub(c).multiplyScalar(f).add(c); sp.setXYZ(i, tmp.x, tmp.y, tmp.z); }
  sg.computeVertexNormals();
  const lid = new T.Mesh(new T.SphereGeometry(.15, 32, 16), stemMat); lid.scale.y = .25; lid.position.copy(curve.getPointAt(1)); lid.rotation.z = -.6;
  pumpkin.add(new T.Mesh(sg, stemMat), lid); world.add(pumpkin);
  const pk = { s: 0, ts: 0, v: 0, spin: 3 };

  /* one object per fact */
  const props = makeProps(T, gloss, new T.MeshStandardMaterial({ color: 0xf2f2f5, metalness: 1, roughness: .16 })).map(p => {
    const g = new T.Group(); p.o.position.y = -p.cy; g.add(p.o); g.visible = false; world.add(g);
    return Object.assign(p, { g, s: 0, ts: 0, v: 0, spin: 0, a: 0, x: 0, y: 0 });
  });
  function show(i) {
    const s = slot('#obj');
    props.forEach((p, k) => {
      const on = k === i && at === 3, size = Math.min(s.h * .93 / p.h, (W - 56) / p.w);
      if (on && !p.ts) { p.a = (p.yaw || 0) - (p.sway ? 1.6 : 2.6); p.spin = p.sway ? 0 : 7; p.t = 0; }
      p.ts = on ? size : 0; p.x = s.x; p.y = s.y;
    });
  }

  /* poster is a sheet of paper that drops in and settles */
  const pt = new T.Texture(posterImg); pt.colorSpace = T.SRGBColorSpace; pt.needsUpdate = true; pt.anisotropy = 8;
  const sheet = new T.PlaneGeometry(1, 1, 36, 36), sh0 = sheet.attributes.position.array.slice();
  const paper = new T.Mesh(sheet, new T.MeshBasicMaterial({ map: pt, side: T.DoubleSide, toneMapped: false })); world.add(paper);
  const pp = { t: 0, on: false, size: 300, x: 0, y: 0 };

  /* dots */
  const N = 13500, px = new Float32Array(N * 3), sz = new Float32Array(N), col = new Float32Array(N * 3);
  const vx = new Float32Array(N), vy = new Float32Array(N), tx = new Float32Array(N), ty = new Float32Array(N), ts = new Float32Array(N), tc = new Float32Array(N * 3);
  const kk = new Float32Array(N), wait = new Float32Array(N), fall = new Float32Array(N);
  for (let i = 0; i < N; i++) { kk[i] = 26 + R() * 50; px[i * 3] = (R() - .5) * 400; px[i * 3 + 1] = (R() - .5) * 800; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 1; }
  const order = Uint32Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i; i--) { const j = R() * (i + 1) | 0;[order[i], order[j]] = [order[j], order[i]]; }
  const dg = new T.BufferGeometry();
  dg.setAttribute('position', new T.BufferAttribute(px, 3)); dg.setAttribute('size', new T.BufferAttribute(sz, 1)); dg.setAttribute('tint', new T.BufferAttribute(col, 3));
  const dots = new T.Points(dg, new T.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { d: { value: DPR } },
    vertexShader: 'attribute float size;attribute vec3 tint;varying vec3 c;varying float s;uniform float d;void main(){c=tint;s=size*d+1.;gl_PointSize=size<.4?0.:s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 c;varying float s;void main(){float r=length(gl_PointCoord-.5)*s;float a=1.-smoothstep(s*.5-1.,s*.5,r);if(a<.01)discard;gl_FragColor=vec4(c,a);}',
  }));
  dots.frustumCulled = false; dots.renderOrder = 10; world.add(dots);

  const WHITE = [1, 1, 1], INK = [.043, .043, .043], RED = [.878, .125, .106];
  let used = 0;
  function put(k, x, y, s, c, w = 0, f = 0) { const i = order[k]; tx[i] = x; ty[i] = y; ts[i] = s; tc[i * 3] = c[0]; tc[i * 3 + 1] = c[1]; tc[i * 3 + 2] = c[2]; wait[i] = w; fall[i] = f; }
  function form(list, snow, big = 8, color = WHITE) {
    let k = 0; const n = Math.min(list.length, N - snow);
    for (; k < n; k++) { const p = list[k]; put(k, p[0], p[1], p[2], p[3], p[4] || 0); }
    for (let j = 0; j < snow; j++, k++) put(k, (R() - .5) * W, H / 2 - R() * (H - 90), 2 + R() ** 2 * big, color, R() * .4, 22 + R() * 45);
    used = k;
    for (; k < N; k++) { const i = order[k]; put(k, px[i * 3] + (R() - .5) * 260, px[i * 3 + 1] - 60 - R() * 200, 0, [tc[i * 3], tc[i * 3 + 1], tc[i * 3 + 2]], R() * .2); }
  }
  function sample(w, h, draw, step, pick) {
    const c = document.createElement('canvas'); c.width = Math.round(w / step); c.height = Math.round(h / step);
    const g = c.getContext('2d', { willReadFrequently: true }); g.scale(c.width / w, c.height / h); g.imageSmoothingQuality = 'high'; draw(g);
    const d = g.getImageData(0, 0, c.width, c.height).data, out = [];
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4, r = pick(d[i], d[i + 1], d[i + 2], d[i + 3] / 255); if (r) out.push([(x + .5) * w / c.width - w / 2, h / 2 - (y + .5) * h / c.height, r[0] * step, r[1]]); }
    return out;
  }
  function facePoints() {
    const s = slot('#face'), step = Math.sqrt(s.w * s.h * .64 / N), top = 14;
    const iw = Math.max(s.w * 1.14, (s.h - top) * faceImg.width / faceImg.height * 1.06), ih = iw * faceImg.height / faceImg.width;
    const list = sample(s.w, s.h, g => g.drawImage(faceImg, -iw * .06, s.h - ih + ih * .06 + Math.max(0, ih * .94 - s.h + 24), iw, ih), step, (r, g, b, a) => {
      if (a < .3) return null;
      const lum = (r * .3 + g * .59 + b * .11) / 255 / Math.max(a, .3), d = Math.min(1, Math.max(0, (.97 - lum) * 1.12)) ** 1.08;
      const hot = r > 90 && r > g * 2.9 && r > b * 2.4;
      return d < .06 ? null : [Math.sqrt(d) * 1.32 * a, hot ? RED : INK];
    });
    // the portrait runs to the bottom edge and leaves a clean margin around the button
    const q = stage.getBoundingClientRect(), b = $('#s2 .next').getBoundingClientRect(), m = 9, rr = 22 + m;
    const bx = b.left + b.width / 2 - q.left - W / 2, by = H / 2 - (b.top + b.height / 2 - q.top), bw = b.width / 2 + m - rr, bh = b.height / 2 + m - rr;
    const free = p => Math.hypot(Math.max(0, Math.abs(p[0] + s.x - bx) - bw), Math.max(0, Math.abs(p[1] + s.y - by) - bh)) > rr;
    return list.filter(p => !b.width || free(p)).map(p => [p[0] + s.x, p[1] + s.y, p[2], p[3], (1 - p[1] / s.h) * .28 + R() * .15]);
  }
  function wordPoints(text) {
    const s = slot('#num'), g0 = document.createElement('canvas').getContext('2d'), f = z => `700 ${z}px "Helvetica Neue",Helvetica,"Inter Tight",Arial,sans-serif`;
    g0.font = f(100); const m = g0.measureText(text), size = Math.min((s.w - 30) / m.width * 100, s.h * 1.18), step = Math.max(3.6, size / 46);
    return sample(s.w, s.h, g => { g.font = f(size); g.textBaseline = 'alphabetic'; g.fillText(text, 15, s.h / 2 + size * .36); }, step, (r, g, b, a) => a > .45 ? [.86, WHITE] : null)
      .map(p => [p[0] + s.x, p[1] + s.y, p[2], p[3], R() * .22]);
  }
  function heartPoints() {
    const s = slot('#heart'), z = Math.min(s.w * .84, s.h * .86), step = z / 38;
    return sample(z, z, g => { g.translate(z / 2, z / 2); g.beginPath(); for (let a = 0; a < TAU; a += .02) g.lineTo(z / 34 * 16 * Math.sin(a) ** 3, -z / 34 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2)); g.fill(); }, step, (r, g, b, a) => a > .5 ? [1, WHITE] : null)
      .map(p => { const e = 1 - Math.hypot(p[0], p[1] - z * .05) / z; return [p[0] + s.x, p[1] + s.y, p[2] * (.45 + .62 * e), p[3], Math.hypot(p[0], p[1]) / z * .7]; });
  }

  let at = 1, time = 0;
  function enter(n) {
    at = n; show(-1); pk.ts = 0; pp.on = false; dots.renderOrder = n === 4 ? -1 : 10;
    all.forEach(b => hang(b));
    if (n === 1) {
      const text = $('#s1 .type'), q = stage.getBoundingClientRect(), free = $('#s1').classList.contains('on') ? text.getBoundingClientRect().top - q.top : H * .58;
      const r = Math.min(W * .4, free * .33);
      hang(yellow, .68, free - r * .98, r); hang(chrome, .2, free * .43, r * .5); hang(black, .4, free * .15, r * .27); form([], 110);
    }
    if (n === 2) { hang(red, .84, Math.max(80, H * .13), W * .12); form(facePoints(), 0); }
    if (n === 4) { const s = slot('#post'); Object.assign(pp, { on: true, t: 0, size: Math.min(s.w - 36, s.h), x: s.x, y: s.y }); if (pp.size < W - 60) pp.x = 0; form([], 45, 5); }
    if (n === 5) { const s = slot('#pump'); pk.ts = Math.min(W * .36, H * .2); pk.py = s.y - s.h / 2 + pk.ts * .74; pk.spin = 7; form([], 0); used = 0; }
    if (n === 6) form([], 50, 4);
    if (n === 7) { hang(yellow, .87, H * .1, W * .1); hang(chrome, .1, H * .07, W * .065); form(heartPoints(), 50, 5); }
  }
  let spare = 0;
  function splash(x, y) {
    const c = [[.878, .125, .106], [1, 1, 1], [.043, .043, .043], [.07, .33, .8], [1, .45, .67]][spare / 14 % 5 | 0];
    for (let j = 0; j < 14; j++) {
      const i = order[spare++ % 1400], d = j ? 20 + R() * 95 : 0, a = R() * TAU;
      px[i * 3] = x - W / 2; px[i * 3 + 1] = H / 2 - y; sz[i] = 0; vx[i] = vy[i] = 0;
      tx[i] = x - W / 2 + Math.cos(a) * d; ty[i] = H / 2 - y + Math.sin(a) * d; ts[i] = j ? 6 + R() * 26 : 52; tc.set(c, i * 3); col.set(c, i * 3); wait[i] = j * .012; fall[i] = 0;
    }
  }

  /* the finger pushes dots away and spins things */
  const fin = { x: 9e9, y: 9e9, on: false, lx: 0 };
  const move = e => {
    const q = stage.getBoundingClientRect(), x = e.clientX - q.left - W / 2, y = H / 2 - (e.clientY - q.top);
    if (fin.on) { const dx = x - fin.lx; pk.spin += dx * .035; props.forEach(p => { p.spin += dx * .05; }); all.forEach(b => { b.w += dx * .006; b.spin += dx * .03; }); }
    fin.lx = x; fin.x = x; fin.y = y;
  };
  stage.addEventListener('pointerdown', e => { fin.on = false; move(e); fin.on = true; });
  stage.addEventListener('pointermove', move);
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) stage.addEventListener(t, () => { fin.on = false; fin.x = fin.y = 9e9; });

  function step(dt) {
    time += dt;
    const beat = at === 7 ? 1 + .05 * Math.max(0, Math.sin(time * 5.2)) ** 6 : 1, RR = 62, floor = H / 2 - ($("#s" + at + " .next").offsetTop || H - 82) + 4;
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      if (wait[i] > 0) { wait[i] -= dt; if (!calm) { px[j] += vx[i] * dt; px[j + 1] += vy[i] * dt; continue; } }
      if (fall[i]) { ty[i] -= fall[i] * dt * (calm ? 0 : 1); if (ty[i] < floor) { ty[i] = H / 2 + 12; px[j + 1] = ty[i]; vy[i] = 0; } }
      const gx = tx[i] + (fall[i] ? Math.sin(time * .9 + i) * 12 : 0), k = kk[i], c = 1.5 * Math.sqrt(k);
      const dx = px[j] - fin.x, dy = px[j + 1] - fin.y, dd = dx * dx + dy * dy;
      if (dd < RR * RR && at !== 5) { const m = Math.sqrt(dd) + .01, p = (1 - m / RR) * 5200 * dt; vx[i] += dx / m * p; vy[i] += dy / m * p; }
      vx[i] += ((gx - px[j]) * k - vx[i] * c) * dt; vy[i] += ((ty[i] - px[j + 1]) * k - vy[i] * c) * dt;
      if (calm) { px[j] = gx; px[j + 1] = ty[i]; } else { px[j] += vx[i] * dt; px[j + 1] += vy[i] * dt; }
      const e = Math.min(1, dt * 7); sz[i] += (ts[i] * beat - sz[i]) * e;
      col[j] += (tc[j] - col[j]) * e; col[j + 1] += (tc[j + 1] - col[j + 1]) * e; col[j + 2] += (tc[j + 2] - col[j + 2]) * e;
    }
    dg.attributes.position.needsUpdate = dg.attributes.size.needsUpdate = dg.attributes.tint.needsUpdate = true;

    const e = calm ? 1 : Math.min(1, dt * 4);
    for (const b of all) {
      b.x += (b.tx - b.x) * e; b.r += (b.tr - b.r) * e;
      b.vy += ((b.ty - b.y) * 42 - b.vy * 7) * dt; b.y += b.vy * dt; if (calm) b.y = b.ty;
      const top = H / 2 + 60, len = Math.max(20, top - b.y);
      b.w += (-Math.sin(b.a) * 9 - b.w * .35 + Math.sin(time * .8 + b.r) * .12) * dt; b.a += b.w * dt; b.a = Math.max(-.5, Math.min(.5, b.a));
      b.pivot.visible = b.y - b.r < H / 2 + 30; b.pivot.position.set(b.x, top, 0); b.pivot.rotation.z = b.a * .45;
      b.body.position.y = -len; b.body.scale.setScalar(b.r);
      const cl = Math.max(1, len - b.r * 1.26); b.cord.scale.set(.9, cl, .9); b.cord.position.y = -cl / 2;
      b.cord.material.color.set(at === 2 ? 0x0b0b0b : 0xffffff);
      b.spin += (.25 - b.spin) * dt * .8; b.s.rotation.y += b.spin * dt;
    }
    pk.v += ((pk.ts - pk.s) * 60 - pk.v * 8) * dt; pk.s = Math.max(0, pk.s + pk.v * dt);
    pumpkin.visible = pk.s > 1;
    if (pumpkin.visible) {
      pk.spin += (.35 - pk.spin) * dt * 1.4; pumpkin.rotation.set(.3, pumpkin.rotation.y + pk.spin * dt, 0, 'XYZ');
      pumpkin.position.set(W * .2, pk.py, 60); const q = pk.v / (pk.ts || 200) * .03; pumpkin.scale.set(pk.s * (1 - q), pk.s * (1 + q), pk.s * (1 - q));
    }
    for (const p of props) {
      p.v += ((p.ts - p.s) * (p.ts ? 70 : 140) - p.v * (p.ts ? 9 : 22)) * dt; p.s = Math.max(0, p.s + p.v * dt);
      p.g.visible = p.s > 1; if (!p.g.visible) { if (!p.ts) p.v = 0; continue; }
      p.t = (p.t || 0) + dt; p.tick?.(p.t);
      p.spin += p.sway ? ((p.yaw + Math.sin(time * .8) * .45 - p.a) * 14 - p.spin * 5) * dt : (.45 - p.spin) * dt * 2.2; p.a += p.spin * dt;
      p.g.rotation.set(p.tilt + Math.sin(time * 1.1) * .03, p.a, Math.sin(time * .9) * .04, 'XYZ');
      p.g.position.set(p.x, p.y + Math.sin(time * 1.6) * 3, 0); p.g.scale.setScalar(p.s);
    }
    paper.visible = pp.on;
    if (pp.on) {
      pp.t += dt; const k = calm ? 1 : 1 - Math.exp(-pp.t * 2.6), w = 1 - k, a = sheet.attributes.position;
      for (let i = 0; i < a.count; i++) { const x = sh0[i * 3], y = sh0[i * 3 + 1]; a.setZ(i, Math.sin(x * 5 + y * 3 + time * 2.4) * (.02 + w * .28)); }
      a.needsUpdate = true;
      paper.scale.setScalar(pp.size); paper.position.set(pp.x + w * 120, pp.y + w * H, 0);
      paper.rotation.set(w * 1.5, w * 2.2 + Math.sin(time * .9) * .07, w * -1.1 - .025);
    }
  }
  function size() {
    W = stage.clientWidth; H = stage.clientHeight; gl.setSize(W, H, false);
    cam.aspect = W / H; cam.position.z = H / 2 / Math.tan(cam.fov * Math.PI / 360); cam.updateProjectionMatrix();
    
    enter(at); if (at === 3) number(facts[fact][0], fact);
  }
  const number = (t, i) => { show(i); form(wordPoints(t), 0); };
  const api = { enter, splash, number };
  let last = performance.now();
  const ro = new ResizeObserver(size);
  await document.fonts.ready;
  at = cur; ro.observe(stage); size();
  // after the headline has slid in, place the baubles by its real position
  setTimeout(() => at === 1 && enter(1), 60);
  gl.setAnimationLoop(t => { const dt = Math.min(.1, (t - last) / 1000); last = t; const n = Math.ceil(dt / .02) || 1; for (let i = 0; i < n; i++) step(dt / n); gl.render(world, cam); });
  return api;
}
start().then(a => { scene3d = a; if (cur > 1) a.enter(cur); if (cur === 3) showFact(fact); }).catch(e => { console.error(e); document.body.classList.add('nogl'); if (cur === 3) showFact(fact); });
