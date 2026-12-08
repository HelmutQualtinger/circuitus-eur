/* Rote Aura über dem Kopf des eigenen Fahrers (`me`): pulsierender roter Glanz + schwebender, langsam rotierender Ring, damit man ihn im Feld sofort erkennt.
   Hängt als Kind an me.r.g (wird bei jedem Neustart des Rennens neu angehängt); tags und nachts sichtbar. */
(function () {
  const Y = 2.15;
  let glowTex = null, last = null;
  const glow = () => glowTex || (glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })());
  function attach(e) {
    const A = new THREE.Group(); A.position.y = Y;
    const sp = (s, op, add) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xff1a10, transparent: true, depthWrite: false, fog: false, opacity: op, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.scale.set(s, s, 1); m.renderOrder = 8; return m };
    const core = sp(.9, .55, false), halo = sp(2.2, .5, true), outer = sp(4.2, .25, true);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.3, .03, 8, 36), new THREE.MeshBasicMaterial({ color: 0xff2a1a, fog: false })); ring.rotation.x = Math.PI / 2; ring.renderOrder = 8;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(.2, .02, 8, 28), new THREE.MeshBasicMaterial({ color: 0xff6a4a, fog: false })); ring2.rotation.x = Math.PI / 2; ring2.position.y = .12; ring2.renderOrder = 8;
    A.add(outer, halo, core, ring, ring2); e.r.g.add(A); return { A, halo, outer, core, ring, ring2 };
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (typeof me === 'undefined' || !me || !me.r || !me.r.g) return;
    if (!me.aura || me.aura.A.parent !== me.r.g) me.aura = attach(me);
    const o = me.aura, t = now / 1000, p = .5 + .5 * Math.sin(t * 3);
    /* Verstärkung in den beiden höchsten Verfolger-Zoomstufen (4/5 und 5/5) und in der freien Ansicht mit Abstand */
    let k = 1;   // Skalierung ~ Kameraabstand, damit die Aura auch aus 100–600 m als deutlicher roter Ring sichtbar bleibt
    const far = typeof camMode !== 'undefined' && camMode === 2 || typeof zoomLv !== 'undefined' && zoomLv >= 3;
    if (far) k = Math.max(1, Math.min(30, camera.position.distanceTo(me.r.g.position) / 22));
    const b = k > 1 ? Math.min(2, 1 + .12 * k) : 1;
    o.A.scale.setScalar(k); o.A.position.y = Y + .3 * (k - 1) + .05 * Math.sin(t * 2);
    o.ring.rotation.z = t * 1.6; o.ring2.rotation.z = -t * 2.4;
    o.halo.material.opacity = Math.min(1, (.35 + .25 * p) * b); o.outer.material.opacity = Math.min(.8, (.15 + .15 * p) * b * (k > 1 ? 1.5 : 1)); o.core.material.opacity = Math.min(1, .55 * b); o.halo.scale.setScalar(2 + .35 * p);
  }
  requestAnimationFrame(loop);
})();
