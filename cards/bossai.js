/* Triumph · Boss AI cards — shared painter (card editor + 3D game). Classic script: defines window.TriumphBossAI.
 *
 * AI card data (cards.json → bosses[i].ai[j]):
 *   id        "001"…           unique inside the boss
 *   copies    how many of this card are in the AI deck
 *   attack    number, or "X" (= number of crystals on the board)
 *   sides     attacked sides: subset of SIDES (front, frontRight, backRight, back, backLeft, frontLeft)
 *   moveDir   movement direction relative to the boss's facing: one of SIDES, or "" (no movement arrow)
 *   range     attack range (1 = adjacent)
 *   movement  movement amount (0 = none)
 *   actions   [{type:'target', target:'closest'|'farthest'} | {type:'move'} | {type:'attack'} |
 *              {type:'effect', text, logic:[…LOGIC keys]}] — resolved in this order, numbered 1…n on the card
 *   players   how many players play next turn (picked at random)
 *   draw      how many cards every player draws next turn
 *
 * Card = 758 × 1278 design units, like the Magic cards. Front = the card as printed; back ("verse") = the preview
 * players see while it's on top of the AI deck: who the boss targets and which spaces it attacks.
 */
(function () {
  const W = 758, H = 1278;
  const SIDES = ['front', 'frontRight', 'backRight', 'back', 'backLeft', 'frontLeft'];   // clockwise, 60° apart
  const SIDE_NAMES = { front: 'Front', frontRight: 'Front-right', backRight: 'Back-right', back: 'Back', backLeft: 'Back-left', frontLeft: 'Front-left' };
  const LOGIC = {
    crystalAdjacentHit: 'Crystal next to each hit target',
    crystalAttacked: 'Crystal in each space the attack is directed at (next to the boss)',
    push1: 'Targets hit pushed back 1 space',
    loseTurn: 'Targets hit lose their next turn',
  };
  const FF = '"Fira Sans Extra Condensed", sans-serif';
  const ICON_FILES = { attack: 'Attack.svg', range: 'Property 1=Alcance.svg', movement: 'Movement.svg' };

  // ---- icons: the project's SVGs, rasterised once and tinted on demand
  let base = null, iconP = null;
  const tintCache = new Map();
  function load(url) { return new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = url; }); }
  function icons() {
    if (!iconP) {
      const root = base || new URL('../icons/', document.currentScript?.src || location.href).href;
      iconP = Promise.all(Object.entries(ICON_FILES).map(async ([k, f]) => [k, await load(new URL(encodeURIComponent(f), root).href)]))
        .then(Object.fromEntries);
    }
    return iconP;
  }
  function tint(im, color) {
    if (!im) return null;
    const key = im.src + color;
    if (!tintCache.has(key)) {
      const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0, S, S);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, S, S);
      tintCache.set(key, c);
    }
    return tintCache.get(key);
  }
  const scriptSrc = document.currentScript?.src;
  if (scriptSrc) base = new URL('../icons/', scriptSrc).href;

  // ---- helpers
  const hexPath = (g, x, y, r) => { g.beginPath(); for (let k = 0; k < 6; k++) { const t = k * Math.PI / 3; g[k ? 'lineTo' : 'moveTo'](x + r * Math.cos(t), y + r * Math.sin(t)); } g.closePath(); };
  // arrowhead pointing up (−y) in a unit box, rotated by `a` (0 = up, clockwise)
  function arrow(g, x, y, s, a, fill) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    g.beginPath(); g.moveTo(0, -1); g.lineTo(0.9, 0.75); g.lineTo(0, 0.25); g.lineTo(-0.9, 0.75); g.closePath();
    g.fillStyle = fill; g.fill(); g.restore();
  }
  const sideAngle = s => SIDES.indexOf(s) * Math.PI / 3;          // 0 = front = up on the card
  function wrap(g, text, maxW) {
    const out = []; let line = '';
    String(text).split(/\s+/).filter(Boolean).forEach(w => {
      const t = line ? line + ' ' + w : w;
      if (line && g.measureText(t).width > maxW) { out.push(line); line = w; } else line = t;
    });
    if (line) out.push(line);
    return out.length ? out : [''];
  }
  const actionText = a => a.type === 'target' ? `Target The ${a.target === 'farthest' ? 'Farthest' : 'Closest'}`
    : a.type === 'move' ? 'Move' : a.type === 'attack' ? 'Attack' : (a.text || '');
  const targetOf = c => (c.actions || []).find(a => a.type === 'target')?.target || 'closest';
  function sidesLabel(sides) {
    const s = new Set(sides || []);
    if (s.size === 6) return 'All sides';
    if (s.size === 3 && s.has('front') && s.has('frontLeft') && s.has('frontRight')) return 'Front 3';
    if (s.size === 3 && s.has('back') && s.has('backLeft') && s.has('backRight')) return 'Back 3';
    return SIDES.filter(x => s.has(x)).map(x => SIDE_NAMES[x]).join(', ') || '—';
  }

  // The hex diagram: 6 flat-top hexes around the boss's body (head = front = up). opts: { r, on, off, edge, arrowOn, body, spokes }
  function diagram(g, card, cx, cy, o) {
    const r = o.r, d = Math.sqrt(3) * r, on = new Set(card.sides || []);
    g.lineJoin = 'round';
    SIDES.forEach(side => {
      const a = sideAngle(side), x = cx + Math.sin(a) * d, y = cy - Math.cos(a) * d;
      hexPath(g, x, y, r * 0.97);
      g.fillStyle = on.has(side) ? o.on : o.off; g.fill();
      g.lineWidth = o.lw; g.strokeStyle = on.has(side) ? o.onEdge : o.edge; g.stroke();
      if (on.has(side)) arrow(g, x, y + 0, r * 0.36, a, o.arrowOn);
    });
    // body: disc, ring, 6-spoke mark and a head dot at the front
    const br = r * 0.98;
    g.beginPath(); g.arc(cx, cy, br, 0, Math.PI * 2); g.fillStyle = o.body; g.fill();
    g.lineWidth = o.lw; g.strokeStyle = o.ring; g.stroke();
    g.strokeStyle = o.spokes; g.lineWidth = r * 0.05; g.lineCap = 'round';
    const L = br * 0.62;
    [90, 30, 150].forEach(deg => {
      const a = deg * Math.PI / 180, top = deg === 90 ? L * 0.62 : L;
      g.beginPath(); g.moveTo(cx - Math.cos(a) * L, cy + Math.sin(a) * L); g.lineTo(cx + Math.cos(a) * top, cy - Math.sin(a) * top); g.stroke();
    });
    g.beginPath(); g.arc(cx, cy - L * 0.62 - r * 0.12, r * 0.12, 0, Math.PI * 2); g.fillStyle = o.spokes; g.fill();
    // movement arrow, outside the diagram
    if (o.move && card.moveDir && SIDES.includes(card.moveDir)) {
      const a = sideAngle(card.moveDir), k = d + r * 1.42;
      arrow(g, cx + Math.sin(a) * k, cy - Math.cos(a) * k, r * 0.24, a, o.move);
    }
  }
  function people(g, x, y, s, color) {                   // two figures (players)
    g.fillStyle = color;
    [[-0.42, 0], [0.42, 0]].forEach(([dx]) => {
      const px = x + dx * s;
      g.beginPath(); g.arc(px, y - s * 0.42, s * 0.26, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(px - s * 0.4, y + s * 0.5); g.quadraticCurveTo(px - s * 0.42, y - s * 0.12, px, y - s * 0.12);
      g.quadraticCurveTo(px + s * 0.42, y - s * 0.12, px + s * 0.4, y + s * 0.5); g.closePath(); g.fill();
    });
  }
  function cardsIcon(g, x, y, s, color) {                // a small stack of cards
    g.fillStyle = color;
    g.save(); g.translate(x + s * 0.12, y); g.rotate(0.12); g.beginPath(); g.roundRect(-s * 0.32, -s * 0.5, s * 0.64, s, s * 0.08); g.fill(); g.restore();
    g.save(); g.translate(x - s * 0.14, y + s * 0.02); g.rotate(-0.06);
    g.beginPath(); g.roundRect(-s * 0.32, -s * 0.5, s * 0.64, s, s * 0.08); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = s * 0.06; g.strokeStyle = '#000'; g.stroke(); g.restore();
    g.globalCompositeOperation = 'source-over';
  }
  // value + icon (icons have ~40% padding inside their box, so they're drawn big)
  function stat(g, value, icon, x, cy, size, align) {
    g.font = `700 ${size}px ${FF}`; g.textBaseline = 'middle';
    const tw = g.measureText(String(value)).width, iw = size * 1.15, gap = -size * 0.1;
    const x0 = align === 'right' ? x - tw - gap - iw * 0.75 : x;
    g.textAlign = 'left'; g.fillText(String(value), x0, cy + size * 0.04);
    if (icon) g.drawImage(icon, x0 + tw + gap - iw * 0.18, cy - iw / 2, iw, iw);
  }

  // Actions frame: a scroll-like bracket with an arch at the top and bottom centre
  function frame(g, top, bot) {
    const mid = (top + bot) / 2;
    const edge = y0 => {                                  // y0 = border line, curls toward the middle at the ends
      const s = Math.sign(mid - y0), y1 = y0 + s * 54;
      g.moveTo(26, y1);
      g.bezierCurveTo(26, y0 + s * 14, 50, y0, 108, y0);
      g.lineTo(306, y0);
      g.bezierCurveTo(334, y0, 344, y0 - s * 26, 379, y0 - s * 30);
      g.bezierCurveTo(414, y0 - s * 26, 424, y0, 452, y0);
      g.lineTo(650, y0);
      g.bezierCurveTo(708, y0, 732, y0 + s * 14, 732, y1);
    };
    g.beginPath(); edge(top); edge(bot);
    g.lineWidth = 5; g.strokeStyle = '#000'; g.lineCap = 'round'; g.stroke();
  }

  // Resolves to where each numbered action was printed: [{ y, h }] in design units (the game marks the step being played).
  async function paintFront(g, card) {
    const ic = await icons(), k = s => tint(ic[s], '#000');
    g.clearRect(0, 0, W, H);
    g.save(); g.beginPath(); g.roundRect(0, 0, W, H, 28); g.clip();
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#000';
    // attack (top left)
    stat(g, card.attack ?? '', k('attack'), 60, 130, 150, 'left');
    // attack directions + movement arrow (top centre)
    const cx = W / 2, cy = 395, r = 86;
    diagram(g, card, cx, cy, { r, on: '#000', off: '#fff', edge: '#000', onEdge: '#fff', lw: 5, arrowOn: '#fff',
      body: '#000', ring: '#fff', spokes: '#fff', move: '#000' });
    g.fillStyle = '#000';
    // range (bottom left of the diagram) · movement (bottom right)
    stat(g, card.range ?? '', k('range'), 60, 650, 110, 'left');
    if (+card.movement > 0) stat(g, card.movement, k('movement'), W - 60, 650, 110, 'right');
    // numbered actions
    const top = 738, bot = 1118, GAP = 0.5;
    frame(g, top, bot);
    const items = (card.actions || []).map((a, i) => `${i + 1}. ${actionText(a)}`);
    const boxW = 566, x0 = 96, room = bot - top - 62;
    let s = 54, lines;
    for (;;) {
      g.font = `700 ${s}px ${FF}`;
      lines = items.map(t => { const n = t.match(/^\d+\.\s/)[0], ind = g.measureText(n).width; return { n, ind, rows: wrap(g, t.slice(n.length), boxW - ind) }; });
      const h = lines.reduce((t, l) => t + l.rows.length * s * 1.02 + s * GAP, 0) - s * GAP;
      if (h <= room || s <= 26) break;
      s -= 2;
    }
    const total = lines.reduce((t, l) => t + l.rows.length * s * 1.02 + s * GAP, 0) - s * GAP;
    let y = (top + bot) / 2 - total / 2 + s * 0.5;
    g.textAlign = 'left'; g.textBaseline = 'middle';
    const steps = [];
    lines.forEach((l, i) => {
      steps.push({ y: y - s * 0.72, h: l.rows.length * s * 1.02 + s * 0.4 });
      g.fillText(l.n, x0, y);
      l.rows.forEach((row, j) => g.fillText(row, x0 + l.ind, y + j * s * 1.02));
      y += l.rows.length * s * 1.02;
      if (i < lines.length - 1) {                       // thin rule between actions, thicker in the middle
        const ly = y + s * (GAP / 2 - 0.5) + 2;
        g.beginPath(); g.moveTo(x0, ly); g.quadraticCurveTo(W / 2, ly - 3.5, W - 84, ly); g.quadraticCurveTo(W / 2, ly + 3.5, x0, ly); g.fill();
      }
      y += s * GAP;
    });
    // next turn: players who play (random) · cards drawn
    g.font = `700 140px ${FF}`; g.textAlign = 'right'; g.textBaseline = 'middle';
    g.fillText(String(card.players ?? ''), 252, 1196); people(g, 300, 1200, 74, '#000');
    g.fillText(String(card.draw ?? ''), 520, 1196); cardsIcon(g, 566, 1200, 92, '#000');
    g.restore();
    return steps;
  }

  // Back ("verse") — seen while the card waits on top of the AI deck: target + attacked spaces (+ range)
  async function paintBack(g, card, bossName = '') {
    const ic = await icons();
    g.clearRect(0, 0, W, H);
    g.save(); g.beginPath(); g.roundRect(0, 0, W, H, 28); g.clip();
    const bg = g.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H * 0.45, H * 0.75);
    bg.addColorStop(0, '#241a33'); bg.addColorStop(0.55, '#0e0b14'); bg.addColorStop(1, '#050407');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#6E55A0'; g.lineWidth = 4; g.beginPath(); g.roundRect(26, 26, W - 52, H - 52, 18); g.stroke();
    g.strokeStyle = 'rgba(110,85,160,0.45)'; g.lineWidth = 2; g.beginPath(); g.roundRect(40, 40, W - 80, H - 80, 12); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#b9a4ff'; g.font = `600 46px ${FF}`; g.letterSpacing = '9px';
    g.fillText((bossName || 'Boss').toUpperCase(), W / 2 + 4.5, 116);
    g.fillStyle = 'rgba(232,228,240,0.55)'; g.font = `500 34px ${FF}`; g.letterSpacing = '6px';
    g.fillText('ATTACKS', W / 2 + 3, 196);
    g.letterSpacing = '0px';
    diagram(g, card, W / 2, 470, { r: 96, on: '#a8454f', off: 'rgba(255,255,255,0.03)', edge: '#4a3d63', onEdge: '#ff8a96', lw: 5, arrowOn: '#ffe3e7',
      body: '#000', ring: '#6E55A0', spokes: '#e8e4f0', move: null });
    // range under the diagram
    const rng = tint(ic.range, '#e8e4f0');
    g.fillStyle = '#e8e4f0';
    stat(g, card.range ?? '', rng, W / 2 - 70, 790, 96, 'left');
    g.font = `500 34px ${FF}`; g.fillStyle = 'rgba(232,228,240,0.55)'; g.textAlign = 'center';
    g.fillText(`range · ${sidesLabel(card.sides).toLowerCase()}`, W / 2, 870);
    // target
    g.strokeStyle = 'rgba(110,85,160,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(120, 935); g.lineTo(W - 120, 935); g.stroke();
    g.fillStyle = 'rgba(232,228,240,0.55)'; g.font = `500 34px ${FF}`; g.letterSpacing = '6px';
    g.fillText('TARGET', W / 2 + 3, 1000);
    g.letterSpacing = '0px';
    g.fillStyle = '#fff'; g.font = `700 104px ${FF}`;
    g.fillText(targetOf(card) === 'farthest' ? 'The Farthest' : 'The Closest', W / 2, 1100);
    g.restore();
  }

  window.TriumphBossAI = {
    W, H, SIDES, SIDE_NAMES, LOGIC, paintFront, paintBack, icons, actionText, targetOf, sidesLabel,
    setIconBase(url) { base = url; iconP = null; },
    // a fresh AI card
    blank: id => ({ id, copies: 1, attack: 2, sides: ['front'], moveDir: '', range: 1, movement: 0,
      actions: [{ type: 'target', target: 'closest' }, { type: 'attack' }], players: 2, draw: 3 }),
    // the AI deck: every card × its copies
    expand: list => (list || []).flatMap(c => Array.from({ length: Math.max(1, +c.copies || 1) }, (_, i) => ({ ...c, copy: i + 1 }))),
  };
})();
