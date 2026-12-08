/* Fahrradlichter bei Nacht: weißes Frontlicht mit Lichtkegel (Spot für den eigenen Fahrer, additiver Kegel für alle) und rotes Rücklicht.
   Eigene Schleife; hängt die Lampen einmalig an jeden Fahrer (ents[i].r.g) und blendet sie nur im Nachtmodus ein. */
(function () {
  const AMB = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false };
  let glowTex = null, beamGeo = null;
  function glow() {
    if (glowTex) return glowTex;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return glowTex = new THREE.CanvasTexture(c);
  }
  const beamMat = new THREE.ShaderMaterial({         // weicher Lichtkegel: zum Rand (Silhouette) und zum Ende hin ausblendend, kein harter Kegelmantel
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uK: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vT; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); vT=clamp(position.z/20.,0.,1.); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; varying float vT; uniform float uK; void main(){ float d=abs(dot(normalize(vN),normalize(vV))); float edge=smoothstep(0.,.45,d); float len=exp(-vT*6.)*smoothstep(0.,.05,vT); float a=edge*len*.35*uK; gl_FragColor=vec4(vec3(1.,.96,.82)*a,a); }'
  });
  function beam() {                                   // Spitze im Ursprung, Achse +Z, 20 m lang
    if (beamGeo) return beamGeo;
    const L = 20, g = new THREE.CylinderGeometry(1.6, .03, L, 32, 10, true); g.translate(0, -L / 2, 0); g.rotateX(-Math.PI / 2);
    return beamGeo = g;
  }
  let poolTex = null;
  function pool() {                                   // Lichtfleck am Boden: Helligkeit fällt ~1/d² mit der Entfernung, Breite wächst
    if (poolTex) return poolTex;
    const W = 64, H = 160, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H);
    for (let j = 0; j < H; j++) { const d = 1 + j / (H - 1) * 17, base = 1 / (1 + Math.pow(d / 3.2, 2)), w = .7 + .16 * d, fe = Math.min(1, j / 6);
      for (let i = 0; i < W; i++) { const u = (i / (W - 1) - .5) * 5, v = Math.exp(-3 * Math.pow(u / w, 2)) * base * fe, k = (j * W + i) * 4; const a = Math.round(255 * Math.min(1, v * 1.6)); im.data[k] = im.data[k + 1] = im.data[k + 2] = a; im.data[k + 3] = 255 } }
    x.putImageData(im, 0, 0); return poolTex = new THREE.CanvasTexture(c);
  }
  function attach(e) {
    const g = e.r.g, L = new THREE.Group(); L.visible = false;
    const glowM = (r, col, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: col, ...AMB })); sp.scale.set(s, s, 1); return sp };
    const lampM = new THREE.MeshBasicMaterial({ color: 0xffffff }), tailM = new THREE.MeshBasicMaterial({ color: 0xff2020 });
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(.05, .035, .05), lampM); lamp.position.set(0, .90, .47); L.add(lamp);
    const hg = glowM(0, 0xfff2d0, .7); hg.position.set(0, .9, .5); L.add(hg);
    const bm = new THREE.Mesh(beam(), beamMat); bm.position.set(0, .9, .5); bm.rotation.x = .12; bm.renderOrder = 3; L.add(bm);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(5, 18), new THREE.MeshBasicMaterial({ map: pool(), color: 0xfff1d0, ...AMB, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); pl.rotation.x = -Math.PI / 2; pl.rotation.z = Math.PI; pl.position.set(0, .06, 10); pl.renderOrder = 2; L.add(pl);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(.05, .04, .03), tailM); tail.position.set(0, .93, -.43); L.add(tail);
    const tg = glowM(0, 0xff2a1a, .55); tg.position.set(0, .93, -.46); L.add(tg);
    const tg2 = glowM(0, 0xff2a1a, 1.4); tg2.material.opacity = .3; tg2.position.copy(tg.position); L.add(tg2);
    let spot = null;
    if (e === me) {                                   // echtes Licht auf der Straße nur beim eigenen Fahrer
      spot = new THREE.SpotLight(0xfff0d8, 0, 45, .5, 1, 2); spot.position.set(0, .9, .5); const tgt = new THREE.Object3D(); tgt.position.set(0, -.5, 14); L.add(tgt); spot.target = tgt; L.add(spot);
    }
    g.add(L); e.lamps = { L, spot, tg, tg2 };
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (typeof ents === 'undefined' || !ents.length || typeof me === 'undefined' || !me || typeof nightOn !== 'function') return;
    const night = nightOn(), t = now / 1000;
    for (const e of ents) {
      if (!e.r || !e.r.g) continue;
      if (!e.lamps) attach(e);
      const l = e.lamps; l.L.visible = night;
      if (night) {
        const fl = .85 + .15 * Math.sin(t * 6 + e.r.tw);          // leichtes Blinken des Rücklichts
        l.tg.material.opacity = fl; l.tg2.material.opacity = .3 * fl;
        if (l.spot) l.spot.intensity = 14;
      } else if (l.spot) l.spot.intensity = 0;
    }
  }
  requestAnimationFrame(loop);
})();
