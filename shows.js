/* Shows: Feuerwerk am Colosseo Quadrato und Lasershow an der Nuvola.
   Eigene Animationsschleife; wartet, bis die Welt gebaut ist (EURLM). Beides lässt sich per Häkchen „Show“ ausschalten (Taste F).
   Nur im Nachtmodus (Taste N) sichtbar. Läuft nur, wenn die Kamera weniger als 5 km entfernt ist. */
(function () {
  let built = false, FW = null, LS = null, on = true, last = 0;
  const UP = new THREE.Vector3(0, 1, 0), AMB = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const palettes = [[1, .04, .02], [1, .62, 0], [.04, 1, .12], [.02, .4, 1], [.85, .04, 1], [1, .02, .5], [1, .3, 0], [0, 1, .8]];   // gesättigte Reinfarben

  function waterLevelNear(x, z) {                      // Wasserspiegel (Szenen-y) am nächsten Wasserrasterpunkt (Laghetto); ohne Wasser in der Nähe 0
    const i0 = Math.round((x - GX0) / STEP), j0 = Math.round((z - GZ0) / STEP);
    for (let r = 0; r < 140; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
      const k = j * NX + i; if (CLS[k] === 2) return WLf ? WLf[k] : 0;
    }
    return 0;
  }
  let maskTex = null; const getMask = () => maskTex || (maskTex = waterMask());
  function waterMask() {                              // 1 = Wasserzelle (Gelände unter dem Wasserspiegel), sonst 0; Auflösung wie das Höhenraster
    const d = new Uint8Array(NX * NZ); for (let k = 0; k < d.length; k++) d[k] = (CLS[k] === 2) ? 255 : 0;
    const t = new THREE.DataTexture(d, NX, NZ, THREE.RedFormat, THREE.UnsignedByteType); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
  }
  function buildFireworks(tw) {
    const N = 16000, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), g = new THREE.BufferGeometry();
    pos.fill(-1e5); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const size = new Float32Array(N); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial(Object.assign({           // scharfe Funken: harte Kreiskante statt weicher Sprite-Textur
      uniforms: { uScale: { value: 300 } },
      vertexShader: 'attribute float size; varying vec3 vC; uniform float uScale; void main(){ vC=color; if(position.y<.5){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; return; } vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=max(1.6,size*uScale/-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=1.-smoothstep(.72,1.,r); if(a<.01) discard; gl_FragColor=vec4(vC*a*1.25,1.); }',
      vertexColors: true
    }, AMB));
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    // Spiegelung im Fluss: gleiche Funken, an der Wasserfläche (y=0) gespiegelt. Bildposition = Schnittpunkt Blickstrahl/Wasserfläche, deshalb
    // verdecken Ufer, Brücken und Bäume sie korrekt und sie erscheinen nur dort, wo Wasser zu sehen ist. Leicht gekräuselt, senkrecht gestreckt, gedämpft.
    const mat2 = new THREE.ShaderMaterial(Object.assign({
      uniforms: { uScale: { value: 300 }, uT: { value: 0 }, uK: { value: .42 }, uMask: { value: getMask() }, uG: { value: new THREE.Vector4(GX0, GZ0, STEP, 0) }, uN: { value: new THREE.Vector2(NX, NZ) }, uWL: { value: waterLevelNear(tw.x, tw.z) } },
      vertexShader: 'attribute float size; varying vec3 vC; varying vec2 vM; uniform float uScale, uT, uWL; uniform vec4 uG; uniform vec2 uN; void main(){ vC=color; vec3 P=position; if(P.y<-9e4||cameraPosition.y<uWL+1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; return; } P.y=2.*uWL-P.y; vec3 C=cameraPosition; float s=(C.y-uWL)/(C.y-P.y); vec3 Q=C+(P-C)*s; Q.y=uWL+.06;'
        + ' float w=(1.+.4*sin(P.y*.05))*(.6+.05*length(Q-C)); Q.x+=1.4*sin(Q.z*.55+uT*2.1+P.x*.1+P.y*.2)*w; Q.z+=1.4*cos(Q.x*.5+uT*1.7+P.y*.15)*w; vM=(vec2(Q.x-uG.x,Q.z-uG.y)/uG.z+.5)/uN; gl_Position=projectionMatrix*viewMatrix*vec4(Q,1.); gl_PointSize=clamp(max(2.,size*2.4*uScale/length(P-C)),2.,40.); }',
      fragmentShader: 'varying vec3 vC; varying vec2 vM; uniform float uK; uniform sampler2D uMask; void main(){ if(vM.x<0.||vM.y<0.||vM.x>1.||vM.y>1.) discard; float wm=smoothstep(.55,.9,texture2D(uMask,vM).r); if(wm<.02) discard; vec2 q=(gl_PointCoord-.5)*2.; float r=length(vec2(q.x*3.,q.y)); float a=1.-smoothstep(.55,1.,r); a*=.8+.2*sin(q.y*9.); if(a<.01) discard; gl_FragColor=vec4(vC*a*uK*wm,1.); }',
      vertexColors: true
    }, AMB));
    const refl = new THREE.Points(g, mat2); refl.frustumCulled = false; refl.renderOrder = 4; scene.add(refl);
    const vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), base = new Float32Array(N * 3), drag = new Float32Array(N), grav = new Float32Array(N), kind = new Uint8Array(N);
    return { N, size, pos, col, g, pts, refl, vel, life, max, base, drag, grav, kind, head: 0, rockets: [], next: 1, finale: 0, tw };
  }
  function emit(F, x, y, z, vx, vy, vz, c, life, drag, grav, kind) {
    const i = F.head; F.head = (F.head + 1) % F.N; const k = i * 3;
    F.pos[k] = x; F.pos[k + 1] = y; F.pos[k + 2] = z; F.vel[k] = vx; F.vel[k + 1] = vy; F.vel[k + 2] = vz;
    F.base[k] = c[0]; F.base[k + 1] = c[1]; F.base[k + 2] = c[2]; F.life[i] = life; F.max[i] = life; F.drag[i] = drag; F.grav[i] = grav; F.kind[i] = kind || 0; F.size[i] = kind === 2 ? 2.6 : kind === 1 ? 6 : 4.5;
  }
  const _e = new THREE.Euler(), _v = new THREE.Vector3();
  function burst(F, x, y, z) {
    const c = palettes[Math.floor(Math.random() * palettes.length)], c2 = Math.random() < .5 ? palettes[Math.floor(Math.random() * palettes.length)] : c;
    const r0 = Math.random(), sp = rnd(190, 270);
    /* Formen: Kugel, schräger Ring, gefüllte Scheibe mit Ringen, Saturn (Kugel + Ring), Spiralscheibe (Galaxie). Scheiben/Ringe liegen in zufälliger Raumlage → echter 3D-Eindruck */
    const kind = r0 < .28 ? 'sphere' : r0 < .43 ? 'ring' : r0 < .63 ? 'disk' : r0 < .8 ? 'saturn' : 'spiral';
    _e.set(rnd(0, Math.PI), rnd(0, 6.2832), rnd(-.5, .5));
    const n = kind === 'sphere' ? 380 : 420;
    for (let i = 0; i < n; i++) {
      let dx, dy, dz, v = sp, col = i % 2 ? c : c2, grav = 22;
      const sph = () => { const u = Math.random() * 2 - 1, t = Math.random() * 6.2832, s = Math.sqrt(1 - u * u); return [s * Math.cos(t), u, s * Math.sin(t)] };
      if (kind === 'sphere') { [dx, dy, dz] = sph(); v = sp * (.55 + .45 * Math.random()) }
      else if (kind === 'ring') { const a = i / n * 6.2832; dx = Math.cos(a); dy = 0; dz = Math.sin(a); v = sp * 1.05; grav = 12; _v.set(dx, dy, dz).applyEuler(_e); dx = _v.x; dy = _v.y; dz = _v.z }
      else if (kind === 'disk') {                                                                    // gefüllte Scheibe aus 4 konzentrischen Ringen, abwechselnd zwei Farben
        const k = i % 4, a = Math.random() * 6.2832; dx = Math.cos(a); dy = 0; dz = Math.sin(a); v = sp * (.28 + .24 * k); grav = 10; col = k % 2 ? c2 : c; _v.set(dx, dy, dz).applyEuler(_e); dx = _v.x; dy = _v.y; dz = _v.z
      }
      else if (kind === 'saturn') {
        if (i < n * .55) { [dx, dy, dz] = sph(); v = sp * .45 * (.6 + .4 * Math.random()); col = c }                      // Kern
        else { const a = Math.random() * 6.2832; dx = Math.cos(a); dy = 0; dz = Math.sin(a); v = sp * (1.0 + .08 * Math.random()); grav = 10; col = c2; _v.set(dx, dy, dz).applyEuler(_e); dx = _v.x; dy = _v.y; dz = _v.z }   // Ring
      }
      else { const f = i / n, a = f * 6.2832 * 3 + (i % 2) * 3.1416; dx = Math.cos(a); dy = 0; dz = Math.sin(a); v = sp * (.15 + .95 * f); grav = 10; _v.set(dx, dy, dz).applyEuler(_e); dx = _v.x; dy = _v.y; dz = _v.z }   // Spiralarme
      emit(F, x, y, z, dx * v, dy * v, dz * v, col, rnd(2.6, 3.8), 1.4, grav, 1);
    }
    for (let i = 0; i < 26; i++) emit(F, x, y, z, rnd(-40, 40), rnd(-40, 40), rnd(-40, 40), [1, .7, .15], rnd(1.4, 2.8), .6, 14);   // Glitzern
  }
  function stepFireworks(F, dt, t, tower, night, M) {
    const mu = M && M.on, P0 = mu ? Math.max(.3, Math.min(.9, M.period)) : 0;
    let go = false;
    F.cool = (F.cool || 0) - dt; F.next -= dt;
    if (mu && M.n !== F.lastN) {                                               // Musik: Rakete auf jedem erkannten Schlag (Lautstärke des ganzen Bandes bestimmt die Wahrscheinlichkeit)
      F.lastN = M.n; if (F.cool <= 0 && Math.random() < Math.min(1, .45 + M.vol * 3)) { go = true; F.cool = P0 * .9; F.next = Math.max(F.next, 1.4); if (Math.random() < .05) F.finale = 5 }
    }
    if (!go && F.next <= 0) {                                                  // Zeitgeber: sorgt dafür, dass nie lange Pause ist (mit Musik schneller bei hoher Lautstärke)
      go = true; if (F.finale > 0) { F.finale--; F.next = .18 } else { F.next = mu ? Math.max(.35, 1.3 - M.vol * 3) * rnd(.7, 1.2) : rnd(.5, 1.6); if (Math.random() < .08) F.finale = 7 }
    }
    if (go) F.rockets.push({ x: tower.x + rnd(-45, 45), z: tower.z + rnd(-45, 45), y: tower.y + 5, t: 0, T: mu ? P0 * Math.max(2, Math.round(1.6 / P0)) : rnd(1.3, 1.9), H: rnd(320, 480), dx: rnd(-35, 35), dz: rnd(-35, 35) });
    for (let i = F.rockets.length - 1; i >= 0; i--) {
      const r = F.rockets[i]; r.t += dt; const u = Math.min(1, r.t / r.T), e = 1 - (1 - u) * (1 - u), y = r.y + r.H * e, x = r.x + r.dx * u, z = r.z + r.dz * u;
      emit(F, x, y, z, rnd(-3, 3), rnd(-8, 0), rnd(-3, 3), [1, .8, .45], .55, 1.2, 4); emit(F, x, y, z, rnd(-3, 3), rnd(-8, 0), rnd(-3, 3), [1, .55, .2], .4, 1.2, 4);
      if (u >= 1) { burst(F, x, y, z); F.rockets.splice(i, 1) }
    }
    const P = F.pos, V = F.vel, C = F.col, B = F.base, boost = (night ? 1 : .8) * (1 + (M && M.on ? .55 * M.beat + .8 * M.vol : 0));
    for (let i = 0; i < F.N; i++) {
      const k = i * 3; if (F.life[i] <= 0) { if (P[k + 1] > -9e4) { P[k + 1] = -1e5; C[k] = C[k + 1] = C[k + 2] = 0 } continue }
      F.life[i] -= dt; const d = Math.exp(-F.drag[i] * dt), px = P[k], py = P[k + 1], pz = P[k + 2];
      if (F.kind[i] === 1 && F.life[i] > .35 && Math.random() < .3) {         // Schweif: Spurpunkt hinter dem Funken
        const u = Math.random(); emit(F, px - V[k] * dt * u, py - V[k + 1] * dt * u, pz - V[k + 2] * dt * u, V[k] * .05, V[k + 1] * .05, V[k + 2] * .05, [B[k], B[k + 1], B[k + 2]], .55, 2.5, 6, 2)
      }
      V[k] *= d; V[k + 1] = V[k + 1] * d - F.grav[i] * dt; V[k + 2] *= d;
      P[k] += V[k] * dt; P[k + 1] += V[k + 1] * dt; P[k + 2] += V[k + 2] * dt;
      const q = Math.max(0, F.life[i] / F.max[i]), f = Math.min(1, q * 3) * (.8 + .2 * Math.random()) * boost, w = Math.max(0, q * 2.2 - 1.2) * .3;   // w: nur leicht aufgehellt zu Beginn (Farbe bleibt gesättigt)
      C[k] = (B[k] + (1 - B[k]) * w) * f; C[k + 1] = (B[k + 1] + (1 - B[k + 1]) * w) * f; C[k + 2] = (B[k + 2] + (1 - B[k + 2]) * w) * f;
    }
    F.g.attributes.size.needsUpdate = true; F.pts.material.uniforms.uScale.value = F.refl.material.uniforms.uScale.value = renderer.getDrawingBufferSize(new THREE.Vector2()).y / 2; F.refl.material.uniforms.uT.value = t; F.g.attributes.position.needsUpdate = true; F.g.attributes.color.needsUpdate = true;
  }

  let WLaser = 0;
  function laserReflMat() {
    return new THREE.ShaderMaterial(Object.assign({
      side: THREE.DoubleSide,
      uniforms: { uC: { value: new THREE.Color(1, 1, 1) }, uOp: { value: 0 }, uMask: { value: getMask() }, uG: { value: new THREE.Vector4(GX0, GZ0, STEP, 0) }, uN: { value: new THREE.Vector2(NX, NZ) }, uT: { value: 0 }, uWL: { value: WLaser } },
      vertexShader: 'varying vec2 vM; uniform vec4 uG; uniform vec2 uN; uniform float uT, uWL; void main(){ vec3 P=(modelMatrix*vec4(position,1.)).xyz; vec3 C=cameraPosition; if(cameraPosition.y<uWL+1.){ gl_Position=vec4(2.,2.,2.,1.); vM=vec2(-1.); return; } P.y=2.*uWL-P.y; float s=(C.y-uWL)/(C.y-P.y); vec3 Q=C+(P-C)*s; Q.y=uWL+.06;'
        + ' float w=.6+.04*length(Q-C); Q.x+=1.2*sin(Q.z*.5+uT*2.0)*w; Q.z+=1.2*cos(Q.x*.45+uT*1.6)*w; vM=(vec2(Q.x-uG.x,Q.z-uG.y)/uG.z+.5)/uN; gl_Position=projectionMatrix*viewMatrix*vec4(Q,1.); }',
      fragmentShader: 'varying vec2 vM; uniform vec3 uC; uniform float uOp; uniform sampler2D uMask; void main(){ if(vM.x<0.||vM.y<0.||vM.x>1.||vM.y>1.) discard; float wm=smoothstep(.55,.9,texture2D(uMask,vM).r); if(wm<.02) discard; gl_FragColor=vec4(uC*uOp*wm*.13,1.); }'
    }, AMB));
  }
  function buildLasers(br) {
    WLaser = waterLevelNear(br.x, br.z);
    const grp = new THREE.Group(), geo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true); geo.translate(0, .5, 0);
    const beams = [], NB = 14, span = br.span || 330;
    for (let i = 0; i < NB; i++) {
      const u = i / (NB - 1) * 2 - 1, o = new THREE.Group(), mk = (r, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(Object.assign({ color: 0x44ff88, opacity: op, side: THREE.DoubleSide }, AMB))); m.scale.set(r, 1, r); m.frustumCulled = false; m.renderOrder = 4; o.add(m); return m };
      o.position.set(br.x + br.dx * u * span, br.y + 1.2, br.z + br.dz * u * span);
      const core = mk(.3, .9), halo = mk(1.3, .3);
      // Spiegelbild: gleiche Zylinder, an der Wasserfläche gespiegelt und (wie beim Feuerwerk) auf die Wasserfläche projiziert, nur über Wasser sichtbar
      const rm = () => { const m = new THREE.Mesh(geo, laserReflMat()); m.frustumCulled = false; m.renderOrder = 3; o.add(m); return m };
      const rcore = rm(), rhalo = rm(); grp.add(o); beams.push({ o, core, halo, rcore, rhalo, i, u });
    }
    scene.add(grp); return { grp, beams, br };
  }
  function stepLasers(L, t0, night, dt, M) {
    const mu = M && M.on; L.tt = (L.tt || 0) + dt * (mu ? .6 + 2.2 * M.bass + 1.2 * M.beat : 1); const t = L.tt;   // Musik: Bewegung schneller bei Bassenergie, Schub auf dem Schlag
    const pulse = mu ? .55 + .45 * Math.min(1, M.beat * .8 + M.bass * 1.2) : 1, widen = mu ? 1 + .9 * M.beat + .5 * M.mid : 1, hue0 = mu ? (M.n % 12) * .083 : 0;
    const m = Math.floor(t / 14) % 4, ph = (t % 14) / 14, fade = Math.min(1, Math.min(ph, 1 - ph) * 8), d = new THREE.Vector3(L.br.dx, 0, L.br.dz), n = new THREE.Vector3(-L.br.dz, 0, L.br.dx), dir = new THREE.Vector3();
    const LEN = 1100, col = new THREE.Color(), boost = (night ? 1 : .55) * fade * pulse;
    for (const b of L.beams) {
      const i = b.i;
      if (m === 0) { const a = Math.sin(t * .9 + i * .38) * 1.15; dir.copy(n).multiplyScalar(Math.sin(a)).addScaledVector(UP, Math.cos(a)) }                       // Fächer quer zur Brücke
      else if (m === 1) { const f = t * 1.1 + i * .45, al = .5 + .18 * Math.sin(t * .7); dir.set(Math.cos(f) * Math.sin(al), Math.cos(al), Math.sin(f) * Math.sin(al)) }   // rotierende Kegel
      else if (m === 2) { const a = Math.sin(t * .8 + i * .5) * 1.1 * (i % 2 ? 1 : -1); dir.copy(d).multiplyScalar(Math.sin(a)).addScaledVector(UP, Math.cos(a)) }      // Schere entlang der Brücke
      else { const a = (i % 2 ? 1 : -1) * (.25 + .5 * (.5 + .5 * Math.sin(t * 1.6 + b.u * 3))); dir.copy(n).multiplyScalar(Math.sin(a)).addScaledVector(UP, Math.cos(a)) }  // Wellen
      dir.normalize(); b.o.quaternion.setFromUnitVectors(UP, dir);
      col.setHSL(((i * .06 + t * .04 + hue0 + (m === 3 ? .5 : 0)) % 1 + 1) % 1, 1, .5);
      for (const [mesh, k, rf] of [[b.core, 1, b.rcore], [b.halo, .25, b.rhalo]]) {
        mesh.scale.set(widen, LEN, widen); mesh.material.color.copy(col); if (k === 1) mesh.material.color.lerp(new THREE.Color(1, 1, 1), .12); mesh.material.opacity = (k === 1 ? .95 : .35) * boost;
        rf.scale.copy(mesh.scale); rf.material.uniforms.uC.value.copy(mesh.material.color); rf.material.uniforms.uOp.value = mesh.material.opacity * (k === 1 ? .35 : .12); rf.material.uniforms.uT.value = t;   // Spiegelung bewusst schwach
      }
    }
  }

  function tryBuild() {
    if (typeof scene === 'undefined' || typeof world === 'undefined' || !world || !EURLM.length) return;
    const tw = EURLM.find(v => /Colosseo Quadrato/.test(v.name)), nu = EURLM.find(v => /Nuvola/.test(v.name));
    if (!tw || !nu) return;
    const nearest = { x: nu.x, z: nu.z, y: nu.y + 32 }, dx = Math.cos(nu.rot), dz = -Math.sin(nu.rot), l = 1;   // Laserachse = Längsachse der Nuvola
    FW = buildFireworks(tw); FW.tower = tw;
    LS = buildLasers({ x: nearest.x, z: nearest.z, y: nearest.y, dx: dx / l, dz: dz / l, span: 85 });
    built = true;
  }
  function setOn(v) { on = v; try { localStorage.setItem('eur.show', v ? '1' : '0') } catch (e) { } const c = document.getElementById('cShow'); if (c) c.checked = v; if (!v) { if (FW) FW.pts.visible = FW.refl.visible = false; if (LS) LS.grp.visible = false } }
  try { on = localStorage.getItem('eur.show') !== '0' } catch (e) { }
  const cb = document.getElementById('cShow'); if (cb) { cb.checked = on; cb.addEventListener('change', e => setOn(e.target.checked)) }
  addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) setOn(!on) });

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!built) { tryBuild(); if (!built) return; setOn(on) }
    const night = typeof nightOn === 'function' && nightOn();
    if (!on || !night) { FW.pts.visible = FW.refl.visible = false; LS.grp.visible = false; return }       // Lichteffekte nur bei Nacht
    const cp = camera.position, t = now / 1000;
    const dT = Math.hypot(cp.x - FW.tower.x, cp.z - FW.tower.z), dB = Math.hypot(cp.x - LS.br.x, cp.z - LS.br.z);
    FW.pts.visible = FW.refl.visible = dT < 5000; LS.grp.visible = dB < 5000;
    const M = window.musicLevel ? window.musicLevel() : null;
    if (FW.pts.visible) stepFireworks(FW, dt, t, FW.tower, night, M);
    if (LS.grp.visible) stepLasers(LS, t, night, dt, M);
  }
  requestAnimationFrame(loop);
})();
