// Glossy objects for the facts screen. Each fits a box about two units tall, centred on zero.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function makeProps(T, gloss, metal) {
  const RED = '#e0201b', YEL = '#ffc800', INK = '#0b0b0b', WHITE = '#ffffff';
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
  const cyl = (a, b, h, n = 64) => new T.CylinderGeometry(a, b, h, n);
  const texture = (w, h, draw, rx = 1, ry = 1) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
  };
  const smooth = (pts, n = 90) => new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], 0)), false, 'centripetal').getPoints(n).map(p => new T.Vector2(Math.max(0, p.x), p.y));
  const group = (...m) => { const g = new T.Group(); g.add(...m); return g; };

  /* gown with a pleated skirt */
  const gown = new T.LatheGeometry(smooth([[.27, .62], [.285, .5], [.27, .38], [.19, .2], [.17, .1], [.24, -.02], [.42, -.3], [.62, -.62], [.8, -.95]]), 260);
  const p = gown.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = Math.min(1, Math.max(0, (.08 - y) / 1.03)), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .13 * t ** .8 * Math.sin(a * 13), torso = 1 - .22 * (1 - t);
    p.setXYZ(i, p.getX(i) * k, y + .035 * t * Math.sin(a * 13), p.getZ(i) * k * torso);
  }
  gown.computeVertexNormals();
  const polka = texture(2048, 2048, (g, w, h) => {
    g.fillStyle = RED; g.fillRect(0, 0, w, h); g.fillStyle = WHITE;
    const rows = 19, cols = 26;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = (r + .5) / rows, big = .3 + .7 * v;   // v runs from the neckline to the hem
      g.beginPath(); g.ellipse((c + (r % 2) / 2 + .25) * w / cols, (1 - v) * h, w / cols * .27, h / rows * .3 * big, 0, 0, 7); g.fill();
    }
  });
  const dress = group(
    new T.Mesh(gown, gloss({ map: polka, side: T.DoubleSide, roughness: .22 })),
    mesh(new T.LatheGeometry(smooth([[0, .98], [.07, .97], [.085, .9], [.08, .8], [.15, .72], [.25, .66], [.27, .6]], 40).reverse(), 64), gloss({ color: WHITE })),
    mesh(new T.SphereGeometry(.055, 32, 16), metal, 0, 1.03),
    mesh(cyl(.2, .19, .06), gloss({ color: INK, roughness: .1 }), 0, .12),
  );
  dress.children[1].scale.z = .8; dress.children[3].scale.z = .84;

  /* suitcase */
  const dark = gloss({ color: '#191919', roughness: .3 }), caseBox = [1.85, 1.3, .56];
  const suitcase = group(mesh(new RoundedBoxGeometry(...caseBox, 8, .14), gloss({ color: YEL, roughness: .2 }), 0, -.12));
  for (const x of [-.56, .56]) {
    suitcase.add(mesh(new RoundedBoxGeometry(.15, 1.34, .6, 4, .06), dark, x, -.12));
    suitcase.add(mesh(new RoundedBoxGeometry(.21, .15, .05, 4, .02), metal, x, .22, .31));
  }
  const grip = new T.CatmullRomCurve3([[-.3, .5, 0], [-.28, .72, 0], [-.15, .79, 0], [.15, .79, 0], [.28, .72, 0], [.3, .5, 0]].map(v => new T.Vector3(...v)));
  suitcase.add(mesh(new T.TubeGeometry(grip, 60, .05, 20), dark));
  const disc = cyl(1, 1, .02, 48);
  for (const side of [1, -1]) for (const [x, y, r, c] of [[-.12, .1, .2, RED], [.2, -.2, .13, WHITE], [-.2, -.42, .15, INK], [.24, .24, .08, INK], [.22, -.55, .09, RED], [.71, -.35, .06, RED], [-.71, .2, .06, WHITE]]) {
    const d = mesh(disc, gloss({ color: c }), x * side, y - .02, .285 * side); d.scale.set(r, 1, r); d.rotation.x = Math.PI / 2; suitcase.add(d);
  }

  /* gavel */
  const redG = gloss({ color: RED, roughness: .16 }), head = new T.Mesh(new T.LatheGeometry(smooth([[0, .6], [.3, .59], [.35, .53], [.35, .4], [.29, .33], [.29, -.33], [.35, -.4], [.35, -.53], [.3, -.59], [0, -.6]], 120).reverse(), 80), redG);
  const bands = [.33, -.33].map(y => mesh(new T.TorusGeometry(.295, .03, 16, 80), metal, 0, y)); bands.forEach(b => b.rotation.x = Math.PI / 2);
  const top = group(head, ...bands); top.position.set(-.5, 0, 0);
  const handle = mesh(new T.LatheGeometry(smooth([[0, -.8], [.1, -.78], [.115, -.66], [.07, -.4], [.055, .2], [.075, .75], [.075, .8]], 60), 40), gloss({ color: WHITE, roughness: .2 }), .3, 0);
  handle.rotation.z = Math.PI / 2;
  const arm = group(top, handle); arm.position.set(.8, .12, 0);
  const hold = new T.Group(); top.position.x = -1.3; handle.position.x = -.5; hold.add(arm);
  const gavel = group(hold, mesh(cyl(.5, .54, .13), redG, -.53, -.62), mesh(cyl(.56, .56, .05), metal, -.53, -.71));

  /* top hat over striped glasses */
  const hatPts = smooth([[0, 1.02], [.46, 1.02], [.53, .97], [.49, .7], [.47, .42], [.49, .2], [.56, .15]], 80).concat(smooth([[.6, .14], [.8, .16], [.93, .24], [.95, .27], [.92, .22], [.8, .11], [.55, .08], [0, .09]], 60));
  const stripes = texture(512, 64, (g, w, h) => { g.fillStyle = INK; g.fillRect(0, 0, w, h); g.strokeStyle = WHITE; g.lineWidth = 9; for (let x = -64; x < w + 64; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, h); g.stroke(); } }, 2, 1);
  const frameMat = gloss({ map: stripes, roughness: .15 }), lensMat = new T.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .16, roughness: 0, clearcoat: 1 });
  const dandy = group(mesh(new T.LatheGeometry(hatPts, 120), gloss({ color: WHITE, roughness: .3, side: T.DoubleSide })), mesh(cyl(.497, .505, .17, 90), redG, 0, .3));
  for (const s of [-1, 1]) {
    const rim = mesh(new T.TorusGeometry(.3, .075, 24, 90), frameMat, s * .39, -.42, .34); rim.scale.set(1.06, .86, 1); dandy.add(rim);
    const lens = mesh(cyl(.29, .29, .02), lensMat, s * .39, -.42, .34); lens.rotation.x = Math.PI / 2; lens.scale.z = .86; dandy.add(lens);
    const leg = new T.CatmullRomCurve3([[s * .72, -.33, .33], [s * .76, -.33, .1], [s * .74, -.35, -.35], [s * .7, -.56, -.55]].map(v => new T.Vector3(...v)));
    dandy.add(mesh(new T.TubeGeometry(leg, 40, .045, 16), frameMat));
  }
  dandy.add(mesh(new T.TorusGeometry(.1, .05, 16, 40, Math.PI), frameMat, 0, -.4, .35));

  // w: width of the object in its own units, used to keep it inside the screen
  return [
    { o: dress, w: 1.8, h: 2.1, cy: .04, tilt: .1 },
    { o: suitcase, w: 1.95, h: 1.7, cy: -.02, tilt: .16, yaw: -.5 },
    { o: gavel, w: 2.2, h: 2.1, cy: .16, tilt: .2, yaw: .3, sway: true, tick: t => { const k = t % 1.5; hold.rotation.z = k < .16 ? -.52 + .62 * (k / .16) ** 2 : k < .3 ? .1 - .1 * Math.sin((k - .16) / .14 * Math.PI) : .1 - .62 * Math.min(1, (k - .3) / .7) ** 2 * (3 - 2 * Math.min(1, (k - .3) / .7)); } },
    { o: dandy, w: 1.95, h: 1.85, cy: .15, tilt: .13, yaw: -.35 },
  ];
}
