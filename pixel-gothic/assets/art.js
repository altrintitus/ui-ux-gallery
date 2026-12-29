/* Crimson Keep art. Everything is drawn in code at low resolution, then scaled up.
   Each scene has build() for the still parts and tick() for what moves. */
const Keep = (() => {
/* ---------- drawing kit ---------- */
const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) % 256; };
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const sprite = (g, x, y, rows, pal, flip) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[flip ? r.length - 1 - i : i]]; if (c) R(g, x + i, y + j, 1, 1, c); } });
const disc = (g, cx, cy, r, c, keep) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r && (!keep || keep(cx + x, cy + y, (x * x + y * y) / (r * r), x, y))) R(g, cx + x, cy + y, 1, 1, c); };
/* soft light, stepped into rings so it still reads as pixels */
const glow = (g, cx, cy, r, rgb, a) => { for (let i = 4; i > 0; i--) { g.fillStyle = `rgba(${rgb},${a / 4})`; const q = r * i / 4; g.beginPath(); for (let y = -q; y < q; y += 2) { const w = Math.sqrt(q * q - y * y) & ~1; g.rect(Math.round(cx - w), Math.round(cy + y), w * 2, 2); } g.fill(); } };

function bricks(g, x0, y0, w, h, p, bw = 8, bh = 4) {
  R(g, x0, y0, w, h, p[0]);
  for (let y = 0, r = 0; y < h; y += bh, r++) for (let x = (r % 2) * -(bw / 2); x < w; x += bw) {
    const v = hash(x0 + x + 999, y0 + y + 7), ax = Math.max(0, x), bwid = Math.min(w, x + bw - 1) - ax, bhei = Math.min(h - y, bh - 1);
    if (bwid <= 0) continue;
    R(g, x0 + ax, y0 + y, bwid, bhei, v > 215 ? p[3] : v > 120 ? p[2] : p[1]);
    if (v > 150) R(g, x0 + ax, y0 + y, bwid, 1, p[3]);
  }
}

/* ---------- people ---------- */
const HP = { r: '#f04a48', R: '#cf1f2a', D: '#7d101b', f: '#160d14', e: '#ffd58a', b: '#231823', s: '#8a6a4a' };
const HERO = [
  ['....rrr.......','...rRRRr......','...RRffR......','...RfefeR.....','...DRRRR...s..','..rRRRRRR..s..','..RRRRRRRRRs..','..RRRRRRD..s..','.rRRRRRRD..s..','.RRRRRRRD..s..','.RRRRRRDD..s..','.DRRRRRDD..s..','..DDDDDD...s..'],
  ['....rrr.......','...rRRRr......','...RRRRR......','...RRRRR......','...DRRRD......','..rRRRRRR.....','..RRRRRRR.....','..RRRRRRR.....','..RRRRRRR.....','..RRRRRRR.....','..DRRRRRD.....','..DDDDDDD.....','...DDDDD......']];
function drawHero(g, mode, f, flip) {
  g.clearRect(0, 0, 14, 17);
  const climb = mode === 'climb', up = f & 1;
  sprite(g, climb ? 2 : 0, 2 - (climb ? 0 : up), HERO[climb ? 1 : 0], HP, flip);
  if (climb) { R(g, up ? 3 : 10, 4, 2, 4, HP.R); R(g, up ? 10 : 3, 7, 2, 3, HP.R); R(g, up ? 5 : 8, 15, 2, 2, HP.b); R(g, up ? 8 : 5, 14, 2, 2, HP.b); }
  else { const a = mode === 'walk' ? (f & 1 ? 1 : -1) : 0, x = flip ? 7 : 3; R(g, x + (a > 0 ? 0 : 1), 15 - (mode === 'walk' ? up : 0), 2, 2, HP.b); R(g, x + 3 + (a > 0 ? 1 : 0), 15, 2, 2, HP.b); }
}
/* someone seen from behind: hair, headset, shoulders */
const back = (g, x, y, hair, top, bob = 0) => { y -= bob; R(g, x + 1, y, 6, 1, hair); R(g, x, y + 1, 8, 5, hair); R(g, x + 1, y + 6, 6, 1, '#b98468'); R(g, x - 1, y + 2, 1, 4, '#10131c'); R(g, x + 8, y + 2, 1, 4, '#10131c'); R(g, x + 1, y - 1, 6, 1, '#10131c'); R(g, x - 2, y + 7, 12, 7, top); R(g, x - 2, y + 7, 12, 1, '#ffffff22'); };

/* ---------- shared room dressing ---------- */
const WALL = ['#141a28', '#1f2738', '#242d41', '#2e394f'];
function roomShell(g, W, H, fl) {
  bricks(g, 0, 0, W, fl, WALL, 10, 5);
  for (let y = 0; y < 10; y++) { g.fillStyle = `rgba(6,9,15,${.6 - y * .055})`; g.fillRect(0, y, W, 1); }
  R(g, 0, fl, W, H - fl, '#2b2028');
  for (let x = -20; x < W; x += 18) { R(g, x + (hash(x, 1) % 6), fl, 1, H - fl, '#191219'); }
  R(g, 0, fl, W, 1, '#54404a'); R(g, 0, fl + 5, W, 1, '#191219');
  R(g, 0, fl - 2, W, 2, '#10151f');
}
const pillar = (g, x, fl) => { R(g, x, 0, 9, fl, '#313d55'); R(g, x, 0, 2, fl, '#566a88'); R(g, x + 6, 0, 3, fl, '#1b2435'); R(g, x - 2, fl - 5, 13, 5, '#3b4964'); R(g, x - 2, fl - 5, 13, 1, '#6d82a1'); R(g, x - 2, 0, 13, 6, '#2b364c'); R(g, x - 2, 6, 13, 1, '#10151f'); };
const banner = (g, x, y, h) => { R(g, x - 1, y - 1, 14, 1, '#b98a4a'); R(g, x, y, 12, h, '#a31621'); R(g, x, y, 2, h, '#d3323a'); R(g, x + 10, y, 2, h, '#6b0c16'); for (let i = 0; i < 6; i++) { R(g, x + i, y + h, 1, 6 - i, i < 2 ? '#d3323a' : '#a31621'); R(g, x + 11 - i, y + h, 1, 6 - i, i < 2 ? '#6b0c16' : '#a31621'); } R(g, x + 5, y + 5, 2, 9, '#f0b45a'); R(g, x + 3, y + 7, 6, 2, '#f0b45a'); };
const torch = (g, x, y, t) => { const f = (t >> 1) % 3; glow(g, x + 1, y - 2, 22, '240,150,60', .3); R(g, x, y + 2, 3, 7, '#5b3b28'); R(g, x - 1, y + 1, 5, 2, '#8d6a42'); R(g, x - 1, y - 3, 5, 4, '#e8641f'); R(g, x + (f === 1 ? 1 : 0), y - 6 - f % 2, 2, 5, '#f79a35'); R(g, x + 1, y - 3, 1, 3, '#ffe9a8'); };
const crate = (g, x, y, s = 12) => { R(g, x, y, s, s, '#6a4530'); R(g, x, y, s, 2, '#94664a'); R(g, x, y + s - 2, s, 2, '#3d251d'); R(g, x + 2, y + 2, 1, s - 4, '#3d251d'); R(g, x + s - 3, y + 2, 1, s - 4, '#3d251d'); };

/* ---------- the outside ---------- */
const SKY = ['#14223a', '#1b2f4c', '#264262', '#365a7b', '#4f7791', '#7598a7', '#a2b9ba', '#cdd0c0'];
const CA = ['#1a2234', '#28334a', '#2f3b55', '#3d4b68'], CB = ['#3c5068', '#46607a', '#4b6680', '#56728b'];
function tower(g, x, top, w, base, roof, pal, near) {
  bricks(g, x, top, w, base - top, pal, 6, 3);
  const lit = near ? '#7d93ae' : '#6d8a9f', dk = near ? '#161d2d' : '#374a61';
  R(g, x, top, 1, base - top, lit);
  const sh = Math.max(2, Math.round(w * .3)); R(g, x + w - sh, top, sh, base - top, near ? '#1a2234aa' : '#374a6199');
  for (let y = top; y < base; y += 2) R(g, x + w - sh - 1, y, 1, 1, dk);
  R(g, x - 1, top - 2, w + 2, 3, pal[3]); R(g, x - 1, top - 2, w + 2, 1, lit); R(g, x - 1, top + 1, w + 2, 1, dk);
  if (roof) {
    for (let i = 0; i <= roof; i++) { const ww = Math.max(1, Math.round((w + 4) * Math.pow(i / roof, 1.15))), xx = Math.round(x + w / 2 - ww / 2), yy = top - 2 - roof + i; R(g, xx, yy, ww, 1, near ? '#3a2233' : '#4b5670'); R(g, xx, yy, Math.ceil(ww * .35), 1, near ? '#63354a' : '#66758e'); if (ww > 4) R(g, xx + ww - Math.floor(ww * .3), yy, Math.floor(ww * .3), 1, near ? '#21131f' : '#3b465e'); }
    R(g, x + w / 2, top - roof - 6, 1, 5, near ? '#b9a06a' : '#5b6a82');
  } else for (let i = x - 1; i < x + w; i += 4) { R(g, i, top - 5, 2, 3, pal[2]); R(g, i, top - 5, 2, 1, lit); }
}
const win = (g, x, y, lit) => { R(g, x, y, 3, 5, lit ? '#f5a53a' : '#0d1220'); R(g, x + 1, y - 1, 1, 1, lit ? '#f5a53a' : '#0d1220'); if (lit) R(g, x + 1, y + 1, 1, 3, '#ffe2a0'); };
function pine(g, x, y, h, c, hi) { for (let i = 0; i < h; i++) { const w = 1 + Math.floor((i % 5) * .8 + i * .28) * 2; R(g, x - (w >> 1), y - h + i, w, 1, c); if (hi && w > 2) R(g, x - (w >> 1), y - h + i, 1, 1, hi); } }
const G = {};
const outside = {
  build(g, W, H) {
    const wide = W > 220, hz = Math.round(H * (wide ? .74 : .76)), gy = H - 24, cx = Math.round(W * (wide ? .64 : .43));
    G.ground = gy;
    const n = SKY.length;
    for (let i = 0; i < n; i++) { const y0 = Math.round(hz * i / n); R(g, 0, y0, W, hz / n + 2, SKY[i]); if (i) for (let k = 0; k < 6; k++) for (let x = (k % 2); x < W; x += k < 2 ? 4 : 2) R(g, x + (k < 2 ? k * 2 : 0), y0 - 6 + k, 1, 1, SKY[i]); }
    for (let i = 0; i < W / 3; i++) R(g, hash(i, 3) / 256 * W, hash(i, 9) / 256 * hz * .45, 1, 1, hash(i, 5) > 170 ? '#fff' : '#87a2bd');
    // moon behind the main tower
    const mr = wide ? 34 : 27, mx = cx + (wide ? -22 : 12), my = hz - (wide ? 96 : 92);
    glow(g, mx, my, mr + 18, '214,226,214', .22);
    disc(g, mx, my, mr, '#e9ead6'); disc(g, mx, my, mr, '#cbd3c6', (x, y, d, a, b) => a + b > mr * .55 && ((x + y) & 1 || a + b > mr * .85));
    [[-.4, -.3, 5], [.2, .25, 7], [-.25, .45, 4], [.4, -.35, 3]].forEach(([a, b, r]) => { disc(g, Math.round(mx + mr * a), Math.round(my + mr * b), r, '#d3d9c9'); disc(g, Math.round(mx + mr * a) + 1, Math.round(my + mr * b) + 1, r - 2, '#c2ccc0'); });
    // clouds: stepped slabs, lit on top
    for (let i = 0; i < (wide ? 9 : 5); i++) { const w = 34 + hash(i, 40) % 50, x = hash(i, 41) / 256 * (W + 40) - 30, y = hz * (.36 + hash(i, 42) / 256 * .5), k = Math.min(7, Math.floor(y / hz * 8) + 1); [[0, 0, 1], [6, -3, .62], [w * .32, -5, .3], [9, 3, .7]].forEach(([a, b, f]) => R(g, x + a, y + b, w * f, 3, SKY[k])); R(g, x + w * .32, y - 5, w * .3, 1, '#e5e4d2'); R(g, x + 6, y - 3, w * .2, 1, '#e5e4d2'); }
    // ridges and far forest
    [[.10, 16, .031, '#7c9aa8'], [.045, 13, .05, '#5b7b8f']].forEach(([lift, amp, f, c], L) => { for (let x = 0; x < W; x++) { const y = hz - hz * lift - amp * (.5 + .5 * (Math.sin(x * f + L * 9) * .6 + Math.sin(x * f * 2.7 + L * 4) * .4)); R(g, x, y, 1, H - y, c); if (hash(x, L) > 150) R(g, x, y, 1, 2, L ? '#7494a4' : '#94afb8'); } });
    for (let x = -4; x < W + 6; x += 5) pine(g, x + hash(x, 6) % 4, hz + 4, 11 + hash(x, 2) % 12, '#3a5468', '#51707f');
    R(g, 0, hz + 3, W, H, '#2c4254');
    // crag
    const rock = hz - 14;
    for (let y = rock; y < H; y++) { const p = (y - rock) / 40, w = 62 + Math.min(1, p) * 34; for (let x = Math.round(cx - w + Math.sin(y * .9) * 2); x < cx + w + Math.sin(y * .7) * 3; x++) { const v = hash(x >> 1, y >> 1), l = (x - cx) / w; R(g, x, y, 1, 1, v > 205 ? '#40506a' : l < -.5 && v > 90 ? '#40506a' : l > .35 ? '#161e2d' : v < 60 ? '#1a2333' : '#26324a'); } }
    // keep: far towers pale with haze, near ones dark
    const b = rock + 4;
    tower(g, cx - 47, b - 62, 13, b, 20, CB); tower(g, cx + 36, b - 72, 12, b, 22, CB); tower(g, cx - 16, b - 92, 11, b, 24, CB);
    tower(g, cx - 40, b - 34, 80, b, 0, CA, 1);
    tower(g, cx + 3, b - 86, 22, b, 34, CA, 1); tower(g, cx - 32, b - 60, 17, b, 25, CA, 1); tower(g, cx + 30, b - 48, 17, b, 22, CA, 1); tower(g, cx - 53, b - 28, 15, b, 18, CA, 1);
    tower(g, cx - 13, b - 44, 13, b, 14, CA, 1);
    [[9, -76, 1], [16, -76, 0], [9, -62, 0], [16, -62, 1], [12, -48, 1], [-27, -50, 1], [-21, -38, 0], [36, -38, 1], [-48, -18, 1], [41, -26, 0], [-9, -34, 1], [25, -20, 0]].forEach(([x, y, l]) => win(g, cx + x, b + y, l));
    [[13, -36], [-24, -29]].forEach(([x, y]) => { R(g, cx + x, b + y, 6, 14, '#b81b26'); R(g, cx + x, b + y, 1, 14, '#ea4a48'); R(g, cx + x + 1, b + y + 14, 4, 1, '#b81b26'); R(g, cx + x + 2, b + y + 4, 2, 5, '#f0b45a'); });
    R(g, cx - 8, b - 15, 12, 19, '#0b101b'); R(g, cx - 7, b - 17, 10, 2, '#0b101b'); R(g, cx - 5, b - 18, 6, 1, '#0b101b'); for (let i = 0; i < 12; i += 3) R(g, cx - 8 + i, b - 15, 1, 12, '#4c5f7c'); R(g, cx - 8, b - 4, 12, 1, '#4c5f7c');
    for (let y = b + 4, w = 12, x = cx - 8; y < gy + 2; y += 2) { x += Math.sin(y * .13) * 2; w += .4; R(g, x, y, w, 2, y % 4 ? '#8595a2' : '#6d7f90'); R(g, x + w - 3, y, 3, 1, '#4f6176'); }
    // red creepers on the walls
    for (let x = -40; x < 40; x++) { const v = hash(x + 60, 77); if (v > 165) for (let k = 0; k < v % 9; k++) if (hash(x, k) > 70) R(g, cx + x, b - 33 + k, 1, 1, k < 2 ? '#e2383b' : '#8a1620'); }
    // forest close in
    for (let x = -6; x < W + 6; x += 6) if (Math.abs(x - cx) > 34) pine(g, x + hash(x, 8) % 5, gy + 4, 15 + hash(x, 12) % 18, '#17243a', '#2b3f55');
    // our ground, cut away at the lip
    for (let x = 0; x < W; x++) { const y = gy + Math.round(Math.sin(x * .09) * 1.2); R(g, x, y, 1, H - y, '#101725'); R(g, x, y, 1, 2, '#2f4a4b'); if (hash(x, 88) > 120) R(g, x, y - 1 - hash(x, 5) % 3, 1, 3, hash(x, 4) > 128 ? '#3f6160' : '#2f4a4b'); }
    for (let i = 0; i < W / 3; i++) { const x = hash(i, 60) / 256 * W, y = gy + 6 + hash(i, 61) / 256 * 18; R(g, x, y, 2 + hash(i, 2) % 5, 2, '#1c2638'); R(g, x, y, 2, 1, '#33415a'); }
    // the crimson tree
    const tx = W - (wide ? 38 : 17), cr = wide ? 1.35 : 1, cyT = gy - (wide ? 100 : 92);
    for (let y = gy + 1; y > cyT; y--) { const p = (gy - y) / (gy - cyT), w = 5 + 9 * Math.pow(1 - p, 5) + 2 * (1 - p), x = tx + Math.sin(p * 5) * 4 - 3; R(g, x - w / 2, y, w, 1, '#2a1620'); R(g, x - w / 2, y, 1.6, 1, '#6a3a42'); if (hash(1, y) > 150) R(g, x, y, 2, 1, '#120a12'); }
    [[-1, 30], [1, 18], [-1, 6]].forEach(([d, up]) => { for (let i = 0; i < 26 * cr; i++) R(g, tx - 2 + d * i, cyT + 34 - up * .4 - i * .55, 3, 3 - i / 14, '#2a1620'); });
    const clumps = []; for (let i = 0; i < 74; i++) { const a = hash(i, 71) / 256 * 6.283, d = Math.sqrt(hash(i, 72) / 256); clumps.push([tx - 6 * cr + Math.cos(a) * d * 50 * cr, cyT + 2 + Math.sin(a) * d * 27 * cr, (6 + hash(i, 73) % 6) * cr]); }
    clumps.sort((p, q) => q[1] - p[1]);
    ['#4d0b18', '#8f1420', '#c81e29', '#ee4642'].forEach((c, L) => clumps.forEach(([x, y, r], i) => { if (L === 3 && y > cyT + 8) return; const q = Math.round(r * [1.15, 1, .74, .4][L]); disc(g, Math.round(x - L * 1.1), Math.round(y - L * 1.7 + 2), q, c, (a, e, d) => d < .6 || hash(a, e + L * 50) > 110); }));
    for (let i = 0; i < 80; i++) R(g, tx - 60 + hash(i, 81) / 256 * 95, gy - 1 + hash(i, 82) % 5, hash(i, 83) > 128 ? 2 : 1, 1, hash(i, 84) > 100 ? '#c81e29' : '#8f1420');
    this.w = [cx + 9, b - 76]; this.t = [tx, cyT];
  },
  tick(g, W, H, t) {
    if (hash(t >> 3, 2) > 215) { R(g, this.w[0], this.w[1], 3, 5, '#ffd27a'); }
    for (let i = 0; i < 34; i++) { const sp = .25 + hash(i, 1) / 700, life = (t * sp + hash(i, 3)) % (H * .9), x = this.t[0] + 30 - hash(i, 4) / 256 * 90 - life * .55 + Math.sin((t + i * 9) * .09) * 4; R(g, ((x % W) + W) % W, this.t[1] - 10 + life, i % 3 ? 2 : 1, 1, i % 4 ? '#e2383b' : '#ff7d6e'); }
    for (let i = 0; i < 4; i++) { const x = (t * .35 + i * 23) % (W + 30) - 15, y = H * .36 + i * 5 + Math.sin(t * .05 + i) * 4, u = (t >> 2) + i & 1; R(g, x, y, 1, 1, '#101828'); R(g, x - 2, y - u, 2, 1, '#101828'); R(g, x + 1, y - u, 2, 1, '#101828'); }
  }
};

/* ---------- the rooms ---------- */
const mid = W => Math.round((W - (W > 200 ? 0 : 0)) / 2);
const scenes = {
  outside,
  hall: { h: 92, build(g, W, H) {
    const fl = H - 14; roomShell(g, W, H, fl);
    for (let x = 8; x < W; x += 58) pillar(g, x, fl);
    for (let x = 31, i = 0; x < W; x += 58, i++) if (i % 2 === 0) banner(g, x, 14, 32); else { R(g, x - 3, 14, 18, 34, '#10151f'); R(g, x - 1, 18, 14, 28, '#4f7791'); R(g, x + 1, 16, 10, 2, '#4f7791'); R(g, x + 3, 22, 6, 6, '#e9ead6'); R(g, x + 5, 14, 2, 34, '#10151f'); R(g, x - 1, 30, 14, 1, '#10151f'); }
    R(g, 0, fl + 2, W, 5, '#8f1420'); R(g, 0, fl + 2, W, 1, '#d3323a'); R(g, 0, fl + 6, W, 1, '#f0b45a');
    for (let x = 30; x < W - 30; x += 116) { const y = fl - 12; R(g, x + 26, y, 44, 3, '#94664a'); R(g, x + 26, y + 3, 44, 1, '#3d251d'); R(g, x + 30, y + 4, 3, 8, '#6a4530'); R(g, x + 63, y + 4, 3, 8, '#6a4530'); R(g, x + 36, y - 4, 4, 4, '#b98a4a'); R(g, x + 50, y - 5, 3, 5, '#d8dfe4'); }
  }, tick(g, W, H, t) { const fl = H - 14; for (let x = 12; x < W; x += 58) torch(g, x - 1, 36, t + x); for (let x = 86; x < W + 20; x += 116) { back(g, x - 18, fl - 25, x % 3 ? '#6d3b2a' : '#d6b36a', x % 2 ? '#31527a' : '#7d101b', (t >> 3) & 1); } } },

  pc: { h: 82, build(g, W, H) {
    const fl = H - 12, c = mid(W); roomShell(g, W, H, fl); banner(g, c - 59, 12, 28); banner(g, c + 46, 12, 28);
    if (W > 170) { pillar(g, 6, fl); }
    R(g, c - 44, fl - 22, 88, 4, '#7a4c36'); R(g, c - 44, fl - 22, 88, 1, '#ad7853'); R(g, c - 44, fl - 18, 88, 2, '#3d251d'); [-41, 37].forEach(d => { R(g, c + d, fl - 16, 4, 16, '#543225'); });
    [-36, -13, 13].forEach((d, i) => { const w = i === 1 ? 26 : 22; R(g, c + d - (i === 2 ? 1 : 0), fl - 43, w, 17, '#0a0d14'); R(g, c + d + w / 2 - 2, fl - 26, 4, 4, '#0a0d14'); });
    R(g, c + 24, fl - 14, 11, 14, '#0c1018'); R(g, c + 24, fl - 14, 11, 1, '#46546c');
  }, tick(g, W, H, t) {
    const fl = H - 12, c = mid(W); glow(g, c, fl - 34, 44, '220,60,60', .22);
    const scr = (x, w, k) => { R(g, x, fl - 42, w, 15, ['#421227', '#7c1a2b', '#421227'][k]); R(g, x, fl - 33, w, 6, '#1d1326'); for (let i = 0; i < 4; i++) R(g, x + ((i * 9 + t * (k === 1 ? .5 : .2)) % (w - 3)), fl - 36 + i % 2, 3, 4, '#2b1a35'); };
    scr(c - 35, 20, 0); scr(c - 12, 24, 1); scr(c + 13, 20, 2);
    if (t % 16 < 4) { R(g, c + 4, fl - 37, 3, 2, '#ffe2a0'); } R(g, c - 1, fl - 36, 3, 1, '#fff'); R(g, c, fl - 37, 1, 3, '#fff'); R(g, c + 15, fl - 40, 9, 1, '#ffb7a8'); R(g, c + 15, fl - 38, 6, 1, '#ffb7a8'); R(g, c - 33, fl - 40, 6, 6, '#e05a4a');
    [0, 5].forEach((d, i) => { R(g, c + 27, fl - 12 + d, 5, 4, (t >> 2) + i & 1 ? '#f04a48' : '#a31621'); });
    back(g, c - 4, fl - 29, '#2d1b1b', '#33415a', (t >> 4) & 1);
    R(g, c - 9, fl - 24, 18, 22, '#8f1420'); R(g, c - 9, fl - 24, 2, 22, '#d3323a'); R(g, c + 7, fl - 24, 2, 22, '#5a0c15'); R(g, c - 9, fl - 27, 3, 4, '#f0b45a'); R(g, c + 6, fl - 27, 3, 4, '#f0b45a'); R(g, c - 5, fl - 20, 10, 10, '#a31621'); R(g, c - 1, fl - 18, 2, 6, '#f0b45a'); R(g, c - 1, fl - 3, 2, 3, '#0a0d14'); R(g, c - 7, fl - 1, 14, 2, '#0a0d14');
  } },

  console: { h: 82, build(g, W, H) {
    const fl = H - 12, c = mid(W); roomShell(g, W, H, fl);
    R(g, c - 29, 10, 58, 34, '#07090e'); R(g, c - 29, 10, 58, 1, '#46546c'); R(g, c - 26, fl - 15, 52, 8, '#543225'); R(g, c - 26, fl - 15, 52, 1, '#ad7853');
    const lx = c + 42; R(g, lx, fl - 40, 2, 40, '#b98a4a'); R(g, lx - 4, fl - 1, 10, 1, '#b98a4a'); for (let i = 0; i < 9; i++) R(g, lx - 3 - i / 2, fl - 48 + i, 8 + i, 1, '#f5c56a');
    crate(g, c - 60, fl - 13, 13); crate(g, c - 57, fl - 23, 10); R(g, c - 54, fl - 28, 4, 5, '#4f7a4a'); R(g, c - 56, fl - 32, 8, 5, '#6b9a55');
    R(g, 0, fl + 3, W, 6, '#4b1824');
  }, tick(g, W, H, t) {
    const fl = H - 12, c = mid(W), hit = t % 30 < 5; glow(g, c + 43, fl - 40, 26, '245,190,90', .3); glow(g, c, 30, 40, '120,170,210', .2);
    R(g, c - 27, 12, 54, 30, '#3f6f8d'); R(g, c - 27, 24, 54, 8, '#7ba7ad'); R(g, c - 27, 32, 54, 10, '#6a4a3c'); R(g, c - 27, 32, 54, 1, '#b98a5a');
    R(g, c - 25, 14, 21, 3, '#1a0d12'); R(g, c + 4, 14, 21, 3, '#1a0d12'); R(g, c - 24, 15, 19 - (t >> 4) % 12, 1, '#ffd15a'); R(g, c + 5, 15, 14, 1, '#ffd15a');
    const a = c - 13 + (hit ? 5 : (t >> 3) % 3), b = c + 7 + (hit ? 3 : 0);
    [[a, '#e3323a', 1], [b, '#f2efe2', -1]].forEach(([x, k, d]) => { R(g, x + 1, 21, 4, 4, '#d9a27e'); R(g, x + 1, 20, 4, 2, '#1a0d12'); R(g, x, 25, 6, 6, k); R(g, x, 31, 2, 6, k); R(g, x + 4, 31, 2, 6, k); R(g, d > 0 ? x + 6 : x - 3, 26, 3, 2, '#d9a27e'); }); if (hit) { R(g, c + 5, 24, 5, 5, '#fff'); R(g, c + 3, 26, 9, 1, '#ffd15a'); }
    [['#c98b3e', '#31527a'], ['#20161c', '#a31621'], ['#7a3b28', '#4f7a4a'], ['#e0d3b4', '#54407a']].forEach(([h, s], i) => back(g, c - 25 + i * 14, fl - 25, h, s, ((t >> 3) + i) % 4 === 0 ? 1 : 0));
    R(g, c - 36, fl - 14, 72, 15, '#6b1a26'); R(g, c - 36, fl - 14, 72, 2, '#a3303a'); R(g, c - 36, fl - 2, 72, 3, '#3b0d16'); [-12, 12].forEach(d => R(g, c + d, fl - 12, 1, 10, '#3b0d16')); [-40, 34].forEach(d => { R(g, c + d, fl - 18, 6, 19, '#7f2330'); R(g, c + d, fl - 18, 6, 2, '#b43c46'); });
  } },

  sim: { h: 82, build(g, W, H) {
    const fl = H - 12, c = mid(W); roomShell(g, W, H, fl); R(g, c - 48, 6, 96, 42, '#07090e'); R(g, c - 48, 6, 96, 1, '#46546c');
    [[0, '#d3323a'], [7, '#d8dfe4'], [14, '#d3323a']].forEach(([y, k]) => { [-60, 51].forEach(d => { R(g, c + d, fl - 7 - y, 9, 7, k); R(g, c + d + 3, fl - 6 - y, 3, 5, '#0a0d14'); R(g, c + d, fl - 7 - y, 9, 1, '#ffffff55'); }); });
  }, tick(g, W, H, t) {
    const fl = H - 12, c = mid(W), T = 8, X = c - 46, w = 92; glow(g, c, 30, 52, '150,190,210', .2);
    R(g, X, T, w, 15, '#86a9b8'); R(g, X, T + 9, w, 6, '#cdd0c0'); for (let i = 0; i < w; i += 2) R(g, X + i, T + 12 - (Math.sin(i * .16 + t * .01) + 1) * 2.4, 2, 5, '#4a6475');
    for (let y = 0; y < 23; y++) { const z = 1 / (y + 2), rw = 3 + y * 1.75, bend = Math.sin(t * .025) * (23 - y) * (23 - y) * .045, s = Math.sin(z * 90 + t * .55) > 0, x = c + bend; R(g, X, T + 15 + y, w, 1, s ? '#33503f' : '#3d5c47'); const l = Math.max(X, x - rw), r = Math.min(X + w, x + rw); R(g, l, T + 15 + y, r - l, 1, '#39404f'); const e = 1 + y * .16; if (x - rw > X) R(g, x - rw, T + 15 + y, e, 1, s ? '#e3323a' : '#f2efe2'); if (x + rw < X + w) R(g, x + rw - e, T + 15 + y, e, 1, s ? '#e3323a' : '#f2efe2'); if (s) R(g, x, T + 15 + y, 1 + y * .06, 1, '#f2efe2'); }
    [-16, 15].forEach(d => R(g, c + d, T, 1, 38, '#07090e'));
    const x = c - 20, y = fl, b = (t >> 1) & 1; // side-on racing rig
    R(g, x - 12, y - 3, 58, 3, '#5d6c84'); R(g, x - 12, y - 3, 58, 1, '#a6b5c8'); for (let i = 0; i < 24; i++) R(g, x - 9 - i * .3, y - 5 - i, 7, 1, i > 18 ? '#d3323a' : '#a31621'); R(g, x - 8, y - 8, 22, 5, '#a31621'); R(g, x - 8, y - 8, 22, 1, '#e3454a');
    R(g, x - 4, y - 21 - b, 10, 13, '#d8dfe4'); R(g, x - 4, y - 21 - b, 2, 13, '#fff'); R(g, x + 1, y - 21 - b, 2, 13, '#d3323a'); R(g, x + 4, y - 11, 20, 4, '#31425c'); R(g, x + 21, y - 10, 4, 7, '#31425c'); R(g, x + 24, y - 5, 5, 2, '#0a0d14');
    R(g, x + 4, y - 18 - b, 14, 3, '#d8dfe4'); R(g, x + 18, y - 22 + (b ? 1 : 0), 2, 10, '#0a0d14'); R(g, x + 20, y - 17, 12, 2, '#5d6c84'); R(g, x + 30, y - 17, 3, 14, '#5d6c84');
    disc(g, x + 1, y - 26 - b, 5, '#d3323a'); R(g, x + 1, y - 28 - b, 6, 3, '#10131c'); R(g, x + 3, y - 28 - b, 2, 1, '#9fd0e4'); R(g, x - 3, y - 30 - b, 5, 1, '#ff8a7e');
  } },

  vr: { h: 82, build(g, W, H) {
    const fl = H - 12, c = mid(W); R(g, 0, 0, W, H, '#12080f'); for (let x = -W; x < W * 2; x += 14) { for (let y = fl; y < H; y++) R(g, c + (x - c) * (1 + (y - fl) * .09), y, 1, 1, '#a31621'); } R(g, 0, fl, W, 1, '#f04a48'); R(g, 0, fl + 5, W, 1, '#a31621');
    for (let x = (c % 14); x < W; x += 14) R(g, x, 0, 1, fl, '#2f0d18'); for (let y = fl - 12; y > 0; y -= 14) R(g, 0, y, W, 1, '#2f0d18');
    R(g, c - 24, fl - 1, 48, 4, '#3b4964'); R(g, c - 24, fl - 1, 48, 1, '#ff9a8c'); R(g, c - 20, fl + 3, 40, 2, '#1b2435');
  }, tick(g, W, H, t) {
    const fl = H - 12, c = mid(W), sw = (t >> 2) % 6, up = sw < 3; glow(g, c, fl - 20, 46, '240,60,70', .24);
    // a voxel wyrm circles the player
    for (let i = 13; i >= 0; i--) { const a = t * .07 - i * .3, x = c + Math.cos(a) * Math.min(52, W * .36), y = 26 + Math.sin(a * 2) * 13, s = i ? 7 - i * .38 : 10; R(g, x - s / 2, y - s / 2, s, s, i % 2 ? '#a31621' : '#e3323a'); R(g, x - s / 2, y - s / 2, s, 1, '#ff9a8c'); if (!i) { R(g, x - 3, y - 2, 2, 2, '#ffe2a0'); R(g, x + 2, y - 2, 2, 2, '#ffe2a0'); R(g, x - 4, y - 8, 2, 3, '#ff9a8c'); R(g, x + 3, y - 8, 2, 3, '#ff9a8c'); } }
    const y = fl - 2; R(g, c - 5, y - 11, 4, 11, '#31425c'); R(g, c + 2, y - 11, 4, 11, '#253247'); R(g, c - 6, y - 1, 5, 2, '#e6e4d6'); R(g, c + 2, y - 1, 5, 2, '#e6e4d6'); R(g, c - 6, y - 25, 13, 15, '#d8dfe4'); R(g, c - 6, y - 25, 3, 15, '#fff'); R(g, c - 1, y - 21, 4, 4, '#d3323a');
    R(g, c - 4, y - 34, 9, 9, '#c98d6d'); R(g, c - 5, y - 36, 11, 4, '#20161c'); R(g, c - 5, y - 32, 11, 5, '#0a0d14'); R(g, c - 3, y - 31, 7, 1, '#f04a48');
    R(g, c - 12, y - 24, 6, 3, '#d8dfe4'); R(g, c - 14, y - 28, 3, 6, '#c98d6d');
    if (up) { R(g, c + 7, y - 26, 6, 3, '#d8dfe4'); R(g, c + 12, y - 31, 3, 6, '#c98d6d'); for (let i = 0; i < 20; i++) R(g, c + 13 + i * .5, y - 32 - i, 2, 1, i % 5 ? '#fff' : '#ffb7a8'); } else { R(g, c + 7, y - 23, 8, 3, '#d8dfe4'); R(g, c + 15, y - 23, 3, 3, '#c98d6d'); R(g, c + 18, y - 24, 22, 2, '#fff'); R(g, c + 18, y - 22, 22, 1, '#ffb7a8'); }
  } },

  counter: { h: 100, build(g, W, H) {
    const fl = H - 8, c = mid(W); roomShell(g, W, H, fl);
    const from = W > 200 ? 18 : 4, to = W - 20;
    [16, 34].forEach((y, r) => { R(g, from, y + 10, to - from, 2, '#7a4c36'); R(g, from, y + 12, to - from, 1, '#2b1712'); for (let x = from + 3; x < to - 6; x += 9) { if (Math.abs(x - c) < 16) continue; const k = hash(x, r), col = ['#a31621', '#4f7791', '#b98a4a', '#4f7a4a', '#d8dfe4'][k % 5]; if (k % 3) { R(g, x + 1, y + 3, 5, 7, col); R(g, x + 2, y, 3, 3, '#a9b4c2'); R(g, x + 1, y + 4, 1, 5, '#ffffff66'); } else { R(g, x, y + 4, 7, 6, '#8d6a42'); R(g, x, y + 4, 7, 1, '#d3a968'); } } });
  }, tick(g, W, H, t) {
    const fl = H - 8, c = mid(W); [c - 48, c + 46].forEach(x => torch(g, x, 58, t + x)); glow(g, c, 50, 40, '240,170,80', .16);
    const y = 34 + ((t >> 4) & 1), bl = t % 50 < 3; // the keeper
    R(g, c - 13, y + 20, 26, 26, '#4a1822'); R(g, c - 13, y + 20, 3, 26, '#7d2430'); R(g, c + 9, y + 20, 4, 26, '#2c0d15'); R(g, c - 8, y + 2, 16, 18, '#d6a07e'); R(g, c + 5, y + 2, 3, 18, '#ab7358'); R(g, c - 10, y - 4, 20, 7, '#5b1a26'); R(g, c - 7, y - 8, 14, 4, '#5b1a26'); R(g, c - 10, y - 4, 20, 1, '#a3303a'); R(g, c - 10, y + 2, 20, 2, '#f0b45a');
    R(g, c - 5, y + 8, 3, bl ? 1 : 3, '#1a0d12'); R(g, c + 2, y + 8, 3, bl ? 1 : 3, '#1a0d12'); R(g, c - 6, y + 6, 5, 1, '#e6e4d6'); R(g, c + 1, y + 6, 5, 1, '#e6e4d6'); R(g, c - 1, y + 10, 3, 4, '#c48467'); R(g, c - 9, y + 14, 18, 9, '#e6e4d6'); R(g, c - 7, y + 23, 14, 5, '#e6e4d6'); R(g, c - 4, y + 28, 8, 4, '#c9c5b2'); R(g, c - 3, y + 16, 6, 1, '#8c5a48'); R(g, c + 5, y + 14, 4, 9, '#c9c5b2');
    R(g, 0, 78, W, H - 78, '#6a4530'); R(g, 0, 76, W, 5, '#a8734f'); R(g, 0, 76, W, 1, '#d79e70'); R(g, 0, 81, W, 1, '#2b1712'); for (let x = 6; x < W; x += 24) { R(g, x, 85, 18, 20, '#593826'); R(g, x, 85, 18, 1, '#2b1712'); }
    R(g, c + 22, 69, 9, 7, '#b98a4a'); R(g, c + 22, 69, 9, 1, '#ffe2a0'); R(g, c + 31, 71, 2, 3, '#b98a4a'); R(g, c + 23, 66 - (t >> 3) % 3, 2, 1, '#e6e4d6'); R(g, c + 27, 64 - (t >> 3) % 4, 2, 1, '#e6e4d6'); R(g, c - 32, 72, 8, 4, '#f0b45a'); R(g, c - 30, 70, 4, 2, '#f0b45a'); R(g, c - 31, 73, 1, 2, '#fff');
  } },

  cup: { h: 84, build(g, W, H) {
    const fl = H - 8, c = mid(W); roomShell(g, W, H, fl); for (let x = c - 42; x > -14; x -= 44) banner(g, x, 8, 34); for (let x = c + 30; x < W; x += 44) banner(g, x, 8, 34);
    R(g, c - 22, fl - 6, 44, 6, '#3b4964'); R(g, c - 22, fl - 6, 44, 1, '#8296b3'); R(g, c - 14, fl - 16, 28, 10, '#313d55'); R(g, c - 14, fl - 16, 28, 1, '#8296b3'); R(g, c + 8, fl - 15, 6, 9, '#1b2435');
  }, tick(g, W, H, t) {
    const fl = H - 8, c = mid(W); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,214,140,.055)'; g.beginPath(); g.moveTo(c - 3 - i * 2, 0); g.lineTo(c + 3 + i * 2, 0); g.lineTo(c + 14 + i * 5, fl); g.lineTo(c - 14 - i * 5, fl); g.fill(); }
    const y = fl - 48; R(g, c - 11, y, 22, 3, '#ffd98c'); for (let i = 0; i < 16; i++) { const w = 20 - (i > 8 ? (i - 8) * 2 : 0); R(g, c - w / 2, y + 3 + i, w, 1, '#d99a35'); R(g, c - w / 2 + 2, y + 3 + i, 3, 1, '#fff0bd'); R(g, c + w / 2 - 4, y + 3 + i, 4, 1, '#94571f'); }
    [-1, 1].forEach(d => { R(g, d < 0 ? c - 16 : c + 11, y + 3, 5, 2, '#d99a35'); R(g, d < 0 ? c - 16 : c + 14, y + 3, 2, 8, '#d99a35'); R(g, d < 0 ? c - 14 : c + 9, y + 10, 5, 2, '#d99a35'); }); R(g, c - 2, y + 19, 4, 7, '#d99a35'); R(g, c - 7, y + 26, 14, 3, '#ffd98c'); R(g, c - 9, y + 29, 18, 3, '#94571f'); R(g, c - 3, y + 6, 6, 7, '#c81e29'); R(g, c - 2, y + 13, 4, 2, '#c81e29');
    for (let i = 0; i < 9; i++) { const a = (t * .3 + i * 11) % 60; R(g, c - 18 + hash(i, 9) % 36 + Math.sin(a * .2) * 2, fl - 6 - a, 1, 1, '#ffd98c'); } const k = t % 24; if (k < 6) { R(g, c - 7, y + 4, 1, 5, '#fff'); R(g, c - 9, y + 6, 5, 1, '#fff'); }
  } },

  metro: { h: 104, build(g, W, H) {
    const pl = H - 22; G.platform = pl; R(g, 0, 0, W, H, '#18202e'); for (let y = 0; y < pl; y += 5) for (let x = (y % 2) * -5; x < W; x += 10) { const v = hash(x + 50, y); R(g, x, y, 9, 4, v > 190 ? '#c4cabf' : v > 60 ? '#b1bab3' : '#9aa6a3'); }
    R(g, 0, 0, W, 6, '#0a0e15'); R(g, 0, 17, W, 3, '#a31621'); R(g, 0, pl - 14, W, 14, '#6f7d82');
    const sg = (x, w) => { R(g, x, 8, w, 20, '#0a0d14'); R(g, x + 1, 9, w - 2, 18, '#a31621'); R(g, x + 1, 9, w - 2, 1, '#e3454a'); }; const c = mid(W); sg(c - 50, 100);
    g.fillStyle = '#fff'; g.font = '16px "Pixelify Sans",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Old Town', c, 19);
    R(g, 0, pl, W, H - pl, '#3a4250'); R(g, 0, pl, W, 2, '#8d99a5'); R(g, 0, pl + 2, W, 2, '#e8b33c'); for (let x = 0; x < W; x += 12) R(g, x, pl + 5, 1, H, '#2a313d');
  }, tick(g, W, H, t) {
    const pl = H - 22, len = 330, cyc = 420, k = t % cyc, x0 = W + 30 - k * (k < 60 ? 7 : 7) + (0); const x = Math.round(x0);
    if (x > -len) for (let car = 0; car < 3; car++) { const q = x + car * 110; if (q > W || q < -110) continue; R(g, q, pl - 42, 108, 40, '#c81e29'); R(g, q, pl - 42, 108, 2, '#f2605c'); R(g, q, pl - 14, 108, 8, '#e6e4d6'); R(g, q, pl - 6, 108, 4, '#2b0d14'); for (let i = 0; i < 6; i++) { const wx = q + 6 + i * 17; if (i % 3 === 1) { R(g, wx, pl - 38, 13, 34, '#8f1420'); R(g, wx + 6, pl - 38, 1, 34, '#4d0b18'); R(g, wx + 2, pl - 35, 3, 12, '#ffe2a0'); R(g, wx + 8, pl - 35, 3, 12, '#ffe2a0'); } else { R(g, wx, pl - 36, 13, 14, '#ffe2a0'); R(g, wx, pl - 36, 13, 2, '#fff6d8'); if ((i + car) % 2) { R(g, wx + 4, pl - 30, 5, 8, '#4a2a35'); R(g, wx + 4, pl - 33, 4, 4, '#6b4036'); } } } }
  } }
};
return { R, hash, sprite, disc, glow, bricks, torch, banner, pillar, HERO, HP, scenes, SKY, G };
})();
