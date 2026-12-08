/* Jet d'eau im Laghetto dell'EUR vor dem Palazzo dello Sport: 90 m hoher Wasserstrahl (Tröpfchen-Partikel auf Wurfparabeln) mit Ring aus 12 kleinen Bogenstrahlen,
   Sprühnebel und Wellenringen. Nachts von bunten Unterwasserscheinwerfern angestrahlt (Lichtkegel, Glanz, Punktlicht; Farbwechsel).
   Standort: das zum Palazzo dello Sport nächstgelegene Wasser mit ≥ 24 m Uferabstand (Wasserraster CLS===2); wird in der Welt (`world`) aufgehängt. */
(function () {
  const G = 9.81, H0 = 90, SPORT = [41.82532, 12.46657];
  const rnd = (a, b) => a + Math.random() * (b - a);
  let grp = null, E = [], cones = [], rings = [], light = null, glow = null, base = null, sprite = null;
  const spriteTex = () => sprite || (sprite = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })());

  function findSpot() {                                   // Wasserzelle nahe dem Sportpalast mit größtem erreichbaren Uferabstand (≤ 4 Zellen)
    const [sx, sz] = eurGeo(SPORT[0], SPORT[1]), i0 = Math.round((sx - GX0) / STEP), j0 = Math.round((sz - GZ0) / STEP);
    for (const rad of [3, 2, 1]) {
      let best = null, bd = 1e9;
      for (let j = j0 - 70; j <= j0 + 70; j++) for (let i = i0 - 70; i <= i0 + 70; i++) {
        if (i < rad || j < rad || i >= NX - rad || j >= NZ - rad || CLS[j * NX + i] !== 2) continue;
        let ok = true; for (let dj = -rad; dj <= rad && ok; dj++) for (let di = -rad; di <= rad; di++) if (CLS[(j + dj) * NX + i + di] !== 2) { ok = false; break }
        if (!ok) continue;
        const d = Math.hypot(i - i0, j - j0); if (d < bd) { bd = d; best = [i, j] }
      }
      if (best) { const k = best[1] * NX + best[0]; return { x: GX0 + best[0] * STEP, z: GZ0 + best[1] * STEP, y: WLf[k] } }
    }
    return null;
  }
  function emitter(n, o) {                                // Partikelgruppe: Wurfparabeln mit Phase, Startort, Anfangsgeschwindigkeit
    const pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const e = { n, pos, ph: new Float32Array(n), v0: new Float32Array(n), vx: new Float32Array(n), vz: new Float32Array(n), ox: new Float32Array(n), oz: new Float32Array(n), T: new Float32Array(n), sat: o.sat };
    for (let i = 0; i < n; i++) o.init(e, i);
    const mat = new THREE.PointsMaterial({ map: spriteTex(), size: o.size, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: o.op, color: 0xffffff });
    e.pts = new THREE.Points(geo, mat); e.pts.frustumCulled = false; e.pts.renderOrder = 4; e.mat = mat; e.op = o.op; e.size = o.size; grp.add(e.pts); E.push(e);
  }
  function make(sp) {
    grp = new THREE.Group(); grp.position.set(sp.x, sp.y + .05, sp.z); world.add(grp); E.length = 0; cones.length = 0; rings.length = 0;
    const set = (e, i, v0, vx, vz, ox, oz) => { e.v0[i] = v0; e.vx[i] = vx; e.vz[i] = vz; e.ox[i] = ox; e.oz[i] = oz; e.T[i] = 2 * v0 / G; e.ph[i] = Math.random() };
    emitter(1100, { size: 1.9, op: .62, init: (e, i) => { const a = rnd(0, 6.283), s = Math.pow(Math.random(), .8) * 3.4; set(e, i, Math.sqrt(2 * G * H0) * rnd(.88, 1), Math.cos(a) * s, Math.sin(a) * s, rnd(-.5, .5), rnd(-.5, .5)) } });   // Hauptstrahl
    emitter(600, { size: 1.0, op: .6, init: (e, i) => { const j = i % 12, a = j / 12 * 6.283, R = 9, h = rnd(12, 17), v = Math.sqrt(2 * G * h), s = rnd(2.4, 3.6); set(e, i, v, -Math.cos(a) * s + rnd(-.3, .3), -Math.sin(a) * s + rnd(-.3, .3), Math.cos(a) * R, Math.sin(a) * R) } });   // Ring aus Bogenstrahlen
    emitter(260, { size: 6, op: .16, init: (e, i) => { const a = rnd(0, 6.283), s = rnd(0, 5); set(e, i, rnd(8, 22), Math.cos(a) * s, Math.sin(a) * s, rnd(-3, 3), rnd(-3, 3)) } });   // Sprühnebel am Fuß
    /* Unterwasserscheinwerfer: Lichtkegel (nachts), Glanz, Punktlicht */
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283, c = new THREE.Mesh(new THREE.CylinderGeometry(4.5, .3, 55, 14, 1, true).translate(0, 27.5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      c.position.set(Math.cos(a) * 8, .1, Math.sin(a) * 8); c.rotation.z = Math.cos(a) * -.08; c.rotation.x = Math.sin(a) * .08; c.renderOrder = 3; grp.add(c); cones.push(c);
    }
    glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 })); glow.scale.set(70, 70, 1); glow.position.y = 8; glow.renderOrder = 6; grp.add(glow);
    const top = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 })); top.scale.set(45, 45, 1); top.position.y = 70; top.renderOrder = 6; grp.add(top); glow.userData.top = top;
    light = new THREE.PointLight(0xffffff, 0, 110, 1.6); light.position.y = 6; grp.add(light);
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 })); r.position.y = .12; r.renderOrder = 3; grp.add(r); rings.push(r) }
  }
  const col = new THREE.Color();
  function loop(now) {
    requestAnimationFrame(loop);
    if (typeof world === 'undefined' || !world || typeof state !== 'undefined' && state === 'menu' || typeof SC === 'undefined' || !SC || !window.eurGeo || !CLS) return;
    if (!grp || grp.parent !== world) { const sp = findSpot(); if (!sp) { grp = null; return } make(sp) }
    const cp = camera.position, d = Math.hypot(cp.x - (grp.position.x), cp.z - grp.position.z);
    grp.visible = d < 6000; if (!grp.visible) return;
    const t = now / 1000, night = typeof nightOn === 'function' && nightOn();
    const hue = (t * .045) % 1;
    for (let k = 0; k < E.length; k++) {
      const e = E[k], P = e.pos;
      for (let i = 0; i < e.n; i++) {
        const T = e.T[i], tt = ((t / T + e.ph[i]) % 1) * T, y = e.v0[i] * tt - .5 * G * tt * tt;
        P[i * 3] = e.ox[i] + e.vx[i] * tt; P[i * 3 + 1] = y < 0 ? -9999 : y; P[i * 3 + 2] = e.oz[i] + e.vz[i] * tt;
      }
      e.pts.geometry.attributes.position.needsUpdate = true;
      if (night) col.setHSL((hue + k * .12) % 1, 1, .62).lerp(new THREE.Color(1, 1, 1), .25); else col.setRGB(.86, .94, 1);
      e.mat.color.copy(col); e.mat.opacity = night ? Math.min(1, e.op * 1.5) : e.op;
      const far = Math.max(1, Math.min(6, d / 500)); e.mat.size = e.size * far;                // aus der Ferne dicker, damit der Strahl sichtbar bleibt
    }
    cones.forEach((c, i) => { c.visible = night; if (night) { c.material.color.setHSL((hue + i / 8) % 1, 1, .5); c.material.opacity = .1 + .04 * Math.sin(t * 2 + i) } });
    glow.material.opacity = night ? .55 : 0; glow.material.color.setHSL(hue, 1, .6); glow.userData.top.material.opacity = night ? .22 : 0; glow.userData.top.material.color.setHSL((hue + .3) % 1, 1, .65);
    light.color.setHSL(hue, 1, .6); light.intensity = night ? 3.2 : 0;
    rings.forEach((r, i) => { const p = ((t * .35 + i / 3) % 1); r.scale.setScalar(6 + p * 26); r.material.opacity = (1 - p) * (night ? .5 : .22); if (night) r.material.color.setHSL((hue + .5) % 1, 1, .6); else r.material.color.setRGB(.9, .96, 1) });
  }
  requestAnimationFrame(loop);
})();
