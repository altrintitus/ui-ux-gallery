/* Climb the Keep: the hero climbs by itself, a tap leaps to the other wall. */
{
const { R, hash, sprite, glow, bricks, torch, banner, HERO, HP, scenes, SKY, G } = Keep;
const $ = s => document.querySelector(s), body = document.body, cv = $('#view'), g = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PW = 130, WALL = 11, IN = 13; // tower width, wall thickness, hero width
let S = 3, W = 0, H = 0, X0 = 0, t = 0, title, sky, night;

/* ---------- the tower: rooms from the metro up, brick shaft in between, then open sky ---------- */
const ROOMS = [['metro', 'Old Town metro'], ['cup', 'The Crimson Cup'], ['counter', 'The keeper’s bar'], ['console', 'Console Hall'], ['sim', 'Sim Pit'], ['vr', 'VR Vault'], ['pc', 'PC Throne'], ['hall', 'The great hall']];
const GAP = 150, layout = []; let TOP = 0;
ROOMS.forEach(([id, name]) => { const h = scenes[id].h, bg = document.createElement('canvas'), out = document.createElement('canvas'); [bg, out].forEach(c => { c.width = PW; c.height = h; }); layout.push({ id, name, h, y: TOP, bg, out, at: -9 }); TOP += h + GAP; });
const makeRooms = () => layout.forEach(r => { scenes[r.id].build(r.bg.getContext('2d'), PW, r.h); r.at = -9; });
const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
const shaftTile = make(PW, 60, q => bricks(q, 0, 0, PW, 60, ['#10151f', '#171e2d', '#1a2233', '#212b3f'], 10, 5));
const wallTile = make(WALL, 48, q => { bricks(q, 0, 0, WALL, 48, ['#1a2234', '#35425c', '#3d4c69', '#53678a'], 11, 6); R(q, WALL - 1, 0, 1, 48, '#7288a6'); });

/* ---------- run state ---------- */
let state = 'title', run, parts = [], shake = 0, shownRoom = -1;
const LEAP = .3;
const fresh = () => ({ y: 26, side: 0, air: 0, from: 0, queue: false, speed: 58, things: [], next: 150, last: 0, embers: 0, got: 0, shield: false, safe: 0, over: 0, moon: false });
const hx = r => { const a = WALL, b = PW - WALL - IN; if (!r.air) return r.side ? b : a; const p = 1 - r.air / LEAP; return r.side ? a + (b - a) * p : b + (a - b) * p; };
const lift = r => r.air ? Math.sin((1 - r.air / LEAP) * Math.PI) * 7 : 0;

/* Every pattern leaves one wall clear, with room to leap at the current speed. */
function spawn(r) {
  while (r.next < r.y + H + 80) {
    const y = r.next, hard = Math.min(1, y / 2600), pick = Math.random(), room = r.speed * LEAP + 30;
    let side = Math.random() < .72 ? 1 - r.last : r.last, len = 12 + Math.floor(Math.random() * (10 + hard * 22));
    if (pick < .2 && y > 500) { // a bat patrols the gap
      r.things.push({ k: 'bat', y: y + 6, p: Math.random() * 6, v: 1.3 + hard }); r.next += room + 26 - hard * 14;
    } else {
      r.things.push({ k: 'spike', y, len, side }); r.last = side;
      const clear = 1 - side; for (let i = 0; i < 3; i++) r.things.push({ k: 'ember', y: y + i * 11 + 2, x: clear ? PW - WALL - 7 : WALL + 7 });
      r.next += len + room + 24 - hard * 20 + Math.random() * 16;
    }
    if (Math.random() < .3) for (let i = 0; i < 4; i++) r.things.push({ k: 'ember', y: r.next - 26 + Math.sin(i) * 3, x: 38 + i * 18 });
  }
  r.things = r.things.filter(o => o.y + (o.len || 0) > r.y - H * .45 && !o.gone);
}
const batX = o => PW / 2 + Math.sin(o.p) * (PW / 2 - WALL - 9);
const burst = (x, y, n, cols) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 15 + Math.random() * 60; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 20, life: .5 + Math.random() * .7, c: cols[i % cols.length] }); } };

function leap() { const r = run; if (state !== 'play') return; if (r.air) { if (r.air < .16) r.queue = true; return; } r.side = 1 - r.side; r.air = LEAP; World.note(260, .12, 'square', .035, 240); burst(hx(r) + 6, r.y + 4, 4, ['#8296b3', '#53678a']); }
function hurt(r) {
  if (r.safe > 0) return;
  if (r.shield) { r.shield = false; r.embers = 0; r.safe = 1.1; shake = .25; World.note(180, .25, 'sawtooth', .06, -100); burst(hx(r) + 6, r.y + 8, 22, ['#ffc766', '#ff6a66', '#fff']); hud(); return; }
  r.over = 1; shake = .4; World.note(220, .5, 'sawtooth', .07, -180); burst(hx(r) + 6, r.y + 8, 46, ['#f04a48', '#cf1f2a', '#7d101b', '#ff9a8c']); navigator.vibrate?.(60);
  setTimeout(end, 750);
}
function step(dt) {
  const r = run; if (r.over) return;
  r.speed = Math.min(122, 58 + r.y / 48); r.y += r.speed * dt; r.safe = Math.max(0, r.safe - dt);
  if (r.air) { r.air = Math.max(0, r.air - dt); if (!r.air && r.queue) { r.queue = false; leap(); } }
  spawn(r);
  const x = hx(r), y = r.y + lift(r);
  for (const o of r.things) {
    if (o.k === 'bat') { o.p += o.v * dt; if (Math.abs(batX(o) - x - 6) < 9 && Math.abs(o.y - y - 6) < 9) hurt(r); }
    else if (o.k === 'spike') { const hit = o.side ? x + IN - 3 > PW - WALL - 7 : x + 3 < WALL + 7; if (hit && y + 12 > o.y + 1 && y + 2 < o.y + o.len - 1) hurt(r); }
    else if (Math.abs(o.x - x - 6) < 11 && Math.abs(o.y - y - 6) < 11) { o.gone = true; r.got++; if (!r.shield) { r.embers++; if (r.embers >= 10) { r.shield = true; [523, 659, 784].forEach((f, i) => World.note(f, .16, 'square', .04, 0, i * .07)); } } World.note(620 + r.embers * 45, .07, 'square', .03); burst(o.x, o.y, 4, ['#ffc766', '#fff0bd']); hud(); }
    if (r.over) break;
  }
  const i = layout.findIndex(q => r.y > q.y - 20 && r.y < q.y + q.h);
  if (i > -1 && i !== shownRoom) { shownRoom = i; say(layout[i].name); }
  if (r.y > TOP && !r.moon) { r.moon = true; say('You made it out. Keep going!'); [392, 523, 659, 784, 1047].forEach((f, i) => World.note(f, .2, 'square', .045, 0, i * .1)); }
  $('#height').textContent = Math.floor(r.y / 10) + 'm';
}
let sayT; const say = s => { const e = $('#room'); e.textContent = s; e.classList.add('show'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('show'), 1700); };
const hud = () => { const e = $('#embers'); e.className = run.shield ? 'full' : ''; e.innerHTML = Array.from({ length: 10 }, (_, i) => `<i class="${i < run.embers ? 'on' : ''}"></i>`).join(''); };
const showBest = () => { const b = World.best('keep'); $('#best').textContent = b ? `Best climb: ${b}m` : ''; };
function begin() { run = fresh(); parts = []; shownRoom = -1; state = body.dataset.state = 'play'; hud(); World.note(330, .1); document.activeElement?.blur(); }
function end() {
  const m = Math.floor(run.y / 10), rec = World.record('keep', m), room = [...layout].reverse().find(q => run.y >= q.y);
  state = body.dataset.state = 'over'; $('#result').hidden = false; $('#fate').textContent = run.moon ? 'So close to the moon' : 'The Keep keeps you';
  $('#score').textContent = `${m}m up, ${run.got} embers${run.moon ? '' : `, lost ${run.y > room.y + room.h ? 'above' : 'in'} ${room.name.replace(/^The/, 'the')}`}`; $('#help').hidden = true; $('#play').textContent = 'Climb again'; showBest(); if (rec) $('#best').textContent = `New best climb: ${m}m`; $('#play').focus({ preventScroll: true });
}

/* ---------- drawing ---------- */
const EMBER = ['..a..', '.aba.', 'abcba', '.aba.', '..a..'], EP = { a: '#e8641f', b: '#ffc766', c: '#fff7da' };
const BAT = [['r.........r', 'rr..r.r..rr', 'rrrrRRRrrrr', '.rrReRerrr.', '...RRRRR...', '....R.R....'], ['....r.r....', '...RRRRR...', '.rrReRerrr.', 'rrrrRRRrrrr', 'rr..R.R..rr', 'r.........r']], BP = { r: '#a31621', R: '#e3323a', e: '#ffe2a0' };
function drawHero(x, y, r) {
  const f = Math.floor(r.y / 9) & 1;
  if (r.safe > 0 && (t >> 1) & 1) return;
  if (r.shield) { glow(g, x + 6, y + 7, 15, '255,120,90', .5); for (let i = 0; i < 6; i++) { const a = t * .12 + i * 1.047; R(g, x + 6 + Math.cos(a) * 12, y + 7 + Math.sin(a) * 12, 2, 2, '#ffc766'); } }
  if (r.air) { const l = !r.side; for (let i = 1; i < 5; i++) R(g, x + (l ? 9 + i * 3 : 2 - i * 3), y + 4 + i + (i & 1), 4, 5 - i, i > 2 ? '#7d101b' : '#cf1f2a'); sprite(g, x, y, HERO[0], { ...HP, s: 0 }, l); R(g, x + 3, y + 13, 3, 2, HP.b); R(g, x + 8, y + 12, 3, 2, HP.b); return; }
  sprite(g, x + (r.side ? 1 : -1), y, HERO[1], HP, r.side); const wx = r.side ? x + 11 : x; R(g, wx, y + (f ? 2 : 5), 2, 3, HP.R); R(g, wx, y + (f ? 11 : 8), 2, 2, HP.b);
}
function drawSpike(o, y) { const n = Math.floor(o.len / 6) || 1, h = o.len / n; for (let i = 0; i < n; i++) for (let k = 0; k < h; k++) { const w = Math.round(8 * (1 - Math.abs(k - h / 2) / (h / 2))) + 1, x = o.side ? PW - WALL - w : WALL; R(g, x, y + i * h + k, w, 1, k < h / 2 ? '#e9eee9' : '#9fb0bf'); R(g, o.side ? PW - WALL - 2 : WALL, y + i * h + k, 2, 1, '#a31621'); if (w > 7) R(g, o.side ? x : x + w - 1, y + i * h + k, 1, 1, '#ff6a66'); } }
function draw() {
  const r = run; g.setTransform(1, 0, 0, 1, 0, 0);
  if (state === 'title') { g.drawImage(title, 0, 0); scenes.outside.tick(g, W, H, t); sprite(g, Math.round(W * (W > 220 ? .74 : .5)), G.ground - 14 + ((t >> 4) & 1), HERO[0], HP); R(g, Math.round(W * (W > 220 ? .74 : .5)) + 3, G.ground - 1, 2, 2, HP.b); R(g, Math.round(W * (W > 220 ? .74 : .5)) + 7, G.ground - 1, 2, 2, HP.b); return; }
  const base = Math.round(H * .7), sy = y => Math.round(base - (y - r.y)); // tower height to screen row
  if (W > 220) { g.drawImage(night, 0, 0); g.drawImage(title, 0, Math.round(Math.min(H * .5, r.y * .06))); g.fillStyle = 'rgba(13,17,25,.28)'; g.fillRect(0, 0, W, H); } else g.drawImage(sky, 0, 0);
  if (shake > 0 && !still) g.translate(Math.round((Math.random() - .5) * 5), Math.round((Math.random() - .5) * 5));
  g.save(); g.translate(X0, 0);
  // inside of the tower, up to the roofline
  const roof = sy(TOP), yTop = Math.max(0, roof);
  if (roof < H) {
    for (let y = yTop - ((yTop - roof) % 60 + 60) % 60; y < H; y += 60) if (y + 60 > roof) g.drawImage(shaftTile, 0, y);
    layout.forEach((q, i) => {
      const y = sy(q.y + q.h); if (y > H || y + q.h < -GAP) return;
      if (t - q.at > 3) { q.at = t; const o = q.out.getContext('2d'); o.drawImage(q.bg, 0, 0); scenes[q.id].tick(o, PW, q.h, t); }
      g.drawImage(q.out, 0, y); R(g, 0, y - 4, PW, 4, '#0a0e15'); R(g, 0, y - 5, PW, 1, '#53678a'); R(g, 0, y + q.h, PW, 4, '#0a0e15');
      const m = y - GAP / 2; if (i % 2) { torch(g, 40, m, t); torch(g, 86, m, t + 5); banner(g, 59, m - 22, 32); } else { R(g, 53, m - 24, 24, 44, '#0a0e15'); R(g, 56, m - 20, 18, 37, '#365a7b'); R(g, 56, m - 6, 18, 23, '#4f7791'); R(g, 59, m - 23, 12, 3, '#365a7b'); R(g, 64, m - 14, 7, 7, '#efecdd'); R(g, 64, m - 23, 2, 40, '#0a0e15'); R(g, 56, m - 1, 18, 1, '#0a0e15'); }
    });
    g.fillStyle = 'rgba(11,15,24,.36)'; g.fillRect(0, yTop, PW, H - yTop);
  }
  // climbing walls
  const off = ((base + r.y) % 48 + 48) % 48;
  for (let y = off - 48; y < H; y += 48) { g.drawImage(wallTile, 0, Math.round(y)); g.save(); g.translate(PW, Math.round(y)); g.scale(-1, 1); g.drawImage(wallTile, 0, 0); g.restore(); }
  if (sy(0) < H) { R(g, 0, sy(0), PW, H, '#0a0e15'); R(g, 0, sy(0), PW, 2, '#e8b33c'); }
  for (const o of r.things) {
    if (o.gone) continue; const y = sy(o.y + (o.len || 0)); if (y > H + 10 || y < -40) continue;
    if (o.k === 'spike') drawSpike(o, y);
    else if (o.k === 'bat') { const x = Math.round(batX(o)); glow(g, x, y, 12, '230,50,60', .3); sprite(g, x - 5, y - 3, BAT[(t >> 2) & 1], BP); }
    else sprite(g, o.x - 2, y - 2 + ((t >> 3) + o.x & 1), EMBER, EP);
  }
  if (!r.over) drawHero(Math.round(hx(r)), sy(r.y + lift(r)) - 14, r);
  parts.forEach(p => R(g, p.x, sy(p.y), 2, 2, p.c));
  g.restore();
}

/* ---------- sizes and the loop ---------- */
function size() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  // the tower always fits; on phones it fills the width
  S = w / Math.max(1, w) && w < 600 ? w / PW : Math.max(2, Math.floor(Math.min(w / PW, h / 200)));
  if (w < 600 && h < 330) S = h / 150;
  W = Math.ceil(w / S); H = Math.ceil(h / S); X0 = Math.floor((W - PW) / 2);
  cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px'; document.documentElement.style.setProperty('--s', Math.max(2, Math.round(S)) + 'px');
  title = make(W, H, q => { const lip = W > 220 ? 0 : 50; R(q, 0, 0, W, H, '#0d1119'); scenes.outside.build(q, W, H - lip); if (lip) R(q, 0, H - lip, W, lip, '#0d1119'); });
  night = make(W, H, q => { R(q, 0, 0, W, H, SKY[0]); for (let i = 0; i < W / 2; i++) R(q, hash(i, 3) / 256 * W, hash(i, 9) / 256 * H, 1, 1, '#c9d8e2'); });
  sky = make(W, H, q => { for (let i = 0; i < 6; i++) { const y = Math.round(H * i / 6); R(q, 0, y, W, H / 6 + 2, SKY[i]); if (i) for (let k = 0; k < 4; k++) for (let x = k % 2; x < W; x += 2) R(q, x, y - 4 + k, 1, 1, SKY[i]); } for (let i = 0; i < W / 2; i++) R(q, hash(i, 3) / 256 * W, hash(i, 9) / 256 * H * .7, 1, 1, '#c9d8e2'); const mx = W > 200 ? Math.round(W * .8) : 65; glow(q, mx, H * .3, 42, '214,226,214', .25); Keep.disc(q, mx, Math.round(H * .3), 24, '#e9ead6'); Keep.disc(q, mx - 8, Math.round(H * .3) - 6, 5, '#cfd6c6'); Keep.disc(q, mx + 7, Math.round(H * .3) + 7, 7, '#cfd6c6'); });
  draw();
}
let last = 0, acc = 0;
function loop(n) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (n - last) / 1000 || 0); last = n; acc += dt;
  if (state === 'play') { let d = dt; while (d > 0) { step(Math.min(d, .012)); d -= .012; } }
  shake = Math.max(0, shake - dt); parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 160 * dt; p.life -= dt; }); parts = parts.filter(p => p.life > 0);
  if (acc > .066) { acc %= .066; t++; if (state !== 'play') draw(); } if (state === 'play' || parts.length) draw();
}
run = fresh(); makeRooms(); size(); showBest();
document.fonts?.load('16px "Pixelify Sans"').then(makeRooms).catch(() => {});
addEventListener('resize', size);
addEventListener('pointerdown', e => { if (state === 'play' && !e.target.closest('button')) { e.preventDefault(); leap(); } });
addEventListener('keydown', e => { if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'Enter'].includes(e.code) && state === 'play') { e.preventDefault(); if (!e.repeat) leap(); } });
addEventListener('touchmove', e => e.preventDefault(), { passive: false });
$('#play').addEventListener('click', begin);
Object.assign(window, { __keep: { get run() { return run; }, get state() { return state; }, leap, step, begin } }); // for testing
requestAnimationFrame(loop);
}
