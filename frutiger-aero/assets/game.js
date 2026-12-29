/* AquaOS: steer the fish into each pop-up's red ✕. Touching the grey hurts. Clear a layer, beat its installer, rise to the next. */
{
const { TAU, SKINS } = Art, $ = s => document.querySelector(s), body = document.body, cv = $('#view'), g = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (v, a, k, dt) => v + (a - v) * (1 - Math.exp(-dt * k)), hyp = Math.hypot;
const HEAD = 66; // room for the score at the top
let K = 1, W = 390, H = 760, DPR = 1; // the game thinks in units of about one phone pixel, whatever the screen
function size() { const w = innerWidth, h = innerHeight; K = clamp(Math.sqrt(w * h) / 560, .62, 1.75); DPR = Math.min(devicePixelRatio || 1, 2) * World.smooth.scale; W = w / K; H = h / K; cv.width = w * DPR; cv.height = h * DPR; Sea.size(); }

const STAGES = [
  { name: 'The reef', cam: 0, need: 7, kinds: ['drift'] }, { name: 'The dome city', cam: 1.12, need: 8, kinds: ['drift', 'chase'] }, { name: 'The surface', cam: 2.52, need: 9, kinds: ['drift', 'chase', 'split'], strip: 1 },
  { name: 'The sky islands', cam: 3.72, need: 10, kinds: ['drift', 'spin', 'split', 'chase'], strip: 1 }, { name: 'The aurora', cam: 4.72, need: 11, kinds: ['spin', 'chase', 'split', 'drift'], strip: 1 }
];
const goals = World.goals('aqua', [
  { id: 'ten', text: 'Close 10 pop-ups in one dive', test: r => r.closed >= 10 }, { id: 'school', text: 'Lead a school of 5 fish', test: r => r.school.length >= 5 }, { id: 'combo', text: 'Chain 6 closes in a row', test: r => r.combo >= 6 },
  { id: 'gold', text: 'Catch a golden leaf', test: r => r.golds > 0 }, { id: 'surface', text: 'Rise to the surface', test: r => r.loop > 1 || r.stage >= 2 }, { id: 'strip', text: 'Slip through 3 ad strips in one dive', test: r => r.strips >= 3 },
  { id: 'two', text: 'Score 2,000', test: r => r.points >= 2000 }, { id: 'clear', text: 'Clear the aurora', test: r => r.loop > 1 || r.won }, { id: 'loop', text: 'Reach the surface on a second dive', test: r => r.loop > 2 || (r.loop > 1 && r.stage >= 2) }
], q => { pill('Goal done: ' + q.text); World.chime([659, 784, 988, 1319], .08, 'triangle', .09); });

/* ---------- a dive ---------- */
let state = 'title', run, parts = [], rings = [], shake = 0, freeze = 0, clock = 0, cam = 0, murk = 0, glow = 0, isDaily = false, skin = 0;
const fresh = rand => ({ rand, x: W / 2, y: H * .62, tx: W / 2, ty: H * .62, vx: 0, vy: 0, face: 1, T: 0, lives: 3, safe: 1.5, stage: 0, loop: 1, count: 0, closed: 0, points: 0, combo: 0, comboT: 0, pops: [], bubs: [], loot: [], strip: null, stripT: 9, strips: 0, school: [], frenzy: 0, golds: 0, dry: 0, next: 1.2, bubT: 0, boss: null, rise: 0, over: false, won: false });
const CORNER = [[1, -1], [-1, -1], [-1, 1], [1, 1]];
/* where the ✕ sits: just outside the window, so there is always a clean way in */
function cross(o) {
  const a = o.w / 2 + 3, b = o.h / 2 + 3;
  if (o.k === 'spin') { const s = ((o.t * .16 + o.p) % 1) * 4, i = Math.floor(s), f = s - i, [x0, y0] = CORNER[i], [x1, y1] = CORNER[(i + 1) % 4]; return [o.x + (x0 + (x1 - x0) * f) * a, o.y + (y0 + (y1 - y0) * f) * b]; }
  const [cx, cy] = CORNER[o.c]; return [o.x + cx * a, o.y + cy * b];
}
const SIZE = { drift: [140, 88], chase: [120, 80], split: [140, 84], small: [84, 54], spin: [118, 78] };
function popup(r, k, x, y, wait = .8) {
  const [w, h] = SIZE[k], q = r.rand, m = Math.floor(q() * Art.POPS[k].length); if (x == null) { let n = 0; do { x = w / 2 + 14 + q() * Math.max(1, W - w - 28); y = HEAD + h / 2 + 14 + q() * Math.max(1, H - HEAD - h - 40); } while (hyp(x - r.x, y - r.y) < 165 && ++n < 14); }
  const a = Math.atan2(r.y - y, r.x - x) + (q() - .5) * .9, v = (k === 'small' ? 62 : r.stage ? 38 : 30) + r.stage * 5 + r.loop * 8; r.pops.push({ k, w, h, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, v, c: q() < .7 ? 0 : 1, p: q(), t: 0, wait, art: Art.POPS[k][m], tilt: 0 });
}
const close = (o, x, y) => o.wait <= 0 && Math.max(Math.abs(x - o.x) - o.w / 2, Math.abs(y - o.y) - o.h / 2) < 7;

/* ---------- feedback ---------- */
const burst = (x, y, n, kind, v = 190) => { if (parts.length < 240) for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * (.25 + Math.random()); parts.push({ k: kind, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, d: .8 + Math.random() * .9, s: kind === 'shard' ? 5 + Math.random() * 13 : 4 + Math.random() * 11, a, w: (Math.random() - .5) * 9 }); } };
function word(s, x, y, c = '#fff') { const e = document.createElement('b'); e.textContent = s; e.style.cssText = `left:${clamp(x * K, Math.min(innerWidth / 2, 16 + s.length * 6.2), innerWidth - Math.min(innerWidth / 2, 16 + s.length * 6.2))}px;top:${y * K}px;color:${c}`; $('#pops').append(e); setTimeout(() => e.remove(), 900); }
let sayT; function say(s, ms = 1600) { const e = $('#toast'); e.textContent = s; e.classList.add('show'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('show'), ms); }
let pillT; function pill(s) { const e = $('#pill'); e.textContent = s; e.classList.add('show'); clearTimeout(pillT); pillT = setTimeout(() => e.classList.remove('show'), 2600); }
const flash = (c, a = .5) => { if (still) return; const e = $('#flash'); e.style.background = c; e.animate([{ opacity: a }, { opacity: 0 }], 320); };
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
const HEART = on => `<svg viewBox="0 0 15 20"><path d="M7.500 1C9 6 14 9 14 13.500a6.500 6 0 0 1-13 0C1 9 6 6 7.500 1Z" fill="${on ? '#7dffe0' : '#ffffff30'}" stroke="#fff" stroke-width="1.300"/></svg>`;
function hud() { const r = run; $('#lives').innerHTML = [0, 1, 2].map(i => HEART(i < r.lives)).join(''); $('#combo').textContent = r.combo > 1 ? '×' + Math.min(r.combo, 9) : ''; const m = $('#meter'); m.className = r.boss ? 'boss' : ''; m.firstChild.style.width = 100 * (r.boss ? r.boss.hp / r.boss.max : Math.min(1, r.count / STAGES[r.stage].need)) + '%'; }
const score = (r, n) => { r.points += n; $('#points').textContent = r.points.toLocaleString('en'); };

function shut(r, o, x, y, smash) {
  r.closed++; if (!r.boss) r.count++; r.combo++; r.comboT = 3.4; const m = Math.min(r.combo, 9), n = 10 * m + 2 * r.school.length; score(r, n); word(r.combo > 1 ? `×${m}  +${n}` : '+' + n, x, y - 10, r.combo > 4 ? '#ffe66b' : '#fff');
  o.dead = true; freeze = .05; shake = Math.max(shake, .16); rings.push({ x, y, l: 1 }); burst(o.x, o.y, 13, 'shard'); burst(o.x, o.y, 9, 'bub', 130); World.note(SCALE[(r.combo - 1) % 9], .3, 'triangle', .14); World.note(SCALE[(r.combo - 1) % 9] * 1.5, .22, 'sine', .07, 0, .05); World.hit(2600, .12, .12, -1900); navigator.vibrate?.(12);
  if (o.k === 'split' && !smash) { popup(r, 'small', clamp(o.x - 46, 56, W - 56), clamp(o.y, HEAD + 44, H - 44), .45); popup(r, 'small', clamp(o.x + 46, 56, W - 56), clamp(o.y, HEAD + 44, H - 44), .45); }
  for (let i = 0; i < 3; i++) r.bubs.push({ x: o.x + (i - 1) * 24, y: o.y, s: 11, v: 40 + i * 9, p: i * 2, kin: -1 });
  if (!r.frenzy && ++r.dry > 6 && r.rand() < .34) { r.dry = 0; r.loot.push({ k: 'leaf', x: o.x, y: o.y, t: 0 }); } else if (r.lives < 3 && r.rand() < .07) r.loot.push({ k: 'drop', x: o.x, y: o.y, t: 0 });
  hud();
}
function hurt(r) {
  if (r.safe > 0 || r.frenzy > 0 || r.over || r.rise) return; r.safe = 1.7; r.combo = 0; shake = .45; freeze = .12; World.hit(340, .4, .34, -240); navigator.vibrate?.(50); burst(r.x, r.y, 16, 'bub', 260); const a = Math.atan2(r.y - H / 2, r.x - W / 2);
  if (r.school.length >= 5) { r.school.forEach(f => parts.push({ k: 'kin', x: f.x, y: f.y, vx: (Math.random() - .5) * 520, vy: (Math.random() - .5) * 420, l: 1, d: .8, s: 1, c: f.c, a: 0, w: 0 })); r.school = []; flash('#9ff4ff', .5); word('Your school saved you!', r.x, r.y - 20, '#aefcff'); World.chime([784, 659, 523], .07, 'triangle', .1); }
  else { r.lives--; flash('#ff3b1f', .5); World.note(220, .5, 'sawtooth', .07, -130); word('Ouch!', r.x, r.y - 16, '#ffb3a1'); if (r.lives < 1) { r.over = true; World.music.level(0); setTimeout(end, 900); } }
  hud();
}
const golden = r => { r.frenzy = 5.5; r.golds++; flash('#ffe66b', .6); say('Golden! Smash everything', 1300); World.chime([523, 659, 784, 1047, 1319], .06, 'triangle', .12); World.music.level(3); };

function step(dt) {
  const r = run; if (r.over) return; r.T += dt; r.safe = Math.max(0, r.safe - dt); const st = STAGES[r.stage];
  if (r.comboT > 0 && (r.comboT -= dt) <= 0) { r.combo = 0; hud(); } if (r.frenzy > 0 && (r.frenzy -= dt) <= 0) { r.frenzy = 0; r.safe = 1; World.music.level(2); }
  r.tx = clamp(r.tx, 18, W - 18); r.ty = clamp(r.ty, HEAD, H - 18); const sp = r.frenzy ? 900 : 700; let dx = (r.tx - r.x) * 11, dy = (r.ty - r.y) * 11, d = hyp(dx, dy); if (d > sp) { dx *= sp / d; dy *= sp / d; }
  r.vx = ease(r.vx, dx, 22, dt); r.vy = ease(r.vy, dy, 22, dt); r.x += r.vx * dt; r.y += r.vy * dt; if (Math.abs(r.vx) > 26) r.face = Math.sign(r.vx);
  let px = r.x - r.face * 14, py = r.y; r.school.forEach((f, i) => { const ox = f.x; const a = f.x - px, b = f.y - py, q = hyp(a, b) || 1, gap = i ? 19 : 25; if (q > gap) { f.x = ease(f.x, px + a / q * gap, 16, dt); f.y = ease(f.y, py + b / q * gap, 16, dt); } if (Math.abs(f.x - ox) > .25) f.face = Math.sign(f.x - ox); px = f.x; py = f.y; });

  if (r.rise) { r.rise = Math.max(0, r.rise - dt); r.safe = .6; if (!r.rise) { r.next = .5; say(STAGES[r.stage].name, 1700); World.music.level(r.stage > 1 ? 2 : 1); } }
  else if (!r.boss && !r.won) {
    if (r.count >= st.need) { r.pops.forEach(o => { burst(o.x, o.y, 8, 'shard'); }); r.pops = []; r.strip = null; const hp = 2 + (r.stage + 1 >> 1) + (r.loop > 1 ? 1 : 0); r.boss = { k: 'boss', w: 210, h: 148, x: W / 2, y: -100, vx: 0, vy: 0, c: 0, hp, max: hp, t: 0, wait: 0, bar: 0, mode: 'in', mt: 1.3, sore: 0, gx: W / 2, gy: H * .36 }; say('SETUP.EXE wants to install', 1700); World.hit(200, 1, .35, 150); World.note(110, .9, 'sawtooth', .07, -30); World.music.level(3); hud(); }
    else if ((r.next -= dt) <= 0) { const cap = r.closed < 2 && r.T < 10 ? 1 : Math.min(3 + (r.stage >> 1) + r.loop - 1, 6); if (r.pops.length < cap) { popup(r, st.kinds[Math.floor(r.rand() * st.kinds.length)]); r.next = Math.max(.5, 1.5 - r.stage * .13 - (r.loop - 1) * .2) * (.7 + r.rand() * .6); } else r.next = .3; }
    if (st.strip && !r.strip && (r.stripT -= dt) <= 0 && r.pops.length < 4) { const down = r.rand() < .5, gap = clamp(166 - r.stage * 6, 120, 200); r.strip = { y: down ? HEAD - 60 : H + 40, v: (down ? 1 : -1) * (74 + r.stage * 6 + r.loop * 8), gap, x: gap / 2 + 12 + r.rand() * (W - gap - 24), h: 44, passed: false, down }; r.stripT = 9 + r.rand() * 4; World.note(740, .12, 'square', .05); World.note(740, .12, 'square', .05, 0, .18); }
  }
  if ((r.bubT -= dt) <= 0) { r.bubT = r.rise ? .05 : .42; const kin = !r.rise && r.rand() < .24 && r.school.length < 12 ? Math.floor(r.rand() * 4) : -1; r.bubs.push({ x: r.rise ? W / 2 + Math.sin(r.rise * 3.4) * W * .3 : 24 + r.rand() * (W - 48), y: H + 26, s: kin >= 0 ? 24 : 10 + r.rand() * 7, v: r.rise ? 420 : 62 + r.rand() * 40, p: r.rand() * 6, kin }); }

  for (const b of r.bubs) { b.y -= b.v * dt; b.x += Math.sin(r.T * 2 + b.p) * 14 * dt; const q = hyp(b.x - r.x, b.y - r.y), pull = r.frenzy ? 170 : 52; if (q < pull + b.s) { b.x = ease(b.x, r.x, 7, dt); b.y = ease(b.y, r.y, 7, dt); }
    if (q < b.s + 17) { b.dead = true; burst(b.x, b.y, 4, 'bub', 90); if (b.kin >= 0) { r.school.push({ x: b.x, y: b.y, c: b.kin, face: r.face }); score(r, 10); word(r.school.length === 5 ? 'A full school! It shields you' : 'Freed! +10', b.x, b.y - 12, '#c9ff7a'); World.chime([784, 1047], .06, 'triangle', .11); } else { score(r, 1); World.note(900 + Math.random() * 500, .08, 'sine', .07, 500); } } }
  for (const o of r.loot) { o.t += dt; o.y += 24 * dt; o.x += Math.sin(o.t * 3) * 26 * dt; const q = hyp(o.x - r.x, o.y - r.y); if (q < 90) { o.x = ease(o.x, r.x, 5, dt); o.y = ease(o.y, r.y, 5, dt); } if (q < 36) { o.dead = true; if (o.k === 'leaf') golden(r); else { r.lives = Math.min(3, r.lives + 1); word('+1 life', o.x, o.y, '#7dffe0'); World.chime([659, 880, 1319], .07, 'triangle', .11); hud(); } } }

  for (const o of r.pops) {
    o.t += dt; if (o.wait > 0) o.wait -= dt; else {
      if (o.k === 'chase') { const a = r.x - o.x, b = r.y - o.y, q = hyp(a, b) || 1, v = 44 + r.stage * 5 + r.loop * 7; o.vx = ease(o.vx, a / q * v, 1.7, dt); o.vy = ease(o.vy, b / q * v, 1.7, dt); }
      o.x += o.vx * dt; o.y += o.vy * dt; const ex = o.w / 2 + 16, ey = o.h / 2 + 16, turn = o.k !== 'chase' && r.rand() < .6; // after a bounce it may come looking for the fish
      const back = () => { if (turn) { const a = Math.atan2(r.y - o.y, r.x - o.x); o.vx = Math.cos(a) * o.v; o.vy = Math.sin(a) * o.v; } };
      if (o.x < ex) { o.x = ex; o.vx = Math.abs(o.vx); back(); } if (o.x > W - ex) { o.x = W - ex; o.vx = -Math.abs(o.vx); back(); } if (o.y < HEAD + ey) { o.y = HEAD + ey; o.vy = Math.abs(o.vy); back(); } if (o.y > H - ey) { o.y = H - ey; o.vy = -Math.abs(o.vy); back(); }
    }
    const [x, y] = cross(o); if (hyp(x - r.x, y - r.y) < 33) shut(r, o, x, y); else if (close(o, r.x, r.y)) r.frenzy > 0 ? shut(r, o, o.x, o.y, true) : hurt(r);
  }
  const s = r.strip; if (s) { s.y += s.v * dt; const inGap = Math.abs(r.x - s.x) < s.gap / 2 - 6; if (Math.abs(s.y - r.y) < s.h / 2 + 7 && !inGap) hurt(r); if (!s.passed && (s.v > 0 ? s.y > r.y + 32 : s.y < r.y - 32)) { s.passed = true; if (inGap || !r.safe) { r.strips++; score(r, 25); word('Slipped by! +25', r.x, r.y - 20, '#c9ff7a'); World.note(988, .18, 'triangle', .11, 300); } } if (s.y < HEAD - 80 || s.y > H + 60) r.strip = null; }
  if (r.boss) installer(r, dt);
  r.pops = r.pops.filter(o => !o.dead); r.bubs = r.bubs.filter(b => !b.dead && b.y > -40); r.loot = r.loot.filter(o => !o.dead && o.y < H + 30); goals.check(r);
}
/* The installer: hit its ✕, it hops to another corner. Let the bar fill and it installs more pop-ups. */
function installer(r, dt) {
  const b = r.boss; b.t += dt; b.mt -= dt; b.sore = Math.max(0, b.sore - dt); const ex = b.w / 2 + 18, ey = b.h / 2 + 18, seek = k => { b.x = ease(b.x, b.gx, k, dt); b.y = ease(b.y, b.gy, k, dt); };
  if (b.mode === 'dead') { if (Math.random() < .5) burst(b.x + (Math.random() - .5) * b.w, b.y + (Math.random() - .5) * b.h, 3, 'shard'); shake = Math.max(shake, .1); if (b.mt <= 0) { r.boss = null; up(r, b); } return; }
  if (b.mode === 'in') seek(3); else if (b.mode === 'drift') seek(1.1); else if (b.mode === 'dash') { b.x += b.vx * dt; b.y += b.vy * dt; } b.x = clamp(b.x, Math.min(ex, W / 2), Math.max(W - ex, W / 2)); if (b.mode !== 'in') b.y = clamp(b.y, HEAD + ey, H - ey);
  if (b.mode !== 'in' && (b.bar += dt / (8.5 - r.stage * .5)) >= 1) { b.bar = 0; for (let i = 0; i < 2; i++) if (r.pops.length < 4) popup(r, i && r.stage > 1 ? 'chase' : 'drift'); say('2 toolbars installed', 1200); World.chime([330, 262], .12, 'square', .05); }
  if (b.mt <= 0) {
    if (b.mode === 'drift' && r.stage > 0 && r.rand() < .55) { b.mode = 'aim'; b.mt = .55; World.note(240, .4, 'sawtooth', .06, 200); } else if (b.mode === 'aim') { const a = Math.atan2(r.y - b.y, r.x - b.x), v = 250 + r.stage * 22; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.mode = 'dash'; b.mt = .62; World.hit(500, .4, .2, 700); }
    else { b.mode = 'drift'; b.mt = 1.5; b.gx = ex + r.rand() * Math.max(1, W - ex * 2); b.gy = HEAD + ey + r.rand() * Math.max(1, H - HEAD - ey * 2); }
  }
  const [x, y] = cross(b); if (b.mode === 'in') return;
  if (!b.sore && hyp(x - r.x, y - r.y) < 36) {
    b.hp--; b.sore = .75; b.bar = Math.max(0, b.bar - .35); r.combo++; r.comboT = 5; const n = 50 + 10 * Math.min(r.combo, 9); score(r, n); word('+' + n, x, y - 12, '#ffe66b'); freeze = .11; shake = .34; flash('#fff', .4); rings.push({ x, y, l: 1, big: 1 }); burst(x, y, 18, 'shard', 300); World.note(SCALE[(r.combo - 1) % 9], .35, 'triangle', .15); World.hit(1500, .25, .3, -1200);
    const far = CORNER.map(([a, c], i) => [hyp(b.x + a * b.w / 2 - r.x, b.y + c * b.h / 2 - r.y), i]).filter(v => v[1] !== b.c && (r.stage > 0 || v[1] < 2)); b.c = far[Math.floor(r.rand() * far.length)][1]; r.safe = Math.max(r.safe, .75); if (b.mode === 'dash' || b.mode === 'aim') { b.mode = 'drift'; b.mt = .6; } if (b.hp < 1) { b.mode = 'dead'; b.mt = 1.1; r.pops.forEach(o => burst(o.x, o.y, 8, 'shard')); r.pops = []; r.safe = 9; World.music.level(1); } hud();
  } else if (!b.sore && close(b, r.x, r.y)) { if (r.frenzy > 0) { r.vx *= -1; } else hurt(r); }
}
function up(r, b) {
  burst(b.x, b.y, 44, 'shard', 420); burst(b.x, b.y, 24, 'bub', 320); rings.push({ x: b.x, y: b.y, l: 1, big: 1 }); flash('#fff', .8); shake = .4; World.hit(900, .8, .4, 2600); World.chime([523, 659, 784, 1047, 1319, 1568], .07, 'triangle', .13); score(r, 100 * (r.stage + 1)); r.safe = 2;
  if (r.stage === STAGES.length - 1) { r.won = true; goals.check(r); hud(); setTimeout(win, 1600); return; }
  r.stage++; r.count = 0; r.rise = 2.7; r.stripT = 6; say('Layer cleared! Rising', 1500); hud();
}

/* ---------- menus ---------- */
const show = s => { state = body.dataset.state = s; };
function menu() {
  const b = World.best('aqua2'), d = World.daily.get('aqua'); $('#best').textContent = [b ? 'Best ' + b.toLocaleString('en') : '', d.played ? 'Today ' + d.best.toLocaleString('en') : '', d.streak > 1 ? d.streak + ' days in a row' : ''].filter(Boolean).join('  ·  ');
  $('#goals').innerHTML = goals.next(state === 'title' ? 3 : 2).map(q => `<li>${q.text}</li>`).join('') || '<li>Every goal done. The sea is yours.</li>';
  const n = goals.count(), box = $('#skins'); skin = Math.min(World.load('aqua.fish', 0), SKINS.length - 1); if (n < SKINS[skin].need) skin = 0; box.innerHTML = '';
  SKINS.forEach((s, i) => { const e = document.createElement('button'), c = document.createElement('canvas'); e.type = 'button'; e.dataset.fish = i; e.className = n < s.need ? 'locked' : ''; e.setAttribute('aria-pressed', i === skin); e.setAttribute('aria-label', s.name + (n < s.need ? ', locked' : '')); c.width = 104; c.height = 72; c.getContext('2d').drawImage(Art.skin(i)[1], 0, 0, 104, 72); e.append(c); box.append(e); });
  const nx = SKINS.find(s => s.need > n); $('#skin').textContent = nx ? `${nx.need - n} more goal${nx.need - n > 1 ? 's' : ''} to unlock ${nx.name}` : 'Every fish unlocked';
}
const card = (cap, head, text, play) => { $('#cap').textContent = cap; $('#head').textContent = head; $('#text').textContent = text; $('#play').textContent = play; };
function begin(d) { isDaily = d === true; parts = []; rings = []; shake = freeze = 0; const s = isDaily ? World.daily.rng() : Math.random; run = fresh(s); held = null; show('play'); hud(); $('#points').textContent = '0'; say(World.load('aqua.seen', 0) ? STAGES[0].name : 'Swim into the red ✕', 2600); World.music.play('aqua', 1); World.note(523, .2, 'triangle', .12, 300); document.activeElement?.blur(); }
function end() {
  const r = run, rec = World.record('aqua2', r.points); if (isDaily) World.daily.done('aqua', r.points); World.save('aqua.seen', 1); show('over'); $('#toast').classList.remove('show');
  const left = STAGES[r.stage].need - r.count; card('dive_report.txt', rec ? 'New best dive!' : r.boss ? 'So close!' : 'Blub.', `${r.points.toLocaleString('en')} points, ${r.closed} pop-ups closed. ${r.boss ? 'The installer had ' + r.boss.hp + (r.boss.hp > 1 ? ' hits' : ' hit') + ' left.' : left < 5 ? `Just ${left} more to clear ${STAGES[r.stage].name.replace(/^T/, 't')}.` : `You reached ${STAGES[r.stage].name.replace(/^T/, 't')}.`}`, 'Dive again'); $('#daily').textContent = isDaily ? 'Retry today’s dive' : 'Today’s dive'; menu(); $('#play').focus({ preventScroll: true });
}
function win() { const r = run; if (state !== 'play') return; score(r, 500); World.record('aqua2', r.points); if (isDaily) World.daily.done('aqua', r.points); World.save('aqua.seen', 1); show('win'); card('sea.exe', 'All clear!', `${r.points.toLocaleString('en')} points. From the reef to the aurora, not a pop-up in sight. But the reef has been busy without you…`, 'Dive deeper'); $('#best').textContent = ''; World.chime([523, 659, 784, 1047, 784, 1047, 1319], .11, 'triangle', .13); }
function onward() { const r = run; Object.assign(r, { loop: r.loop + 1, stage: 0, count: 0, won: false, boss: null, pops: [], strip: null, rise: 2.4, safe: 3, lives: Math.min(3, r.lives + 1), comboT: 0, combo: 0 }); show('play'); hud(); World.music.play('aqua', 2); }
const pause = () => { if (state !== 'play' || run.over || run.won) return; show('pause'); card('paused.exe', 'Paused', 'The pop-ups are waiting politely, for once.', 'Keep swimming'); $('#best').textContent = ''; World.music.level(0); };
const go = () => { if (state === 'pause') { show('play'); World.music.level(run.boss ? 3 : 2); held = null; } else if (state === 'win') onward(); else begin(); };

/* ---------- drawing ---------- */
const stamp = (c, x, y, w, rot = 0, fx = 1, fy = 1) => { const h = w * c.height / c.width; g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(fx, fy); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); };
const amb = Array.from({ length: 16 }, () => ({ x: Math.random(), y: Math.random(), s: 6 + Math.random() ** 3 * 60, v: .02 + Math.random() * .05, p: Math.random() * 6 })), far = Array.from({ length: 9 }, (_, i) => ({ x: Math.random() * 1.4, a: .35 + i * .3, v: (i % 2 ? 1 : -1) * (.03 + Math.random() * .03), c: i % 4 }));
const at = alt => H * (1 - (alt - cam)); // altitude to screen
const KELP = ['#1f8f4a', '#39b35a', '#157a52', '#2fa35f'].map(c => Array.from({ length: 10 }, (_, f) => Art.make(80, 260, q => { const s = k => Math.sin(f / 10 * TAU + k * 2.4) * 15 * k + 40; q.strokeStyle = q.fillStyle = c; q.lineWidth = 9; q.lineCap = 'round'; q.beginPath(); q.moveTo(40, 262); q.bezierCurveTo(s(.4), 160, s(.7), 88, s(1.05), 16); q.stroke(); for (let k = .1; k < 1; k += .13) for (const d of [-1, 1]) { q.beginPath(); q.ellipse(s(k) + d * 11, 258 - 244 * k - (d > 0 ? 8 : 0), 14, 5, d * -.6, 0, TAU); q.fill(); } }, 1.5)));
const kelp = (x, h, c, i) => { const y = at(0) + 6; if (y - h < H + 20) stamp(KELP[c][Math.floor(clock * 2.2 + i * 1.7) % 10], x, y - h / 2, h * 80 / 260); };
const LILY = [0, 1].map(f => Art.make(60, 34, q => { q.translate(30, 24); q.fillStyle = '#2f9a2a'; q.beginPath(); q.ellipse(0, 1, 26, 6.5, 0, .25, TAU - .1); q.lineTo(0, 0); q.fill(); q.fillStyle = '#9be65a'; q.beginPath(); q.ellipse(0, -1.5, 24, 4.5, 0, .3, TAU - .15); q.lineTo(0, -1); q.fill(); if (f) for (let k = 0; k < 7; k++) { const a = Math.PI * (1.02 + k * .16); q.fillStyle = k % 2 ? '#ff9ecb' : '#ffd9ec'; q.beginPath(); q.ellipse(Math.cos(a) * 7, -6 + Math.sin(a) * 5, 8, 3.6, a, 0, TAU); q.fill(); } }));
function scenery() {
  const wide = Math.max(W, 300), sea = at(3.2), S = Math.min(1.35, .62 + W / 900);
  if (cam < 1.2) { const y = at(0); const f = g.createLinearGradient(0, y - 70, 0, y); f.addColorStop(0, '#ffe9b000'); f.addColorStop(.3, '#f3d9a0c0'); f.addColorStop(1, '#c79a5a'); g.fillStyle = f; g.beginPath(); g.moveTo(0, y + 4); g.lineTo(0, y - 34); g.bezierCurveTo(W * .3, y - 64, W * .55, y - 8, W, y - 44); g.lineTo(W, y + 4); g.fill();
    [0, 1, 2, 3].forEach((c, i) => { kelp(W * (.03 + i * .035), H * (.3 - i * .05), c, i); kelp(W * (.98 - i * .04), H * (.36 - i * .06), c, i + 5); }); const cw = 200 * S; stamp(Art.coral, cw * .42, y - cw * .24, cw); stamp(Art.coral, W - cw * .4, y - cw * .22, cw * .92, 0, -1); }
  [[.24, 1.38, .9], [.82, 1.56, .66], [.55, 1.84, .5], [.12, 1.92, .4]].forEach(([x, a, s], i) => { const y = at(a) + Math.sin(clock * .5 + i) * 5; if (y > -160 && y < H + 160 && a < 3) stamp(Art.dome, x * wide, y, 215 * s * S); });
  for (const f of far) { f.x += f.v * .016; if (f.x > 1.3) f.x = -.3; if (f.x < -.3) f.x = 1.3; const y = at(f.a) + Math.sin(clock + f.c * 2) * 8; if (f.a < 3 && y > -40 && y < H + 40) { g.globalAlpha = .55; for (let k = 0; k < 4; k++) stamp(Art.kin[f.c][Math.floor(clock * 9 + k * 3) % 8], f.x * W - Math.sign(f.v) * k * 23, y + (k % 2) * 15 - k * 3, 25, 0, Math.sign(f.v)); g.globalAlpha = 1; } }
  if (sea > -40 && sea < H + 60) for (let i = 0; i < 7; i++) { const x = ((i * .173 + .05 + clock * .004) % 1.1 - .05) * W, y = sea + Math.sin(x * .014 + clock * 1.1) * 6; stamp(LILY[i % 3 ? 0 : 1], x, y - 7, 60); }
  [[.76, 3.98, .8], [.2, 4.42, .62], [.86, 4.98, .5], [.26, 5.2, .72], [.62, 5.52, .38]].forEach(([x, a, s], i) => { const y = at(a) + Math.sin(clock * .45 + i * 2) * 7, w = 300 * s * S; if (y < -200 || y > H + 200) return; stamp(Art.island, x * wide, y, w); Art.mill(g, x * wide + w * .34, y + w * .12, w * .27, clock * 1.4 + i); });
}
const bubble = (x, y, s) => g.drawImage(Art.bubble, x - s, y - s, s * 2, s * 2);
function hero(x, y, vx, vy, face, frames, w, T) { const sp = Math.min(1, hyp(vx, vy) / 600), rot = clamp(Math.atan2(vy, Math.abs(vx) + 90), -1, 1) * face * Math.min(1, sp * 3); stamp(frames[Math.floor(T * (9 + sp * 22)) % 8], x, y, w, rot, face * (1 + sp * .16), 1 - sp * .1); }
function panel(o, r) {
  const x = o.x, y = o.y, [cx, cy] = cross(o), boss = o.k === 'boss', grow = o.wait > 0 ? 1 - o.wait / .8 : 1; let tx = 0; if (o.mode === 'aim' || o.sore > .4) tx = Math.sin(clock * 70) * 4;
  if (o.wait > 0) { g.globalAlpha = .35 + grow * .4; g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([7, 6]); g.strokeRect(x - o.w / 2, y - o.h / 2, o.w, o.h); g.setLineDash([]); g.globalAlpha = Math.max(0, grow * 1.4 - .4) * .8; stamp(o.art, x, y, o.w * (.8 + grow * .2)); g.globalAlpha = 1; }
  else { g.fillStyle = '#03223f45'; g.fillRect(x - o.w / 2 + 6 + tx, y - o.h / 2 + 9, o.w, o.h); const pop = o.t < 1 && !boss ? 1 + Math.sin(Math.min(1, (o.t - .8) * 5) * Math.PI) * .08 : 1; stamp(boss ? Art.boss : o.art, x + tx, y, o.w * pop);
    if (o.k === 'chase' || o.mode === 'aim') { g.strokeStyle = '#ff3b1f'; g.lineWidth = 3; g.globalAlpha = .5 + Math.sin(clock * 9) * .4; g.strokeRect(x - o.w / 2 - 2 + tx, y - o.h / 2 - 2, o.w + 4, o.h + 4); g.globalAlpha = 1; }
    if (boss) { const f = o.w / 232, n = Math.floor(o.bar * 15); g.fillStyle = o.bar > .75 ? '#e2401c' : '#2f9d17'; for (let i = 0; i < n; i++) g.fillRect(x + tx - o.w / 2 + (69 + i * 10) * f, y - o.h / 2 + 101 * f, 8 * f, 12 * f); } }
  if (o.mode === 'dead') return; const beat = 1 + Math.sin(clock * 7 + (o.p || 0) * 9) * .06, s = (boss ? 52 : 44) * beat * (o.wait > 0 ? grow : 1) * (o.sore ? .7 : 1);
  if (r.closed < 3 && !World.load('aqua.seen', 0)) { const q = clock * 1.2 % 1; g.strokeStyle = `rgba(255,255,255,${1 - q})`; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 24 + q * 30, 0, TAU); g.stroke(); }
  stamp(Art.ex, cx + tx, cy, s);
}
function strip(s) {
  const a = s.x - s.gap / 2, b = s.x + s.gap / 2, y = s.y - s.h / 2; g.save(); g.beginPath(); g.rect(-9, y, a + 9, s.h); g.rect(b, y, W - b + 9, s.h); g.fillStyle = '#ffe600'; g.fill(); g.clip(); g.fillStyle = Math.floor(clock * 4) % 2 ? '#d8261c' : '#1a2f8f'; g.font = 'bold 21px Tahoma,Verdana,sans-serif'; const t = '★ CLICK HERE ★ FREE RINGTONES ★ HOT DEAL '; const w = s.tw ||= g.measureText(t).width; for (let x = -(clock * 90 % w); x < W; x += w) g.fillText(t, x, s.y + 8); g.restore();
  g.strokeStyle = '#5c5952'; g.lineWidth = 3; g.strokeRect(-9, y, a + 9, s.h); g.strokeRect(b, y, W - b + 9, s.h); g.fillStyle = '#fff'; g.globalAlpha = .6 + Math.sin(clock * 8) * .3; for (const k of [-1, 1]) { const x = s.x + k * (s.gap / 2 - 14); g.beginPath(); g.moveTo(x, s.y - 10); g.lineTo(x - k * 12, s.y); g.lineTo(x, s.y + 10); g.fill(); } g.globalAlpha = 1;
}
function draw(dt) {
  const r = run; g.setTransform(DPR * K, 0, 0, DPR * K, 0, 0); g.clearRect(0, 0, W, H); if (shake > 0 && !still) g.translate((Math.random() - .5) * shake * 34, (Math.random() - .5) * shake * 34);
  scenery(); const up = (cam - amb.c || 0) * .7; amb.c = cam; for (const b of amb) { b.y -= b.v * dt - up; if (b.y < -.15) { b.y = 1.12; b.x = Math.random(); } if (b.y > 1.2) b.y = -.1; g.globalAlpha = .2 + 7 / (b.s + 10); bubble((b.x + Math.sin(clock * .6 + b.p) * .02) * W, b.y * H, b.s); } g.globalAlpha = 1;
  if (r.strip) strip(r.strip); for (const b of r.bubs) { bubble(b.x, b.y, b.s); if (b.kin >= 0) stamp(Art.kin[b.kin][Math.floor(clock * 9) % 8], b.x, b.y, 33, Math.sin(clock * 3 + b.p) * .25); }
  for (const o of r.pops) panel(o, r); if (r.boss) panel(r.boss, r);
  for (const o of r.loot) { const w = 50 + Math.sin(clock * 6) * 4; g.fillStyle = o.k === 'leaf' ? '#ffe66b55' : '#7dffe055'; g.beginPath(); g.arc(o.x, o.y, w * .68, 0, TAU); g.fill(); stamp(o.k === 'leaf' ? Art.sun : Art.drop, o.x, o.y, w, o.k === 'leaf' ? clock * 1.2 : 0); }
  for (const f of r.school) stamp(Art.kin[f.c][Math.floor(clock * 14 + f.x * .1) % 8], f.x, f.y + Math.sin(clock * 4 + f.x * .05) * 2, 32, 0, f.face || 1);
  if (r.frenzy > 0) for (let i = 3; i > 0; i--) { g.globalAlpha = .16 * Math.min(1, r.frenzy); g.fillStyle = ['#fff', '#ffe66b', '#ffb52e'][i - 1]; g.beginPath(); g.arc(r.x, r.y, 24 + i * 11 + Math.sin(clock * 12 + i) * 4, 0, TAU); g.fill(); } g.globalAlpha = 1;
  if (!(r.over && state !== 'title') && !(r.safe > .05 && !r.rise && !r.won && !r.boss?.sore && state === 'play' && r.T > 1.6 && Math.floor(clock * 14) % 2)) hero(r.x, r.y, r.vx, r.vy, r.face, Art.skin(skin), r.school.length >= 5 ? 72 : 68, clock); if (r.school.length >= 5) { g.globalAlpha = .55; bubble(r.x, r.y, 40); g.globalAlpha = 1; }
  if (Math.random() < dt * hyp(r.vx, r.vy) / 32 && parts.length < 200) parts.push({ k: r.frenzy ? 'gold' : 'bub', x: r.x - r.face * 24, y: r.y + (Math.random() - .5) * 14, vx: -r.vx * .1, vy: -20, l: 1, d: 1.4, s: 3 + Math.random() * 4, a: 0, w: 0 });
  parts = parts.filter(p => (p.l -= dt * p.d) > 0); for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2.4; p.vy = p.vy * (1 - dt * 2.4) + (p.k === 'shard' ? 190 : p.k === 'kin' ? 0 : -110) * dt; p.a += p.w * dt; g.globalAlpha = Math.min(1, p.l * 1.8); if (p.k === 'shard') { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.s > 11 ? '#e8e6df' : '#9fe2ff'; g.beginPath(); g.moveTo(-p.s * .6, -p.s * .4); g.lineTo(p.s * .6, -p.s * .1); g.lineTo(-p.s * .1, p.s * .6); g.fill(); g.restore(); } else if (p.k === 'kin') stamp(Art.kin[p.c][Math.floor(clock * 22) % 8], p.x, p.y, 32, 0, Math.sign(p.vx) || 1); else if (p.k === 'gold') { g.fillStyle = '#ffe66b'; g.beginPath(); g.arc(p.x, p.y, p.s, 0, TAU); g.fill(); } else bubble(p.x, p.y, p.s); } g.globalAlpha = 1;
  rings = rings.filter(o => (o.l -= dt * (o.big ? 1.500 : 2.400)) > 0); for (const o of rings) { const q = 1 - o.l; g.strokeStyle = `rgba(255,255,255,${o.l})`; g.lineWidth = 9 * o.l; g.beginPath(); g.arc(o.x, o.y, 14 + (1 - (1 - q) ** 3) * (o.big ? 240 : 100), 0, TAU); g.stroke(); }
}

/* ---------- controls: drag anywhere, the fish keeps its distance from your thumb ---------- */
let held = null; const keys = new Set();
cv.addEventListener('pointerdown', e => { if (state !== 'play') return; held = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch { /* fine without */ } run.tx = run.x; run.ty = run.y; });
addEventListener('pointermove', e => { if (state !== 'play') return; if (e.pointerType === 'mouse') { run.tx = e.clientX / K; run.ty = e.clientY / K; return; } if (!held || held.id !== e.pointerId) return; run.tx = clamp(run.tx + (e.clientX - held.x) / K * 1.35, 18, W - 18); run.ty = clamp(run.ty + (e.clientY - held.y) / K * 1.35, HEAD, H - 18); held.x = e.clientX; held.y = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (held?.id === e.pointerId) held = null; });
const DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
addEventListener('keydown', e => { if (DIR[e.code] && state === 'play') { keys.add(e.code); e.preventDefault(); } if (e.code === 'Escape' || e.code === 'KeyP') state === 'play' ? pause() : state === 'pause' && go(); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
$('#play').addEventListener('click', go); $('#daily').addEventListener('click', () => begin(true)); $('#pause').addEventListener('click', pause); document.addEventListener('visibilitychange', () => document.hidden && pause());
$('#skins').addEventListener('click', e => { const b = e.target.closest('[data-fish]'); if (!b) return; const i = +b.dataset.fish; if (goals.count() < SKINS[i].need) { $('#skin').textContent = `Finish ${SKINS[i].need} goals to unlock ${SKINS[i].name}`; return; } World.save('aqua.fish', i); World.note(880, .15, 'triangle', .1); menu(); $(`[data-fish="${i}"]`).focus(); });

/* ---------- the loop ---------- */
let last = 0; function frame(now) {
  requestAnimationFrame(frame); World.smooth.tick(now, size); const raw = Math.min(.1, (now - last) / 1000 || .016), dt = Math.min(.034, raw); last = now; clock += dt; const r = run; shake = Math.max(0, shake - dt);
  if (state === 'play') { if (keys.size) { let x = 0, y = 0; keys.forEach(k => { x += DIR[k][0]; y += DIR[k][1]; }); const q = hyp(x, y) || 1; r.tx = r.x + x / q * 62; r.ty = r.y + y / q * 62; } if (freeze > 0) freeze -= dt; else step(dt); }
  else if (state === 'title') { const a = clock * .5; const x = W / 2 + Math.sin(a) * W * .36, y = H * .155 + Math.sin(a * 2.3) * H * .035; r.vx = (x - r.x) / dt; r.vy = (y - r.y) / dt; r.x = x; r.y = y; r.face = Math.cos(a) > 0 ? 1 : -1; let px = x - r.face * 20, py = y; r.school.forEach((f, i) => { const q = hyp(f.x - px, f.y - py) || 1, gap = 24; const ox = f.x; if (q > gap) { f.x = px + (f.x - px) / q * gap; f.y = py + (f.y - py) / q * gap; } if (Math.abs(f.x - ox) > .1) f.face = Math.sign(f.x - ox); px = f.x; py = f.y; }); }
  const st = STAGES[r.stage]; const wantCam = state === 'title' ? 2.36 - Math.cos(clock * .09) * 2.36 : st.cam, wantMurk = state === 'title' || r.won || r.rise ? 0 : r.boss ? (r.boss.mode === 'dead' ? 0 : .45) : .78 * (1 - r.count / st.need);
  cam = state === 'title' ? wantCam : ease(cam, wantCam, 1.9, dt); murk = ease(murk, wantMurk, 2.2, dt); glow = ease(glow, r.frenzy > 0 ? 1 : 0, 5, dt); Sea.draw(clock, cam, murk, glow, raw); draw(dt);
}
addEventListener('resize', () => { const a = W, b = H; size(); if (run) { run.x *= W / a; run.y *= H / b; run.tx = run.x; run.ty = run.y; } });
size(); run = fresh(Math.random); run.school = [0, 1, 2, 3, 1, 0].map(c => ({ x: W / 2, y: H * .15, c, face: 1 })); $('#icon').src = Art.skin(0)[1].toDataURL(); menu(); requestAnimationFrame(frame);
window.__aqua = { get run() { return run; }, get state() { return state; }, step, begin, cross, get size() { return [W, H, K]; }, up, golden, set cam(v) { cam = v; }, STAGES };
}
