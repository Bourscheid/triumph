// Moments tool (TASKS.md: moment editor) — a design tool, host only, not part of the final game.
// Edits the cinematic moments shot by shot: when each shot plays, the camera, its movement and the text on screen.
// Every change applies at once (Moments.data), is kept as a draft in this browser, and is written into the project's
// moments.json when a file is connected (Chrome / Edge: File System Access); other browsers download the file.
let T = null, el = null, moment = 'playerAttack', sel = 0, lastText = null, previewing = false;
let fileHandle = null, saveTimer = 0, savedAt = '', saveErr = '', open = false;
const flagsOn = {};                                   // the conditions assumed when the whole moment is previewed

const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms));
const info = () => T.MOMENT_INFO[moment];
const shots = () => (T.Moments.data[moment] ||= []);
const shot = () => shots()[sel];
const get = (o, path) => path.split('.').reduce((v, k) => v == null ? undefined : v[k], o);
function set(o, path, v) {
  const ks = path.split('.'), last = ks.pop();
  let c = o; for (const k of ks) c = (c[k] && typeof c[k] === 'object') ? c[k] : (c[k] = {});
  if (v === undefined || v === '') delete c[last]; else c[last] = v;
}

// ---------------------------------------------------------------- saving
const CAN_FILE = 'showSaveFilePicker' in window;
const idb = (mode, fn) => new Promise((res, rej) => {
  const rq = indexedDB.open('triumph-tools', 1);
  rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
  rq.onsuccess = () => { const tx = rq.result.transaction('kv', mode), r = fn(tx.objectStore('kv')); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); };
  rq.onerror = () => rej(rq.error);
});
async function rememberHandle(h) { try { await idb('readwrite', s => s.put(h, 'moments.json')); } catch {} }
async function recallHandle() { try { return await idb('readonly', s => s.get('moments.json')); } catch { return null; } }
const text = () => JSON.stringify(T.Moments.toJSON(), null, 2) + '\n';
function commit() {                                   // after every edit: the game uses it now; the draft and the file follow
  T.Moments.draft = T.Moments.toJSON();
  try { localStorage.setItem(T.Moments.DRAFT_KEY, JSON.stringify(T.Moments.draft)); } catch {}
  clearTimeout(saveTimer); saveTimer = setTimeout(writeFile, 500);
  status();
}
async function writeFile() {
  if (!fileHandle) return;
  try {
    if ((await fileHandle.queryPermission({ mode: 'readwrite' })) !== 'granted') { saveErr = 'Click Reconnect to keep saving'; status(); return; }
    const w = await fileHandle.createWritable(); await w.write(text()); await w.close();
    savedAt = new Date().toLocaleTimeString(); saveErr = '';
  } catch (e) { saveErr = 'Save failed: ' + e.message; }
  status();
}
async function connect() {
  try {
    const h = await window.showSaveFilePicker({ suggestedName: 'moments.json', types: [{ description: 'Moments', accept: { 'application/json': ['.json'] } }] });
    fileHandle = h; await rememberHandle(h); saveErr = ''; await writeFile();
  } catch (e) { if (e.name !== 'AbortError') { saveErr = e.message; status(); } }
}
async function reconnect() {
  if (!fileHandle) return connect();
  try { if ((await fileHandle.requestPermission({ mode: 'readwrite' })) === 'granted') { saveErr = ''; await writeFile(); } } catch (e) { saveErr = e.message; status(); }
}
function download() {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text()], { type: 'application/json' })), download: 'moments.json' });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function status() {
  const s = el && el.querySelector('[data-status]'); if (!s) return;
  el.querySelector('[data-online]').hidden = !(T.Net.on && T.Moments.draft);
  const b = el.querySelector('[data-file]');
  if (!CAN_FILE) { s.textContent = 'This browser can\'t save into a folder: Download, then put moments.json next to index.html.'; b.textContent = 'Download moments.json'; return; }
  if (!fileHandle) { s.textContent = 'Not saved to a file yet (kept in this browser as a draft).'; b.textContent = 'Save to moments.json…'; return; }
  b.textContent = saveErr.startsWith('Click') ? 'Reconnect' : 'Saving to ' + fileHandle.name;
  s.textContent = saveErr || (savedAt ? `Saved to ${fileHandle.name} · ${savedAt}` : `Saving to ${fileHandle.name}`);
  s.classList.toggle('bad', !!saveErr);
}

// ---------------------------------------------------------------- preview
// what a moment's subjects and variables are in a preview: the real pieces on the board, example values for the rest
function sample() {
  const { Match, Pawns, Boss, BOSS } = T;
  const pawns = Match.players.filter(p => p.pawn && p.pawn.placed && !p.out), a = pawns[0], b = pawns[1] || pawns[0];
  const bossy = ['bossTurn', 'victory', 'gameOver'].includes(moment);
  const subjects = bossy ? { actor: Boss, target: a && a.pawn } : { actor: a && a.pawn, target: moment === 'playerAttack' ? Boss : b && b.pawn, source: Boss };
  const P = Match.players, na = a || P[0], nb = (b !== a && b) || P[1] || na;
  const name = na ? na.deckName : 'Player', other = nb ? nb.deckName : 'Player 2', card = na && (na.hand[0] || na.deck[0]);
  const vars = { player: name, target: bossy ? name : moment === 'playerAttack' ? BOSS.name : other, object: 'Crystal', damage: 3, reach: 2, distance: 2,
    attacker: BOSS.name, steps: 2, stepsText: '2 steps', step: 1, card: card ? card.data.name : 'Card', cardText: card ? card.data.description || '' : 'Card text',
    order: [...Match.players.map(p => p.deckName), BOSS.name].join('  →  '), playing: Match.players.map(p => p.deckName).join(', '), sittingOut: '', sittingOutText: '', draw: 3,
    need: 10, roll: 7, reviveMax: 10, kind: 'closest', direction: 'front', damageText: '3', sides: 'front', range: 2, spellText: 'The boss\'s spell text', down: `${name} and ${other}` };
  return { subjects, vars, bossActor: bossy };
}
function canPreview() {
  const { Match, Cine, Pawns, Net } = T;
  if (!Match.started) return 'Start a match to preview.';
  if (Match.resolving || (Cine.active && !previewing)) return 'Wait until the turn has resolved.';
  if (!Match.players.some(p => p.pawn && p.pawn.placed)) {
    if (!Net.solo()) return 'Place the pawns on the board first.';
    Match.players.forEach(p => { if (p.pawn && !p.pawn.placed && !p.out) { const [q, r] = Pawns.startHex(p.pawn); Match.placePawn(p, q, r); } });   // offline: set them down
  }
  return '';
}
async function previewRun(fn) {
  const why = canPreview(); if (why) { note(why); return; }
  if (previewing) return;
  previewing = true; note(''); T.Cine.begin('preview'); render();
  try { await fn(); } finally { T.Cine.end(); previewing = false; note(''); render(); }
}
const playShot = () => previewRun(async () => {
  const sh = shot(); if (!sh) return;
  note(`Shot ${sel + 1}: ${sh.name || ''}`);
  T.Cine.shot(sh, sample());
  await wait(Math.max(1800, sh.hold || 0));
});
const playMoment = () => previewRun(async () => {
  const ctx = { ...sample(), flags: { ...flagsOn } };
  for (const [cue, label] of Object.entries(info().cues)) {
    const list = shots().filter(sh => sh.cue === cue && T.Cine.test(sh.if, ctx.flags));
    if (!list.length) continue;
    note(`Cue: ${label}`);
    const t0 = performance.now();
    await T.Cine.cue(moment, cue, ctx);
    const left = 1200 - (performance.now() - t0); if (left > 0) await wait(left);   // a cue the game fills with an animation: give its shots time
  }
  await wait(600);
});
function useView() {
  const sh = shot(); if (!sh) return;
  const why = canPreview(); if (why) { note(why); return; }
  const cm = sh.camera ||= {}, ctx = sample();
  const S = T.Cine.subject(cm.subject || 'actor', ctx); if (!S) { note('That subject isn\'t on the board right now.'); return; }
  const other = cm.subject2 ? T.Cine.subject(cm.subject2, ctx) : null;
  const ref = cm.type === 'custom' && cm.ref ? cm.ref : 'outside';
  const c = T.Cine.capture(S, ref, other);
  sh.camera = { type: 'custom', subject: cm.subject || 'actor', ...(cm.subject2 ? { subject2: cm.subject2 } : {}), ref, pos: c.pos, look: c.look, fov: c.fov };
  commit(); render(); note('Camera set from the current view.');
}
function freeCamera() { if (T.Play.active) T.Play.exit(); note('Free camera: drag to orbit, wheel to zoom, then Use current view.'); }
const note = t => { const n = el && el.querySelector('[data-note]'); if (n) n.textContent = t; };

// ---------------------------------------------------------------- editing
const NEW_SHOT = () => ({ cue: Object.keys(info().cues)[0], name: 'New shot', hold: 1000, camera: { type: 'close', subject: 'actor' }, move: {}, text: {} });
function act(a) {
  const list = shots();
  if (a === 'add') { list.splice(sel + 1, 0, NEW_SHOT()); sel = Math.min(sel + 1, list.length - 1); }
  if (a === 'dup' && shot()) { list.splice(sel + 1, 0, clone(shot())); sel++; }
  if (a === 'del' && shot() && confirm(`Delete shot "${shot().name || sel + 1}"?`)) { list.splice(sel, 1); sel = Math.max(0, Math.min(sel, list.length - 1)); }
  if (a === 'up' && sel > 0) { [list[sel - 1], list[sel]] = [list[sel], list[sel - 1]]; sel--; }
  if (a === 'down' && sel < list.length - 1) { [list[sel + 1], list[sel]] = [list[sel], list[sel + 1]]; sel++; }
  if (a === 'reset' && confirm(`Put "${info().label}" back as the game shipped it? Its shots here are replaced.`)) { T.Moments.data[moment] = clone(T.DEFAULT_MOMENTS[moment] || []); sel = 0; }
  commit(); render();
}

// ---------------------------------------------------------------- UI
const CSS = `
#momentsTool { position: fixed; top: 0; right: 0; bottom: 0; width: min(440px, 100vw); z-index: 45; display: flex; flex-direction: column; background: var(--primary, #0e0c13); color: var(--on-primary, #eee);
  border-left: 1px solid var(--on-primary-20, #333); font: 400 13px/1.35 var(--font-ui, Inter, sans-serif); box-shadow: -8px 0 30px rgba(0,0,0,.4); }
#momentsTool header { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-bottom: 1px solid var(--on-primary-20, #333); }
#momentsTool header h2 { flex: 1; margin: 0; font: 600 16px/1.2 var(--font-ui, Inter, sans-serif); }
#momentsTool .body { flex: 1; overflow: auto; padding: 10px 12px 40px; }
#momentsTool .st { font-size: 12px; color: var(--on-primary-60, #aaa); margin: 6px 0 0; } #momentsTool .st.bad { color: #ff9a8a; }
#momentsTool .note { min-height: 16px; font-size: 12px; color: #ffe6a3; margin: 6px 0; }
#momentsTool h3 { margin: 16px 0 6px; font: 600 11px/1 var(--font-ui, Inter, sans-serif); letter-spacing: .12em; text-transform: uppercase; color: var(--on-primary-60, #aaa); }
#momentsTool .row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin: 4px 0; }
#momentsTool label { display: grid; grid-template-columns: 96px 1fr; align-items: center; gap: 8px; margin: 4px 0; }
#momentsTool label.wide { grid-template-columns: 1fr; gap: 3px; }
#momentsTool input, #momentsTool select, #momentsTool textarea { width: 100%; box-sizing: border-box; background: var(--on-primary-10, #222); color: inherit; border: 1px solid var(--on-primary-20, #333);
  border-radius: 6px; padding: 5px 7px; font: inherit; }
#momentsTool input[type=checkbox] { width: auto; }
#momentsTool textarea { resize: vertical; min-height: 36px; }
#momentsTool .three { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
#momentsTool button { min-height: 28px; padding: 0 10px; border-radius: 6px; background: var(--on-primary-10, #222); border: 1px solid var(--on-primary-20, #333); color: inherit; font: inherit; cursor: pointer; }
#momentsTool button.pri { background: var(--on-primary, #eee); color: var(--primary, #111); border-color: transparent; font-weight: 600; }
#momentsTool button:disabled { opacity: .4; cursor: default; }
#momentsTool .shots { border: 1px solid var(--on-primary-20, #333); border-radius: 8px; overflow: hidden; }
#momentsTool .shot { display: grid; grid-template-columns: 22px 1fr auto; gap: 6px; align-items: center; padding: 6px 8px; cursor: pointer; border-top: 1px solid var(--on-primary-10, #222); }
#momentsTool .shot:first-child { border-top: 0; } #momentsTool .shot.on { background: var(--on-primary-10, #222); box-shadow: inset 3px 0 0 var(--on-primary, #eee); }
#momentsTool .shot small { display: block; color: var(--on-primary-60, #aaa); font-size: 11px; }
#momentsTool .shot .bar { height: 4px; border-radius: 2px; background: #c58cff; margin-top: 3px; }
#momentsTool .chips { display: flex; flex-wrap: wrap; gap: 4px; margin: 4px 0; }
#momentsTool .chips button { min-height: 22px; padding: 0 7px; font-size: 11px; border-radius: 11px; }
#momentsTool .chips button.on { background: #c58cff; color: #14101c; border-color: transparent; }
#momentsTool .prev { font-size: 12px; color: var(--on-primary-60, #aaa); background: var(--on-primary-10, #222); border-radius: 6px; padding: 6px 8px; margin: 4px 0; white-space: pre-wrap; }
#momentsTool .hint { font-size: 11px; color: var(--on-primary-60, #aaa); margin: 2px 0 4px; }
`;
const num = (k, l, ph = 'auto', step = 'any') => `<label>${l}<input type="number" step="${step}" data-k="${k}" data-n placeholder="${ph}"></label>`;
const txt = (k, l, area = false) => area ? `<label class="wide">${l}<textarea data-k="${k}" data-t rows="2"></textarea></label>` : `<label>${l}<input data-k="${k}" data-t></label>`;
const pick = (k, l, opts) => `<label>${l}<select data-k="${k}">${opts.map(([v, n]) => `<option value="${esc(v)}">${esc(n)}</option>`).join('')}</select></label>`;

function subjectOpts(withNone = false) {
  const o = Object.entries(info().subjects).map(([k, n]) => [k, `${n} (${k})`]);
  if (!o.some(([k]) => k === 'actor')) o.unshift(['actor', 'Actor (the boss, or the player acting)']);
  return [...(withNone ? [['', '—']] : []), ...o, ['boss', 'The boss'], ['board', 'The board centre']];
}
function render() {
  if (!el) return;
  const I = info(), list = shots(); sel = Math.max(0, Math.min(sel, list.length - 1));
  const sh = shot(), cm = (sh && sh.camera) || {}, ty = cm.type || 'keep';
  const cueOpts = Object.entries(I.cues).map(([k, n]) => [k, n]);
  const vars = [...new Set([...T.MOMENT_VARS, ...I.vars])];
  el.querySelector('.body').innerHTML = `
    <div class="row"><select data-moment style="flex:1">${Object.entries(T.MOMENT_INFO).map(([k, m]) => `<option value="${k}"${k === moment ? ' selected' : ''}>${esc(m.label)}</option>`).join('')}</select>
      <button class="pri" data-a="playMoment"${previewing ? ' disabled' : ''}>▶ Play moment</button></div>
    ${I.flags.length ? `<div class="hint">Play the moment as if:</div><div class="chips" data-flags>${I.flags.map(f => `<button data-f="${f}" class="${flagsOn[f] ? 'on' : ''}">${f}</button>`).join('')}</div>` : ''}
    <div class="note" data-note></div>
    <h3>Shots</h3>
    <div class="shots">${list.map((s, i) => `<div class="shot${i === sel ? ' on' : ''}" data-i="${i}"><b>${i + 1}</b>
      <div>${esc(s.name || 'Shot')}<small>${esc(I.cues[s.cue] || s.cue)}${(s.if || []).length ? ' · if ' + esc(s.if.join(', ')) : ''} · ${(s.camera && s.camera.type) || 'keep camera'}${s.hold ? ' · ' + s.hold + ' ms' : ''}</small>
      <div class="bar" style="width:${Math.min(100, 4 + (s.hold || 0) / 40)}%"></div></div></div>`).join('') || '<div class="shot"><b></b><div><small>No shots: this moment shows nothing extra.</small></div></div>'}</div>
    <div class="row"><button data-a="add">+ Add shot</button><button data-a="dup"${sh ? '' : ' disabled'}>Duplicate</button><button data-a="up">↑</button><button data-a="down">↓</button>
      <button data-a="del"${sh ? '' : ' disabled'}>Delete</button><span style="flex:1"></span><button data-a="reset">Reset moment</button></div>
    ${!sh ? '' : `
    <div class="row" style="margin-top:10px"><button class="pri" data-a="playShot"${previewing ? ' disabled' : ''}>▶ Play shot</button><button data-a="free">Free camera</button><button data-a="view">Use current view</button></div>
    <h3>Logic · when it plays</h3>
    ${txt('name', 'Name')}
    ${pick('cue', 'Cue point', cueOpts)}
    <div class="hint">Cue points are the fixed places in the action where shots can start. Shots at the same cue play in order.</div>
    ${I.flags.length ? `<label>Conditions<div class="chips" data-conds>${I.flags.map(f => { const v = (sh.if || []).includes(f) ? 'yes' : (sh.if || []).includes('!' + f) ? 'no' : ''; return `<button data-c="${f}" class="${v ? 'on' : ''}" title="Click: any → yes → no">${v === 'no' ? 'not ' : ''}${f}</button>`; }).join('')}</div></label>
      <div class="hint">A lit condition must hold for the shot to play ("not …" must not).</div>` : ''}
    ${num('hold', 'Hold (ms)', '0', 50)}
    <div class="hint">How long the action waits on this shot before going on. 0: the game carries on at once (the shot lasts until the next one).</div>
    <h3>Camera</h3>
    ${pick('camera.type', 'Shot', [['keep', 'Keep the current camera'], ['close', 'Close-up'], ['two', 'Two-shot'], ['over', 'Over the shoulder'], ['wide', 'Wide (whole board)'], ['custom', 'Custom (set by hand)']])}
    ${ty === 'keep' || ty === 'wide' ? '' : pick('camera.subject', ty === 'over' ? 'Shoulder of' : 'Subject', subjectOpts())}
    ${ty === 'two' || ty === 'over' || ty === 'custom' ? pick('camera.subject2', ty === 'over' ? 'Looking at' : ty === 'custom' ? 'Other subject' : 'And', subjectOpts(ty === 'custom')) : ''}
    ${ty === 'close' ? pick('camera.from', 'Seen from', [['outside', 'Outside the board'], ...subjectOpts().filter(([k]) => k !== 'board').map(([k, n]) => [k, 'The side of ' + n.toLowerCase()])]) : ''}
    ${ty === 'close' ? num('camera.angle', 'Angle (°)', '28.6') + num('camera.dist', 'Distance') + num('camera.h', 'Height') + num('camera.aim', 'Aim (0–1.5)', 'auto', 0.01) : ''}
    ${ty === 'two' ? num('camera.dist', 'Distance') + num('camera.h', 'Height') + num('camera.aim', 'Aim (0–1.5)', '0.45', 0.01) + `<label>Other side<input type="checkbox" data-k="camera.flip" data-b></label>` : ''}
    ${ty === 'over' ? num('camera.back', 'Behind') + num('camera.offset', 'To the side', '1.3') + num('camera.side', 'Side (1 / −1)', '1', 1) + num('camera.h', 'Height') + num('camera.aim', 'Aim (0–1.5)', '0.5', 0.01) : ''}
    ${ty === 'wide' ? num('camera.far', 'Distance (× board)', '1.15', 0.05) + num('camera.high', 'Height (× board)', '0.95', 0.05) : ''}
    ${ty === 'custom' ? pick('camera.ref', 'Relative to', [['outside', 'Outside the board'], ['facing', "The subject's facing"], ['toward', 'Toward the other subject'], ['world', "The board's axes"]])
      + `<label>Camera x y z<div class="three">${[0, 1, 2].map(i => `<input type="number" step="any" data-k="camera.pos.${i}" data-n>`).join('')}</div></label>`
      + `<label>Looks at x y z<div class="three">${[0, 1, 2].map(i => `<input type="number" step="any" data-k="camera.look.${i}" data-n>`).join('')}</div></label>
        <div class="hint">x: to the right · y: up · z: toward the reference direction, from the subject. Easiest: Free camera, frame it, Use current view.</div>` : ''}
    ${ty === 'keep' ? '' : num('camera.fov', 'Lens (° of view)', ty === 'wide' ? '40' : '34', 1)}
    <div class="hint">Empty fields use the automatic value (shown greyed).</div>
    <h3>Camera movement</h3>
    ${pick('move.in', 'Into the shot', [['cut', 'Cut'], ['glide', 'Glide']])}
    ${get(sh, 'move.in') === 'glide' ? num('move.glide', 'Glide (ms)', '640', 50) : ''}
    ${num('move.orbit', 'Orbit (°/s)', '0')}${num('move.dolly', 'Dolly (/s, + back)', '0')}${num('move.crane', 'Crane (/s, + up)', '0')}${num('move.zoom', 'Zoom (°/s, + wider)', '0')}
    <label>Follow subjects<input type="checkbox" data-k="move.follow" data-b data-default="true"></label>
    ${num('move.shake.strength', 'Shake strength', 'none', 0.01)}${get(sh, 'move.shake.strength') ? num('move.shake.ms', 'Shake (ms)', '400', 50) + num('move.shake.at', 'Shake after (ms)', '0', 50) : ''}
    <h3>Text on screen</h3>
    <div class="hint">Variables (click one to insert it in the last text field):</div>
    <div class="chips" data-vars>${vars.map(v => `<button data-v="${v}">{${v}}</button>`).join('')}</div>
    ${pick('text.caption.mode', 'Caption', [['', 'Leave as it is'], ['set', 'Show'], ['clear', 'Hide']])}
    ${get(sh, 'text.caption.mode') === 'set' || (get(sh, 'text.caption') && !get(sh, 'text.caption.mode')) ? txt('text.caption.title', 'Title') + txt('text.caption.sub', 'Subtitle', true) + num('text.caption.ms', 'Hide after (ms)', 'stays', 100) : ''}
    ${pick('text.title.mode', 'Big title', [['', 'Leave as it is'], ['set', 'Show'], ['clear', 'Hide']])}
    ${get(sh, 'text.title.mode') === 'set' || (get(sh, 'text.title') && !get(sh, 'text.title.mode')) ? txt('text.title.kicker', 'Small line') + txt('text.title.big', 'Title') + txt('text.title.sub', 'Under it', true) : ''}
    ${txt('text.float.text', 'Floating text')}
    ${get(sh, 'text.float.text') ? pick('text.float.on', 'Over', subjectOpts().filter(([k]) => k !== 'board')) + pick('text.float.style', 'Style', [['dmg', 'Damage'], ['hurt', 'Hurt'], ['hurt big', 'Hurt, big'], ['miss', 'Miss'], ['purify', 'Good'], ['purify big', 'Good, big'], ['def', 'Defense']]) + num('text.float.ms', 'Lasts (ms)', '1600', 100) : ''}
    <div class="prev" data-prev></div>`}
  `;
  // values into the fields
  el.querySelectorAll('[data-k]').forEach(f => {
    const k = f.dataset.k; let v = get(sh, k);
    if (k === 'camera.type') v = v || 'keep';
    if (k === 'text.caption.mode' && get(sh, 'text.caption') && !v) v = 'set';
    if (k === 'text.title.mode' && get(sh, 'text.title') && !v) v = 'set';
    if (f.dataset.b != null) f.checked = v == null ? f.dataset.default === 'true' : !!v;
    else f.value = v ?? (f.tagName === 'SELECT' ? f.options[0]?.value ?? '' : '');
  });
  preview(); status();
}
function preview() {
  const p = el.querySelector('[data-prev]'), sh = shot(); if (!p || !sh) return;
  const v = { boss: T.BOSS.name, turn: T.Match.turn, ...sample().vars }, f = s => T.fillText(s, v), tx = sh.text || {}, out = [];
  if (tx.caption && tx.caption.mode !== 'clear' && tx.caption.mode !== 'keep') out.push('Caption: ' + f(tx.caption.title) + (tx.caption.sub ? '\n   ' + f(tx.caption.sub) : ''));
  if (tx.title && tx.title.mode !== 'clear' && tx.title.mode !== 'keep') out.push('Title: ' + [f(tx.title.kicker), f(tx.title.big), f(tx.title.sub)].filter(Boolean).join(' / '));
  if (tx.float && tx.float.text) out.push('Floating: ' + f(tx.float.text));
  p.textContent = out.length ? 'With example values —\n' + out.join('\n') : 'No text in this shot.';
}
function onField(f) {
  const sh = shot(); if (!sh) return;
  const k = f.dataset.k; let v;
  if (f.dataset.b != null) v = f.checked === (f.dataset.default === 'true') ? undefined : f.checked;
  else if (f.dataset.n != null) v = f.value === '' ? undefined : +f.value;
  else v = f.value;
  if (k.startsWith('camera.pos.') || k.startsWith('camera.look.')) {       // a vector keeps all three values
    const [, key, i] = k.split('.'); sh.camera[key] = sh.camera[key] || [0, 0, 0]; sh.camera[key][+i] = v ?? 0;
  } else if (k === 'camera.type') { if (v === 'keep') delete sh.camera; else set(sh, k, v); }
  else if (k === 'text.caption.mode' || k === 'text.title.mode') {
    const base = k.slice(0, -5); if (!v) set(sh, base, undefined); else set(sh, k, v);
  } else set(sh, k, v);
  if (k === 'move.in' && v === 'cut') set(sh, 'move.in', undefined);
  commit();
  if (f.tagName === 'SELECT' || f.dataset.b != null || k === 'move.shake.strength' || k === 'text.float.text' && (!v || v.length === 1)) render();
  else { preview(); const row = el.querySelector(`.shot[data-i="${sel}"] small`); if (row && k === 'hold') render(); if (k === 'name') { const r = el.querySelector(`.shot[data-i="${sel}"] div`); if (r) r.firstChild.textContent = v || 'Shot'; } }
}
function build() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  el = document.createElement('aside'); el.id = 'momentsTool'; el.setAttribute('aria-label', 'Moments');
  el.innerHTML = `<header><h2>Moments</h2><button data-file></button><button data-x aria-label="Close">✕</button></header>
    <div class="body"></div><div style="padding:6px 12px 10px;border-top:1px solid var(--on-primary-20,#333)"><div class="st" data-status></div>
    <div class="st bad" data-online hidden>Online match: your draft only changes the timing on your screen. Save and publish moments.json so everyone plays the same moments.</div>
    <div class="row" style="margin-top:6px"><button data-discard>Discard this browser's draft</button></div></div>`;
  document.body.appendChild(el);
  el.querySelector('[data-x]').onclick = () => toggle(T, false);
  el.querySelector('[data-discard]').onclick = () => {
    if (!confirm('Drop the edits kept in this browser and go back to moments.json (or the shipped moments)?')) return;
    try { localStorage.removeItem(T.Moments.DRAFT_KEY); } catch {}
    T.Moments.draft = null; T.Moments.apply(); render();
  };
  el.querySelector('[data-file]').onclick = () => !CAN_FILE ? download() : saveErr.startsWith('Click') ? reconnect() : fileHandle ? writeFile() : connect();
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); const row = e.target.closest('.shot[data-i]');
    if (row && !b) { sel = +row.dataset.i; render(); return; }
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'playShot') playShot(); else if (a === 'playMoment') playMoment(); else if (a === 'view') useView(); else if (a === 'free') freeCamera();
    else if (a) act(a);
    if (b.dataset.f) { flagsOn[b.dataset.f] = !flagsOn[b.dataset.f]; render(); }
    if (b.dataset.c) {                                // a condition: any → yes → no → any
      const sh = shot(), f = b.dataset.c, l = (sh.if || []).filter(c => c !== f && c !== '!' + f);
      const was = (sh.if || []).includes(f) ? 'yes' : (sh.if || []).includes('!' + f) ? 'no' : '';
      if (was === '') l.push(f); else if (was === 'yes') l.push('!' + f);
      if (l.length) sh.if = l; else delete sh.if;
      commit(); render();
    }
    if (b.dataset.v && lastText) {                    // insert a variable where the cursor was
      const f = lastText, i = f.selectionStart ?? f.value.length, s = `{${b.dataset.v}}`;
      f.value = f.value.slice(0, i) + s + f.value.slice(f.selectionEnd ?? i); f.focus(); f.selectionStart = f.selectionEnd = i + s.length; onField(f);
    }
  });
  el.addEventListener('change', e => { if (e.target.dataset.moment != null) { moment = e.target.value; sel = 0; render(); } else if (e.target.dataset.k) onField(e.target); });
  el.addEventListener('input', e => { const f = e.target; if (f.dataset.k && f.tagName !== 'SELECT' && f.type !== 'checkbox') onField(f); });
  el.addEventListener('focusin', e => { if (e.target.dataset && e.target.dataset.t != null) lastText = e.target; });
  el.addEventListener('keydown', e => e.stopPropagation());   // typing here never reaches the game's shortcuts
}
export async function toggle(Tri, on) {
  T = Tri; if (!el) { build(); fileHandle = CAN_FILE ? await recallHandle() : null; if (fileHandle) { const p = await fileHandle.queryPermission({ mode: 'readwrite' }).catch(() => 'denied'); if (p !== 'granted') saveErr = 'Click Reconnect to keep saving'; } }
  on = on ?? !open; open = on;
  el.style.display = on ? 'flex' : 'none';
  frameAside(on);
  document.getElementById('momentsTool_btn')?.classList.toggle('active', on);
  if (on) render();
  return on;
}
export const isOpen = () => open;
// while the tool is open the picture is centred in the part of the screen it leaves free, so what you frame is what a shot shows
function frameAside(on) {
  const cam = T.camera, w = on ? el.offsetWidth : 0, cine = document.getElementById('cine');
  if (on && w) cam.setViewOffset(innerWidth, innerHeight, w / 2, 0, innerWidth, innerHeight); else cam.clearViewOffset();
  cam.updateProjectionMatrix();
  if (cine) cine.style.right = on ? w + 'px' : '';
  T.invalidate && T.invalidate();
}
addEventListener('resize', () => { if (open) setTimeout(() => frameAside(true), 0); });
