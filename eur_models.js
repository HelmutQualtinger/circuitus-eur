/* Detaillierte Wahrzeichen des Viertels EUR (Roma): Colosseo Quadrato (Palazzo della Civiltà Italiana), Basilica dei Santi Pietro e Paolo,
   Obelisco Marconi, Roma Convention Center „La Nuvola“, Palazzo dei Congressi, Palazzo dello Sport (Nervi), „Il Fungo“ (Torre Piezometrica).
   Prozedurale three.js-Modelle, an echten Geo-Koordinaten platziert. Benötigt aus index.html: SC, hAt, add. */
const EURLM = [];
(function () {
  const KXv = 111320 * Math.cos(41.830 * Math.PI / 180), KYv = 110574;
  function geo(lat, lon) {                       // wie data/process.py: (lat,lon) -> Szenenkoordinaten (keine Drehung: X = Ost, Z = Süd)
    const [LA0, LO0] = SC.origin, C = SC.center, D = SC.axis;
    const x = (lon - LO0) * KXv - C[0], z = -(lat - LA0) * KYv - C[1];
    return [x * D[1] - z * D[0], x * D[0] + z * D[1]];
  }
  const tex = (w, h, fn, rx = 1, ry = 1) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    t.anisotropy = 4; if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t;
  };
  const noise = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = 128 + (Math.random() - .5) * 90; g.fillStyle = `rgba(${v},${v},${v},${a})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5) } };
  const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o));
  const TRAV = '#f6f3ec';                         // weißer Marmor

  /* ------------------------------------------------------------------ Texturen */
  function travertine(rx, ry) {
    return tex(256, 256, (g, w, h) => {
      g.fillStyle = TRAV; g.fillRect(0, 0, w, h); noise(g, w, h, 6000, .1);
      for (let i = 0; i < 6; i++) { g.strokeStyle = `rgba(130,125,115,${.06 + .06 * Math.random()})`; g.lineWidth = 1 + Math.random() * 1.5; g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (Math.random() - .5) * 80; y += 10 + Math.random() * 50; g.lineTo(x, y) } g.stroke() }
      g.strokeStyle = 'rgba(170,165,150,.35)'; g.lineWidth = 1;
      for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke() }
    }, rx, ry);
  }
  /* Fassade des Colosseo Quadrato: 6 Geschosse × 9 Rundbögen (Reihe von unten) */
  function arcadeFacade() {
    return tex(1024, 1024, (g, w, h) => {
      g.fillStyle = TRAV; g.fillRect(0, 0, w, h); noise(g, w, h, 26000, .16);
      const rows = 6, cols = 9, rh = h / rows, cw = w / cols;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = c * cw + cw * .16, ww = cw * .68, yb = (r + 1) * rh - rh * .1, top = r * rh + rh * .16, rad = ww / 2;
        const gr = g.createLinearGradient(0, top, 0, yb); gr.addColorStop(0, '#201810'); gr.addColorStop(1, '#4a3b2a');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x, yb); g.lineTo(x, top + rad); g.arc(x + rad, top + rad, rad, Math.PI, 0); g.lineTo(x + ww, yb); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(175,155,115,.95)'; g.lineWidth = 5; g.stroke();
      }
      g.fillStyle = 'rgba(160,140,100,.9)'; for (let r = 1; r < rows; r++) g.fillRect(0, r * rh - 4, w, 5);
    });
  }
  function inscription(txt, w, h, fs) {
    return tex(w, h, (g, W, H) => {
      g.fillStyle = TRAV; g.fillRect(0, 0, W, H); noise(g, W, H, 3000, .15);
      g.fillStyle = '#4a3d2b'; g.font = `bold ${fs}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, H / 2 + 2);
    });
  }
  function reliefTex() {
    return tex(128, 256, (g, w, h) => {
      g.fillStyle = '#ece6d8'; g.fillRect(0, 0, w, h); noise(g, w, h, 2500, .12);
      g.strokeStyle = 'rgba(120,110,90,.5)'; g.lineWidth = 2;
      for (let y = 8; y < h; y += 22) { g.strokeRect(10, y, w - 20, 16); g.beginPath(); g.moveTo(14, y + 8); for (let x = 14; x < w - 14; x += 6) g.lineTo(x, y + 8 + Math.sin(x * .5 + y) * 4); g.stroke() }
    });
  }
  function copperTex() {
    return tex(128, 128, (g, w, h) => {
      g.fillStyle = '#7c8f86'; g.fillRect(0, 0, w, h); noise(g, w, h, 2000, .15);
      g.strokeStyle = 'rgba(40,55,50,.45)'; g.lineWidth = 2; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke() }
    });
  }

  /* ------------------------------------------------------------------ Hilfen */
  const hseg = (a, b, c) => Math.max(a, Math.min(b, c));
  function box(g, w, h, d, x, y, z, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); return m }
  function cyl(g, rt, rb, h, y, mat, seg = 40, open = false, x = 0, z = 0) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), mat); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); return m }
  function column(g, x, y, z, r, h, mat) { cyl(g, r * .9, r, h, y, mat, 14, false, x, z); box(g, r * 3, r * .5, r * 3, x, y + h, z, mat) }   // Säule mit Abakus
  function sampleGround(x, z, r) { let s = hAt(x, z), n = 1, mn = s; for (let a = 0; a < 8; a++) { const v = hAt(x + Math.cos(a * .785) * r, z + Math.sin(a * .785) * r); s += v; n++; mn = Math.min(mn, v) } return { avg: s / n, min: mn } }
  function site(name, lat, lon, rotDeg, radius, build, view, height) {
    const [x, z] = geo(lat, lon), gs = sampleGround(x, z, radius * .5), y = gs.avg;
    const root = new THREE.Group(); root.position.set(x, y, z); root.rotation.y = rotDeg * Math.PI / 180;
    const stone = M({ color: 0xcfc3a5, roughness: 1 });
    const sr = Math.max(14, Math.min(radius * .8, (typeof distTrack === 'function' ? distTrack(x, z) : 1e9) - 5));   // Sockel nie bis an die Strecke: Straße führt sonst über/durch den Sockel
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(sr, sr, 14, 32), stone); sk.position.y = -7 + .05; sk.receiveShadow = true; root.add(sk);   // Fundament-Sockel: kein Spalt an Hängen
    build(root); add(root);
    EURLM.push({ name, x, y, z, h: height, v: view, rot: rotDeg * Math.PI / 180 });
  }

  /* ------------------------------------------------------------------ Marmor-Hilfen */
  const MAR = (rx, ry, o) => M(Object.assign({ map: travertine(rx, ry), color: 0xffffff, roughness: .3, metalness: .06, emissive: 0x34302a, emissiveIntensity: .3 }, o));
  const DARK = () => M({ color: 0x1d1a17, roughness: 1 });
  const GLASS = () => M({ color: 0x1f2a36, roughness: .2, metalness: .3 });
  function archShape(w, h) { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0); s.closePath(); return s }
  function archFrameGeo(w, h, depth, border) { const o = archShape(w + border * 2, h + border); o.holes.push(archShape(w, h)); return new THREE.ExtrudeGeometry(o, { depth, bevelEnabled: false }) }
  function inst(g, geo, mat, ms) { const m = new THREE.InstancedMesh(geo, mat, ms.length); ms.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = m.receiveShadow = true; g.add(m); return m }
  const _d = new THREE.Object3D();
  const mat4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => { _d.position.set(x, y, z); _d.rotation.set(0, ry, 0); _d.scale.set(sx, sy, sz); _d.updateMatrix(); return _d.matrix.clone() };
  /* Bogenfenster mit Marmorrahmen: Liste [x,y,z,ry] (y = Unterkante, +Z lokal = nach außen) */
  function archWindows(g, list, w, h, frameMat) {
    const fr = archFrameGeo(w, h, .9, .4), gl = new THREE.ShapeGeometry(archShape(w, h));
    inst(g, fr, frameMat, list.map(([x, y, z, ry]) => mat4(x, y, z, ry)));
    inst(g, gl, GLASS(), list.map(([x, y, z, ry]) => mat4(x + Math.sin(ry) * .05, y, z + Math.cos(ry) * .05, ry)));
  }

  /* ------------------------------------------------------------------ Colosseo Quadrato (Palazzo della Civiltà Italiana, 68 m, weißer Marmor) */
  function buildCivilta(g) {
    const S = 58, H = 60, Y0 = 2.2, BW = S / 9;               // Grundriss 58 × 58 m, 6 Arkadengeschosse × 9 Bögen je Seite
    const st = MAR(6, 1), wall = MAR(4, 4), fm = MAR(1, 1), dk = DARK();
    for (let k = 0; k < 4; k++) box(g, S + 26 - k * 5, .55, S + 26 - k * 5, 0, k * .55, 0, st);   // breite Freitreppe
    box(g, S, H, S, 0, Y0, 0, wall);
    const frame = archFrameGeo(4.4, 7.4, 1.3, .45), hole = new THREE.ShapeGeometry(archShape(4.4, 7.4));
    const figB = new THREE.CapsuleGeometry(.34, 1.5, 3, 8), figH = new THREE.SphereGeometry(.3, 8, 6), ped = new THREE.BoxGeometry(1.3, .9, 1.3);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, fg = new THREE.Group(); fg.rotation.y = a; g.add(fg);
      const F = [], D = [], P = [], B = [], Hd = [];
      for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) {
        const x = -S / 2 + BW * (c + .5), y = Y0 + r * 10 + 1.2;
        F.push(mat4(x, y, S / 2)); D.push(mat4(x, y, S / 2 + .04));
        if (r === 0) { P.push(mat4(x, y + .45, S / 2 + .45)); B.push(mat4(x, y + 2.1, S / 2 + .45)); Hd.push(mat4(x, y + 3.35, S / 2 + .45)) }   // Statue im Erdgeschoss-Bogen
      }
      inst(fg, frame, fm, F); inst(fg, hole, dk, D); inst(fg, ped, st, P); inst(fg, figB, fm, B); inst(fg, figH, fm, Hd);
      for (let r = 1; r < 6; r++) box(fg, S + .8, .55, .9, 0, Y0 + r * 10 - .3, S / 2 + .25, st);    // Geschossgesimse
      for (const sx of [-1, 1]) box(fg, 2.2, H, .7, sx * (S / 2 - 1.1), Y0, S / 2 + .1, st);        // Eckpfeiler
    }
    box(g, S + 2.2, 1.2, S + 2.2, 0, Y0 + H, 0, st); box(g, S + 1.6, .7, S + 1.6, 0, Y0 + H + 1.2, 0, st); box(g, S - 1, 4.6, S - 1, 0, 3.8 + H + .1, 0, st);   // Hauptgesims + Attika
    box(g, S + .6, .5, S + .6, 0, 3.8 + H + 4.7, 0, st);
    const txt = ['UN POPOLO DI POETI', 'DI ARTISTI DI EROI DI SANTI', 'DI PENSATORI DI SCIENZIATI', 'DI NAVIGATORI DI TRASMIGRATORI'];
    for (let k = 0; k < 4; k++) {                           // Inschrift um die Attika (Nord/Ost/Süd/West)
      const p = new THREE.Mesh(new THREE.PlaneGeometry(S - 6, 3.2), new THREE.MeshStandardMaterial({ map: inscription(txt[k], 1024, 64, 44), roughness: .5 }));
      const a = k * Math.PI / 2; p.position.set(Math.sin(a) * (S / 2 - .48), 3.8 + H + 2.4, Math.cos(a) * (S / 2 - .48)); p.rotation.y = a; g.add(p);
    }
    // Dioskuren-Gruppen an den Ecken der Freitreppe (Pferd + Figur auf Sockel)
    const hm = MAR(1, 1, { roughness: .4 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const gg = new THREE.Group(); gg.position.set(sx * (S / 2 + 5.5), 2.2, sz * (S / 2 + 5.5)); gg.rotation.y = Math.atan2(sx, sz);
      box(gg, 4, 2.2, 7, 0, 0, 0, st);
      const horse = new THREE.Mesh(new THREE.CapsuleGeometry(.75, 2.4, 3, 8), hm); horse.rotation.x = Math.PI / 2; horse.position.set(0, 3.6, 0); gg.add(horse);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(.35, .6, 2, 6), hm); neck.position.set(0, 4.9, 1.7); neck.rotation.x = -.5; gg.add(neck);
      for (const [lx, lz] of [[-.4, 1.1], [.4, 1.1], [-.4, -1.1], [.4, -1.1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.16, .22, 2.2, 5), hm); l.position.set(lx, 2.2 + 1.1, lz); gg.add(l) }
      const fig = new THREE.Mesh(new THREE.CylinderGeometry(.4, .55, 3.6, 7), hm); fig.position.set(.2, 4.2, -2.4); gg.add(fig);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(.42, 8, 6), hm); hd.position.set(.2, 6.3, -2.4); gg.add(hd);
      gg.traverse(o => { if (o.isMesh) o.castShadow = true }); g.add(gg);
    }
  }

  /* ------------------------------------------------------------------ Basilica dei Santi Pietro e Paolo (Kuppel, 88 m, weißer Marmor) */
  function domeTex() {
    return tex(64, 256, (g, w, h) => {
      g.fillStyle = TRAV; g.fillRect(0, 0, w, h); noise(g, w, h, 1500, .12);
      g.fillStyle = 'rgba(120,112,98,.8)'; g.fillRect(0, 0, 5, h);                                   // Rippe je Segment
      g.fillStyle = 'rgba(190,182,166,.9)'; for (let y = 24; y < h; y += 48) g.fillRect(0, y, w, 3);   // Ringbänder
      g.fillStyle = '#2a3340'; g.fillRect(w * .38, 90, w * .24, 32);                                  // Gaubenfenster
    }, 16, 1);
  }
  function buildBasilica(g) {
    const st = MAR(5, 2), wall = MAR(4, 2), dome = MAR(1, 1, { map: domeTex(), side: THREE.DoubleSide }), dk = DARK();
    for (let k = 0; k < 4; k++) box(g, 58 - k * 3, .5, 52 - k * 3, 0, k * .5, 4 + k * .5, st);
    box(g, 38, 26, 38, 0, 0, 0, wall);                         // Mittelbau
    box(g, 54, 17, 18, 0, 0, 0, wall); box(g, 18, 17, 54, 0, 0, 0, wall);  // Kreuzarme
    // Satteldächer + Giebel an den Kreuzarmen
    const tri = new THREE.Shape(); tri.moveTo(-9.6, 0); tri.lineTo(9.6, 0); tri.lineTo(0, 5); tri.closePath();
    for (const [x, z, ry] of [[0, 0, 0], [0, 0, Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 54.6, bevelEnabled: false }), st); m.rotation.y = ry; m.position.set(ry ? -0 : -0, 17, 0); m.geometry.translate(0, 0, -27.3); g.add(m); m.castShadow = true }
    // Portikus (Vorhalle) vorn (+Z) mit 8 kannelierten Säulen und Giebel
    box(g, 38, 1.4, 14, 0, 0, 29, st);
    for (let k = 0; k < 8; k++) { column(g, -15.4 + k * 4.4, 1.4, 34.6, .8, 15, st); box(g, 2.2, .6, 2.2, -15.4 + k * 4.4, 1.4, 34.6, st) }
    box(g, 38, 3.2, 14, 0, 16.9, 29, st); box(g, 39.4, .7, 15.4, 0, 20.1, 29, st);
    const ped = new THREE.Shape(); ped.moveTo(-19.5, 0); ped.lineTo(19.5, 0); ped.lineTo(0, 6); ped.closePath();
    const pm = new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: 13, bevelEnabled: false }), st); pm.position.set(0, 20.8, 22.5); pm.castShadow = true; g.add(pm);
    // Bogenfenster: Mittelbau-Seiten (3 je Seite, oberhalb der Arme), Arm-Stirnseiten (2 je Seite)
    const W = [];
    for (const s of [-1, 1]) for (const x of [-10, 0, 10]) { W.push([x, 18, 19.01 * s, s > 0 ? 0 : Math.PI]); W.push([19.01 * s, 18, x, s > 0 ? Math.PI / 2 : -Math.PI / 2]) }
    for (const x of [-4, 4]) { W.push([x, 5, -9.01 - 18 + .0, Math.PI]); W.push([27.01, 5, x, Math.PI / 2]); W.push([-27.01, 5, x, -Math.PI / 2]) }
    archWindows(g, W.filter(q => q[2] > -40), 2.6, 7, st);
    // Brüstung (Balustrade) auf dem Mittelbau
    const post = new THREE.BoxGeometry(.4, 1.2, .4), P = [];
    for (let i = 0; i <= 31; i++) { const t = -19 + i * 38 / 31; P.push(mat4(t, 26.2, 19), mat4(t, 26.2, -19), mat4(19, 26.2, t), mat4(-19, 26.2, t)) }
    inst(g, post, st, P);
    for (const s of [-1, 1]) { box(g, 38.8, .35, .6, 0, 27.4, 19 * s, st); box(g, .6, .35, 38.8, 19 * s, 27.4, 0, st) }
    // Tambour (16 Wandsäulen + Fenster) + Gebälk, Kuppel mit Rippen, Laterne
    cyl(g, 15.5, 16.5, 14, 26, st, 48);
    const cols = [], win = [];
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832, b = a + 6.2832 / 32; cols.push(mat4(Math.sin(a) * 16.2, 26.6, Math.cos(a) * 16.2)); win.push([Math.sin(b) * 15.9, 29.5, Math.cos(b) * 15.9, b]) }
    inst(g, new THREE.CylinderGeometry(.55, .65, 12.5, 10), st, cols);
    archWindows(g, win, 1.6, 5.2, st);
    cyl(g, 17.3, 17.3, 1.1, 38.9, st, 48); cyl(g, 16.4, 16.9, .6, 40, st, 48);
    const dm = new THREE.Mesh(new THREE.SphereGeometry(16, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), dome); dm.scale.set(1, 1.15, 1); dm.position.y = 40.5; dm.castShadow = true; g.add(dm);
    cyl(g, 3.4, 3.6, .6, 58.4, st, 16);
    const lc = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; lc.push(mat4(Math.sin(a) * 2.4, 59, Math.cos(a) * 2.4)) }
    inst(g, new THREE.CylinderGeometry(.28, .3, 4, 8), st, lc); cyl(g, 3, 3, .5, 63, st, 16); cyl(g, .5, 2.6, 2.6, 63.5, dome, 16);
    const cr = M({ color: 0xe3b95b, metalness: .6, roughness: .35 }); box(g, .3, 6, .3, 0, 66, 0, cr); box(g, 3, .3, .3, 0, 70, 0, cr);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(.7, 12, 8), cr); bl.position.y = 65.4; g.add(bl);
    // vier Ecktürmchen mit Kuppelchen
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(g, 2, 2.2, 5, 26, st, 20, false, sx * 18, sz * 18); const c = new THREE.Mesh(new THREE.SphereGeometry(2.1, 16, 8, 0, 6.2832, 0, 1.5708), dome); c.position.set(sx * 18, 31, sz * 18); c.castShadow = true; g.add(c) }
  }

  /* ------------------------------------------------------------------ Obelisco Marconi (43,5 m, Carrara-Marmor) */
  function buildObelisk(g) {
    const mm = M({ map: reliefTex(), color: 0xffffff, roughness: .5 }), st = M({ map: travertine(2, 1), color: 0xf3ead6 });
    for (let k = 0; k < 5; k++) box(g, 22 - k * 3, .6, 22 - k * 3, 0, k * .6, 0, st);   // Stufen (Piazza Marconi)
    box(g, 8, 4, 8, 0, 3, 0, st);
    const sh = new THREE.CylinderGeometry(1.6, 2.9, 38, 4, 4); const o = new THREE.Mesh(sh, mm); o.rotation.y = Math.PI / 4; o.position.y = 7 + 19; o.castShadow = true; g.add(o);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.8, 4), M({ color: 0xe3b95b, metalness: .6, roughness: .35 })); tip.rotation.y = Math.PI / 4; tip.position.y = 45 + 1.4 - 1.4; g.add(tip);
  }

  /* ------------------------------------------------------------------ La Nuvola (Roma Convention Center, 187 × 127 m) */
  function buildNuvola(g) {
    const glass = new THREE.MeshStandardMaterial({ color: 0xa8c4d4, roughness: .08, metalness: .6, transparent: true, opacity: .42, side: THREE.DoubleSide });
    const frame = M({ color: 0x9aa4ac, metalness: .6, roughness: .4 });
    const W = 187, D = 127, Hh = 29;
    box(g, W, 2, D, 0, 0, 0, M({ color: 0xb9b2a2, roughness: 1 }));
    const gb = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, D), glass); gb.position.y = 2 + Hh / 2; g.add(gb);
    for (let i = 0; i <= 12; i++) { const x = -W / 2 + i * W / 12; for (const z of [-D / 2, D / 2]) box(g, .8, Hh, .8, x, 2, z, frame) }
    for (let i = 0; i <= 8; i++) { const z = -D / 2 + i * D / 8; for (const x of [-W / 2, W / 2]) box(g, .8, Hh, .8, x, 2, z, frame) }
    for (const z of [-D / 2, D / 2]) box(g, W + 1, 1, 1, 0, 2 + Hh, z, frame);   // Dachrahmen (Glasdach bleibt offen, damit die „Wolke“ sichtbar ist)
    for (const x of [-W / 2, W / 2]) box(g, 1, 1, D + 1, x, 2 + Hh, 0, frame);
    // die „Wolke“: weißer, gerippter Körper aus Stahl und Textil im Inneren
    const geo = new THREE.IcosahedronGeometry(1, 3), pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), h = Math.sin(x * 9.1 + y * 17.3 + z * 5.7) * 43758.5; pa.setXYZ(i, x * (1 + .05 * ((h - Math.floor(h)) - .5)), y * (y < 0 ? .6 : 1), z) }
    geo.computeVertexNormals();
    const cloud = new THREE.Mesh(geo, M({ color: 0xf4f4f0, roughness: .55 })); cloud.scale.set(60, 17, 36); cloud.position.set(-4, 2 + 13, 0); cloud.castShadow = true; g.add(cloud);
    const ribs = M({ color: 0xcfd3d6, metalness: .5, roughness: .4 });
    for (let k = -4; k <= 4; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(15, .25, 4, 24, Math.PI), ribs); r.scale.set(1, 1.1, 1); r.position.set(-4 + k * 11, 2 + 13, 0); r.rotation.y = Math.PI / 2; g.add(r) }
  }

  /* ------------------------------------------------------------------ Palazzo dei Congressi */
  function buildCongressi(g) {
    const st = M({ map: travertine(8, 2), color: 0xf2e9d2 }), dk = M({ color: 0x24303a, roughness: .3, metalness: .4 });
    const W = 140, D = 92, Hh = 32;
    for (let k = 0; k < 3; k++) box(g, W + 18 - k * 5, .5, D + 18 - k * 5, 0, k * .5, 0, st);
    box(g, W, Hh, D, 0, 1.5, 0, st);
    box(g, W + 3, 1.6, D + 3, 0, 1.5 + Hh, 0, st);
    for (let k = 0; k < 18; k++) box(g, 2.6, 22, 2.6, -W / 2 + 6 + k * (W - 12) / 17, 1.5, D / 2 + 3.6, st);   // Pfeilerreihe der Vorhalle
    box(g, W - 6, 3, 8, 0, 23.5, D / 2 + 3.6, st);
    box(g, W - 14, 18, .6, 0, 4, D / 2 + .1, dk);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2), M({ map: copperTex(), side: THREE.DoubleSide })); dome.scale.set(1, .5, 1); dome.position.set(0, 1.5 + Hh + 1.6, -6); dome.castShadow = true; g.add(dome);
  }

  /* ------------------------------------------------------------------ Palazzo dello Sport (P. L. Nervi, 1960) */
  function buildSport(g) {
    const st = M({ map: travertine(10, 1), color: 0xf0e6cc }), con = M({ color: 0xcfcbc0, roughness: .9 });
    const R = 50;
    cyl(g, R * .56, R * .62, 6, 0, st, 56);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 20, 0, Math.PI * 2, 0, Math.PI / 2.2), M({ color: 0xbcc2bc, roughness: .5, metalness: .3 })); dome.scale.set(1, .38, 1); dome.position.y = 4; dome.castShadow = true; g.add(dome);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R * .5, 1.2, 6, 56).rotateX(Math.PI / 2), con); ring.position.y = 21; g.add(ring);
    const n = 36, ge = new THREE.BoxGeometry(1.4, 17, 1.8), im = new THREE.InstancedMesh(ge, con, n), o = new THREE.Object3D();   // „Y“-Stützen rund um die Kuppel
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, r = R * .72; o.position.set(Math.sin(a) * r, 8.5, Math.cos(a) * r); o.rotation.set(0, a, -.38); o.scale.set(1, 1, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix) }
    im.castShadow = true; g.add(im);
    cyl(g, R * .68, R * .72, 3.4, 0, con, 56);
  }

  /* ------------------------------------------------------------------ „Il Fungo“ (Torre Piezometrica) */
  function buildFungo(g) {
    const con = M({ color: 0xd2cdbf, roughness: .85 }), ring = M({ color: 0xb6b09f, roughness: 1 });
    cyl(g, 3.6, 5.2, 34, 0, con, 24);
    for (let y = 6; y < 34; y += 7) cyl(g, 3.65, 3.65, .5, y, ring, 24);
    const cap = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [5.5, 0], [11, 1.5], [16, 5], [17.5, 8], [16.5, 11], [12, 12.5], [0, 13]].map(p => new THREE.Vector2(p[0], p[1])), 36), M({ color: 0xe2ddd0, roughness: .7, side: THREE.DoubleSide }));
    cap.position.y = 32; cap.castShadow = true; g.add(cap);
    cyl(g, .3, .5, 7, 44, M({ color: 0xaaaaaa, metalness: .6 }), 8);
  }

  /* ------------------------------------------------------------------ Standorte (Lat, Lon, Drehung = Winkel der Gebäudeachse aus OSM) */
  const LM = [
    ['Colosseo Quadrato (Palazzo della Civiltà)', 41.83668, 12.46524, -20.7, 70, buildCivilta, [200, 62, 330], 68],
    ['Basilica dei Santi Pietro e Paolo', 41.83370, 12.45930, -20.8, 50, buildBasilica, [210, 64, 320], 80],
    ['Obelisco Marconi', 41.83354, 12.47083, 0, 20, buildObelisk, [40, 70, 160], 47],
    ['La Nuvola (Convention Center)', 41.83106, 12.47131, 158.7, 105, buildNuvola, [25, 62, 420], 38],
    ['Palazzo dei Congressi', 41.83395, 12.47464, -21.7, 90, buildCongressi, [200, 64, 420], 36],
    ['Palazzo dello Sport', 41.82532, 12.46657, 0, 62, buildSport, [30, 62, 330], 30],
    ['Il Fungo (Torre Piezometrica)', 41.82440, 12.46294, 0, 24, buildFungo, [40, 68, 200], 46],
    ['SpaceX Falcon 9 (Rampe)', 41.82471, 12.46318, 0, 22, g => window.buildFalconPad && buildFalconPad(g), [60, 72, 230], 70],   // Rakete selbst: rocket.js
  ];
  const ZONES = LM.map(([n, la, lo, rot, r]) => [n, la, lo, Math.min(r, 80)]);
  window.eurZones = () => ZONES.map(([n, la, lo, r]) => { const [x, z] = geo(la, lo); return { x, z, r } });   // OSM-Klötze dort ausblenden
  window.eurGeo = geo;
  window.buildEur = function () {
    EURLM.length = 0;
    for (const [n, la, lo, rot, r, b, v, h] of LM) site(n, la, lo, rot, r, b, v, h);
  };
})();
