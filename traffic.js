/* Verkehr in der Nähe des eigenen Fahrers `me`: Motorini (Roller), Autos und ATAC-Gelenkbusse (orange) fahren auf der Strecke – Gegenverkehr links
   (Bahn −3,3 m), gleiche Richtung rechts (+3,3 m), Roller dicht am Rand (±2,6 m). Wenige Fahrzeuge in einem Fenster von ±420 m um `me.s`,
   die außerhalb neu hinter/vor dem Fahrer eingesetzt werden; Abstandsregelung je Bahn. Prozedurale Modelle (Blick nach +Z), Kind von `world`. */
(function () {
  const R = (a, b) => a + Math.random() * (b - a), PICK = a => a[Math.floor(Math.random() * a.length)];
  const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: .25 }, o));
  const mesh = (geo, mat, x, y, z, p) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m };
  const BLACK = M(0x151515, { roughness: .9, metalness: 0 }), GLASS = M(0x24323f, { roughness: .15, metalness: .5 }), LAMP = new THREE.MeshBasicMaterial({ color: 0xfff3c8 }), TAIL = new THREE.MeshBasicMaterial({ color: 0xc01818 });
  const CAR = [0xf2f2ee, 0xb82a2a, 0x5b6770, 0x2d4f86, 0xe0c13a, 0x1f1f22, 0xc9c9c4, 0x2f6b4f, 0x8e1f2f, 0x7a8590], SCOL = [0xf4f4f0, 0xc0392b, 0x222222, 0x3a6fb5, 0x6fb7a0, 0xe0a32a];
  const SILVER = M(0xb8bcc0, { roughness: .3, metalness: .8 }), PLATE = M(0xf6f6f0, { roughness: .6, metalness: 0 }), AMBER = new THREE.MeshBasicMaterial({ color: 0xffb020 }), CHROME = M(0xcfd2d6, { roughness: .2, metalness: .9 });
  const GLASS2 = GLASS.clone(); GLASS2.polygonOffset = true; GLASS2.polygonOffsetFactor = -2; GLASS2.polygonOffsetUnits = -2;

  /* Sammler: Teilgeometrien werden je Material zu EINEM Mesh verschmolzen (wenige Draw-Calls je Fahrzeug) */
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function Acc() {
    const parts = [];
    return {
      add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
        const g = geo.index ? geo.toNonIndexed() : geo.clone();
        _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); g.applyMatrix4(_m); parts.push([g, mat]);
      },
      box(w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) { this.add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz) },
      build() {
        const by = new Map();
        for (const [g, m] of parts) { let o = by.get(m); if (!o) by.set(m, o = { p: [], n: [], u: [] }); o.p.push(g.attributes.position.array); o.n.push(g.attributes.normal.array); o.u.push(g.attributes.uv.array) }
        const grp = new THREE.Group();
        for (const [m, o] of by) {
          const cat = a => { let n = 0; for (const x of a) n += x.length; const r = new Float32Array(n); let i = 0; for (const x of a) { r.set(x, i); i += x.length } return r };
          const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(cat(o.p), 3)); bg.setAttribute('normal', new THREE.BufferAttribute(cat(o.n), 3)); bg.setAttribute('uv', new THREE.BufferAttribute(cat(o.u), 2));
          const mesh = new THREE.Mesh(bg, m); mesh.castShadow = false; mesh.receiveShadow = true; grp.add(mesh);
        }
        return grp;
      }
    };
  }
  /* Seitenprofil [z,y] → Extrusion in Fahrzeugbreite (Profil-x = Fahrtrichtung +Z), leicht abgerundet */
  function extrudeSide(pts, W, bevel = .05) {
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(sh, { depth: W - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * .8, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, -(W - bevel * 2) / 2); g.rotateY(-Math.PI / 2); return g;
  }
  /* Ecken abrunden (Chaikin, geschlossener Umriss): weniger kantig/klobig */
  function chaikin(pts, it = 2) {
    for (let k = 0; k < it; k++) { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]) } pts = o }
    return pts;
  }
  const tyre = r => new THREE.CylinderGeometry(r, r, .24, 16).rotateZ(Math.PI / 2), hub = r => new THREE.CylinderGeometry(r * .62, r * .62, .26, 12).rotateZ(Math.PI / 2);

  /* ---- Autos: Fließheck (Panda/500), Limousine, SUV, Kastenwagen (je mit Seitenprofil, Glasband, Rädern, Stoßfängern, Lichtern, Kennzeichen, Spiegeln) ---- */
  const CARS = {
    hatch: { W: 1.68, r: .3, wz: [1.18, -1.18], bz: [1.92, -1.9], bodyY: .32, lampY: .72, belt: .98,
      body: [[-1.9, .32], [-1.92, .6], [-1.85, .88], [-1.5, .95], [-1.05, 1.38], [.25, 1.4], [.78, .98], [1.7, .9], [1.92, .7], [1.92, .32]],
      glass: [[-1.485, .98], [-1.095, 1.35], [.30, 1.37], [.79, .985]] },
    sedan: { W: 1.8, r: .32, wz: [1.38, -1.38], bz: [2.27, -2.25], bodyY: .32, lampY: .78, belt: 1.0,
      body: [[-2.25, .32], [-2.27, .65], [-2.2, .95], [-1.55, 1.0], [-1.1, 1.42], [.2, 1.44], [.85, 1.0], [2.0, .92], [2.27, .7], [2.27, .32]],
      glass: [[-1.532, 1.03], [-1.157, 1.38], [.272, 1.40], [.835, 1.02]] },
    suv: { W: 1.9, r: .35, wz: [1.35, -1.35], bz: [2.1, -2.1], bodyY: .38, lampY: .95, belt: 1.2,
      body: [[-2.1, .38], [-2.12, .85], [-2.05, 1.15], [-1.9, 1.68], [.35, 1.7], [.85, 1.15], [2.0, 1.0], [2.1, .8], [2.1, .38]],
      glass: [[-2.045, 1.22], [-1.93, 1.62], [.438, 1.62], [.82, 1.2]] },
    van: { W: 2.0, r: .34, wz: [1.65, -1.55], bz: [2.5, -2.5], bodyY: .4, lampY: .95, belt: 1.3,
      body: [[-2.5, .4], [-2.5, 2.0], [-2.4, 2.12], [1.2, 2.12], [1.55, 1.8], [1.9, 1.2], [2.45, 1.05], [2.5, .8], [2.5, .4]],
      glass: [[.35, 1.95], [1.305, 2.0], [1.84, 1.3], [.35, 1.3]] }
  };
  function buildCar() {
    const type = PICK(['hatch', 'hatch', 'sedan', 'sedan', 'suv', 'van']), C = CARS[type], A = Acc(), col = type === 'van' ? PICK([0xf2f2ee, 0xdcdcd6, 0x3a5f8a]) : PICK(CAR);
    const body = M(col, { roughness: .3, metalness: .55 }), W = C.W, fz = C.bz[0], rz = C.bz[1];
    if (type === 'van') { A.add(extrudeSide(chaikin(C.body, 2), W, .07), body); A.add(extrudeSide(C.glass, W + .025, 0), GLASS2) }
    else {   // flacher Unterbau in voller Breite + schmalere, abgerundete Fahrgastzelle mit Glasband (statt einer Vollbreiten-Platte)
      const g = C.glass, cx = g.reduce((s, p) => s + p[0], 0) / g.length, cy = g.reduce((s, p) => s + p[1], 0) / g.length, Wc = W * .84;
      const lower = C.body.map(p => [p[0], Math.min(p[1], C.belt)]).filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .02);
      const cab = g.map(p => [p[0] + Math.sign(p[0] - cx) * .08, p[1] > cy ? p[1] + .06 : C.belt - .05]);
      A.add(extrudeSide(chaikin(lower, 2), W, .09), body);
      A.add(extrudeSide(chaikin(cab, 1), Wc, .05), body);
      A.add(extrudeSide(g, Wc + .03, 0), GLASS2);
    }
    for (const [z, k] of [[C.wz[0], 0], [C.wz[1], 1]]) for (const sx of [-1, 1]) { A.add(tyre(C.r), BLACK, sx * (W / 2 - .12), C.r, z); A.add(hub(C.r), SILVER, sx * (W / 2 - .12), C.r, z) }
    A.box(W - .06, .17, .14, BLACK, 0, C.bodyY + .1, fz - .03); A.box(W - .06, .17, .14, BLACK, 0, C.bodyY + .1, rz + .03);     // Stoßfänger
    A.box(.6, .14, .04, BLACK, 0, C.lampY - .1, fz + .02);                                                               // Kühlergrill
    for (const sx of [-1, 1]) {
      A.box(.3, .12, .06, LAMP, sx * (W / 2 - .3), C.lampY, fz); A.box(.3, .1, .06, TAIL, sx * (W / 2 - .28), C.lampY + .05, rz);          // Scheinwerfer / Rückleuchten
      A.box(.12, .09, .16, body, sx * (W / 2 + .06), C.belt + .02, C.glass[2][0] * .55 + C.glass[3][0] * .45 - .1);                       // Außenspiegel
    }
    A.box(.5, .12, .02, PLATE, 0, C.lampY - .25, fz + .03); A.box(.5, .12, .02, PLATE, 0, C.lampY - .2, rz - .03);          // Kennzeichen
    if (col === 0xf2f2ee && type !== 'van' && Math.random() < .5) A.box(.5, .12, .22, AMBER, 0, C.body[5][1] + .08, (C.glass[2][0] + C.glass[1][0]) / 2);   // Taxi-Schild
    return { g: A.build(), len: fz - rz, lane: 3.3, vmin: 7, vmax: 12, hw: W / 2, h: Math.max(...C.body.map(p => p[1])) };
  }

  /* ---- ATAC-Gelenkbus (18 m, orange): Fensterband mit Türen, Radkästen, Dachklimaanlagen, Zielanzeige, Spiegel, Gelenkbalg ---- */
  let busTex = null, busFront = null;
  function busTextures() {
    if (busTex) return;
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#ee6a1f'; g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#c9540f'; g.fillRect(0, 112, 512, 16);
    g.fillStyle = '#2a3846'; g.fillRect(0, 16, 512, 54);
    g.fillStyle = '#86a6bd'; for (let x = 6; x < 512; x += 64) g.fillRect(x, 20, 54, 46);
    for (const x of [150, 330]) { g.fillStyle = '#d6580f'; g.fillRect(x, 12, 50, 100); g.fillStyle = '#9cbad0'; g.fillRect(x + 4, 20, 19, 80); g.fillRect(x + 27, 20, 19, 80); g.fillStyle = '#7a3a12'; g.fillRect(x + 23, 20, 4, 80) }   // Falttüren
    g.fillStyle = '#fff'; g.font = 'bold 20px Arial,sans-serif'; g.fillText('ATAC', 44, 100); g.fillText('ROMA', 400, 100);
    g.fillStyle = '#fff'; g.fillRect(0, 72, 512, 3);
    busTex = new THREE.CanvasTexture(c); busTex.colorSpace = THREE.SRGBColorSpace; busTex.anisotropy = 4;
    const f = document.createElement('canvas'); f.width = f.height = 128; const h = f.getContext('2d');
    h.fillStyle = '#ee6a1f'; h.fillRect(0, 0, 128, 128); h.fillStyle = '#2a3846'; h.fillRect(8, 14, 112, 62); h.fillStyle = '#86a6bd'; h.fillRect(12, 18, 50, 54); h.fillRect(66, 18, 50, 54);
    h.fillStyle = '#fff'; h.fillRect(0, 4, 128, 6); h.fillStyle = '#c9540f'; h.fillRect(0, 108, 128, 20);
    h.fillStyle = '#fff6cf'; h.fillRect(8, 86, 22, 12); h.fillRect(98, 86, 22, 12); h.fillStyle = '#222'; h.fillRect(46, 90, 36, 14);
    busFront = new THREE.CanvasTexture(f); busFront.colorSpace = THREE.SRGBColorSpace;
  }
  function buildBus() {
    busTextures();
    const A = Acc(), side = M(0xffffff, { roughness: .5, metalness: .2 }); side.map = busTex;
    const front = M(0xffffff, { roughness: .5, metalness: .2 }); front.map = busFront;
    const orange = M(0xee6a1f, { roughness: .5, metalness: .2 }), roof = M(0xe4e4e0, { roughness: .7, metalness: .1 }), grey = M(0x8c9094, { roughness: .6, metalness: .3 }), bell = M(0x2b2b2b, { roughness: .95, metalness: 0 });
    const H = 2.65, Y = .4 + H / 2, HW = 1.275;
    const section = (z0, z1) => {                                                              // Aufbau von z0 (hinten) bis z1 (vorn)
      const len = z1 - z0, zc = (z0 + z1) / 2;
      A.add(new THREE.PlaneGeometry(len, H), side, HW, Y, zc, 0, Math.PI / 2, 0);                // rechte Seite
      A.add(new THREE.PlaneGeometry(len, H), side, -HW, Y, zc, 0, -Math.PI / 2, 0);              // linke Seite
      A.add(new THREE.PlaneGeometry(2.55, len), roof, 0, .4 + H, zc, -Math.PI / 2, 0, 0);        // Dach
      A.add(new THREE.PlaneGeometry(2.55, len), BLACK, 0, .4, zc, Math.PI / 2, 0, 0);            // Boden
      return zc;
    };
    section(.4, 9.0); section(-9.0, -1.0);
    A.add(new THREE.PlaneGeometry(2.55, H), front, 0, Y, 9.0, 0, 0, 0);                         // Front
    A.add(new THREE.PlaneGeometry(2.55, H), orange, 0, Y, -9.0, 0, Math.PI, 0);                 // Heck
    A.box(2.4, .22, .16, BLACK, 0, .52, 9.04); A.box(2.4, .22, .16, BLACK, 0, .52, -9.04);       // Stoßfänger
    A.box(1.4, .2, .05, AMBER, 0, 2.78, 9.03);                                                  // Zielanzeige (leuchtet)
    A.box(1.3, .5, .03, GLASS, 0, 2.2, -9.02); for (const sx of [-1, 1]) A.box(.22, .16, .05, TAIL, sx * .95, 1.1, -9.03); A.box(.5, .12, .02, PLATE, 0, .85, -9.04);   // Heckscheibe, Rückleuchten, Kennzeichen
    A.box(.5, .12, .02, PLATE, 0, .85, 9.05);
    for (const sx of [-1, 1]) { A.box(.05, .6, .05, grey, sx * 1.45, 2.4, 8.85); A.box(.18, .4, .05, BLACK, sx * 1.55, 2.4, 8.85) }   // Spiegel
    for (const z of [7.2, 4.6, 1.6]) A.box(1.7, .26, 2.0, grey, 0, 3.18, z);                  // Dachklimaanlagen
    A.box(1.4, .22, 1.8, grey, 0, 3.17, -6.4); A.box(1.2, .2, 1.5, grey, 0, 3.16, -3.0);
    A.box(2.3, 2.6, 1.4, bell, 0, Y, -.3);                                                      // Gelenkbalg + Rippen
    for (let k = 0; k < 6; k++) A.box(2.42, 2.7, .07, M(0x1c1c1c, { roughness: .95, metalness: 0 }), 0, Y, -.85 + k * .22 + .0);
    A.box(2.55, .12, 1.5, roof, 0, 3.08, -.3);                                                  // Drehkranz-Abdeckung
    for (const z of [7.0, 2.3, -6.0]) for (const sx of [-1, 1]) {
      A.add(tyre(.5).scale(1.4, 1, 1), BLACK, sx * 1.15, .5, z); A.add(hub(.5).scale(1.3, 1, 1), SILVER, sx * 1.15, .5, z);
      A.box(.04, 1.15, 1.25, BLACK, sx * 1.285, .75, z);                                         // Radkasten
    }
    return { g: A.build(), len: 18, lane: 3.5, vmin: 6, vmax: 9, hw: 1.3, h: 3.3 };
  }

  /* ---- Motorino (Vespa-Stil): extrudierter Rumpf mit Beinschild, Scheinwerfer, Lenker, Gabel, Rädern, Auspuff, Fahrer mit Helm (manchmal Sozius) ---- */
  const VESPA = [[-.6, .3], [-.62, .55], [-.4, .72], [-.05, .72], [0, .45], [.1, .3], [.34, .3], [.42, .6], [.48, .98], [.55, .98], [.57, .62], [.52, .3], [.4, .24], [-.4, .24]];
  function buildScooter() {
    const A = Acc(), col = PICK(SCOL), body = M(col, { roughness: .3, metalness: .5 }), pass = Math.random() < .25;
    const jacket = M(PICK([0x222222, 0x3a3a55, 0x8a2a2a, 0xdddddd, 0x4a6a3a]), { roughness: .9, metalness: 0 }), pants = M(0x2f3a4a, { roughness: .9, metalness: 0 }), skin = M(0xd9a982, { roughness: .8, metalness: 0 });
    const helm = M(PICK([0xf4f4f0, 0x222222, 0xc0392b, 0xe0a32a]), { roughness: .25, metalness: .2 });
    A.add(extrudeSide(VESPA, .34, .03), body);
    A.box(.28, .09, .52, BLACK, 0, .77, -.24);                                                    // Sitzbank
    if (!pass && Math.random() < .35) { A.box(.34, .3, .38, body, 0, .98, -.62); A.box(.36, .04, .4, BLACK, 0, 1.14, -.62) }   // Topcase
    A.box(.44, .14, .2, body, 0, 1.02, .5);                                                       // Lenkerverkleidung
    A.add(new THREE.CylinderGeometry(.016, .016, .7, 6).rotateZ(Math.PI / 2), BLACK, 0, 1.1, .46);   // Lenkstange
    A.add(new THREE.SphereGeometry(.1, 10, 8), LAMP, 0, 1.0, .6, 0, 0, 0, 1, 1, .6);              // Scheinwerfer
    A.add(new THREE.CylinderGeometry(.015, .015, .85, 6), BLACK, 0, .58, .6, .17, 0, 0);           // Gabel
    A.box(.1, .04, .3, body, 0, .46, .64);                                                        // Kotflügel
    A.box(.12, .06, .03, TAIL, 0, .6, -.64);                                                      // Rücklicht
    A.add(new THREE.CylinderGeometry(.04, .035, .45, 8).rotateX(Math.PI / 2), SILVER, .16, .3, -.42);  // Auspuff
    for (const z of [.68, -.6]) { A.add(tyre(.2).scale(.55, 1, 1), BLACK, 0, .2, z); A.add(hub(.2).scale(.5, 1, 1), SILVER, 0, .2, z) }
    for (const sx of [-1, 1]) { A.box(.02, .12, .02, BLACK, sx * .28, 1.2, .46); A.box(.1, .07, .02, CHROME, sx * .28, 1.28, .46) }   // Spiegel
    const rider = (z, lean) => {                                                                  // Fahrer/Sozius: Rumpf, Kopf mit Helm + Visier, Arme, Beine
      A.box(.36, .52, .22, jacket, 0, 1.12, z, .12 * lean); A.add(new THREE.SphereGeometry(.14, 10, 8), helm, 0, 1.55, z + .04);
      A.box(.2, .06, .05, GLASS, 0, 1.55, z + .17);
      for (const sx of [-1, 1]) {
        if (lean) A.box(.09, .09, .62, jacket, sx * .21, 1.17, z + .26, .25);
        A.box(.12, .12, .46, pants, sx * .14, .84, z + .22); A.box(.1, .46, .11, pants, sx * .14, .55, z + .46, -.12);
        A.box(.1, .06, .2, BLACK, sx * .14, .31, z + .52);
      }
    };
    rider(pass ? -.08 : -.2, 1); if (pass) rider(-.5, 0);
    return { g: A.build(), len: 1.9, lane: 2.6, vmin: 8, vmax: 13, hw: .4, h: 1.75 };
  }

  const V = [], N = { car: 6, sc: 5, bus: 2 };
  window.EURVEH = V;                                                 // für die Kamera (Hebung über Hindernisse)
  let grp = null, last = null;
  function spawn(v, init) {
    const T = (typeof TLEN !== 'undefined' ? TLEN : 1000) - 5, s0 = me.s;
    if (!v.dir) v.dir = (V.indexOf(v) % 2) ? -1 : 1;
    let s;
    if (init) { do { s = s0 + R(-350, 350) } while (Math.abs(s - s0) < 40) }
    else s = v.dir > 0 ? s0 - R(120, 380) : s0 + R(150, 420);          // gleiche Richtung kommt von hinten, Gegenverkehr von vorn
    v.s = Math.max(5, Math.min(T, s)); v.v = R(v.vmin, v.vmax); v.off = 0;
  }
  function make() {
    for (const v of V) if (v.g.parent) v.g.parent.remove(v.g);
    V.length = 0; grp = new THREE.Group(); world.add(grp);
    const list = []; for (const k in N) for (let i = 0; i < N[k]; i++) list.push(k);
    list.forEach((k, i) => { const m = k === 'bus' ? buildBus() : k === 'car' ? buildCar() : buildScooter(); m.g.rotation.order = 'YXZ'; m.dir = i % 2 ? -1 : 1; m.g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true } }); grp.add(m.g); V.push(m); spawn(m, true) });
  }
  function loop(now, dt0) {
    if (typeof me === 'undefined' || !me || typeof world === 'undefined' || !world || typeof state !== 'undefined' && state === 'menu') return;
    const dt = dt0 || .016;   // Takt vom Hauptschleifenaufruf (vor dem Rendern) → keine Ruckler durch Nachlaufen um ein Bild
    if (!grp || grp.parent !== world) make();
    if (typeof paused !== 'undefined' && paused) return;
    const T = TLEN - 5;
    for (const v of V) {                                              // Abstandsregelung: hinter dem Vordermann der gleichen Bahn bleiben
      let tv = v.v0 || (v.v0 = v.v), brake = false;
      for (const u of V) if (u !== v && u.dir === v.dir && u.lane === v.lane) { const d = (u.s - v.s) * v.dir, gap = (v.len + u.len) / 2 + 5; if (d > 0 && d < gap + 6) tv = Math.min(tv, d < gap ? u.v * .8 : u.v) }
      /* Fahrer (du + KI) sind Hindernisse: seitlich ausweichen (Spur verschieben), reicht der Platz nicht, bremsen – keine Überschneidung von Verkehr und Fahrern */
      const base = v.dir > 0 ? v.lane : -v.lane, pos = base + (v.off || 0); let want = base;
      if (typeof ents !== 'undefined') for (const r of ents) {
        const ds = (r.s - v.s) * v.dir, appr = v.v - r.v * v.dir, win = v.len / 2 + 8 + Math.max(0, appr) * 1.5;
        if (ds < -(v.len / 2 + 3) || ds > win) continue;
        const clr = v.hw + .8;
        if (Math.abs(pos - r.lat) >= clr && Math.abs(want - r.lat) >= clr) continue;
        const sg = pos >= r.lat ? 1 : -1, dp = Math.max(-5.3, Math.min(5.3, r.lat + sg * (clr + .15)));
        want = dp; if (Math.abs(dp - r.lat) < clr - .1 && ds > -(v.len / 2)) brake = true;     // kein Platz zum Ausweichen → anhalten
      }
      v.off = (v.off || 0) + (want - base - (v.off || 0)) * Math.min(1, dt * 3);
      if (brake) v.v = Math.max(0, v.v - 7 * dt); else v.v += (tv - v.v) * Math.min(1, dt * 1.5);
      v.s += v.dir * v.v * dt;
      if (Math.abs(v.s - me.s) > 450 || v.s < 5 || v.s > T) { spawn(v, false); v.v0 = v.v }
      const f = tf(v.s), lat = (v.dir > 0 ? v.lane : -v.lane) + (v.off || 0);
      v.g.position.set(f.x + lat * f.rx, f.yr + .14, f.z + lat * f.rz);
      v.g.rotation.y = Math.atan2(f.tx * v.dir, f.tz * v.dir); v.g.rotation.x = -Math.atan(f.grade) * v.dir;
    }
  }
  (window.EURTICK = window.EURTICK || []).push(loop);
})();
