// Annotation overlay for `/annotate` (and `/polish`, which opens it). The orchestrator injects this
// file's content through claude-in-chrome's `javascript_tool` and reads the marks with
// `window.__annotate.read()`.
// It lives only in the tab: nothing here reaches the application code, and a reload removes it.
// The function stores its own source in the origin's localStorage, which survives the reload, so
// re-injecting costs one short line instead of re-sending this whole file.
(function annotate() {
  localStorage.setItem('annotate-src', `(${annotate})()`);
  // Listeners and the route poll are not removable from outside: inject once per page load.
  if (window.__annotate) return 'annotate overlay already active';

  const MODES = { 1: 'pick', 2: 'rect', 3: 'pen' };
  const INTERACTIVE = 'button,a,input,select,textarea,[role=button],[role=tab],[role=menuitem]';
  const RED = 'rgba(239,68,68,.9)';
  // The same physical key is labelled Option on a Mac keyboard.
  const TOGGLE = /Mac/.test(navigator.platform) ? ['⌥ Option', 'D'] : ['Alt', 'D'];

  const c = document.createElement('canvas');
  c.id = '__annotate-canvas';
  Object.assign(c.style, {
    position: 'fixed', inset: '0', zIndex: '2147483647', pointerEvents: 'none', cursor: 'crosshair',
  });
  const ctx = c.getContext('2d');
  const state = { on: false, mode: 'pick', marks: [], path: location.pathname };
  let draft = null;
  let hover = null;

  // elementFromPoint would return the canvas itself while it captures the pointer.
  const elementAt = (x, y) => {
    c.style.pointerEvents = 'none';
    const el = document.elementFromPoint(x, y);
    c.style.pointerEvents = state.on ? 'auto' : 'none';
    return el;
  };

  const boxOf = (points) => {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  };
  const rectBox = (el) => {
    const r = el.getBoundingClientRect();
    return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
  };

  const describe = (el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    let host = el;
    while (host && !host.tagName.includes('-')) host = host.parentElement;
    return {
      tag: el.tagName.toLowerCase(),
      // Not the class list: Tailwind variants such as `[class*='size-']` carry `=`, and the
      // extension blocks any result shaped like `key=value` as cookie data. The attributes
      // (`hlmBtn`, `size`, `variant`) are what locate the template anyway.
      attrs: [...el.attributes]
        .filter((a) => !/^(class|style|_ng|ng-)/.test(a.name))
        .map((a) => (a.value ? `${a.name}:${a.value.replaceAll('=', ' ')}` : a.name)),
      text: (el.innerText || '').trim().slice(0, 80) || undefined,
      component: host ? host.tagName.toLowerCase() : undefined,
      rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      style: {
        fontSize: cs.fontSize, fontWeight: cs.fontWeight, padding: cs.padding, margin: cs.margin,
        gap: cs.gap, borderRadius: cs.borderRadius, color: cs.color, background: cs.backgroundColor,
      },
    };
  };

  // The element a rectangle or a pen stroke encloses: the interactive ancestor of the centre
  // wins over its wrapper, otherwise the largest ancestor that still fits inside the mark.
  const enclosed = (box) => {
    const fits = (e) => {
      const r = e.getBoundingClientRect();
      return r.width <= (box.x1 - box.x0) * 1.3 && r.height <= (box.y1 - box.y0) * 1.3;
    };
    const hit = elementAt((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2);
    const interactive = hit?.closest(INTERACTIVE);
    if (interactive && fits(interactive)) return interactive;
    let best = hit;
    for (let e = hit; e && e !== document.body && fits(e); e = e.parentElement) best = e;
    return best;
  };

  const drawMark = (m) => {
    ctx.beginPath();
    if (m.kind === 'pen') m.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    else ctx.rect(m.box.x0, m.box.y0, m.box.x1 - m.box.x0, m.box.y1 - m.box.y0);
    ctx.stroke();
  };
  const redraw = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.strokeStyle = RED;
    ctx.fillStyle = RED;
    ctx.lineWidth = 3;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.font = 'bold 14px sans-serif';
    state.marks.forEach((m, i) => {
      drawMark(m);
      ctx.fillText(String(i + 1), m.box.x1 + 4, m.box.y0 + 12);
    });
    if (draft) drawMark(draft);
    if (hover) {
      ctx.setLineDash([4, 3]);
      drawMark({ kind: 'pick', box: hover });
      ctx.setLineDash([]);
    }
    if (state.on) drawLegend();
  };

  // Keys are drawn as keycaps; the cap of the active mode is filled red.
  const LEGEND = [
    { keys: ['1'], label: 'pick', mode: 'pick' },
    { keys: ['2'], label: 'rect', mode: 'rect' },
    { keys: ['3'], label: 'pen', mode: 'pen' },
    { keys: ['⌫'], label: 'undo' },
    { keys: ['Esc'], label: 'clear' },
    { keys: TOGGLE, label: 'exit' },
  ];
  const drawLegend = () => {
    const h = 34;
    const y = innerHeight - h - 8;
    const capH = 20;
    const capY = y + (h - capH) / 2;
    ctx.font = '600 12px sans-serif';
    ctx.textBaseline = 'middle';
    const capW = (k) => Math.max(capH, ctx.measureText(k).width + 12);
    const width = LEGEND.reduce(
      (w, item) => w + item.keys.reduce((kw, k) => kw + capW(k) + 4, 0) + ctx.measureText(item.label).width + 18,
      ctx.measureText('annotate').width + 28,
    );
    ctx.fillStyle = 'rgba(15,15,15,.85)';
    ctx.beginPath();
    ctx.roundRect(8, y, width, h, 8);
    ctx.fill();
    let x = 20;
    ctx.fillStyle = RED;
    ctx.fillText('annotate', x, y + h / 2);
    x += ctx.measureText('annotate').width + 16;
    for (const item of LEGEND) {
      const active = item.mode === state.mode;
      for (const k of item.keys) {
        const w = capW(k);
        ctx.beginPath();
        ctx.roundRect(x, capY, w, capH, 4);
        ctx.fillStyle = active ? RED : '#f4f4f5';
        ctx.fill();
        // The darker bottom edge is what makes a rectangle read as a key.
        ctx.fillStyle = active ? 'rgba(127,29,29,.9)' : '#a1a1aa';
        ctx.fillRect(x + 2, capY + capH - 2, w - 4, 2);
        ctx.fillStyle = active ? '#fff' : '#18181b';
        ctx.textAlign = 'center';
        ctx.fillText(k, x + w / 2, capY + capH / 2 - 1);
        ctx.textAlign = 'left';
        x += w + 4;
      }
      ctx.fillStyle = '#e4e4e7';
      ctx.fillText(item.label, x + 2, y + h / 2);
      x += ctx.measureText(item.label).width + 14;
    }
    ctx.textBaseline = 'alphabetic';
  };

  // Backing store at device resolution, drawing in CSS pixels: sharp keycaps on a Retina screen.
  const fit = () => {
    c.width = innerWidth * devicePixelRatio;
    c.height = innerHeight * devicePixelRatio;
    c.style.width = `${innerWidth}px`;
    c.style.height = `${innerHeight}px`;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    redraw();
  };
  const setOn = (on) => {
    state.on = on;
    hover = null;
    c.style.pointerEvents = on ? 'auto' : 'none';
    c.style.boxShadow = on ? 'inset 0 0 0 3px rgba(239,68,68,.6)' : 'none';
    redraw();
  };
  const commit = (mark, el) => {
    state.marks.push({ ...mark, url: location.pathname, element: el ? describe(el) : null });
    redraw();
  };

  c.addEventListener('pointerdown', (e) => {
    if (state.mode === 'pick') {
      const el = elementAt(e.clientX, e.clientY);
      if (el) commit({ kind: 'pick', box: rectBox(el) }, el);
      return;
    }
    draft = { kind: state.mode, points: [[e.clientX, e.clientY]] };
  });
  c.addEventListener('pointermove', (e) => {
    if (state.mode === 'pick') {
      const el = elementAt(e.clientX, e.clientY);
      hover = el ? rectBox(el) : null;
    } else if (draft) {
      if (draft.kind === 'rect') draft.points[1] = [e.clientX, e.clientY];
      else draft.points.push([e.clientX, e.clientY]);
      draft.box = boxOf(draft.points);
    }
    redraw();
  });
  // The canvas covers the viewport: leaving it means leaving the page, so the hover outline goes.
  c.addEventListener('pointerleave', () => {
    hover = null;
    redraw();
  });
  c.addEventListener('pointerup', () => {
    if (!draft) return;
    const mark = { ...draft, box: boxOf(draft.points) };
    draft = null;
    // A click without a drag in rect or pen mode draws nothing worth reading.
    if (mark.box.x1 - mark.box.x0 < 4 && mark.box.y1 - mark.box.y0 < 4) return redraw();
    commit(mark, enclosed(mark.box));
  });

  addEventListener('keydown', (e) => {
    if (e.altKey && e.code === 'KeyD') {
      e.preventDefault();
      setOn(!state.on);
      return;
    }
    if (!state.on) return;
    // While the pen is on, the keys belong to the overlay, not to the application underneath.
    e.preventDefault();
    e.stopPropagation();
    if (MODES[e.key]) { state.mode = MODES[e.key]; hover = null; }
    else if (e.key === 'Backspace') state.marks.pop();
    else if (e.key === 'Escape') state.marks = [];
    redraw();
  }, true);
  addEventListener('resize', fit);
  // The SPA changes screen without a reload: marks from the previous screen would lie.
  setInterval(() => {
    if (location.pathname !== state.path) { state.path = location.pathname; state.marks = []; redraw(); }
  }, 300);

  document.documentElement.appendChild(c);
  fit();
  window.__annotate = {
    read: () => state.marks.map((m, i) => ({ n: i + 1, kind: m.kind, url: m.url, element: m.element })),
    clear: () => { state.marks = []; redraw(); },
  };
  return `annotate overlay ready: ${TOGGLE.join('+')} toggles it`;
})();
