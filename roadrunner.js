/* Wegekuckuck (Roadrunner) und Kojote: der Roadrunner läuft dicht neben/hinter dem eigenen Fahrer `me`, der Kojote hetzt knapp hinter dem Roadrunner her.
   Prozedurale Modelle (Blick nach +Z) als Welt-Objekte in `scene`; Tempo folgt dem Fahrer, bei Stillstand stehen beide (Schwanzwippen, Kopfdrehen, Hecheln). */
(function () {
  const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .9 }, o));
  const mesh = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m };
  const wrap = (R, s) => { const S = new THREE.Group(); S.add(R); R.scale.setScalar(s); return S };

  function buildRR() {
    const BODY = 0x6a5842, DARK = 0x2b241c, BELLY = 0xeee3c8, BEAK = 0x4a4038, LEG = 0xb8a47a;
    const R = new THREE.Group(), B = new THREE.Group(); R.add(B);
    mesh(new THREE.SphereGeometry(1, 14, 10), M(BODY), 0, .36, 0, B).scale.set(.1, .1, .27);
    mesh(new THREE.SphereGeometry(1, 12, 8), M(BELLY), 0, .31, .02, B).scale.set(.085, .07, .22);
    const neck = new THREE.Group(); neck.position.set(0, .4, .2); B.add(neck);
    mesh(new THREE.CylinderGeometry(.035, .05, .17, 8), M(BODY), 0, .08, .05, neck).rotation.x = .5;
    const head = new THREE.Group(); head.position.set(0, .17, .1); neck.add(head);
    mesh(new THREE.SphereGeometry(.062, 12, 8), M(BODY), 0, 0, 0, head);
    mesh(new THREE.ConeGeometry(.026, .17, 8), M(BEAK), 0, -.008, .13, head).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(.014, 6, 6), M(0xffffff, { roughness: .3 }), s * .05, .014, .035, head); mesh(new THREE.SphereGeometry(.007, 6, 6), M(0x000000), s * .058, .014, .04, head) }
    mesh(new THREE.ConeGeometry(.03, .14, 6), M(DARK), 0, .06, -.07, head).rotation.x = -1.15;
    const tail = new THREE.Group(); tail.position.set(0, .38, -.24); B.add(tail);
    mesh(new THREE.BoxGeometry(.075, .015, .5), M(DARK), 0, 0, -.25, tail);
    mesh(new THREE.BoxGeometry(.078, .017, .06), M(0xf3efe4), 0, 0, -.52, tail);
    const wl = mesh(new THREE.SphereGeometry(1, 8, 6), M(0x5a4936), -.095, .38, -.02, B); wl.scale.set(.025, .07, .2); const wr = wl.clone(); wr.position.x = .095; B.add(wr);
    const legs = [];
    for (const s of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(s * .05, .3, 0); B.add(hip);
      mesh(new THREE.CylinderGeometry(.018, .016, .16, 6), M(LEG), 0, -.08, 0, hip);
      const knee = new THREE.Group(); knee.position.y = -.16; hip.add(knee);
      mesh(new THREE.CylinderGeometry(.013, .011, .16, 6), M(LEG), 0, -.08, 0, knee);
      mesh(new THREE.BoxGeometry(.04, .012, .09), M(LEG), 0, -.165, .03, knee);
      legs.push({ hip, knee });
    }
    return { obj: wrap(R, 1.6), B, neck, head, tail, legs, wings: [wl, wr], quad: false };
  }

  function buildCoyote() {
    const FUR = 0x9a8466, BACK = 0x6f5d46, BELLY = 0xd9cdb2, DARK = 0x2a231b;
    const R = new THREE.Group(), B = new THREE.Group(); R.add(B);
    mesh(new THREE.SphereGeometry(1, 14, 10), M(FUR), 0, .5, 0, B).scale.set(.13, .14, .4);
    mesh(new THREE.SphereGeometry(1, 12, 8), M(BACK), 0, .58, -.02, B).scale.set(.1, .07, .36);       // dunklerer Rücken
    mesh(new THREE.SphereGeometry(1, 12, 8), M(BELLY), 0, .42, .04, B).scale.set(.1, .07, .3);
    const neck = new THREE.Group(); neck.position.set(0, .58, .3); B.add(neck);
    mesh(new THREE.CylinderGeometry(.06, .09, .22, 8), M(FUR), 0, .06, .05, neck).rotation.x = .9;
    const head = new THREE.Group(); head.position.set(0, .13, .15); neck.add(head);
    mesh(new THREE.SphereGeometry(.085, 12, 8), M(FUR), 0, 0, 0, head);
    mesh(new THREE.ConeGeometry(.045, .2, 8), M(BELLY), 0, -.02, .15, head).rotation.x = Math.PI / 2 + .12;     // Schnauze
    mesh(new THREE.SphereGeometry(.018, 6, 6), M(0x000000), 0, .0, .255, head);                                // Nase
    const jaw = mesh(new THREE.BoxGeometry(.05, .014, .14), M(BELLY), 0, -.055, .12, head); jaw.rotation.x = .25;
    mesh(new THREE.BoxGeometry(.03, .012, .07), M(0xe0708a), 0, -.07, .13, head).rotation.x = .25;              // Zunge
    for (const s of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(.035, .13, 5), M(FUR), s * .055, .1, -.02, head); ear.rotation.z = -s * .25;
      mesh(new THREE.SphereGeometry(.012, 6, 6), M(0xe8b830), s * .05, .025, .07, head); mesh(new THREE.SphereGeometry(.006, 6, 6), M(0x000000), s * .058, .025, .076, head);
    }
    const tail = new THREE.Group(); tail.position.set(0, .52, -.38); B.add(tail);
    const tb = mesh(new THREE.ConeGeometry(.055, .42, 8), M(BACK), 0, -.17, -.07, tail); tb.rotation.x = -.35; mesh(new THREE.SphereGeometry(.045, 8, 6), M(DARK), 0, -.36, -.14, tail);
    const legs = [];
    for (const [z, fr] of [[.28, 1], [-.28, 0]]) for (const s of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(s * .075, .46, z); B.add(hip);
      mesh(new THREE.CylinderGeometry(.04, .03, .22, 6), M(FUR), 0, -.1, 0, hip);
      const knee = new THREE.Group(); knee.position.y = -.2; hip.add(knee);
      mesh(new THREE.CylinderGeometry(.026, .02, .22, 6), M(FUR), 0, -.1, 0, knee);
      mesh(new THREE.BoxGeometry(.05, .02, .09), M(DARK), 0, -.21, .02, knee);
      legs.push({ hip, knee, fr, s });
    }
    return { obj: wrap(R, 1.3), B, neck, head, tail, legs, jaw, quad: true };
  }

  const st = { rr: null, co: null, last: null, ph: 0, cph: 0, idle: 0, v1: 0, v2: 0 };
  /* gemeinsame Bewegung: pos bewegt sich auf (tx,tz) zu, Tempo geglättet, Höhe aus dem Gelände */
  function walk(c, tx, tz, dt, vmax, key, fallbackYaw) {
    const o = c.obj, dx = tx - o.position.x, dz = tz - o.position.z, dist = Math.hypot(dx, dz);
    const want = dist < .15 ? 0 : Math.min(vmax, dist * 4);
    st[key] += (want - st[key]) * Math.min(1, dt * 7);
    const v = st[key];
    if (v > .05 && dist > .01) { const m = Math.min(v * dt, dist); o.position.x += dx / dist * m; o.position.z += dz / dist * m }
    o.position.y += (roadY(o.position.x, o.position.z) - o.position.y) * Math.min(1, dt * 12);
    const yaw = v > .5 ? Math.atan2(dx, dz) : fallbackYaw;
    let d = yaw - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * Math.min(1, dt * 9);
    return { v, run: Math.min(1, v / 5), yaw: o.rotation.y };
  }

  /* Fahrbahnhöhe am Ort (x,z) nahe dem Fahrer: Strecke (inkl. Anhebung) + Asphaltdicke – nicht das Gelände, sonst tauchen die Beine ein */
  function roadY(x, z) { const f = tf(me.s), p = me.r.g.position, ds = (x - p.x) * f.tx + (z - p.z) * f.tz; return tf(Math.max(0, Math.min(TLEN - 1, me.s + ds))).yr + .16 }
  function loop(now, dt0) {
    if (typeof me === 'undefined' || !me || !me.r || !me.r.g || typeof state !== 'undefined' && state === 'menu' || typeof world === 'undefined' || !world) return;
    const dt = dt0 || .016;   // Takt vom Hauptschleifenaufruf (vor dem Rendern) → kein Nachlaufen der Tiere
    const t = now / 1000, p = me.r.g.position, f = tf(me.s);
    if (!st.rr || !st.rr.obj.parent) { st.rr = buildRR(); st.co = buildCoyote(); scene.add(st.rr.obj, st.co.obj); st.init = false; window.EURANI = [st.rr.obj, st.co.obj] }
    const rr = st.rr, co = st.co, ro = rr.obj, cobj = co.obj;
    const rx = p.x - f.tx * 1.7 + f.rx * 1.0, rz = p.z - f.tz * 1.7 + f.rz * 1.0;        // Roadrunner: dicht hinter/neben dem Rad
    if (!st.init || Math.hypot(ro.position.x - p.x, ro.position.z - p.z) > 40) {
      ro.position.set(rx, roadY(rx, rz), rz); const cx = rx - f.tx * 2.2, cz = rz - f.tz * 2.2; cobj.position.set(cx, roadY(cx, cz), cz); st.v1 = st.v2 = 0; st.init = true;
    }
    const vr = Math.max(4, (me.v || 0) * 1.6 + 3);
    const a = walk(rr, rx, rz, dt, vr, 'v1', Math.atan2(f.tx, f.tz));
    /* Kojote: knapp hinter dem Roadrunner (in dessen Blickrichtung zurück), leicht seitlich pendelnd */
    const hx = Math.sin(ro.rotation.y), hz = Math.cos(ro.rotation.y), sw = Math.sin(t * 1.7) * .35;
    const cx = ro.position.x - hx * 1.6 + hz * sw, cz = ro.position.z - hz * 1.6 - hx * sw;
    const b = walk(co, cx, cz, dt, vr * 1.05, 'v2', ro.rotation.y);
    /* Roadrunner-Animation */
    st.ph += dt * (4 + a.v * 2.2) * (a.v > .3 ? 1 : 0);
    const sp = Math.sin(st.ph) * .95 * a.run;
    rr.legs[0].hip.rotation.x = sp; rr.legs[1].hip.rotation.x = -sp;
    rr.legs[0].knee.rotation.x = Math.max(0, -Math.cos(st.ph)) * .9 * a.run; rr.legs[1].knee.rotation.x = Math.max(0, Math.cos(st.ph)) * .9 * a.run;
    rr.B.rotation.x = .28 * a.run; rr.B.position.y = Math.abs(Math.sin(st.ph)) * .03 * a.run;
    rr.tail.rotation.x = -.35 - .25 * a.run + Math.sin(t * (a.run > .1 ? 12 : 2.2)) * (.05 + .05 * (1 - a.run));
    rr.neck.rotation.x = -.5 + Math.sin(st.ph * 2) * .1 * a.run - .15 * a.run;
    rr.head.rotation.y = a.run < .1 ? Math.sin(t * .9) * .7 * (Math.sin(t * .37) > 0 ? 1 : .2) : 0;
    const ws = Math.sin(st.ph) * .25 * a.run; rr.wings[0].rotation.z = .15 + ws * .3; rr.wings[1].rotation.z = -.15 - ws * .3;
    /* Kojote-Animation: Galopp (Vorder-/Hinterbeine paarweise versetzt), Hecheln */
    st.cph += dt * (5 + b.v * 1.6) * (b.v > .3 ? 1 : 0);
    for (const l of co.legs) { const q = st.cph + (l.fr ? 0 : 1.2) + (l.s > 0 ? .25 : 0); l.hip.rotation.x = Math.sin(q) * .8 * b.run; l.knee.rotation.x = Math.max(0, Math.cos(q)) * .7 * b.run }
    co.B.rotation.x = Math.sin(st.cph) * .05 * b.run; co.B.position.y = Math.abs(Math.sin(st.cph)) * .05 * b.run;
    co.tail.rotation.x = .1 + Math.sin(t * 3) * .08; co.neck.rotation.x = -.35 + .1 * b.run;
    co.jaw.rotation.x = .25 + Math.abs(Math.sin(t * 9)) * .3;
    co.head.rotation.y = b.run < .1 ? Math.sin(t * .8 + 1) * .6 : 0;
    /* aus größerer Entfernung vergrößern, damit beide sichtbar bleiben */
    const far = typeof camMode !== 'undefined' && camMode === 2 || typeof zoomLv !== 'undefined' && zoomLv >= 3;
    for (const c of [ro, cobj]) c.scale.setScalar(far ? Math.max(1, Math.min(14, camera.position.distanceTo(c.position) / 40)) : 1);
  }
  (window.EURTICK = window.EURTICK || []).push(loop);
})();
