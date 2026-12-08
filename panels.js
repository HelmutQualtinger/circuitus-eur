/* Bedienelemente und Anzeigen: verschiebbar (am Griff ⠿ oder an freien Flächen ziehen) und minimierbar (– / +).
   Position und Zustand werden im Browser gespeichert (localStorage); Doppelklick auf den Griff setzt zurück. */
(function () {
  const css = document.createElement('style');
  css.textContent = `
  .pbar{position:absolute;top:2px;right:3px;display:flex;gap:2px;z-index:6;align-items:center;opacity:.6}
  .pbar:hover{opacity:1}
  .pbar button{font:12px/1 sans-serif;width:20px;height:18px;padding:0;background:rgba(75,54,38,.9);color:#efe2c2;border:1px solid #7a5a3d;border-radius:3px;cursor:pointer}
  .pbar button:hover{background:#6a4b34}
  .pbar .pgrip{cursor:grab;touch-action:none}
  .ptitle{display:none;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#e3b95b;margin-right:6px;white-space:nowrap}
  .pdrag.min:not(.hidden){width:auto!important;min-width:0!important;height:auto!important;padding:3px 6px!important;display:block!important;
    background:rgba(32,22,15,.7);border:1px solid rgba(227,185,91,.45);border-radius:4px}
  .pdrag.min>*:not(.pbar){display:none!important}
  .pdrag.min .pbar{position:static;opacity:1}
  .pdrag.min .ptitle{display:inline}
  .pdrag.dragging{opacity:.85;outline:1px dashed rgba(227,185,91,.7)}
  .pdrag.dragging .pgrip{cursor:grabbing}`;
  document.head.appendChild(css);

  const DEFS = [['hudL', 'Tacho'], ['hudR', 'Rang'], ['top', 'Verlauf'], ['ergo', 'Ergometer'], ['views', 'Ansicht']];
  const key = (id) => 'eur.panel.' + id;
  const interactive = (el) => el.closest('button,input,select,textarea,label,a,canvas,option');

  function clampPos(p) {
    const r = p.getBoundingClientRect(), w = innerWidth, h = innerHeight;
    if (!r.width) return;
    p.style.left = Math.max(0, Math.min(w - r.width, r.left)) + 'px'; p.style.top = Math.max(0, Math.min(h - 30, r.top)) + 'px';
  }
  function detach(p) {                               // von right/bottom/transform auf feste left/top-Position umstellen
    const r = p.getBoundingClientRect();
    p.style.left = r.left + 'px'; p.style.top = r.top + 'px'; p.style.right = 'auto'; p.style.bottom = 'auto'; p.style.transform = 'none';
  }
  function save(p, id) {
    try { localStorage.setItem(key(id), JSON.stringify({ l: p.style.left, t: p.style.top, min: p.classList.contains('min'), moved: p.dataset.moved === '1' })) } catch (e) { }
  }

  for (const [id, title] of DEFS) {
    const p = document.getElementById(id); if (!p) continue;
    p.classList.add('pdrag');
    const bar = document.createElement('div'); bar.className = 'pbar';
    bar.innerHTML = `<span class="ptitle">${title}</span><button class="pgrip" title="Ziehen zum Verschieben · Doppelklick: zurücksetzen">⠿</button><button class="pmin" title="Minimieren / Wiederherstellen">–</button>`;
    p.appendChild(bar);
    const grip = bar.querySelector('.pgrip'), mn = bar.querySelector('.pmin');
    const setMin = (v) => { p.classList.toggle('min', v); mn.textContent = v ? '+' : '–'; save(p, id) };
    mn.addEventListener('click', (e) => { e.stopPropagation(); setMin(!p.classList.contains('min')) });
    grip.addEventListener('dblclick', () => {
      p.style.left = p.style.top = p.style.right = p.style.bottom = p.style.transform = ''; p.dataset.moved = '0'; p.classList.remove('min'); mn.textContent = '–';
      try { localStorage.removeItem(key(id)) } catch (e) { }
    });
    // Ziehen: am Griff oder an freien Flächen des Panels
    let st = null;
    const down = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target !== grip && interactive(e.target)) return;
      if (e.target === mn) return;
      detach(p); st = { x: e.clientX, y: e.clientY, l: parseFloat(p.style.left), t: parseFloat(p.style.top) };
      p.classList.add('dragging'); p.setPointerCapture(e.pointerId); e.preventDefault();
    };
    p.addEventListener('pointerdown', down);
    p.addEventListener('pointermove', (e) => {
      if (!st) return;
      const r = p.getBoundingClientRect();
      p.style.left = Math.max(0, Math.min(innerWidth - r.width, st.l + e.clientX - st.x)) + 'px';
      p.style.top = Math.max(0, Math.min(innerHeight - 24, st.t + e.clientY - st.y)) + 'px'; p.dataset.moved = '1';
    });
    const up = (e) => { if (!st) return; st = null; p.classList.remove('dragging'); try { p.releasePointerCapture(e.pointerId) } catch (x) { } save(p, id) };
    p.addEventListener('pointerup', up); p.addEventListener('pointercancel', up);
    // gespeicherten Zustand laden
    try {
      const s = JSON.parse(localStorage.getItem(key(id)) || 'null');
      if (s) { if (s.moved && (parseFloat(s.l) > innerWidth - 80 || parseFloat(s.t) > innerHeight - 40 || parseFloat(s.l) < -50 || parseFloat(s.t) < -5)) { s.moved = false; localStorage.removeItem(key(id)) }   // gespeicherte Position liegt außerhalb des Bildschirms (z. B. anderes Fenster/Handy) → Standardplatz
        if (s.moved) { p.style.left = s.l; p.style.top = s.t; p.style.right = 'auto'; p.style.bottom = 'auto'; p.style.transform = 'none'; p.dataset.moved = '1' } if (s.min) setMin(true) }
    } catch (e) { }
  }
  setInterval(() => { for (const [id] of DEFS) { const p = document.getElementById(id); if (p && p.dataset.moved === '1' && p.offsetWidth) clampPos(p) } }, 1500);   // Panels erscheinen später (hidden → sichtbar): immer in den sichtbaren Bereich holen
  addEventListener('resize', () => { for (const [id] of DEFS) { const p = document.getElementById(id); if (p && p.dataset.moved === '1') clampPos(p) } });
})();
