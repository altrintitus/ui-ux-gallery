/* AquaOS 7: steer the goldfish, pop bubbles, clear the water, dodge the pop-ups. */
{
const $ = s => document.querySelector(s), body = document.body, cv = $('#view'), g = cv.getContext('2d');
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const q = c.getContext('2d'); q.scale(2, 2); f(q); c.w = w; c.h = h; return c; };
let W = 0, H = 0, D = 1, t = 0;

/* ---------- painted once, then stamped ---------- */
const FISH = { gold: ['#ffe27a', '#ff8a1e', '#d9430a'], blue: ['#b8f3ff', '#27a6ee', '#0a4fae'], lime: ['#ecff9c', '#7ed321', '#2f8f13'], pink: ['#ffd9ec', '#ff6fae', '#c22a78'], teal: ['#c9fff2', '#1fd1b8', '#0a7f86'] };
const fishArt = ([hi, m, lo], f) => make(84, 60, q => {
  const w = Math.sin(f / 8 * TAU); q.translate(44, 30); q.lineJoin = 'round';
  const fin = q.createLinearGradient(-40, 0, 0, 0); fin.addColorStop(0, hi); fin.addColorStop(1, m);
  q.fillStyle = fin; q.strokeStyle = lo; q.lineWidth = 1;
  q.beginPath(); q.moveTo(-18, 0); q.bezierCurveTo(-26, -5, -31, -19 + w * 5, -40, -19 + w * 7); q.bezierCurveTo(-35, -7, -34, -3 + w * 3, -33, w * 4); q.bezierCurveTo(-34, 5 + w * 3, -35, 9, -40, 19 + w * 7); q.bezierCurveTo(-30, 18 + w * 4, -26, 6, -18, 0); q.fill(); q.stroke();
  q.beginPath(); q.moveTo(-12, -13); q.bezierCurveTo(-8, -27, 8, -28 + w, 14, -13); q.fill(); q.stroke();
  const b = q.createRadialGradient(6, -9, 2, 0, 0, 34); b.addColorStop(0, hi); b.addColorStop(.45, m); b.addColorStop(1, lo);
  q.fillStyle = b; q.beginPath(); q.moveTo(30, 1); q.bezierCurveTo(24, -19, -8, -23, -22, 0); q.bezierCurveTo(-8, 22, 24, 20, 30, 1); q.fill();
  q.fillStyle = fin; q.beginPath(); q.moveTo(4, 5); q.bezierCurveTo(-4, 6, -12, 13 + w * 4, -9, 17 + w * 4); q.bezierCurveTo(0, 17, 6, 12, 4, 5); q.fill(); q.stroke();
  const s = q.createLinearGradient(0, -17, 0, 0); s.addColorStop(0, '#ffffffee'); s.addColorStop(1, '#ffffff10'); q.fillStyle = s; q.beginPath(); q.ellipse(3, -8, 18, 6.5, -.05, 0, TAU); q.fill();
  q.fillStyle = '#fff'; q.beginPath(); q.arc(19, -3, 5.4, 0, TAU); q.fill(); q.fillStyle = '#0b2237'; q.beginPath(); q.arc(20.4, -2.6, 3.3, 0, TAU); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.arc(21.4, -4, 1.2, 0, TAU); q.fill();
  q.strokeStyle = lo; q.lineWidth = 1.4; q.beginPath(); q.arc(25, 4, 3.5, 1.2, 2.7); q.stroke();
});
const art = {}; for (const k in FISH) art[k] = Array.from({ length: 8 }, (_, f) => fishArt(FISH[k], f));
const fish = (k, x, y, a, s, f, left) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(left ? -s : s, s); g.drawImage(art[k][Math.floor(f) % 8], -44, -30, 84, 60); g.restore(); };
const bubble = make(100, 100, q => {
  q.translate(50, 50); const b = q.createRadialGradient(-6, -10, 8, 0, 0, 47); b.addColorStop(0, '#ffffff08'); b.addColorStop(.7, '#d9f7ff26'); b.addColorStop(.9, '#e4fbff80'); b.addColorStop(1, '#ffffffe0'); q.fillStyle = b; q.beginPath(); q.arc(0, 0, 47, 0, TAU); q.fill();
  [['#ff7ad055', .3, 1.7], ['#fff27a70', 1.5, 2.7], ['#6dffcf60', 2.5, 3.8], ['#8a9cff66', 4.9, 6.4]].forEach(([c, a, z]) => { q.strokeStyle = c; q.lineWidth = 7; q.beginPath(); q.arc(0, 0, 41, a, z); q.stroke(); });
  q.save(); q.rotate(-.65); q.fillStyle = '#ffffffd9'; q.beginPath(); q.ellipse(0, -33, 17, 7, 0, 0, TAU); q.fill(); q.restore(); q.fillStyle = '#ffffffa0'; q.beginPath(); q.ellipse(24, 28, 7, 4, -.8, 0, TAU); q.fill();
});
const leafArt = make(60, 60, q => { q.translate(30, 32); q.rotate(.6); const c = q.createLinearGradient(-14, -20, 14, 16); c.addColorStop(0, '#e4ff8f'); c.addColorStop(.5, '#6ccf24'); c.addColorStop(1, '#1f7a12'); q.fillStyle = c; q.beginPath(); q.moveTo(0, -25); q.bezierCurveTo(22, -12, 19, 14, 0, 21); q.bezierCurveTo(-19, 14, -22, -12, 0, -25); q.fill(); q.strokeStyle = '#f3ffc9'; q.lineWidth = 1.6; q.beginPath(); q.moveTo(0, -20); q.lineTo(0, 27); for (const y of [-8, 1, 10]) { q.moveTo(0, y); q.lineTo(9, y - 8); q.moveTo(0, y); q.lineTo(-9, y - 8); } q.stroke(); q.fillStyle = '#ffffff60'; q.beginPath(); q.ellipse(-6, -8, 5, 12, .25, 0, TAU); q.fill(); });
const dropSVG = on => `<svg viewBox="0 0 17 22"><path d="M8.5 1C11 7 16 10 16 14.5a7.5 7 0 0 1-15 0C1 10 6 7 8.5 1Z" fill="${on ? '#35c4ff' : '#ffffff30'}" stroke="#fff" stroke-width="1.2"/>${on ? '<ellipse cx="6" cy="12" rx="2" ry="3.6" fill="#fffc"/>' : ''}</svg>`;
/* the enemy is everything Aero replaced: flat, grey, and in the way */
const POPS = [['Error', ['Sea not found.', 'Abort, retry, fail?']], ['Warning', ['Your fish is', 'out of date.']], ['Congratulations', ['You are visitor', 'number 1,000,000!']], ['Toolbar', ['Install 9 more', 'toolbars?']], ['Low disk', ['Drive C: is full', 'of water.']]];
const popArt = POPS.map(([h, l]) => make(150, 92, q => {
  q.fillStyle = '#c3c0b8'; q.fillRect(0, 0, 150, 92); q.fillStyle = '#fff'; q.fillRect(0, 0, 150, 2); q.fillRect(0, 0, 2, 92); q.fillStyle = '#5c5952'; q.fillRect(0, 90, 150, 2); q.fillRect(148, 0, 2, 92);
  q.fillStyle = '#43474f'; q.fillRect(4, 4, 142, 18); q.fillStyle = '#fff'; q.font = 'bold 12px Tahoma,Verdana,sans-serif'; q.fillText(h, 9, 17); q.fillStyle = '#c3c0b8'; q.fillRect(130, 6, 14, 13); q.strokeStyle = '#111'; q.lineWidth = 1.6; q.beginPath(); q.moveTo(134, 9); q.lineTo(140, 16); q.moveTo(140, 9); q.lineTo(134, 16); q.stroke();
  q.fillStyle = '#d8261c'; q.beginPath(); q.arc(22, 43, 11, 0, TAU); q.fill(); q.strokeStyle = '#fff'; q.lineWidth = 3; q.beginPath(); q.moveTo(18, 39); q.lineTo(26, 47); q.moveTo(26, 39); q.lineTo(18, 47); q.stroke();
  q.fillStyle = '#111'; q.font = '12px Tahoma,Verdana,sans-serif'; l.forEach((s, i) => q.fillText(s, 41, 40 + i * 15)); q.fillStyle = '#aaa69c'; q.fillRect(50, 66, 50, 18); q.strokeStyle = '#4c4a44'; q.lineWidth = 1; q.strokeRect(50.5, 66.5, 49, 17); q.fillStyle = '#111'; q.fillText('OK', 67, 79);
}));
$('#icon').src = art.gold[0].toDataURL();

/* ---------- a run ---------- */
const STAGE = [0, 25, 65, 120], NAMES = ['', 'The water is clear. Up to the sky!', 'Fresh air. On to the city!', 'A better tomorrow. Keep swimming!'], KIN = ['blue', 'lime', 'pink', 'teal'];
let state = 'title', run, fx = [], rings = [];
const fresh = () => ({ x: W / 2, y: H * .55, a: 0, left: false, tx: W / 2, ty: H * .55, trail: [], kin: 0, score: 0, lives: 3, safe: 0, bubs: [], pops: [], nb: 0, np: 3.5, stage: 0, time: 0, leaf: 11, streak: 0, over: false });
const keys = {};
function sea(r) { document.querySelectorAll('#sea img').forEach((e, i) => e.classList.toggle('on', i === Math.min(2, r.stage))); const a = STAGE[r.stage], b = STAGE[r.stage + 1]; $('#murk').style.opacity = r.stage > 2 ? 0 : (.58 - r.stage * .16) * (1 - (r.score - a) / (b - a)); }
const hud = r => { $('#points').textContent = r.score; $('#lives').innerHTML = [0, 1, 2].map(i => dropSVG(i < r.lives)).join(''); };
let tt; const toast = s => { const e = $('#toast'); e.textContent = s; e.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('show'), 1900); };
const splash = (x, y, n, c) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(30, 170); fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(2, 6), l: rnd(.3, .8), c }); } };
const TUNE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

function pop(r, b) {
  b.gone = true; r.streak++; World.note(TUNE[r.streak % 8], .22, 'sine', .09, 120); splash(b.x, b.y, 7, '#eafdff');
  if (b.leaf) { rings.push({ x: b.x, y: b.y, r: 10 }); World.note(392, .7, 'triangle', .1, 500); toast('Fresh leaf!'); r.score += 3; } else r.score++;
  r.kin = Math.min(12, Math.floor(r.score / 7));
  if (r.stage < 3 && r.score >= STAGE[r.stage + 1]) { r.stage++; toast(NAMES[r.stage]);[523, 659, 784, 1047].forEach((f, i) => World.note(f, .4, 'sine', .07, 0, i * .1)); if (r.lives < 3) r.lives++; }
  hud(r); sea(r);
}
function hurt(r, p) {
  p.gone = true; r.lives--; r.safe = 1.6; r.streak = 0; hud(r); splash(r.x, r.y, 22, '#ffd9a8'); splash(p.x, p.y, 14, '#c3c0b8'); World.note(170, .3, 'square', .05, -60); navigator.vibrate?.(50);
  if (r.lives < 1) { r.over = true; setTimeout(end, 900); }
}
function step(dt) {
  const r = run; r.time += dt; r.safe = Math.max(0, r.safe - dt);
  const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), ky = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  if (kx || ky) { r.tx = r.x + kx * 90; r.ty = r.y + ky * 90; }
  r.tx = clamp(r.tx, 26, W - 26); r.ty = clamp(r.ty, 80, H - 26);
  if (!r.over) {
    const k = 1 - Math.exp(-dt * 8), dx = (r.tx - r.x) * k, dy = (r.ty - r.y) * k; r.x += dx; r.y += dy; if (Math.abs(dx) > .35) r.left = dx < 0;
    r.a += (clamp(dy / dt / 420, -.7, .7) * (r.left ? -1 : 1) - r.a) * Math.min(1, dt * 10);
    r.trail.unshift([r.x, r.y, r.left]); r.trail.length = Math.min(r.trail.length, 240);
  } else { r.y -= 40 * dt; r.a += dt * 2; }
  const area = Math.sqrt(W * H / 330000), hard = Math.min(1, r.time / 95);
  if ((r.nb -= dt) < 0) { r.nb = rnd(.45, .85) / area; r.leaf -= 1; const leaf = r.leaf < 0; if (leaf) r.leaf = rnd(15, 24); const s = leaf ? 31 : rnd(17, 29); r.bubs.push({ x: rnd(s + 6, W - s - 6), y: H + 40, s, v: rnd(62, 110) + hard * 35, p: rnd(0, 6), leaf }); }
  if ((r.np -= dt) < 0) { r.np = (2.5 - hard * 1.5) / area; const side = Math.random() < .5 ? -1 : 1, top = Math.random() < .4, v = rnd(48, 70) + hard * 60, k = W < 600 ? .74 : 1; r.pops.push({ x: top ? rnd(60, W - 60) : side < 0 ? -80 : W + 80, y: top ? -50 : rnd(110, H - 60), vx: top ? rnd(-16, 16) : -side * v, vy: top ? v : rnd(-14, 14), i: Math.floor(rnd(0, POPS.length)), k, p: rnd(0, 6) }); }
  for (const b of r.bubs) { b.y -= b.v * dt; b.p += dt * 2; b.x += Math.sin(b.p) * 16 * dt; if (b.y < -40) b.gone = true; else if (!r.over && Math.hypot(b.x - r.x, b.y - r.y) < b.s + 20) pop(r, b); }
  for (const p of r.pops) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < -120 || p.x > W + 120 || p.y > H + 80) p.gone = true; else if (!r.over && !r.safe && Math.abs(p.x - r.x) < 75 * p.k + 13 && Math.abs(p.y - r.y) < 46 * p.k + 9) hurt(r, p); }
  for (const o of rings) { o.r += dt * 620; for (const p of r.pops) if (!p.gone && Math.hypot(p.x - o.x, p.y - o.y) < o.r) { p.gone = true; splash(p.x, p.y, 14, '#c9ff9a'); World.note(700, .08, 'sine', .04); } }
  r.bubs = r.bubs.filter(b => !b.gone); r.pops = r.pops.filter(p => !p.gone);
}
function begin() { run = fresh(); fx = []; rings = []; state = body.dataset.state = 'play'; hud(run); sea(run); World.note(523, .25, 'sine', .08, 260); document.activeElement?.blur(); }
const showBest = s => { const b = World.best('aqua'); $('#best').textContent = s || (b ? `Best swim: ${b} points` : ''); };
function end() {
  const rec = World.record('aqua', run.score); state = body.dataset.state = 'over'; $('#cap').textContent = 'aquarium.exe stopped';
  $('#head').textContent = run.score + (run.score === 1 ? ' point' : ' points'); $('#text').textContent = ['Too many pop-ups. The water is still murky.', 'You reached the sky, then the pop-ups came.', 'You could see the city from there.', 'You made a better tomorrow, and then some.'][run.stage]; $('#play').textContent = 'Swim again'; showBest(rec ? 'New best swim!' : ''); $('#play').focus({ preventScroll: true });
}

/* ---------- drawing ---------- */
function draw() {
  const r = run; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
  if (state === 'title') { // the aquarium idles behind the window
    for (let i = 0; i < 9; i++) { const s = 16 + (i * 37 % 30), y = H + 60 - ((t * (26 + i * 5) + i * 131) % (H + 140)); g.drawImage(bubble, (i * 0.137 * W + 30) % W - s + Math.sin(t + i) * 9, y - s, s * 2, s * 2); }
    [['gold', .82, 60, 1], ['blue', .89, 44, .62], ['lime', .2, 38, .7], ['pink', .93, 74, .5]].forEach(([k, y, v, s], i) => { const x = (t * v + i * 170) % (W + 160) - 80; fish(k, i % 2 ? W - x : x, H * y + Math.sin(t * 1.4 + i) * 12, 0, s, t * 12 + i, i % 2); }); return;
  }
  for (const o of rings) { const a = Math.max(0, 1 - o.r / 1000); g.lineWidth = 16; g.strokeStyle = `rgba(214,255,150,${a * .7})`; g.beginPath(); g.arc(o.x, o.y, o.r, 0, TAU); g.stroke(); g.lineWidth = 3; g.strokeStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(o.x, o.y, o.r + 8, 0, TAU); g.stroke(); }
  for (const b of r.bubs) { const w = 1 + Math.sin(b.p * 2) * .04; if (b.leaf) g.drawImage(leafArt, b.x - 22, b.y - 22, 44, 44); g.drawImage(bubble, b.x - b.s * w, b.y - b.s / w, b.s * 2 * w, b.s * 2 / w); }
  for (let i = r.kin; i > 0; i--) { const q = r.trail[Math.min(r.trail.length - 1, i * 7 + 5)]; if (q) fish(KIN[i % 4], q[0] + Math.sin(t * 2 + i * 2) * 13 + (q[2] ? 1 : -1) * i * 5, q[1] + Math.cos(t * 1.7 + i * 1.6) * 17, 0, .42, t * 14 + i * 3, q[2]); }
  if (!r.safe || Math.floor(t * 12) % 2 || r.over) fish('gold', r.x, r.y, r.over ? Math.PI * Math.min(1, r.a) : r.a, .86, t * 15, r.left);
  for (const p of r.pops) { g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(t * 1.5 + p.p) * .05); const w = 150 * p.k, h = 92 * p.k; g.fillStyle = '#00223f55'; g.fillRect(-w / 2 + 6, -h / 2 + 8, w, h); g.drawImage(popArt[p.i], -w / 2, -h / 2, w, h); g.restore(); }
  for (const p of fx) { g.globalAlpha = Math.min(1, p.l * 2.4); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); } g.globalAlpha = 1;
}
function size() { const w = innerWidth, h = innerHeight; if (!w || !h) return; W = w; H = h; D = Math.min(2, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D; draw(); }
let last = 0;
function loop(n) {
  requestAnimationFrame(loop); const dt = Math.min(.04, (n - last) / 1000 || 0); last = n; if (!dt) return; t += dt;
  if (state === 'play') step(dt); fx.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy *= .97; p.l -= dt; }); fx = fx.filter(p => p.l > 0); rings = rings.filter(o => o.r < 1000); draw();
}
/* on touch the fish rides just above the finger, so the thumb never hides it */
const aim = e => { if (state !== 'play') return; run.tx = e.clientX; run.ty = e.clientY - (e.pointerType === 'touch' ? 62 : 0); };
addEventListener('pointerdown', e => { if (!e.target.closest('button')) aim(e); }); addEventListener('pointermove', aim);
addEventListener('touchmove', e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => { keys[e.code] = true; if (state === 'play' && /Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('resize', size); $('#play').addEventListener('click', begin);
run = { score: 0, stage: 0 }; size(); showBest(); requestAnimationFrame(loop);
window.__aqua = { get run() { return run; }, get state() { return state; } }; // for testing
}
