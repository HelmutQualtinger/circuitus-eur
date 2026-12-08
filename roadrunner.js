/* Wegekuckuck (Roadrunner) begleitet den eigenen Fahrer `me`: läuft schräg hinter/neben dem Rad, hält das Tempo (Beine, Wippen des langen Schwanzes),
   steht bei Stillstand mit wippendem Schwanz und Kopfdrehen. Prozedurales Modell, Blick nach +Z; Welt-Objekt in `scene`. */
(function () {
  const BODY = 0x6a5842, DARK = 0x2b241c, BELLY = 0xeee3c8, BEAK = 0x4a4038, LEG = 0xb8a47a;
  const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .9 }, o));
  const mesh = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m };
  let bird = null, parts = null, last = null, ph = 0, idleT = 0, vel = 0;
  function build() {
    const R = new THREE.Group(), B = new THREE.Group(); R.add(B);   // B = Rumpf (wippt/neigt sich)
    const body = mesh(new THREE.SphereGeometry(1, 14, 10), M(BODY), 0, .36, 0, B); body.scale.set(.1, .1, .27);
    const belly = mesh(new THREE.SphereGeometry(1, 12, 8), M(BELLY), 0, .31, .02, B); belly.scale.set(.085, .07, .22);
    const neck = new THREE.Group(); neck.position.set(0, .4, .2); B.add(neck);          // Hals + Kopf (Pivot an der Brust)
    mesh(new THREE.CylinderGeometry(.035, .05, .17, 8), M(BODY), 0, .08, .05, neck).rotation.x = .5;
    const head = new THREE.Group(); head.position.set(0, .17, .1); neck.add(head);
    mesh(new THREE.SphereGeometry(.062, 12, 8), M(BODY), 0, 0, 0, head);
    const beak = mesh(new THREE.ConeGeometry(.026, .17, 8), M(BEAK), 0, -.008, .13, head); beak.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(.014, 6, 6), M(0xffffff, { roughness: .3 }), s * .05, .014, .035, head); mesh(new THREE.SphereGeometry(.007, 6, 6), M(0x000000), s * .058, .014, .04, head) }
    const crest = mesh(new THREE.ConeGeometry(.03, .14, 6), M(DARK), 0, .06, -.07, head); crest.rotation.x = -1.15;            // Federhaube
    const tail = new THREE.Group(); tail.position.set(0, .38, -.24); B.add(tail);       // langer Schwanz, schräg nach oben
    const tl = mesh(new THREE.BoxGeometry(.075, .015, .5), M(DARK), 0, 0, -.25, tail);
    mesh(new THREE.BoxGeometry(.078, .017, .06), M(0xf3efe4), 0, 0, -.52, tail); tl.castShadow = true;
    const wl = mesh(new THREE.SphereGeometry(1, 8, 6), M(0x5a4936), -.095, .38, -.02, B); wl.scale.set(.025, .07, .2); const wr = wl.clone(); wr.position.x = .095; B.add(wr);   // Flügel
    const legs = [];
    for (const s of [-1, 1]) {                                                       // Beine: Oberschenkel-Pivot → Lauf → Fuß
      const hip = new THREE.Group(); hip.position.set(s * .05, .3, 0); B.add(hip);
      mesh(new THREE.CylinderGeometry(.018, .016, .16, 6), M(LEG), 0, -.08, 0, hip);
      const knee = new THREE.Group(); knee.position.y = -.16; hip.add(knee);
      mesh(new THREE.CylinderGeometry(.013, .011, .16, 6), M(LEG), 0, -.08, 0, knee);
      mesh(new THREE.BoxGeometry(.04, .012, .09), M(LEG), 0, -.165, .03, knee);
      legs.push({ hip, knee });
    }
    parts = { B, neck, head, tail, legs, wings: [wl, wr] };
    const S = new THREE.Group(); S.add(R); R.scale.setScalar(1.6); return S;                              // etwas größer als in Wirklichkeit (sonst nur ein Punkt neben dem Rad)
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (typeof me === 'undefined' || !me || !me.r || !me.r.g || typeof state !== 'undefined' && state === 'menu' || typeof world === 'undefined' || !world) return;
    const dt = Math.min(.1, last ? (now - last) / 1000 : .016); last = now;
    if (!bird || !bird.parent) { bird = build(); scene.add(bird); bird.userData.init = false }
    const p = me.r.g.position, f = tf(me.s), t = now / 1000;
    const tx = p.x - f.tx * 3.2 + f.rx * 1.7, tz = p.z - f.tz * 3.2 + f.rz * 1.7;      // Ziel: schräg hinter dem Fahrer (rechts)
    if (!bird.userData.init || Math.hypot(bird.position.x - p.x, bird.position.z - p.z) > 40) { bird.position.set(tx, hAt(tx, tz), tz); bird.userData.init = true; vel = 0 }
    const dx = tx - bird.position.x, dz = tz - bird.position.z, dist = Math.hypot(dx, dz);
    const vmax = Math.max(4, (me.v || 0) * 1.6 + 3), want = dist < .25 ? 0 : Math.min(vmax, dist * 3);
    vel += (want - vel) * Math.min(1, dt * 6);
    if (vel > .05 && dist > .01) { bird.position.x += dx / dist * Math.min(vel * dt, dist); bird.position.z += dz / dist * Math.min(vel * dt, dist) }
    bird.position.y += (hAt(bird.position.x, bird.position.z) - bird.position.y) * Math.min(1, dt * 12);
    const yaw = vel > .5 ? Math.atan2(dx, dz) : Math.atan2(f.tx, f.tz);                // läuft in Bewegungsrichtung, sonst in Fahrtrichtung
    let dy = yaw - bird.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); bird.rotation.y += dy * Math.min(1, dt * 8);
    const run = Math.min(1, vel / 5);
    ph += dt * (4 + vel * 2.2) * (vel > .3 ? 1 : 0);
    const sw = Math.sin(ph) * .95 * run;
    parts.legs[0].hip.rotation.x = sw; parts.legs[1].hip.rotation.x = -sw;
    parts.legs[0].knee.rotation.x = Math.max(0, -Math.cos(ph)) * .9 * run; parts.legs[1].knee.rotation.x = Math.max(0, Math.cos(ph)) * .9 * run;
    parts.B.rotation.x = .28 * run;                                                    // Rumpf nach vorn geneigt beim Rennen
    parts.B.position.y = Math.abs(Math.sin(ph)) * .03 * run;
    parts.tail.rotation.x = -.35 - .25 * run + Math.sin(t * (run > .1 ? 12 : 2.2)) * (.05 + .05 * (1 - run));   // Schwanz in Ruhe langsam wippend
    parts.neck.rotation.x = -.5 + Math.sin(ph * 2) * .1 * run - .15 * run;
    parts.head.rotation.y = run < .1 ? Math.sin(t * .9) * .7 * (Math.sin(t * .37) > 0 ? 1 : .2) : 0;           // in Ruhe: Kopf dreht sich
    const sp = Math.sin(ph) * .25 * run; parts.wings[0].rotation.z = .15 + sp * .3; parts.wings[1].rotation.z = -.15 - sp * .3;
    let k = 1;                                                                         // aus größerer Entfernung vergrößern, damit er sichtbar bleibt
    const far = typeof camMode !== 'undefined' && camMode === 2 || typeof zoomLv !== 'undefined' && zoomLv >= 3;
    if (far) k = Math.max(1, Math.min(14, camera.position.distanceTo(bird.position) / 40));
    bird.scale.setScalar(k);
  }
  requestAnimationFrame(loop);
})();
