/* Climb the Keep: the hero runs up the wall by himself. A tap leaps to the other wall, slicing whatever is in the way. */
{
const { R, hash, glow, scenes, disc, SKY, G, sprite } = Keep, { ZONES, TOP, PW, WALL, make } = Tower;
const $ = s => document.querySelector(s), body = document.body, cv = $('#view'), g = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mod = (a, n) => ((a % n) + n) % n;
const IN = 12, LEAP = .27, FULL = 12;
let S = 3, W = 0, H = 0, X0 = 0, t = 0, title, sky, night;

/* ---------- capes, unlocked by goals ---------- */
const CAPES = [{ name: 'Crimson', need: 0, r: '#ff5a50', R: '#d3202b', D: '#7d101b' }, { name: 'Moonlit', need: 2, r: '#ffffff', R: '#cfd8e6', D: '#7f8ea8' }, { name: 'Ember', need: 4, r: '#fff0a8', R: '#f5a53a', D: '#a8501a' }, { name: 'Frost', need: 6, r: '#c8fbff', R: '#39b8e0', D: '#1a5c8a' }, { name: 'Wyrm', need: 8, r: '#ff9ae0', R: '#a02bd0', D: '#4a0f70' }];
const RUN = [['....rrr.....', '...rRRRr....', '...RRfffR...', '...RRfefe...', '...DRRff....', '..RRRRRR....', '..RRRRRRg...', '..DRRRRR....', '...DDRD.....', '...bbbb.....', '..bb..bb....', '.bb....b....'], ['....rrr.....', '...rRRRr....', '...RRfffR...', '...RRfefe...', '...DRRff....', '..RRRRRRg...', '..RRRRRR....', '..DRRRRR....', '...DDRD.....', '....bb......', '...bbb......', '....bb......'], ['....rrr.....', '...rRRRr....', '...RRfffR...', '...RRfefe...', '...DRRff....', '..RRRRRR....', '.gRRRRRR....', '..DRRRRR....', '...DDRD.....', '...bbb......', '..b..bb.....', '.b....bb....']];
const FLY = ['............', '....rrr.....', '...rRRRr....', '...RRfffR...', '...RRfefe...', '..DRRRff.gww', '.DRRRRRRggww', 'bbRRRRRRR...', '.bbDRRRD....', '..bbDDD.....', '............', '............'];
let look = {};
function dress(i) { // wall poses are the running pose turned on its side
  const c = CAPES[i], p = { ...c, f: '#1a1018', e: '#ffe2a0', b: '#2a2130', g: '#d9a27e', w: '#ffffff' }, put = (rows, f) => make(12, 12, q => rows.forEach((s, y) => [...s].forEach((k, x) => { if (p[k]) { const [a, b] = f(x, y); R(q, a, b, 1, 1, p[k]); } })));
  look = { c, right: RUN.map(r => put(r, (x, y) => [y, 11 - x])), left: RUN.map(r => put(r, (x, y) => [11 - y, 11 - x])), flyR: put(FLY, (x, y) => [x, y]), flyL: put(FLY, (x, y) => [11 - x, y]) };
}

/* ---------- goals ---------- */
const goals = World.goals('keep', [
  { id: 'bar', text: 'Climb to the keeper’s bar', test: r => r.night > 1 || r.y > 810 }, { id: 'bats', text: 'Slice 4 bats in one climb', test: r => r.bats >= 4 }, { id: 'rush', text: 'Fill the ember bar to rush', test: r => r.rushes >= 1 },
  { id: 'close', text: 'Make 3 close calls in one climb', test: r => r.close >= 3 }, { id: 'hall', text: 'Climb to the great hall', test: r => r.night > 1 || r.y > 2810 }, { id: 'thou', text: 'Score 1,000', test: r => r.points >= 1000 },
  { id: 'rush3', text: 'Rush 3 times in one climb', test: r => r.rushes >= 3 }, { id: 'wyrm', text: 'Beat the dragon', test: r => r.night > 1 || r.won }, { id: 'n2', text: 'Climb to the bar on the second night', test: r => r.night > 2 || (r.night > 1 && r.y > 810) }
], g => { say('#toast', 'Goal done: ' + g.text, 2600); World.chime([659, 784, 988, 1319], .08); });

/* ---------- a climb ---------- */
let state = 'title', run, parts = [], slices = [], shake = 0, freeze = 0, slow = 0, scarf = [], isDaily = false;
const fresh = rand => ({ y: 20, side: 0, air: 0, queue: false, speed: 60, T: 0, things: [], next: 150, last: 1, embers: 0, bonus: 0, points: 0, rush: 0, spare: false, safe: 0, over: false, won: false, night: 1, base: 0, bats: 0, close: 0, combo: 0, comboT: 0, rushes: 0, boss: null, zone: -1, tapped: false, rand });
const hx = r => { const a = WALL, b = PW - WALL - IN; if (!r.air) return r.side ? b : a; const p = 1 - r.air / LEAP; return r.side ? a + (b - a) * p : b + (a - b) * p; };
const lift = r => r.air ? Math.sin((1 - r.air / LEAP) * Math.PI) * 6 : 0;
const batX = (o, T) => PW / 2 + Math.sin(T * o.v + o.p) * (PW / 2 - WALL - 8), sawY = (o, T) => o.y + Math.sin(T * 2.6 + o.p) * o.amp, tyreY = (o, T) => o.t0 == null ? 1e9 : o.y + H * .72 - 88 * (T - o.t0 - .6), sparkOn = (o, T) => mod(T + o.p, 1.8) < 1, sparkWarn = (o, T) => mod(T + o.p, 1.8) > 1.45;

/* Each zone brings a danger of its own. Every pattern leaves one wall safe for long enough to leap. */
const DANGER = { metro: ['spike'], cup: ['saw', 'spike'], counter: ['bat', 'bat', 'spike'], console: ['spark', 'spike', 'spark'], sim: ['tyre', 'spike', 'tyre', 'bat'], vr: ['spark', 'saw', 'bat'], pc: ['spark', 'tyre', 'spike', 'bat'], hall: ['saw', 'bat', 'spike', 'spark', 'tyre'] };
function spawn(r) {
  const q = r.rand, add = o => r.things.push(o), trail = (y, side, n) => { for (let i = 0; i < n; i++) add({ k: 'ember', y: y + i * 11, x: side ? PW - WALL - 8 : WALL + 8 }); }, arc = y => { for (let i = 0; i < 4; i++) add({ k: 'ember', y: y + Math.sin((i + .5) / 4 * 3.14) * 7, x: 35 + i * 20 }); };
  while (r.next < r.y + H + 90) {
    const y = r.next; if (y > TOP - 40) { if (!r.boss && y < TOP + 200) { trail(y, 0, 4); arc(y + 60); trail(y + 80, 1, 4); r.next += 160; continue; } r.next += 60; if (!r.boss || r.boss.mode === 'aim') continue; break; }
    const z = Tower.zoneAt(y), deep = (y % Tower.ZONE) / Tower.ZONE, room = r.speed * LEAP + 27 - (r.night - 1) * 2, pool = DANGER[z.id], kind = pool[Math.floor(q() * pool.length)], side = q() < .78 ? 1 - r.last : r.last, clear = 1 - side;
    if (kind === 'spike') {
      if (q() < .3 && y > 420) { let s = side; for (let i = 0; i < 4; i++) { add({ k: 'spike', y: r.next, len: 12, side: s }); r.last = s; s = 1 - s; r.next += 12 + room; } arc(r.next - room / 2); }
      else { const len = 12 + Math.floor(q() * 3) * 6 + (deep > .5 ? 6 : 0); add({ k: 'spike', y, len, side }); trail(y + 2, clear, 3); r.next += len + room + 6 + q() * 14; r.last = side; }
    } else if (kind === 'saw') { const amp = 12 + q() * 12; add({ k: 'saw', y: y + amp + 6, amp, side, p: q() * 6 }); trail(y + 4, clear, 3); r.next += amp * 2 + 12 + room + 4; r.last = side; }
    else if (kind === 'bat') { const n = q() < .35 ? 2 : 1; for (let i = 0; i < n; i++) add({ k: 'bat', y: y + 6 + i * 20, p: q() * 6, v: 1.8 + q() * .5 }); r.next += 34 + n * 20 + room * .5; }
    else if (kind === 'spark') { add({ k: 'spark', y, len: 26, side, p: q() * 1.8 }); trail(y + 3, q() < .5 ? side : clear, 3); r.next += 26 + room + 4; r.last = side; }
    else { add({ k: 'tyre', y, side, t0: null }); trail(y + 80, clear, 5); r.next += 215; r.last = side; }
    if (q() < .32) { arc(r.next - 16); r.next += 10; }
    if (!r.spare && q() < .035) add({ k: 'cape', y: r.next - 18, x: PW / 2 });
  }
  r.things = r.things.filter(o => !o.gone && (o.k === 'tyre' ? tyreY(o, r.T) > r.y - H * .5 : o.y + 40 > r.y - H * .4));
}
/* what would hurt someone standing here at this moment */
function threat(r, x, y, T, air) {
  for (const o of r.things) {
    if (o.gone || o.k === 'ember' || o.k === 'cape') continue;
    if (o.k === 'bat') { if (Math.abs(batX(o, T) - x - 6) < 10 && Math.abs(o.y - y - 6) < 10) return o; continue; }
    const near = o.side ? x + IN - 2 > PW - WALL - 7 : x + 2 < WALL + 7; if (!near) continue;
    if (o.k === 'spike' ? y + 10 > o.y + 1 && y + 2 < o.y + o.len - 1 : o.k === 'saw' ? Math.abs(sawY(o, T) - y - 6) < 11 : o.k === 'tyre' ? Math.abs(tyreY(o, T) - y - 6) < 12 : sparkOn(o, T) && y + 10 > o.y && y + 2 < o.y + o.len) return o;
  }
  const b = r.boss; if (b && b.mode === 'fire' && (b.side ? x + IN > PW - 46 : x < 46)) return b;
  return null;
}

/* ---------- feedback ---------- */
const row = y => Math.round(H * .68 - (y - run.y));
const burst = (x, y, n, cols, v = 60) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, k = 15 + Math.random() * v; parts.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k + 25, life: .4 + Math.random() * .6, s: Math.random() < .3 ? 3 : 2, c: cols[i % cols.length] }); } };
function word(s, x, y, c = '#fff') { const e = document.createElement('b'); e.textContent = s; e.style.cssText = `left:${clamp((X0 + x) * S, 50, innerWidth - 50)}px;top:${row(y) * S}px;color:${c}`; $('#pops').append(e); setTimeout(() => e.remove(), 820); }
const timers = {}; function say(id, s, ms = 1500) { const e = $(id); e.textContent = s; e.classList.add('show'); clearTimeout(timers[id]); timers[id] = setTimeout(() => e.classList.remove('show'), ms); }
const flash = (c, a = .5) => { if (still) return; const e = $('#flash'); e.style.background = c; e.animate([{ opacity: a }, { opacity: 0 }], 260); };
const gain = (r, n, s, x, y, c) => { r.bonus += n; word(s, x, y, c); };

function leap() {
  const r = run; if (state !== 'play' || r.over) return; r.tapped = true; $('#hint').classList.remove('show'); if (r.air) { if (r.air < .17) r.queue = true; return; }
  const x = hx(r), ahead = !r.rush && r.things.find(o => !o.gone && o.side === r.side && (o.k === 'spike' || o.k === 'saw' || o.k === 'tyre' || (o.k === 'spark' && sparkOn(o, r.T))) && (d => d > 0 && d < 17)((o.k === 'saw' ? sawY(o, r.T) - 5 : o.k === 'tyre' ? tyreY(o, r.T) - 7 : o.y) - r.y - 10));
  if (ahead) { r.close++; r.combo++; r.comboT = 4; const n = 5 * r.combo; gain(r, n, r.combo > 1 ? `Close! ×${r.combo}` : 'Close!', x + 6, r.y + 22, '#ffc766'); slow = .13; World.note(880 + r.combo * 90, .12, 'square', .045, 300); }
  r.side = 1 - r.side; r.air = LEAP; World.hit(1500, .14, .1, 1400); burst(x + (r.side ? 0 : 12), r.y + 4, 5, ['#8296b3', '#53678a']);
}
function hurt(r, o) {
  if (r.safe > 0 || r.over) return; const x = hx(r) + 6;
  if (r.spare) { r.spare = false; r.safe = 1.2; shake = .3; freeze = .09; flash('#ff5a50'); World.hit(400, .3, .3, -300); burst(x, r.y + 8, 26, [look.c.r, look.c.R, '#fff']); word('Cape lost!', x, r.y + 20, '#ff9a8c'); return; }
  r.over = true; shake = .5; freeze = .16; flash('#fff', .8); World.hit(260, .6, .4, -200); World.note(196, .8, 'sawtooth', .07, -150); World.music.level(0); burst(x, r.y + 8, 60, [look.c.r, look.c.R, look.c.D, '#ffc766'], 110); navigator.vibrate?.(60); setTimeout(end, 850);
}
const smash = (r, o, x, y) => { o.gone = true; shake = Math.max(shake, .12); burst(x, y, 16, ['#fff', '#ffc766', '#ff5a50'], 100); World.hit(700, .16, .2, -500); };

function step(dt) {
  const r = run; if (r.over) return; r.T += dt;
  const base = Math.min(118, 60 + (r.boss ? 46 : r.y / 58)) + (r.night - 1) * 12; r.speed = base * (r.rush > 0 ? 2.2 : 1); r.y += r.speed * dt; r.safe = Math.max(0, r.safe - dt);
  if (r.comboT > 0 && (r.comboT -= dt) <= 0) r.combo = 0;
  if (r.rush > 0 && (r.rush -= dt) <= 0) { r.rush = 0; r.embers = 0; r.safe = 1; World.music.level(2); hud(); }
  if (r.air) { r.air = Math.max(0, r.air - dt); if (!r.air) { burst(r.side ? PW - WALL : WALL, r.y + 3, 4, ['#a9bad0', '#6d82a1']); World.hit(300, .05, .07, -100); if (r.queue) { r.queue = false; leap(); } } }
  spawn(r); const x = hx(r), y = r.y + lift(r);
  for (const o of r.things) {
    if (o.k === 'tyre' && o.t0 == null && r.y > o.y) { o.t0 = r.T; World.note(520, .1, 'square', .05); World.note(520, .1, 'square', .05, 0, .16); }
    if (o.gone || !o.x) continue; const pull = r.rush > 0 ? 34 : 12;
    if (Math.abs(o.x - x - 6) < pull && Math.abs(o.y - y - 6) < pull) { o.gone = true;
      if (o.k === 'cape') { r.spare = true; word('Spare cape!', o.x, o.y + 8, look.c.r); World.chime([523, 659, 784]); }
      else { r.bonus++; burst(o.x, o.y, 4, ['#ffc766', '#fff0bd']); if (!r.rush) { r.embers++; World.note(520 + r.embers * 52, .08, 'square', .035); if (r.embers >= FULL) { r.rush = 3; r.rushes++; r.combo = 0; flash('#ffc766', .6); say('#room', 'Rush!', 900); World.chime([392, 523, 659, 784, 1047], .05); World.hit(300, .6, .25, 2500); World.music.level(3); } hud(); } else World.note(1100 + Math.random() * 300, .06, 'square', .025); } }
  }
  const o = threat(r, x, y, r.T);
  if (o) {
    if (o.k === 'bat' && (r.air || r.rush)) { o.gone = true; r.bats++; freeze = .055; shake = .1; slices.push({ x: x + 6, y: y + 6, l: .18, d: r.side }); burst(batX(o, r.T), o.y, 18, ['#e3323a', '#a31621', '#ffe2a0'], 90); World.hit(2400, .12, .22, -1800); World.note(700, .12, 'square', .05, -420); r.combo++; r.comboT = 4; gain(r, 10 * r.combo, r.combo > 1 ? `+${10 * r.combo}` : 'Sliced! +10', batX(o, r.T), o.y + 12, '#ffb7a8'); }
    else if (r.rush > 0 && o !== r.boss) { smash(r, o, o.side ? PW - WALL - 5 : WALL + 5, y + 8); gain(r, 5, '+5', x + 6, y + 18, '#ffc766'); }
    else if (!r.rush) hurt(r, o);
  }
  if (r.y > TOP + 150 && !r.boss && !r.won) { r.boss = { hp: 3, mode: 'in', t: 1.7, x: PW / 2, d: 220, side: 0, n: 0, hurt: 0, trail: [] }; say('#room', 'The wyrm', 1700); r.things = r.things.filter(o => o.k === 'ember'); World.hit(180, 1.2, .4, 200); World.note(98, 1.1, 'sawtooth', .09, -30); World.music.level(3); r.rush = 0; }
  if (r.boss) dragon(r, dt, x, y);
  const zi = r.y > TOP ? 8 : Math.floor(r.y / Tower.ZONE); if (zi !== r.zone && !r.won) { r.zone = zi; if (zi < 8) say('#room', ZONES[zi].name); if (!r.rush) World.music.level(zi < 1 ? 1 : 2); }
  r.points = Math.floor((r.base + r.y) / 10) + r.bonus; if (!r.over) goals.check(r);
  if (r.points !== r.shown) { r.shown = r.points; $('#score').textContent = r.points.toLocaleString('en'); $('#dot').style.top = 100 - Math.min(1, r.y / (TOP + 150)) * 100 + '%'; }
}
/* breathes down one wall at a time, then swoops low: that is the moment to leap through it */
function dragon(r, dt, x, y) {
  const b = r.boss; b.t -= dt; b.hurt = Math.max(0, b.hurt - dt); const to = (v, a, k) => v + (a - v) * (1 - Math.exp(-dt * k)), wall = b.side ? PW - 32 : 32;
  if (b.mode === 'in') { b.d = to(b.d, 128, 3); b.x = PW / 2 + Math.sin(r.T * 3) * 26; } else if (b.mode === 'aim') { b.d = to(b.d, 122, 6); b.x = to(b.x, wall, 9); } else if (b.mode === 'fire') { b.x = wall + Math.sin(r.T * 40); shake = Math.max(shake, .05); } else if (b.mode === 'swoop') { const p = 1 - b.t / 3.4; b.d = 122 - Math.sin(p * Math.PI) * 112; b.x = PW / 2 + Math.sin(p * 9) * 15; } else if (b.mode === 'ouch') { b.d = to(b.d, 140, 5); } else { b.d += dt * 14; b.x += Math.sin(r.T * 60) * 2; if (Math.random() < .4) burst(b.x + Math.random() * 30 - 15, r.y + b.d + Math.random() * 30 - 15, 10, ['#ff5a50', '#ffc766', '#fff'], 120); }
  b.trail.unshift([b.x, r.y + b.d]); b.trail.length = Math.min(b.trail.length, 150);
  if (b.mode === 'swoop' && r.air && !b.hurt && Math.abs(b.x - x - 6) < 17 && Math.abs(b.d - (y - r.y) - 6) < 17) {
    b.hp--; b.hurt = .8; freeze = .14; shake = .35; flash('#fff', .7); slices.push({ x: x + 6, y: y + 6, l: .28, d: r.side, big: 1 }); burst(b.x, r.y + b.d, 40, ['#ff5a50', '#ffc766', '#fff', '#a31621'], 130); World.hit(1800, .3, .4, -1500); World.note(160, .5, 'sawtooth', .09, -90); gain(r, 100, '+100', b.x, r.y + b.d + 14, '#ffc766');
    if (b.hp < 1) { b.mode = 'dead'; b.t = 1.7; r.won = true; r.safe = 9; slow = .5; goals.check(r); World.music.level(0); } else { b.mode = 'ouch'; b.t = .8; b.n = 0; } return;
  }
  if (b.t > 0) return;
  if (b.mode === 'aim') { b.mode = 'fire'; b.t = .62; World.hit(500, .6, .32, 900); } else if (b.mode === 'dead') { r.boss = null; win(); }
  else if (b.mode === 'fire' && ++b.n >= 3) { b.mode = 'swoop'; b.t = 3.4; b.n = 0; if (r.night < 2) say('#room', 'Leap through it!', 1500); World.note(330, .4, 'triangle', .09, 220); }
  else { b.mode = 'aim'; b.t = Math.max(.55, .92 - (3 - b.hp) * .1 - r.night * .05); b.side = r.rand() < .62 ? r.side : 1 - r.side; World.note(b.side ? 440 : 370, .12, 'square', .06); }
}

/* ---------- menus ---------- */
const hud = () => { const e = $('#embers'), r = run; e.className = r.rush ? 'rush' : ''; e.innerHTML = Array.from({ length: FULL }, (_, i) => `<i class="${r.rush || i < r.embers ? 'on' : ''}"></i>`).join(''); };
function menu() {
  const b = World.best('keep2'), d = World.daily.get('keep'); $('#best').textContent = [b ? 'Best ' + b.toLocaleString('en') : '', d.played ? 'Today ' + d.best.toLocaleString('en') : '', d.streak > 1 ? d.streak + ' days in a row' : ''].filter(Boolean).join('  ·  ');
  $('#goals').innerHTML = goals.next(state === 'title' ? 3 : 2).map(q => `<li>${q.text}</li>`).join('') || '<li>Every goal done. The Keep is yours.</li>';
  const n = goals.count(), on = Math.min(World.load('keep.cape', 0), CAPES.length - 1); $('#capes').innerHTML = CAPES.map((c, i) => `<button type="button" data-cape="${i}" class="${n < c.need ? 'locked' : ''}" aria-pressed="${i === on}" aria-label="${c.name} cape${n < c.need ? ', locked' : ''}" style="--a:${c.r};--b:${c.R};--c:${c.D}"><i></i></button>`).join(''); const nx = CAPES.find(c => c.need > n); $('#cape').textContent = nx ? `${nx.need - n} more ${nx.need - n > 1 ? 'goals' : 'goal'} for the ${nx.name} cape` : 'Every cape unlocked';
}
const show = s => { if (s !== 'play') $('#toast').classList.remove('show'); state = body.dataset.state = s; };
function begin(daily) { isDaily = daily === true; run = fresh(isDaily ? World.daily.rng() : Math.random); parts = []; slices = []; slow = freeze = shake = 0; scarf = Array.from({ length: 9 }, () => ({ x: 20, y: 20 })); show('play'); hud(); World.music.play('keep', 1); World.note(330, .1); document.activeElement?.blur(); }
function end() {
  const r = run, rec = World.record('keep2', r.points); if (isDaily) World.daily.done('keep', r.points); show('over'); menu(); $('#result').hidden = false;
  const z = r.boss ? 'by the wyrm’s fire' : r.y > TOP ? 'under the open sky' : 'in ' + ZONES[Math.max(0, r.zone)].name.replace(/^The/, 'the'); $('#fate').textContent = rec ? 'A new best climb' : r.y > TOP * .8 ? 'So close to the moon' : 'The Keep keeps you';
  $('#tally').textContent = `${r.points.toLocaleString('en')} points${r.night > 1 ? ` on night ${r.night}` : ''}, stopped ${z}`; $('#play').textContent = 'Climb again'; $('#daily').textContent = isDaily ? 'Retry today’s climb' : 'Today’s climb'; $('#play').focus({ preventScroll: true });
}
function win() { const r = run; r.bonus += 250; r.points += 250; World.record('keep2', r.points); if (isDaily) World.daily.done('keep', r.points); show('win'); $('#result').hidden = false; $('#fate').textContent = 'You reached the moon'; $('#tally').textContent = `${r.points.toLocaleString('en')} points in ${Math.floor(r.T / 60)}:${String(Math.floor(r.T % 60)).padStart(2, '0')}. The Keep is darker tomorrow night.`; $('#play').textContent = `Start night ${r.night + 1}`; $('#best').textContent = ''; World.chime([523, 659, 784, 1047, 1319, 1568], .13, 'triangle', .09); t = 0; }
function onward() { const r = run; r.night++; r.base += r.y; Object.assign(r, { y: 20, next: 150, things: [], boss: null, won: false, zone: -1, safe: 1, air: 0, side: 0, embers: 0, rush: 0, T: 0 }); show('play'); hud(); World.music.play('keep', 2); }
const pause = () => { if (state !== 'play' || run.over) return; show('pause'); $('#result').hidden = false; $('#fate').textContent = 'Paused'; $('#tally').textContent = ''; $('#play').textContent = 'Keep climbing'; $('#best').textContent = ''; World.music.level(0); };

/* ---------- drawing ---------- */
const EMBER = ['..a..', '.aba.', 'abcba', '.aba.', '..a..'], EP = { a: '#e8641f', b: '#ffc766', c: '#fff7da' };
const BAT = [['r.........r', 'rr..r.r..rr', 'rrrrRRRrrrr', '.rrReRerrr.', '...RRRRR...', '....R.R....'], ['....r.r....', '...RRRRR...', '.rrReRerrr.', 'rrrrRRRrrrr', 'rr..R.R..rr', 'r.........r']], BP = { r: '#c21f2c', R: '#ff4a4a', e: '#fff0a8' };
function cape(r, x, y, dt) { // a long ribbon that streams behind the hero
  const ax = x + 6 + (r.air ? (r.side ? -4 : 4) : r.side ? -2 : 2), ay = y + (r.air ? 7 : 4); scarf[0] = { x: ax, y: ay };
  for (let i = 1; i < scarf.length; i++) { const p = scarf[i - 1], q = scarf[i]; q.y -= dt * 30; q.x += Math.sin(r.T * 11 - i * .9) * dt * 26; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (d > 2.7) { q.x = p.x + dx / d * 2.7; q.y = p.y + dy / d * 2.7; } q.x = clamp(q.x, WALL + 1, PW - WALL - 3); }
  for (let i = scarf.length - 1; i >= 0; i--) { const w = i < 3 ? 4 : i < 7 ? 3 : 2; R(g, scarf[i].x - w / 2, row(scarf[i].y) - 1, w, 3, i > 3 ? look.c.D : look.c.R); }
}
function drawHero(r, dt) {
  const x = Math.round(hx(r)), y = r.y + lift(r), top = row(y) - 12; cape(r, x, y, dt); if (r.safe > 0 && r.safe < 3 && (Math.floor(r.T * 16) & 1)) return;
  if (r.rush) { glow(g, x + 6, top + 6, 26, '255,170,70', .6); for (let i = 1; i < 5; i++) { g.globalAlpha = .4 - i * .08; g.drawImage(r.air ? (r.side ? look.flyR : look.flyL) : (r.side ? look.right : look.left)[0], x, top + i * 8); } g.globalAlpha = 1; }
  if (r.spare) for (let i = 0; i < 6; i++) { const a = r.T * 5 + i * 1.047; R(g, x + 5 + Math.cos(a) * 11, top + 5 + Math.sin(a) * 11, 2, 2, look.c.r); }
  const f = Math.floor(r.y / 8) % 4; g.drawImage(r.air ? (r.side ? look.flyR : look.flyL) : (r.side ? look.right : look.left)[[0, 1, 2, 1][f]], x, top);
}
function drawThing(o, r, T) {
  const X = o.side ? PW - WALL : WALL, d = o.side ? -1 : 1, bar = (a, y, w, h, c) => R(g, d > 0 ? X + a : X - a - w, y, w, h, c);
  if (o.k === 'spike') { const n = Math.max(1, Math.round(o.len / 6)), h = o.len / n, y = row(o.y + o.len); if (y > H || y < -40) return; bar(0, y - 1, 2, o.len + 2, '#7d101b'); for (let i = 0; i < n; i++) for (let k = 0; k < h; k++) { const w = Math.round(9 * (1 - Math.abs(k - h / 2) / (h / 2))) + 1; bar(1, y + i * h + k, w, 1, k < h / 2 ? '#f4f6ef' : '#9fb0bf'); if (w > 8) bar(w, y + i * h + k, 2, 1, '#ff5a50'); } }
  else if (o.k === 'saw') { bar(0, row(o.y + o.amp + 5), 2, o.amp * 2 + 10, '#0a0d14'); const y = row(sawY(o, T)), a = Math.floor(T * 30); g.save(); g.beginPath(); g.rect(WALL, 0, PW - WALL * 2, H); g.clip(); for (let i = 0; i < 10; i++) { const q = i * .628 + a * .3; R(g, X + Math.cos(q) * 9 - 1, y + Math.sin(q) * 9 - 1, 3, 3, i & 1 ? '#ff5a50' : '#f4f6ef'); } disc(g, X, y, 8, '#c5d0da'); disc(g, X, y, 5, '#7e8d9c'); disc(g, X, y, 2, '#d3202b'); g.restore(); }
  else if (o.k === 'bat') { const x = Math.round(batX(o, T)), y = row(o.y); if (y < -10 || y > H + 10) return; glow(g, x, y, 13, '255,60,60', .35); sprite(g, x - 5, y - 3, BAT[Math.floor(T * 9) & 1], BP); }
  else if (o.k === 'spark') { const y = row(o.y + o.len), on = sparkOn(o, T), w = sparkWarn(o, T); if (y > H || y < -40) return; [y - 3, y + o.len].forEach(q => { bar(0, q, 6, 4, '#4a5a78'); bar(0, q, 6, 1, '#9db8ff'); bar(5, q + 1, 2, 2, on || w ? '#fff' : '#26304a'); }); if (on) { glow(g, X + d * 4, y + o.len / 2, 16, '110,230,255', .45); for (let i = 0; i < o.len; i++) { const q = 2 + (hash(i >> 1, Math.floor(T * 22)) % 7); bar(q - 1, y + i, 4, 1, '#4ad8ff'); bar(q, y + i, 2, 1, '#fff'); } } else if (w && Math.floor(T * 20) & 1) for (let i = 0; i < o.len; i += 4) bar(4, y + i, 1, 2, '#7ff0ff'); }
  else if (o.k === 'tyre') { if (o.t0 == null) return; const y = row(tyreY(o, T)), x = X + d * 9; if (y < 34) { if (Math.floor(T * 9) & 1) { bar(2, 42, 13, 15, '#ffc766'); bar(7, 45, 3, 6, '#0d1119'); bar(7, 53, 3, 2, '#0d1119'); } if (y < -12) return; } if (y > H + 12) return; disc(g, x, y, 9, '#07080b'); disc(g, x, y, 8, '#333842'); disc(g, x, y, 5, '#a9b4c2'); for (let i = 0; i < 4; i++) { const a = T * 14 + i * 1.57; R(g, x + Math.cos(a) * 4 - 1, y + Math.sin(a) * 4 - 1, 2, 2, '#d3202b'); R(g, x + Math.cos(a) * 8 - 1, y + Math.sin(a) * 8 - 1, 2, 2, '#6d7684'); } }
  else { const y = row(o.y) + (Math.floor(T * 5 + o.x) & 1); if (y < -6 || y > H + 6) return; if (o.k === 'ember') sprite(g, o.x - 2, y - 2, EMBER, EP); else { glow(g, o.x, y, 16, '255,120,110', .5); for (let i = 0; i < 9; i++) R(g, o.x - 2 - i * .35, y - 5 + i, 4 + i * .7, 1, i & 1 ? look.c.R : look.c.r); R(g, o.x - 2, y - 6, 4, 2, '#ffc766'); } }
}
function drawDragon(r) {
  const b = r.boss, T = r.T, hot = b.hurt > 0 && Math.floor(T * 24) & 1;
  if (b.mode === 'aim' && Math.floor(T * 14) & 1) { g.fillStyle = 'rgba(255,90,60,.3)'; g.fillRect(b.side ? PW - 46 : WALL, 0, 46 - WALL, H); }
  for (let i = 13; i > 0; i--) { const q = b.trail[Math.min(b.trail.length - 1, i * 5)]; if (!q) continue; const s = 14 - i * .8, x = q[0] + Math.sin(T * 5 + i * .7) * 3, y = row(q[1]) - i * 5; R(g, x - s / 2, y - s / 2, s, s, hot ? '#fff' : i & 1 ? '#8f1420' : '#c81e29'); R(g, x - s / 2, y - s / 2, s, 2, '#ff7d6e'); R(g, x - 1, y - s / 2 - 2, 2, 3, '#ffc766'); if (i === 4 || i === 5) { const f = Math.sin(T * 9) * 9; [-1, 1].forEach(d => { for (let k = 0; k < 5; k++) R(g, x + d * (7 + k * 5) - 3, y - 4 - f * k / 4, 6, 9 - k, k & 1 ? '#a31621' : '#d3323a'); }); } }
  const x = Math.round(b.x), y = row(r.y + b.d); if (b.mode === 'swoop') { glow(g, x, y, 30, '255,220,120', .5); } const c = hot ? '#fff' : '#d3202b';
  R(g, x - 11, y - 9, 22, 15, c); R(g, x - 11, y - 9, 22, 2, '#ff8a7e'); R(g, x - 8, y + 6, 16, 6, hot ? '#fff' : '#a31621'); R(g, x - 13, y - 15, 4, 8, '#ffc766'); R(g, x + 9, y - 15, 4, 8, '#ffc766'); R(g, x - 8, y - 4, 5, 4, '#fff0a8'); R(g, x + 3, y - 4, 5, 4, '#fff0a8'); R(g, x - 5, y - 4, 2, 4, '#1a0d12'); R(g, x + 3, y - 4, 2, 4, '#1a0d12'); for (let i = -6; i < 7; i += 4) R(g, x + i, y + 11, 2, 3, '#fff'); R(g, x - 4, y + 8, 2, 1, '#1a0d12'); R(g, x + 2, y + 8, 2, 1, '#1a0d12');
  if (b.mode === 'aim') glow(g, x, y + 12, 14, '255,170,60', .7);
  if (b.mode === 'fire') for (let q = y + 12; q < H; q += 4) for (let k = 0; k < 3; k++) { const v = hash(q + Math.floor(T * 40) * 4, k), w = 9 + v % 13; R(g, x - w / 2 + (v % 9) - 4, q, w, 4, ['#d3202b', '#f58a2a', '#ffe2a0'][k]); }
  for (let i = 0; i < 3; i++) R(g, PW / 2 - 16 + i * 11, 30, 9, 4, i < b.hp ? '#ff5a50' : '#26304a');
}
function drawOpen(r) { // clouds drift past once the walls leave the roof
  for (let i = 0; i < 9; i++) { const y = mod(i * 61 + (r.y - TOP) * (.4 + i % 3 * .25), H + 70) - 40, w = 34 + hash(i, 2) % 50, x = hash(i, 4) / 256 * (PW + 30) - 30; if (r.y < TOP - 80) return; R(g, x, y, w, 4, '#8fb0bf'); R(g, x + 6, y - 3, w * .6, 3, '#b9cdd2'); R(g, x + w * .3, y - 6, w * .3, 3, '#e5e4d2'); R(g, x + 8, y + 4, w * .7, 2, '#6d8fa5'); }
}
function drawTitle() { g.drawImage(title, 0, 0); scenes.outside.tick(g, W, H, t); const x = Math.round(W * (W > 220 ? .74 : .5)), y = G.ground; for (let i = 9; i >= 0; i--) R(g, x + 3 - i * 2, y - 8 - Math.sin(t * .3 - i * .7) * 1.6 + i * .3, 3, i < 5 ? 3 : 2, i % 3 ? look.c.R : look.c.r); g.drawImage(titleHero, x, y - 11 + ((t >> 4) & 1)); }
let titleHero;
function drawWin() { // on the moon at last
  const cy = Math.round(H * .66), rad = Math.round(Math.max(70, H * .3)); g.drawImage(night, 0, 0); const cx = W >> 1; glow(g, cx, cy, rad + 40, '230,232,214', .35); g.drawImage(moonArt, cx - moonArt.width / 2, cy - moonArt.height / 2);
  for (let i = 0; i < 40; i++) { const l = (t * (.7 + i % 4 * .2) + i * 23) % (H + 20); R(g, mod(hash(i, 4) / 256 * W + Math.sin(t * .06 + i) * 12 - l * .3, W), l - 10, i % 3 ? 2 : 1, 1, i % 4 ? look.c.R : look.c.r); }
  const y = cy - rad; for (let i = 13; i >= 0; i--) R(g, cx - i * 2, y - 8 - Math.sin(t * .35 - i * .6) * 2, 3, i < 6 ? 3 : 2, i % 3 ? look.c.R : look.c.r); g.drawImage(titleHero, cx - 5, y - 11); R(g, cx + 9, y - 22, 1, 22, '#d9c9a0'); R(g, cx + 10, y - 22, 13 + ((t >> 2) & 1), 8, look.c.R); R(g, cx + 14, y - 20, 4, 4, '#ffc766');
}
let moonArt;
function draw(dt = 0) {
  const r = run; g.setTransform(1, 0, 0, 1, 0, 0); if (state === 'title') return drawTitle(); if (state === 'win') return drawWin();
  const T = r.T; if (W > 220) { g.drawImage(night, 0, 0); if (r.y > TOP - 500) { g.globalAlpha = clamp((r.y - TOP + 500) / 400, 0, 1); g.drawImage(sky, 0, 0); g.globalAlpha = 1; } g.drawImage(title, 0, Math.round(r.y * .16)); g.fillStyle = 'rgba(13,17,25,.28)'; g.fillRect(0, 0, W, H); } else g.drawImage(sky, 0, 0);
  if (shake > 0 && !still) g.translate(Math.round((Math.random() - .5) * 14 * shake), Math.round((Math.random() - .5) * 14 * shake));
  g.save(); g.translate(X0, 0); g.beginPath(); g.rect(0, -9, PW, H + 18); g.clip(); drawOpen(r); Tower.draw(g, H, row, r.y, t, r.rush > 0); if (row(0) < H) { R(g, 0, row(0), PW, H, '#0a0e15'); R(g, 0, row(0), PW, 2, '#e8b33c'); }
  if (r.night > 1) { g.fillStyle = r.night % 2 ? 'rgba(60,20,120,.26)' : 'rgba(150,10,30,.24)'; g.fillRect(0, 0, PW, H); }
  if (r.rush) for (let i = 0; i < 16; i++) { const v = hash(i, 8), y = mod(T * 520 + v * 7, H + 60) - 60; R(g, WALL + v % (PW - WALL * 2), y, 1, 30 + v % 26, i & 1 ? '#ffc766aa' : '#ff7d5088'); }
  if (r.boss) drawDragon(r); for (const o of r.things) if (!o.gone) drawThing(o, r, T); if (!r.over) drawHero(r, dt);
  for (const s of slices) { const n = s.big ? 30 : 18, k = s.l * 5; for (let i = -n; i < n; i++) { const c = Math.cos(i / n * 1.57); R(g, s.x + i, row(s.y) - (c * n * .45) * (s.d ? 1 : -1), 2, Math.max(1, c * k * 3), '#fff'); } }
  parts.forEach(p => R(g, p.x, row(p.y), p.s, p.s, p.c)); g.restore();
}

/* ---------- sizes, loop and input ---------- */
function size() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return; S = w < 600 && h >= 330 ? w / PW : w < 600 ? h / 150 : Math.max(2, Math.floor(Math.min(w / PW, h / 200))); W = Math.ceil(w / S); H = Math.ceil(h / S); X0 = Math.floor((W - PW) / 2);
  cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px'; document.documentElement.style.setProperty('--s', Math.max(2, Math.round(S)) + 'px');
  title = make(W, H, q => { const lip = W > 220 ? 0 : Math.min(98, Math.round(H * .36)); R(q, 0, 0, W, H, '#0d1119'); scenes.outside.build(q, W, H - lip); if (lip) R(q, 0, H - lip, W, lip, '#0d1119'); }); titleHero = make(12, 12, q => 0);
  night = make(W, H, q => { R(q, 0, 0, W, H, SKY[0]); for (let i = 0; i < W / 2; i++) R(q, hash(i, 3) / 256 * W, hash(i, 9) / 256 * H, 1, 1, '#c9d8e2'); });
  sky = make(W, H, q => { for (let i = 0; i < 6; i++) { const y = Math.round(H * i / 6); R(q, 0, y, W, H / 6 + 2, SKY[i]); if (i) for (let k = 0; k < 4; k++) for (let x = k % 2; x < W; x += 2) R(q, x, y - 4 + k, 1, 1, SKY[i]); } for (let i = 0; i < W / 2; i++) R(q, hash(i, 3) / 256 * W, hash(i, 9) / 256 * H * .7, 1, 1, '#c9d8e2'); const mx = W > 200 ? Math.round(W * .8) : 65, my = Math.round(H * .3); glow(q, mx, my, 48, '214,226,214', .25); moon(q, mx, my, 28); });
  const mr = Math.round(Math.max(70, H * .3)); moonArt = make(mr * 2 + 2, mr * 2 + 2, q => moon(q, mr + 1, mr + 1, mr)); undress(); draw();
}
const moon = (q, x, y, r) => { disc(q, x, y, r, '#e9ead6'); disc(q, x, y, r, '#cbd3c6', (a, b, d, i, j) => i + j > r * .6 && ((a + b) & 1 || i + j > r * .9)); [[-.4, -.3, .17], [.2, .25, .24], [-.25, .5, .13], [.42, -.35, .11], [-.02, -.62, .1]].forEach(([a, b, k]) => { disc(q, Math.round(x + r * a), Math.round(y + r * b), Math.round(r * k), '#d3d9c9'); disc(q, Math.round(x + r * a) + 1, Math.round(y + r * b) + 1, Math.max(1, Math.round(r * k) - 2), '#c2ccc0'); }); };
function undress() { const i = Math.min(World.load('keep.cape', 0), CAPES.length - 1); dress(goals.count() >= CAPES[i].need ? i : 0); const c = look.c, p = { ...c, f: '#1a1018', e: '#ffe2a0', b: '#2a2130', g: '#d9a27e' }; titleHero = make(12, 12, q => sprite(q, 0, 0, RUN[1], p)); }
let last = 0, acc = 0;
function loop(n) {
  requestAnimationFrame(loop); let dt = Math.min(.05, (n - last) / 1000 || 0); last = n; acc += dt; if (acc > .066) { acc %= .066; t++; if (state === 'title' || state === 'win') draw(); }
  if (state === 'play') {
    if (freeze > 0) freeze -= dt; else { let d = dt; if (slow > 0) { slow -= dt; d *= .35; }
      const r = run, first = !r.tapped && !World.load('keep.seen', 0) && r.things.some(o => o.k === 'spike' && o.side === r.side && o.y - r.y < 34); // teach the first leap by waiting for it
      if (first) $('#hint').classList.add('show'); else { if (r.tapped && !World.load('keep.seen', 0)) World.save('keep.seen', 1); while (d > 0) { step(Math.min(d, .012)); d -= .012; } } }
    shake = Math.max(0, shake - dt); slices.forEach(s => s.l -= dt); slices = slices.filter(s => s.l > 0);
    if (freeze <= 0) parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 170 * dt; p.life -= dt; }); parts = parts.filter(p => p.life > 0); draw(dt);
  }
}
run = fresh(Math.random); size(); menu();
document.fonts?.load('16px "Pixelify Sans"').then(Tower.paint).catch(() => {});
addEventListener('resize', size); document.addEventListener('visibilitychange', () => document.hidden && pause());
addEventListener('pointerdown', e => { if (state === 'play' && !e.target.closest('button')) { e.preventDefault(); leap(); } });
addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') return pause(); if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'Enter'].includes(e.code) && state === 'play') { e.preventDefault(); if (!e.repeat) leap(); } });
addEventListener('touchmove', e => e.preventDefault(), { passive: false });
$('#play').addEventListener('click', () => state === 'pause' ? (show('play'), World.music.level(2)) : state === 'win' ? onward() : begin()); $('#daily').addEventListener('click', () => begin(true)); $('#pause').addEventListener('click', pause);
$('#capes').addEventListener('click', e => { const b = e.target.closest('[data-cape]'); if (!b) return; const c = CAPES[b.dataset.cape]; if (goals.count() < c.need) { $('#cape').textContent = `${c.name}: finish ${c.need} goals to wear it`; World.note(180, .12, 'square', .05); return; } World.save('keep.cape', +b.dataset.cape); undress(); menu(); $('#cape').textContent = `${c.name} cape on`; World.chime([523, 784]); });
window.__keep = { get run() { return run; }, get state() { return state; }, leap, step, begin, threat, hx, onward }; // for testing
requestAnimationFrame(loop);
}
