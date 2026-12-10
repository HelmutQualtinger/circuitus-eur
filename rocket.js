/* SpaceX Falcon 9 neben dem „Fungo“: 70 m hoch (Originalmaße), mit 9 Merlin-Triebwerken, Landebeinen, Gitterflossen, Nutzlastverkleidung,
   Startrampe mit Aufrichter, Blitzmasten und Tanks. Kommt der Fahrer in die Nähe, startet sie: Countdown, Rauch, Aufstieg; die Kamera folgt,
   bis die Rakete verschwunden ist, danach gilt wieder die vorige Ansicht (V/C oder Ansichtsknöpfe brechen die Kamerafahrt ab).
   Schnelltest: ?rocket setzt den Fahrer kurz vor den Auslösepunkt; ?rocket&rt=12 springt direkt zu T+12 s. */
(function () {
  const NAME = 'SpaceX Falcon 9 (Rampe)', LAT = 41.82471, LON = 12.46318, FUNGO = [41.82440, 12.46294];
  const Y0 = 6, T_START = -4, T_END = 32, CAM_D = 175;
  const V3 = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a), cl01 = v => Math.max(0, Math.min(1, v));
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .55, metalness: .15 }, o));

  /* ------------------------------------------------------------------ Blickrichtung: quer zur Linie Rampe–Fungo (beide nebeneinander), Sonnenseite */
  let _dir = null;
  function dirs() {
    if (_dir) return _dir;
    const [x, z] = eurGeo(LAT, LON), [fx, fz] = eurGeo(FUNGO[0], FUNGO[1]), l = Math.hypot(fx - x, fz - z);
    const toF = new V3((fx - x) / l, 0, (fz - z) / l), cam = new V3(-toF.z, 0, toF.x);
    if (cam.x * SUN.x + cam.z * SUN.z < 0) cam.negate();
    return _dir = { x, z, cam, side: toF.clone().negate() };   // side = vom Turm weg (Aufrichter, Flugrichtung)
  }

  /* ------------------------------------------------------------------ Hilfen */
  function mesh(g, geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m }
  const cyl = (g, rt, rb, h, y, mat, seg = 32, x = 0, z = 0) => mesh(g, new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z);
  function beam(g, a, b, r, mat) { const d = b.clone().sub(a), m = mesh(g, new THREE.CylinderGeometry(r, r, d.length(), 5), mat); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); return m }
  function lattice(g, w, h, seg, r, mat) {                 // Gittermast: 4 Gurte, Riegel und Diagonalen
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * w / 2, b * w / 2]), P = (i, y) => new V3(C[i % 4][0], y, C[i % 4][1]);
    for (let i = 0; i < 4; i++) beam(g, P(i, 0), P(i, h), r * 1.8, mat);
    for (let k = 0; k < seg; k++) for (let i = 0; i < 4; i++) { const y = k * h / seg, y1 = (k + 1) * h / seg; beam(g, P(i, y1), P(i + 1, y1), r, mat); beam(g, P(i + k % 2, y), P(i + 1 - k % 2, y1), r, mat) }
  }

  /* ------------------------------------------------------------------ Texturen */
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t }
  function hullTex(len, boost) {                           // Außenhaut: 1024 px = Umfang 11,5 m, 2048 px = len m
    return canvasTex(1024, 2048, (g, w, h) => {
      g.fillStyle = '#f1f1ee'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '150,150,145'},.10)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 5) }
      g.fillStyle = 'rgba(90,90,90,.35)'; for (let m = 3; m < len; m += 3.6) g.fillRect(0, h - m / len * h, w, 2);
      if (!boost) return;
      const gr = g.createLinearGradient(0, h, 0, h * .72); gr.addColorStop(0, 'rgba(60,50,42,.55)'); gr.addColorStop(1, 'rgba(60,50,42,0)'); g.fillStyle = gr; g.fillRect(0, h * .72, w, h * .28);
      const ppm = h / len, text = (s, u, m, size, col) => {  // Schrift von unten nach oben, in cm gezeichnet (Seitenverhältnis ausgeglichen)
        g.save(); g.translate(u * w, h - m * ppm); g.scale(w / 1150, ppm / 100); g.rotate(-Math.PI / 2);
        g.fillStyle = col; g.font = `bold ${size}px "Helvetica Neue",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0);
        const half = g.measureText(s).width / 2; g.restore(); return half;
      };
      const half = text('SPACEX', .5, 25, 230, '#14284a');
      g.save(); g.translate(.5 * w, h - 25 * ppm); g.scale(w / 1150, ppm / 100); g.rotate(-Math.PI / 2);   // Schwung durch das X
      g.fillStyle = '#7d8aa0'; g.beginPath(); g.moveTo(half - 170, 85); g.quadraticCurveTo(half - 20, -90, half + 260, -125); g.quadraticCurveTo(half + 10, -60, half - 140, 85); g.fill(); g.restore();
      text('FALCON 9', .62, 12, 90, '#222');
      const fx = .40 * w, fy = h - 35 * ppm, fw = 120, fh = 2 * ppm;          // US-Flagge
      for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#fff' : '#b22234'; g.fillRect(fx, fy + i * fh / 13, fw, fh / 13 + 1) }
      g.fillStyle = '#3c3b6e'; g.fillRect(fx, fy, fw * .45, fh * 7 / 13);
      g.fillStyle = '#fff'; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) g.fillRect(fx + 5 + b * 10, fy + 4 + a * fh * .1, 3, 3);
    });
  }
  let _puff = null;
  const puffTex = () => _puff || (_puff = canvasTex(128, 128, g => {
    for (let i = 0; i < 40; i++) { const x = 64 + rnd(-32, 32), y = 64 + rnd(-32, 32), r = rnd(14, 30), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128) }
  }));

  /* ------------------------------------------------------------------ Startrampe (wird von eur_models.js am Standort aufgebaut) */
  let erector = null;
  window.buildFalconPad = function (g) {
    const { side, cam } = dirs();
    const con = std({ color: 0x9a968c, roughness: 1 }), dark = std({ color: 0x22201e, roughness: 1 }), steel = std({ color: 0x6d737a, metalness: .6, roughness: .45 }), white = std({ color: 0xe9e9e6 }), red = std({ color: 0xa8362a, metalness: .3 });
    cyl(g, 17, 18, 1.2, 0, con, 48);
    const tr = mesh(g, new THREE.BoxGeometry(5, .15, 22), dark, -cam.x * 8, 1.28, -cam.z * 8); tr.rotation.y = Math.atan2(cam.x, cam.z);   // Flammengraben
    for (let i = 0; i < 4; i++) { const a = Math.atan2(cam.x, cam.z) + Math.PI / 4 + i * Math.PI / 2; cyl(g, .55, .8, Y0 - 1.2 + 1.2, 1.2, steel, 10, Math.sin(a) * 2.9, Math.cos(a) * 2.9) }   // Haltepfosten
    const ring = mesh(g, new THREE.TorusGeometry(2.8, .55, 8, 32), steel, 0, Y0 - .7, 0); ring.rotation.x = Math.PI / 2;
    /* Aufrichter (Transporter Erector): steht an der turmfernen Seite und kippt vor dem Start weg */
    erector = new THREE.Group(); erector.position.set(side.x * 5.6, 1.2, side.z * 5.6); erector.rotation.order = 'YXZ'; erector.rotation.y = Math.atan2(side.x, side.z); g.add(erector);
    lattice(erector, 2.6, 64, 18, .09, white);
    for (const y of [30, 60]) for (const s of [-1, 1]) beam(erector, new V3(s * 1.3, y, -1.3), new V3(s * 2.1, y + .4, -4.2), .22, dark);   // Klammerarme zur Rakete
    for (const s of [-1, 1]) {                              // Blitzschutzmasten
      const m = new THREE.Group(); m.position.set(cam.x * -9 + side.x * s * 11, 1.2, cam.z * -9 + side.z * s * 11); g.add(m);
      lattice(m, 1.5, 62, 16, .06, red); cyl(m, .05, .18, 18, 62, steel, 6);
    }
    for (const s of [-1, 1]) {                              // LOX- und Kerosintanks mit Leitung
      const px = -cam.x * 12 + side.x * s * 5, pz = -cam.z * 12 + side.z * s * 5;
      mesh(g, new THREE.SphereGeometry(2.4, 20, 14), white, px, 4.4, pz);
      for (let i = 0; i < 4; i++) cyl(g, .18, .18, 3, 1.2, steel, 6, px + Math.cos(i * 1.57) * 1.7, pz + Math.sin(i * 1.57) * 1.7);
      beam(g, new V3(px, 2, pz), new V3(0, 2, 0), .2, steel);
    }
  };

  /* ------------------------------------------------------------------ Rakete (Ursprung = Düsenaustritt) */
  let R = null, base = null, body = null, flames = null, glow = null, light = null, bodyMats = [], puffs = [], pi = 0;
  function makeRocket() {
    const g = new THREE.Group();
    const white = std({ map: hullTex(14, false), roughness: .4 }), hull = std({ map: hullTex(40, true), roughness: .42 });
    const black = std({ color: 0x17181a, roughness: .6 }), carbon = std({ color: 0x25262a, roughness: .35, metalness: .3 }), ti = std({ color: 0x8b8680, metalness: .75, roughness: .4 }), noz = std({ color: 0x3a332e, metalness: .8, roughness: .35, side: THREE.DoubleSide });
    const bell = new THREE.LatheGeometry([[.46, 0], [.4, .35], [.3, .8], [.17, 1.2], [.15, 1.35], [.27, 1.5], [.24, 1.9]].map(p => new THREE.Vector2(p[0], p[1])), 18);
    mesh(g, bell, noz, 0, 0, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; mesh(g, bell, noz, Math.sin(a) * 1.36, 0, Math.cos(a) * 1.36) }
    cyl(g, 1.86, 1.86, 1.7, 1.6, black, 40);                 // Octaweb
    cyl(g, 1.83, 1.83, 40, 3.3, hull, 48);                   // 1. Stufe
    cyl(g, 1.85, 1.85, 6.6, 43.3, carbon, 48);               // Zwischenstufe
    for (const y of [3.3, 43.2, 49.8]) cyl(g, 1.88, 1.88, .18, y, ti, 48);
    cyl(g, 1.83, 1.83, 6.9, 49.9, white, 48);                // 2. Stufe
    const fair = [[1.83, 56.8], [2.6, 58.2], [2.6, 62.8], [2.52, 64.2], [2.3, 65.8], [1.92, 67.4], [1.35, 68.8], [.7, 69.65], [0, 70]];
    mesh(g, new THREE.LatheGeometry(fair.map(p => new THREE.Vector2(p[0], p[1])), 48), std({ color: 0xf4f4f1, roughness: .35 }));
    cyl(g, 2.62, 2.62, .12, 58.2, ti, 48);
    for (const s of [-1, 1]) beam(g, new V3(s * 2.61, 58.2, 0), new V3(s * 2.61, 62.8, 0), .045, black);   // Trennfuge der Verkleidung
    const polar = (a, r, y) => new V3(Math.sin(a) * r, y, Math.cos(a) * r);
    mesh(g, new THREE.BoxGeometry(.5, 52, .24), white, Math.sin(2.2) * 1.9, 30, Math.cos(2.2) * 1.9).rotation.y = 2.2;   // Kabelkanal
    for (let i = 0; i < 4; i++) {
      const a = .7854 + i * 1.5708;
      /* angelegtes Landebein */
      const s = new THREE.Shape(); s.moveTo(-1.05, 0); s.lineTo(1.05, 0); s.lineTo(.8, 2.4); s.lineTo(.28, 10.6); s.lineTo(0, 11); s.lineTo(-.28, 10.6); s.lineTo(-.8, 2.4); s.closePath();
      const leg = mesh(g, new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 1 }), carbon, Math.sin(a) * 1.8, 3.2, Math.cos(a) * 1.8); leg.rotation.y = a;
      beam(g, polar(a, 2.16, 5), polar(a, 2.16, 12), .09, ti);
      mesh(g, new THREE.BoxGeometry(1.6, .35, .5), black, Math.sin(a) * 1.95, 3.1, Math.cos(a) * 1.95).rotation.y = a;
      /* eingeklappte Gitterflosse */
      const f = new THREE.Group(); f.position.copy(polar(a, 2.06, 46.4)); f.rotation.y = a; g.add(f);
      for (const x of [-.75, .75]) mesh(f, new THREE.BoxGeometry(.12, 2.3, .3), ti, x, 1.15, 0);
      for (const y of [0, 2.3]) mesh(f, new THREE.BoxGeometry(1.62, .12, .3), ti, 0, y, 0);
      for (let c = -1.5; c <= 1.5; c += .5) for (const k of [-1, 1]) {     // rautenförmiges Gitter, auf den Rahmen zugeschnitten
        const x0 = Math.max(-.75, -c - 1.15), x1 = Math.min(.75, -c + 1.15); if (x1 > x0) beam(f, new V3(x0 * k, 1.15 + c + x0, 0), new V3(x1 * k, 1.15 + c + x1, 0), .035, ti);
      }
      mesh(f, new THREE.BoxGeometry(.5, .5, .5), black, 0, -.25, -.1);
      mesh(g, new THREE.BoxGeometry(.34, .6, .22), black, Math.sin(a + .5) * 1.92, 49.2, Math.cos(a + .5) * 1.92).rotation.y = a + .5;   // Kaltgasdüsen
    }
    bodyMats = []; g.traverse(o => { if (o.isMesh && !bodyMats.includes(o.material)) bodyMats.push(o.material) });
    /* Abgasstrahl */
    flames = new THREE.Group(); g.add(flames);
    const add = (r, len, col, op) => mesh(flames, new THREE.CylinderGeometry(r, .05, len, 24, 1, true).translate(0, -len / 2, 0), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), 0, .3, 0);
    add(1.5, 20, 0xfff3d0, .95); add(2.3, 36, 0xffa43a, .6); add(3.4, 52, 0xff6a1a, .25);
    flames.children.forEach(m => { m.castShadow = m.receiveShadow = false; m.userData.op = m.material.opacity });
    glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 })); glow.position.y = -6; g.add(glow);
    light = new THREE.PointLight(0xffa860, 0, 420, 1.2); light.position.y = -3; light.visible = false; g.add(light);
    flames.visible = false;
    return g;
  }
  function make(site) {
    R = new THREE.Group(); R.position.set(site.x, site.y, site.z); world.add(R);
    base = site; body = makeRocket(); body.position.y = Y0; body.rotation.order = 'YXZ'; body.rotation.y = Math.atan2(dirs().cam.x, dirs().cam.z) + Math.PI; R.add(body);   // Schriftzug zur Kamera
    puffs = []; pi = 0;
    for (let i = 0; i < 380; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; R.add(s); puffs.push({ s, v: new V3(), age: 0, life: 0, s0: 1, s1: 1, op: 0 }) }
  }
  function puff(x, y, z, vx, vy, vz, life, s0, s1, op, night) {
    const p = puffs[pi = (pi + 1) % puffs.length];
    p.s.position.set(x, y, z); p.v.set(vx, vy, vz); p.age = 0; p.life = life; p.s0 = s0; p.s1 = s1; p.op = op; p.s.visible = true;
    p.s.material.rotation = rnd(0, 6.28); p.s.material.color.setScalar(rnd(.82, 1)); if (night) p.s.material.color.multiply(new THREE.Color(.5, .36, .28));
  }
  function stepPuffs(dt) {
    for (const p of puffs) {
      if (!p.s.visible) continue; p.age += dt; const k = p.age / p.life; if (k >= 1) { p.s.visible = false; continue }
      p.v.multiplyScalar(Math.exp(-dt * .55)); p.s.position.addScaledVector(p.v, dt); if (p.s.position.y < 1.5) p.s.position.y = 1.5;
      const s = p.s0 + (p.s1 - p.s0) * Math.sqrt(k); p.s.scale.set(s, s, 1); p.s.material.opacity = p.op * Math.min(1, p.age * 4) * (1 - k * k);
    }
  }

  /* ------------------------------------------------------------------ Flug */
  let T = null, armed = true, cut = null, saved = null, lastTr = 0, owed = 0, lastPos = new V3(), msg = '';
  const altAt = t => t <= 0 ? 0 : 2.5 * t * t + .0045 * t * t * t * t;
  const downAt = a => .0009 * Math.pow(a, 1.6);
  function say(s) { const m = $('msg'); if (s === msg) return; if (m.textContent === msg || !m.textContent) m.textContent = s; msg = s }
  function endCut(restore) {
    if (!cut) return; cut = null; window.EURCUT = false; say('');
    if (restore && camMode === 2 && saved) { camera.position.copy(saved.p); controls.target.copy(saved.t); controls.update() }
    updateCamera(1, true);
  }
  function reset() {
    endCut(true); T = null; armed = true;
    if (!R) return;
    body.position.set(0, Y0, 0); body.rotation.z = body.rotation.x = 0; body.visible = true; flames.visible = false; glow.material.opacity = 0; light.visible = false;
    for (const m of bodyMats) { m.opacity = 1; m.transparent = false }
    for (const p of puffs) p.s.visible = false;
    if (erector) erector.rotation.x = 0;
  }
  function start() {
    armed = false; T = T_START; owed = 0;
    cut = { cam: camMode, zoom: zoomLv, y: 0 }; saved = { p: camera.position.clone(), t: controls.target.clone() };
    window.EURCUT = true; fly = null;
  }
  function advance(dt, night) {
    T += dt;
    const { side } = dirs(), alt = altAt(T), down = downAt(alt), burn = cl01((T + 2) / 1.6), fade = cl01((T - (T_END - 7)) / 6);
    if (erector) erector.rotation.x = .24 * cl01((T - T_START) / 3);      // Aufrichter kippt weg
    body.position.set(side.x * down, Y0 + alt, side.z * down);
    const tilt = Math.atan(.00144 * Math.pow(alt, .6));                   // Neigung = Bahnrichtung (Gravity Turn)
    body.rotation.set(0, body.rotation.y, 0); body.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(side.z, 0, -side.x), tilt));
    flames.visible = burn > 0 && fade < 1; light.visible = flames.visible;
    flames.children.forEach((m, i) => { m.scale.set(rnd(.9, 1.1), burn * rnd(.85, 1.15) * (1 + cl01(alt / 3000) * (i ? 1.2 : .4)), rnd(.9, 1.1)); if (alt < 40) m.scale.y *= .35 + .65 * alt / 40; m.material.opacity = m.userData.op * (1 - fade) });
    const gs = 34 + Math.min(150, alt * .04); glow.scale.set(gs, gs, 1); glow.material.opacity = burn * (night ? .95 : .6) * (1 - fade) * rnd(.85, 1);
    light.intensity = burn * (night ? 6 : 2) * rnd(.85, 1.1);
    for (const m of bodyMats) { const tr = fade > 0; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true } m.opacity = 1 - fade }
    body.visible = fade < 1;
    if (T > -2 && alt < 90) {                                              // Dampf- und Staubwolke am Boden
      owed += dt * 70 * burn;
      for (; owed >= 1; owed--) { const a = rnd(0, 6.283), v = rnd(8, 34); puff(Math.cos(a) * 3, rnd(1.5, 4), Math.sin(a) * 3, Math.cos(a) * v, rnd(.5, 5), Math.sin(a) * v, rnd(6, 11), 6, rnd(18, 34), night ? .75 : .85, night) }
      lastPos.copy(body.position);
    } else if (alt >= 90 && T < T_END - 4) {                               // Abgasfahne entlang der Bahn
      const to = body.position, n = Math.min(14, Math.floor(lastPos.distanceTo(to) / 14));
      for (let i = 1; i <= n; i++) { const q = lastPos.clone().lerp(to, i / n); puff(q.x + rnd(-3, 3), q.y - 30, q.z + rnd(-3, 3), rnd(-3, 3), rnd(-5, 0), rnd(-3, 3), rnd(9, 14), 10, rnd(38, 62), .7, night) }
      if (n) lastPos.copy(to);
    }
    stepPuffs(dt);
  }
  function aim(dt) {
    const { cam } = dirs(), alt = altAt(T), want = Math.min(alt * .55, 300);
    cut.y += (want - cut.y) * Math.min(1, dt * 2);
    const sh = T > -.3 && T < 6 ? (1 - cl01(T / 6)) * .7 : 0;              // Erschütterung beim Abheben
    camera.position.set(base.x + cam.x * CAM_D + rnd(-sh, sh), base.y + 34 + cut.y + rnd(-sh, sh), base.z + cam.z * CAM_D + rnd(-sh, sh));
    const look = new V3(base.x + body.position.x, base.y + body.position.y + 32, base.z + body.position.z);
    camera.lookAt(look);
    camera.near = 1; camera.far = 14000; camera.fov = 48 - 22 * cl01(alt / 2500); camera.updateProjectionMatrix();
    scene.fog.near = 3500; scene.fog.far = 13000;
    sky.position.copy(camera.position); sky.scale.setScalar(12000 / 1500);
    sun.position.set(base.x + SUN.x * 200, base.y + SUN.y * 200, base.z + SUN.z * 200); sun.target.position.set(base.x, base.y, base.z);
    camSpot.intensity = 0;
  }
  const Q = new URLSearchParams(location.search);
  let skip = Q.has('rt') ? +Q.get('rt') : null, trig = null;
  /* Auslöseradius: nächster Streckenabstand zur Rampe + 40 m; trig.s = erste Streckenposition darin */
  function trigger() {
    if (trig) return trig;
    const { x, z } = dirs(); let min = 1e9;
    for (let s = 0; s < TLEN; s += 6) { const f = tf(s); min = Math.min(min, Math.hypot(f.x - x, f.z - z)) }
    let s = 0; for (; s < TLEN; s += 3) { const f = tf(s); if (Math.hypot(f.x - x, f.z - z) < min + 40) break }
    return trig = { r: min + 40, s };
  }
  function tick(now, dt) {
    if (!world || !me) return;
    const site = EURLM.find(m => m.name === NAME); if (!site) return;
    if (!R || R.parent !== world) { T = null; armed = true; cut = null; window.EURCUT = false; make(site) }
    if (state === 'count' || tRace < lastTr - 1) reset();                  // neues Rennen
    lastTr = tRace;
    const p = me.r.g.position, d = Math.hypot(p.x - site.x, p.z - site.z), night = typeof nightOn === 'function' && nightOn();
    if (armed && state === 'race' && (d < trigger().r || skip !== null)) {
      start();
      if (skip !== null) { while (T < Math.min(skip, T_END)) { advance(.05, night); cut.y = Math.min(altAt(T) * .55, 300) } skip = null }
    }
    if (T === null) { if (!armed && d > trigger().r + 250) reset(); return }
    if (cut && (camMode !== cut.cam || zoomLv !== cut.zoom)) endCut(false);   // Nutzer wählt selbst eine Ansicht
    advance(dt, night);
    if (cut) {
      aim(dt);
      say(T < 0 ? (T > -3 ? 'T−' + Math.ceil(-T) : '') : T < 4 ? 'Liftoff!' : '');
      if (T > T_END) endCut(true);
    }
    if (T > T_END + 14) { T = null; body.visible = false; flames.visible = false; light.visible = false }   // verschwunden; Rampe bleibt leer, bis der Fahrer weit weg ist
  }
  window.EURTICK.push(tick);
  window.EURROCKET = { name: NAME, lat: LAT, lon: LON, z: () => Math.max(0, (trigger().s - 40 - RS0) / (RS1 - RS0)), state: () => ({ T, armed, cut: !!cut }) };
})();
