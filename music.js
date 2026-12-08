/* Musik: Tarantella (traditioneller Typ, 6/8, a-Moll → C-Dur; Melodie und Begleitung hier frei als Schleife notiert – gemeinfrei). Reine WebAudio-Synthese:
   Klarinette spielt die Melodie, Klavier die Begleitung (Bass + Akkord-Nachschläge), Saal-Hall.
   Spielt, solange gefahren wird (nicht im Menü, nicht in der Pause). Taste M oder Knopf „Tarantella“ schaltet um. */
(function () {
  // [Beginn in Vierteln, MIDI-Note, Dauer in Vierteln, Hand 0=rechts 1=links]; 6/8-Takt = 3 Viertel je Takt, Achtel = 0,5
  // Takte: [Bass, Akkord-Töne, 6 Achtel Melodie (0 = Pause)]
  const AM = [45, 60, 64], DM = [50, 65, 69], E7 = [52, 62, 68], C = [48, 55, 64], G = [43, 59, 62], G7 = [43, 59, 65], F = [41, 57, 60];
  const BARS = [
    [AM, 69, 72, 76, 81, 76, 72], [AM, 69, 72, 76, 81, 79, 77], [DM, 74, 77, 81, 77, 74, 77], [E7, 76, 80, 83, 80, 76, 71],
    [AM, 69, 72, 76, 81, 76, 72], [AM, 72, 76, 81, 84, 81, 76], [E7, 83, 80, 76, 80, 83, 80], [AM, 81, 76, 72, 69, 69, 0],
    [C, 72, 76, 79, 84, 79, 76], [G, 71, 74, 79, 83, 79, 74], [C, 72, 76, 79, 84, 88, 84], [G7, 83, 79, 74, 77, 74, 71],
    [F, 69, 72, 77, 81, 77, 72], [C, 67, 72, 76, 79, 76, 72], [G7, 74, 77, 79, 83, 79, 77], [C, 84, 79, 76, 72, 72, 0]];
  const NOTES = [];
  BARS.forEach(([ch, ...mel], bar) => {
    const t0 = bar * 3;
    mel.forEach((m, i) => { if (m) NOTES.push([t0 + i * .5, m, .5, 0]) });
    NOTES.push([t0, ch[0], 1.2, 1], [t0 + 1.5, ch[0] + (ch === AM || ch === C || ch === F ? 7 : 7), 1.2, 1]);   // Bass auf 1 und 4 (Quinte auf 4)
    for (const o of [.5, 1, 2, 2.5]) { NOTES.push([t0 + o, ch[1], .4, 1], [t0 + o, ch[2], .4, 1]) }              // Nachschläge
  });
  NOTES.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const BEAT = 0.3, LEN = 48;                     // 16 Takte à 3 Viertel; ein Viertel = 0,3 s (Punktierte Viertel ≈ 125/min)
  const $ = (id) => document.getElementById(id);
  let fbuf = null, an = null, ctx = null, master = null, wet = null, idx = 0, loopT0 = 0, timer = null, enabled = true;
  try { enabled = localStorage.getItem('eur.music') !== 'off' } catch (e) { }
  let rec = null, recSrc = null, recState = 'failed';    // keine Aufnahme: nur Synthese
  function loadRec() {
    if (recState !== 'new' || !ctx) return; recState = 'loading';
    fetch(REC_URL).then(r => { if (!r.ok) throw 0; return r.arrayBuffer() }).then(b => ctx.decodeAudioData(b)).then(buf => { rec = buf; recState = 'ready' }).catch(() => { recState = 'failed' });
  }
  function startRec() {
    recSrc = ctx.createBufferSource(); recSrc.buffer = rec; recSrc.loop = true;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(.85, ctx.currentTime + 1.5);
    recSrc.connect(g); g.connect(ctx.destination); if (an) g.connect(an); recSrc.start();
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function impulse(c, sec, decay) {                // künstlicher Konzertsaal-Hall (abklingendes Rauschen)
    const n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay) }
    return b;
  }
  let noiseBuf = null, pianoWave = null, dry = null;
  function setup(c) {
    ctx = c; master = c.createGain(); master.gain.value = .55;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; master.connect(comp); comp.connect(c.destination);
    if (!(typeof OfflineAudioContext !== 'undefined' && c instanceof OfflineAudioContext)) { an = c.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .4; comp.connect(an); fbuf = new Uint8Array(an.frequencyBinCount) }   // Analyse für Licht-Shows (Rhythmus)
    const conv = c.createConvolver(); conv.buffer = impulse(c, 1.7, 2.4); wet = c.createGain(); wet.gain.value = .3;
    master.connect(conv); conv.connect(wet); wet.connect(comp);
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noiseBuf = nb;
    const H = [1, .62, .42, .3, .2, .13, .09, .06, .04, .025], re = new Float32Array(H.length + 1), im = new Float32Array(H.length + 1);
    H.forEach((a, i) => { im[i + 1] = a }); pianoWave = c.createPeriodicWave(re, im);
  }
  function init() { setup(new (window.AudioContext || window.webkitAudioContext)()) }
  function noiseBurst(t, dur, freq, q, gain, dest) {   // kurzes gefiltertes Rauschen (Hammer / Bogenansatz)
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(dest); n.start(t); n.stop(t + dur + .02);
  }
  function piano(m, t, dur, vel) {                 // Flügel: Obertonreihe mit Schwebung (2 Saiten), Filter-Hüllkurve, Hammergeräusch, Pedal-Nachklang
    const f = hz(m), T = Math.max(1.1, Math.min(3.6, 3.8 - (m - 36) * .042)), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = .5; lp.frequency.setValueAtTime(Math.min(9000, 2200 + vel * 5200 + f), t); lp.frequency.exponentialRampToValueAtTime(Math.max(700, f * 2.2), t + .9);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * .3, t + .004); g.gain.setTargetAtTime(vel * .13, t + .006, .06); g.gain.setTargetAtTime(0, t + .2, T * .32);
    for (const det of [-2.2, 2.2]) {
      const o = ctx.createOscillator(); o.setPeriodicWave(pianoWave); o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + T + .3);
    }
    lp.connect(g); g.connect(master);
    noiseBurst(t, .05, Math.min(5000, 900 + f * 3), .8, vel * .045, master);
  }
  let clarWave = null;
  function clarinet(m, t, dur, vel) {              // Klarinette: fast nur ungerade Obertöne (Rohrblatt/Zylinderrohr), weicher Ansatz, kaum Vibrato, Hauchgeräusch
    if (!clarWave) {
      const H = [1, .02, .55, .03, .32, .02, .2, .02, .12, .01, .07], re = new Float32Array(H.length + 1), im = new Float32Array(H.length + 1);
      H.forEach((a, i) => { im[i + 1] = a }); clarWave = ctx.createPeriodicWave(re, im);
    }
    const f = hz(m), g = ctx.createGain(), end = t + Math.max(.18, dur) * .96, o = ctx.createOscillator();
    o.setPeriodicWave(clarWave); o.frequency.value = f;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 4.6; lfo.connect(lg); lg.connect(o.detune);
    lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + .3); lg.gain.linearRampToValueAtTime(6, t + .7);           // nur ganz leichtes spätes Vibrato
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .7; lp.frequency.setValueAtTime(900 + vel * 400, t); lp.frequency.linearRampToValueAtTime(2600 + vel * 1200 + f * .6, t + .12);
    const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 1600; body.Q.value = .8; body.gain.value = 3;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * .26, t + .05); g.gain.setTargetAtTime(vel * .21, t + .08, .15); g.gain.setTargetAtTime(0, end, .06);
    o.connect(lp); lp.connect(body); body.connect(g); g.connect(master);
    o.start(t); lfo.start(t); o.stop(end + .5); lfo.stop(end + .5);
    noiseBurst(t, Math.max(.2, dur) * .9, Math.min(4000, f * 4), .7, vel * .012, master);                                 // Atemgeräusch
  }
  // Besetzung: Klarinette = einstimmige Melodie (rechte Hand, Einzeltöne); Klavier = Akkord-Nachschläge (rechte Hand) + Bass/Begleitung (linke Hand)
  const ROLE = NOTES.map((n, i) => n[3] === 1 ? 'p' : (NOTES.some((o, j) => j !== i && o[3] === 0 && o[0] === n[0] && o[1] > n[1]) ? 'p' : 'v'));   // oberste Stimme der rechten Hand = Melodie (Klarinette), Rest = Klavier
  function playNote(i, t) {
    const [b, m, d] = NOTES[i], beatInBar = ((b % 3) + 3) % 3;
    if (ROLE[i] === 'v') clarinet(m, t, d * BEAT, 1);
    else piano(m, t, d * BEAT, NOTES[i][3] === 1 ? (beatInBar < .5 ? .95 : .65) : .7);
  }
  function tick() {
    if (!ctx) return;
    const want = enabled && typeof state !== 'undefined' && state !== 'menu' && !paused;
    if (want && ctx.state === 'suspended') ctx.resume(); else if (!want && ctx.state === 'running') ctx.suspend();
    if (!want) return;
    loadRec(); if (recState === 'loading') return; if (recState === 'ready') { if (!recSrc) startRec(); return }       // Aufnahme statt Synthese
    const now = ctx.currentTime;
    while (loopT0 + NOTES[idx][0] * BEAT < now + .5) {
      playNote(idx, Math.max(loopT0 + NOTES[idx][0] * BEAT, now));
      if (++idx >= NOTES.length) { idx = 0; loopT0 += LEN * BEAT }
    }
  }
  // Tonhöhen-Test (Entwicklung): rendert einen Ton offline und bestimmt die Grundfrequenz per Autokorrelation
  window.musicPitch = async function (who, midi) {
    const oc = new OfflineAudioContext(1, 44100, 44100), sv = [ctx, master, wet]; setup(oc);
    (who === 'p' ? piano : clarinet)(midi, .05, .8, 1); const b = await oc.startRendering(); [ctx, master, wet] = sv;
    const d = b.getChannelData(0).slice(8000, 8000 + 16384); let best = 0, bl = 0;
    for (let l = 30; l < 1500; l++) { let s = 0; for (let i = 0; i < 8000; i++) s += d[i] * d[i + l]; if (s > best) { best = s; bl = l } }
    return +(44100 / bl).toFixed(1);
  };
  // Testrender (Entwicklung): rendert Sekunden offline und liefert Pegel
  window.musicTest = async function (sec = 20) {
    const oc = new OfflineAudioContext(2, 44100 * sec, 44100), saveCtx = ctx, saveM = master, saveW = wet;
    setup(oc); for (let i = 0; i < NOTES.length && NOTES[i][0] * BEAT < sec; i++) playNote(i, NOTES[i][0] * BEAT + .05);
    const buf = await oc.startRendering(); ctx = saveCtx; master = saveM; wet = saveW;
    const d = buf.getChannelData(0); let pk = 0, ss = 0; for (let i = 0; i < d.length; i++) { pk = Math.max(pk, Math.abs(d[i])); ss += d[i] * d[i] }
    const seg = []; for (let k = 0; k < sec; k += 5) { let r = 0, n = 0; for (let i = k * 44100; i < Math.min(d.length, (k + 5) * 44100); i++) { r += d[i] * d[i]; n++ } seg.push(+Math.sqrt(r / n).toFixed(4)) }
    return { peak: +pk.toFixed(3), rms: +Math.sqrt(ss / d.length).toFixed(4), rms5s: seg };
  };
  window.musicInfo = () => ({ recState, playing: !!recSrc, ctx: ctx && ctx.state, dur: rec && +rec.duration.toFixed(1), loop: recSrc && recSrc.loop });
  /* Rhythmus-Analyse für Feuerwerk und Laser (shows.js): Pegel je Frequenzband, Schlag-Erkennung (Anstieg der Bassenergie gegen gleitenden Mittelwert),
     geschätzte Schlagdauer (Median der letzten Abstände). Ohne laufende Musik: on=false → Shows laufen wie gewohnt. */
  const LV = { on: false, vol: 0, bass: 0, mid: 0, high: 0, beat: 0, n: 0, period: .4 };
  let lvT = 0, lvAvg = 0, lvBeatT = 0; const ivs = [];
  window.musicLevel = function () {
    const now = performance.now(); if (now === lvT) return LV; const dt = Math.min(.1, (now - lvT) / 1000); lvT = now;
    LV.beat *= Math.exp(-dt * 7);
    if (!an || !ctx || ctx.state !== 'running') { LV.on = false; LV.bass *= .9; LV.mid *= .9; LV.high *= .9; return LV }
    an.getByteFrequencyData(fbuf);
    const avg = (a, b) => { let s = 0; for (let i = a; i <= b; i++) s += fbuf[i]; return s / (b - a + 1) / 255 };
    LV.bass = avg(1, 5); LV.mid = avg(6, 40); LV.high = avg(41, 200); const e = .35 * avg(1, 10) + .4 * LV.mid + .25 * LV.high; LV.vol = e; LV.on = LV.bass + LV.mid > .03;   // Schlag/Lautstärke über das ganze Frequenzband
    if (e > lvAvg * 1.2 + .02 && now - lvBeatT > 230) {
      const iv = (now - lvBeatT) / 1000; if (iv > .28 && iv < 1.2) { ivs.push(iv); if (ivs.length > 9) ivs.shift(); const so = ivs.slice().sort((x, y) => x - y); LV.period = so[so.length >> 1] }
      lvBeatT = now; LV.beat = 1; LV.n++;
    }
    lvAvg = lvAvg * .93 + e * .07; return LV;
  };
  function sync() { const b = $('bMusic'); if (b) b.classList.toggle('on', enabled) }
  window.musicStart = function () {                // aus launch() (Klick = Nutzergeste, damit der Browser Ton erlaubt)
    if (!ctx) init();
    idx = 0; loopT0 = ctx.currentTime + .15; if (ctx.state === 'suspended') ctx.resume();
    if (!timer) timer = setInterval(tick, 80); sync();
  };
  window.musicToggle = function () {
    enabled = !enabled; try { localStorage.setItem('eur.music', enabled ? 'on' : 'off') } catch (e) { }
    if (enabled && !ctx) { init(); idx = 0; loopT0 = ctx.currentTime + .15; if (!timer) timer = setInterval(tick, 80) }
    else if (enabled && ctx) { idx = 0; loopT0 = ctx.currentTime + .15 }
    sync();
  };
  window.addEventListener('keydown', (e) => { if ((e.key === 'm' || e.key === 'M') && !e.metaKey && !e.ctrlKey) musicToggle() });
  document.addEventListener('DOMContentLoaded', sync); sync();
  const b = $('bMusic'); if (b) b.addEventListener('click', musicToggle);
})();
