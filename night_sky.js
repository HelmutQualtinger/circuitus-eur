/* Nachtmodus: echter Sternhimmel (Rom, aktuelle Zeit), NASA-Sternkarte "Deep Star Maps 2020" (SVS 4851),
   Sternkatalog (≤ 6 mag), NASA-Bilder von M31, M33, M51 und dem Mond (Phase + Position nach Ephemeride).
   Benötigt aus index.html: SC, sky, scene, SUN, sun, THREE. */
(function () {
  const D2R = Math.PI / 180, LAT = 41.83 * D2R, LON = 12.47, R = 1400;
  const NS = { on: false, ready: false, loading: false, base: Date.now(), off: 0, lines: false, full: true };
  const $ = (id) => document.getElementById(id);
  const jd = (t) => t / 86400000 + 2440587.5;
  const lst = (t) => { const d = jd(t) - 2451545; const g = 280.46061837 + 360.98564736629 * d; return (((g + LON) % 360) + 360) % 360 * D2R };
  const eqVec = (ra, dec) => new THREE.Vector3(Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec));

  function basisMatrix(theta) {                                   // Äquatorial -> Szene (X=Ost-Nord-Rotation der Szene, Y=oben)
    const A = SC.axis, N = new THREE.Vector3(A[0], 0, -A[1]), E = new THREE.Vector3(A[1], 0, A[0]), U = new THREE.Vector3(0, 1, 0);
    const sp = Math.sin(LAT), cp = Math.cos(LAT), st = Math.sin(theta), ct = Math.cos(theta);
    const f = (ex, ey, ez) => {
      const x = ct * ex + st * ey, yw = st * ex - ct * ey, z = ez, Xs = x * sp - z * cp, Up = x * cp + z * sp;
      return new THREE.Vector3().addScaledVector(N, -Xs).addScaledVector(E, -yw).addScaledVector(U, Up);
    };
    return new THREE.Matrix4().makeBasis(f(1, 0, 0), f(0, 1, 0), f(0, 0, 1));
  }
  function moonSun(t) {                                           // einfache Ephemeride (Genauigkeit ~ 0,3°)
    const d = jd(t) - 2451545, eps = (23.4393 - 3.563e-7 * d) * D2R;
    const L = 218.316 + 13.176396 * d, Mm = (134.963 + 13.064993 * d) * D2R, F = (93.272 + 13.229350 * d) * D2R;
    const ml = (L + 6.289 * Math.sin(Mm)) * D2R, mb = 5.128 * Math.sin(F) * D2R;
    const mra = Math.atan2(Math.sin(ml) * Math.cos(eps) - Math.tan(mb) * Math.sin(eps), Math.cos(ml));
    const mdec = Math.asin(Math.sin(mb) * Math.cos(eps) + Math.cos(mb) * Math.sin(eps) * Math.sin(ml));
    const Ls = 280.460 + 0.9856474 * d, g = (357.528 + 0.9856003 * d) * D2R, sl = (Ls + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * D2R;
    const sra = Math.atan2(Math.sin(sl) * Math.cos(eps), Math.cos(sl)), sdec = Math.asin(Math.sin(eps) * Math.sin(sl));
    const cosPsi = Math.cos(mb) * Math.cos(ml - sl);
    return { moon: eqVec(mra, mdec), sun: eqVec(sra, sdec), illum: (1 - cosPsi) / 2 };
  }
  const altOf = (v, theta) => { const w = v.clone().applyMatrix4(basisMatrix(theta)); return Math.asin(w.y) / D2R };
  function bestTime() {                                            // Nachtzeit (Rom 17–05 Uhr) mit hochstehendem, hellem Mond
    const hr = new Intl.DateTimeFormat('de-AT', { hour: 'numeric', hour12: false, timeZone: 'Europe/Rome' });
    let best = null, bs = -1e9; const t0 = Date.now();
    for (let m = 0; m < 36 * 60; m += 20) {
      const t = t0 + m * 60000, h = parseInt(hr.format(t), 10) % 24;
      if (!(h >= 17 || h < 5)) continue;
      const ms = moonSun(t), a = altOf(ms.moon, lst(t)), s = a * (NS.full ? 1 : .3 + ms.illum);
      if (s > bs) { bs = s; best = t }
    }
    return best || t0;
  }

  const tex = (u) => new Promise((ok) => new THREE.TextureLoader().load(u, ok, undefined, () => ok(null)));
  const starCol = (bv) => { const c = Math.max(-.3, Math.min(1.8, bv)); return c < .4 ? [.62 + c * .5, .75 + c * .4, 1] : c < 1 ? [1, 1 - (c - .4) * .25, .88 - (c - .4) * .55] : [1, .85 - (c - 1) * .4, .55 - (c - 1) * .3] };

  async function init() {
    NS.loading = true;
    // file://: fetch/Textur-Laden ist gesperrt -> eingebettete Daten aus night_data.js (Base64)
    const FILE = location.protocol === 'file:';
    if (FILE && !window.NIGHT_DATA) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'night_data.js'; sc.onload = ok; sc.onerror = () => no(new Error('night_data.js fehlt')); document.head.appendChild(sc) });
    const ND = window.NIGHT_DATA, jf = (u, k) => FILE ? Promise.resolve(ND[k]) : fetch(u).then(r => r.json()), tx = (n) => tex(FILE ? ND.img[n] : 'assets/' + n + '.jpg');
    const [stars, lines, map, m31, m33, m51, moon] = await Promise.all([
      jf('assets/stars6.json', 'stars'), jf('assets/constellations.lines.json', 'lines'),
      tx('starmap_smooth'), tx('m31'), tx('m33'), tx('m51'), tx('moon_full')]);
    const G = new THREE.Group(); NS.eq = new THREE.Group(); NS.eq.matrixAutoUpdate = false; G.add(NS.eq); sky.add(G); NS.G = G;
    // Himmelskugel mit NASA-Sternkarte (RA 0h in der Bildmitte, RA nach links wachsend)
    NS.invU = { value: new THREE.Matrix3() };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(R * 1.02, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { map: { value: map }, inv: NS.invU },
      vertexShader: 'varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz-modelMatrix[3].xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 vP;uniform sampler2D map;uniform mat3 inv;
        void main(){vec3 d=normalize(vP);float h=d.y;vec3 e=inv*d;float ra=atan(e.y,e.x),dec=asin(clamp(e.z,-1.,1.));
          vec2 uv=vec2(.5-ra/6.2831853,.5+dec/3.1415927);vec3 m=texture2D(map,uv).rgb;
          m=pow(m,vec3(1.25))*1.25;
          vec3 hor=vec3(.022,.03,.062),top=vec3(.001,.003,.012);vec3 col=mix(hor,top,pow(clamp(h,0.,1.),.3));
          col+=m*smoothstep(-.05,.18,h);col=mix(col,hor*.8,smoothstep(0.,-.12,h));gl_FragColor=vec4(col,1.);}`
    }));
    dome.renderOrder = -.9; dome.frustumCulled = false; G.add(dome); NS.dome = dome;
    // Sternkatalog
    const F = stars.features, n = F.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), siz = new Float32Array(n), br = new Float32Array(n);
    F.forEach((f, i) => {
      let ra = f.geometry.coordinates[0]; if (ra < 0) ra += 360; const v = eqVec(ra * D2R, f.geometry.coordinates[1] * D2R).multiplyScalar(R);
      pos.set([v.x, v.y, v.z], i * 3); const c = starCol(parseFloat(f.properties.bv) || .5); col.set(c, i * 3);
      const mag = f.properties.mag; siz[i] = Math.max(1.3, Math.min(7, 1.5 + (6.3 - mag) * .75)); br[i] = Math.max(.28, Math.min(1, 1.1 - mag * .12));
    });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    sg.setAttribute('size', new THREE.BufferAttribute(siz, 1)); sg.setAttribute('br', new THREE.BufferAttribute(br, 1));
    const pts = new THREE.Points(sg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, fog: false, uniforms: { dpr: { value: Math.min(devicePixelRatio, 2) } },
      vertexShader: `attribute float size;attribute float br;attribute vec3 color;varying vec3 vC;varying float vA;uniform float dpr;
        void main(){vC=color;vec3 w=(modelMatrix*vec4(position,1.)).xyz-modelMatrix[3].xyz;float h=normalize(w).y;
          vA=br*smoothstep(-.02,.14,h);gl_PointSize=size*dpr;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: 'varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,.05,r);gl_FragColor=vec4(vC*vA*a*1.7,1.);}'
    }));
    pts.frustumCulled = false; pts.renderOrder = -.8; NS.eq.add(pts);
    // Sternbilder
    const lp = [];
    for (const f of lines.features) for (const ls of (f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [f.geometry.coordinates]))
      for (let i = 0; i < ls.length - 1; i++) for (const q of [ls[i], ls[i + 1]]) { let ra = q[0]; if (ra < 0) ra += 360; const v = eqVec(ra * D2R, q[1] * D2R).multiplyScalar(R * .995); lp.push(v.x, v.y, v.z) }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    NS.lines3 = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x5f88c8, transparent: true, opacity: .45, depthWrite: false, fog: false }));
    NS.lines3.frustumCulled = false; NS.lines3.visible = false; NS.lines3.renderOrder = -.7; NS.eq.add(NS.lines3);
    // Galaxien (NASA): Größen übertrieben, damit sie sichtbar sind
    const placeQuad = (mesh, ra, dec, deg) => {
      const d = eqVec(ra * D2R, dec * D2R), z = d.clone().negate(), x = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 0, 1)).normalize(), y = new THREE.Vector3().crossVectors(z, x);
      mesh.matrixAutoUpdate = false; mesh.matrix.makeBasis(x, y, z).setPosition(d.multiplyScalar(R * .99)); const s = 2 * R * Math.tan(deg / 2 * D2R); mesh.matrix.scale(new THREE.Vector3(s, s, 1)); return mesh;
    };
    const gal = (t, ra, dec, deg, ar) => {
      if (!t) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, fog: false, side: THREE.DoubleSide, uniforms: { map: { value: t }, gain: { value: 1.15 } },
        vertexShader: 'varying vec2 vU;varying float vH;void main(){vU=uv;vec3 w=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;vH=normalize(w).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 vU;varying float vH;uniform sampler2D map;uniform float gain;void main(){vec3 c=texture2D(map,vU).rgb;float m=smoothstep(.5,.12,length(vU-.5));float l=max(c.r,max(c.g,c.b));c=pow(c,vec3(1.25));gl_FragColor=vec4(c*gain*m*smoothstep(-.02,.12,vH),1.);}'
      })); m.frustumCulled = false; m.renderOrder = -.6; placeQuad(m, ra, dec, deg); NS.eq.add(m);
    };
    gal(m31, 10.68, 41.27, 11); gal(m33, 23.46, 30.66, 5.5); gal(m51, 202.47, 47.2, 4);
    // Mond (Phase aus Sonnenrichtung, NASA-Foto), starke Aureole
    NS.moonU = { sunDir: { value: new THREE.Vector3() }, e1: { value: new THREE.Vector3() }, e2: { value: new THREE.Vector3() }, m: { value: new THREE.Vector3() } };
    const mm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: Object.assign({ map: { value: moon } }, NS.moonU),
      vertexShader: 'varying vec2 vU;varying float vH;void main(){vU=uv;vH=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vU;varying float vH;uniform sampler2D map;uniform vec3 sunDir,e1,e2,m;void main(){if(vH<0.)discard;vec2 p=(vU-.5)*2.;float r=length(p);if(r>1.)discard;
        vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));float lit=dot(n,vec3(dot(sunDir,e1),dot(sunDir,e2),-dot(sunDir,m)));
        float l=smoothstep(-.04,.06,lit)*max(lit,0.);vec3 c=texture2D(map,vU*.98+.01).rgb;
        float e=smoothstep(1.,.97,r);gl_FragColor=vec4(c*(.035+1.9*pow(l,.7))*e,e);}`
    }));
    mm.frustumCulled = false; mm.renderOrder = -.4; NS.eq.add(mm); NS.moon = mm;
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, fog: false, side: THREE.DoubleSide, uniforms: { k: { value: 1 } },
      vertexShader: 'varying vec2 vU;varying float vH;void main(){vU=uv;vH=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vU;varying float vH;uniform float k;void main(){if(vH<0.)discard;float r=length(vU-.5)*2.;float a=(pow(max(0.,1.-r),3.4)*.28+pow(max(0.,1.-r),10.)*.8)*k;gl_FragColor=vec4(vec3(.62,.72,1.)*a*1.3,1.);}'
    }));
    halo.frustumCulled = false; halo.renderOrder = -.5; NS.eq.add(halo); NS.halo = halo;
    NS.hemi = scene.children.find(o => o.isHemisphereLight);
    NS.saved = { sunC: sun.color.clone(), sunI: sun.intensity, hemiI: NS.hemi.intensity, hemiS: NS.hemi.color.clone(), hemiG: NS.hemi.groundColor.clone(), fog: scene.fog.color.clone(), SUN: SUN.clone() };
    NS.base = bestTime(); NS.ready = true; NS.loading = false;
  }

  function refresh() {
    if (!NS.ready) return;
    const tm = NS.base + NS.off * 3600000, th = lst(tm), M = basisMatrix(th);
    NS.eq.matrix.copy(M); NS.eq.matrixWorldNeedsUpdate = true; NS.eq.updateMatrixWorld(true);
    NS.invU.value.setFromMatrix4(M).transpose();
    const ms = moonSun(tm); if (NS.full) { ms.sun = ms.moon.clone().negate(); ms.illum = 1 } const md = ms.moon.clone(), z = md.clone().negate(), x = new THREE.Vector3().crossVectors(md, new THREE.Vector3(0, 0, 1)).normalize(), y = new THREE.Vector3().crossVectors(z, x);
    const place = (mesh, deg) => { mesh.matrixAutoUpdate = false; mesh.matrix.makeBasis(x, y, z).setPosition(md.clone().multiplyScalar(R * .98)); const s = 2 * R * Math.tan(deg / 2 * D2R); mesh.matrix.scale(new THREE.Vector3(s, s, 1)) };
    place(NS.moon, 6); place(NS.halo, 20); NS.halo.material.uniforms.k.value = .25 + .75 * ms.illum;
    NS.moonU.sunDir.value.copy(ms.sun); NS.moonU.e1.value.copy(x); NS.moonU.e2.value.copy(y); NS.moonU.m.value.copy(md);
    const mw = md.clone().applyMatrix4(M), alt = Math.asin(mw.y) / D2R;
    // Mondlicht: starkes, bläuliches Richtungslicht (bei tiefem/untergegangenem Mond mit Mindesthöhe)
    // Mond über dem Horizont: Richtungslicht aus echter Richtung mit Schatten. Darunter: kein Richtungslicht, keine Schatten, nur diffuses Himmelslicht.
    const k = Math.max(0, Math.min(1, (alt + 2) / 10));           // Ein-/Ausblenden zwischen -2° und +8° Mondhöhe
    const dir = mw.clone(); if (dir.y < .12) { dir.y = .12; dir.normalize() }
    SUN.copy(dir); sun.color.set(0xb4ccff); sun.intensity = (.55 + 1.25 * ms.illum) * k; sun.castShadow = k > .02;
    NS.hemi.color.set(0x24386a); NS.hemi.groundColor.set(0x0b1020); NS.hemi.intensity = .55 + .65 * (1 - k);
    scene.fog.color.set(0x050a18);
    for (const w of waterMats) { w.color.set(0x1b2432); w.specular.set(0x8fa6d6); w.shininess = 90; w.opacity = .94 }      // dunkler Fluss, nur noch Mondglanz
    const f = new Intl.DateTimeFormat('de-AT', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', timeZone: 'Europe/Rome' }).format(tm);
    $('skyTime').textContent = t('{0} Uhr · Mond {1} % · {2}', f, Math.round(ms.illum * 100), alt > 0 ? t('{0}° hoch', Math.round(alt)) : t('unter dem Horizont'));
  }

  window.setNight = async function (on) {
    if (on && !NS.ready) { if (NS.loading) return; $('bNight').textContent = 'Lade Himmel …'; I18N.apply(); try { await init() } catch (err) { console.error('Nachthimmel:', err); NS.loading = false; $('bNight').textContent = 'Nacht'; I18N.apply(); return } }
    NS.on = on; controls.maxPolarAngle = THREE.MathUtils.degToRad(on ? 178 : 125); $('bNight').classList.toggle('on', on); $('bNight').textContent = 'Nacht'; I18N.apply(); $('nightRow').style.display = on ? 'flex' : 'none';
    if (on) { sky.material.visible = false; NS.G.visible = true; refresh() }
    else if (NS.ready) {
      sky.material.visible = true; NS.G.visible = false; const s = NS.saved; sun.color.copy(s.sunC); sun.intensity = s.sunI; SUN.copy(s.SUN); sun.castShadow = true;
      NS.hemi.intensity = s.hemiI; NS.hemi.color.copy(s.hemiS); NS.hemi.groundColor.copy(s.hemiG); scene.fog.color.copy(s.fog);
      for (const w of waterMats) { w.color.set(0xffffff); w.specular.set(0xffd9a0); w.shininess = 70; w.opacity = .9 }
    }
  };
  window.nightOn = () => NS.on;
  window.nightDebug = { NS, basisMatrix, lst, moonSun, eqVec, altOf, bestTime };
  $('bNight').addEventListener('click', () => setNight(!NS.on));
  $('skyOff').addEventListener('input', (e) => { NS.off = +e.target.value; refresh() });
  $('cFull').addEventListener('change', (e) => { NS.full = e.target.checked; refresh() });
  $('cConst').addEventListener('change', (e) => { if (NS.lines3) NS.lines3.visible = e.target.checked });
  addEventListener('keydown', (e) => { if ((e.key === 'n' || e.key === 'N') && !e.metaKey && !e.ctrlKey) setNight(!NS.on) });
  setInterval(() => { if (NS.on) refresh() }, 30000);
  // URL-Parameter ?night: direkt im Nachtmodus starten (wartet, bis die Welt aufgebaut ist)
  { const P = new URLSearchParams(location.search), nv = (P.get('night') || '').toLowerCase();   // ?night / ?night=1 = Nacht, ?night=0 / ?day = Tag
   if (P.has('night') && nv !== '0' && nv !== 'false' && nv !== 'day' && !P.has('day')) {
    const t = setInterval(() => { if (waterMats.length) { clearInterval(t); setNight(true) } }, 250);
   } }
})();
