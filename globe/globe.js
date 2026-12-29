/* The Overworld globe. Regions come from worlds.js; anything without a page stays under clouds. */
{
const $ = s => document.querySelector(s), WORLDS = window.WORLDS, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rad = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) % 1000 / 1000; };
const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
const TILT = 42; // each region is turned up towards the horizon, so it is seen standing, not from above
let pushed = false, at = -1, ready = false, frame = null, zoom = 0, zoomTo = 0;
let yaw = 0, pitch = -.5, vyaw = 0, goal = null, drag = null, turned = 0;

/* ---------- the card ---------- */
function face(i, force) {
  if (i === at && !force) return; at = i; const w = WORLDS[i], open = !!w.page;
  document.body.dataset.at = open ? w.id : 'clouds';
  $('#name').textContent = open ? w.name : 'Under the clouds'; $('#line').textContent = open ? w.line : 'Something is stirring in there. Tap the clouds for a peek. It unlocks later.';
  const b = open ? World.best(w.save) : 0, d = open ? World.daily.get(w.goals) : {}, n = open ? World.load(w.goals + '.goals', []).length : 0; $('#best').textContent = b ? `Best ${b.toLocaleString('en')}${d.streak > 1 ? `  ·  ${d.streak} days in a row` : ''}` : '';
  $('#pips').innerHTML = open ? Array.from({ length: w.of }, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('') : ''; $('#pips').title = open ? `${n} of ${w.of} goals done` : ''; $('#enter').disabled = !open; $('#enter').textContent = open ? 'Enter' : 'Not open yet';
}
const go = i => { i = (i + WORLDS.length) % WORLDS.length; goal = { yaw: -WORLDS[i].lon * rad, pitch: (WORLDS[i].lat - TILT) * rad }; vyaw = 0; if (!ready) face(i); };

/* ---------- in and out of a world ---------- */
function enter() {
  const w = WORLDS[at]; if (!w?.page || frame) return;
  World.music.stop(); World.note(330, .6, 'sine', .08, 700); World.hit(300, .7, .12, 2600); zoomTo = 1; const p = $('#portal'); p.hidden = false; frame = document.createElement('iframe'); frame.title = w.name; frame.allow = 'autoplay'; frame.src = w.page; p.append(frame);
  const f = frame; setTimeout(() => { if (frame !== f) return; p.classList.add('open'); setTimeout(() => { if (frame === f) { $('#hub').inert = true; $('#hub').style.visibility = 'hidden'; f.focus(); } }, 600); }, still ? 0 : 620);
  if (location.hash.slice(1) !== w.id) { pushed = true; location.hash = w.id; }
}
function leave() {
  if (!frame) return; const p = $('#portal'), f = frame; frame = null; zoomTo = 0; $('#hub').inert = false; $('#hub').style.visibility = ''; World.refresh(); World.music.play('globe'); p.classList.remove('open'); setTimeout(() => { f.remove(); if (!frame) p.hidden = true; }, 580); face(at, true); $('#enter').focus({ preventScroll: true });
}
addEventListener('message', e => { if (frame && e.source === frame.contentWindow && e.data === 'globe') { if (pushed) history.back(); else if (location.hash) location.hash = ''; pushed = false; setTimeout(leave, 60); } });
const route = () => { const i = WORLDS.findIndex(w => w.id && w.id === location.hash.slice(1)); if (i < 0) leave(); else if (!frame) { go(i); face(i); enter(); } };
addEventListener('hashchange', route);
$('#enter').onclick = enter; $('#prev').onclick = () => go((goal ? near(goal.yaw) : at) - 1); $('#next').onclick = () => go((goal ? near(goal.yaw) : at) + 1);
addEventListener('keydown', e => { if (frame) return; if (e.key === 'ArrowLeft') $('#prev').click(); if (e.key === 'ArrowRight') $('#next').click(); });
const near = y => { let b = 0, d = 9; WORLDS.forEach((w, i) => { const q = Math.abs(wrap(-w.lon * rad - y)); if (q < d) { d = q; b = i; } }); return b; };

/* ---------- the planet ---------- */
const V = THREE.Vector3, vec = (lat, lon, r = 1) => new V(Math.sin(lon * rad) * Math.cos(lat * rad) * r, Math.sin(lat * rad) * r, Math.cos(lon * rad) * Math.cos(lat * rad) * r);
WORLDS.forEach(w => { w.c = vec(w.lat, w.lon); w.e = new V(Math.cos(w.lon * rad), 0, -Math.sin(w.lon * rad)); w.n = w.c.clone().cross(w.e); });
const pixelTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; return t; };

/* surface colours: blocky around the Keep, smooth and glossy around AquaOS, bare rock under the clouds */
function surface() {
  const W = 816, H = 408, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const nz = (x, y, z) => Math.sin(x * 7 + y * 3) * .4 + Math.sin(y * 9 - z * 5) * .35 + Math.sin(z * 11 + x * 6) * .25;
  const SEA = { 'crimson-keep': [30, 62, 104], 'aqua-os': [22, 160, 224], rest: [62, 110, 176] };
  const cosR = [], sinR = []; for (let i = 0; i < W; i++) { const l = (i / W - .5) * Math.PI * 2; cosR.push(Math.cos(l)); sinR.push(Math.sin(l)); }
  const at = (i, j) => { const lat = (.5 - j / H) * Math.PI, c = Math.cos(lat); return [sinR[i % W] * c, Math.sin(lat), cosR[i % W] * c]; }, arc = (c, x, y, z) => Math.acos(clamp(x * c.x + y * c.y + z * c.z, -1, 1)), tint = WORLDS.map(w => SEA[w.id] || SEA.rest), sea = [0, 0, 0];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const p = at(i, j), x = p[0], y = p[1], z = p[2]; let k = 0, best = 9, tw = 0; sea[0] = sea[1] = sea[2] = 0;
    for (let q = 0; q < WORLDS.length; q++) { const a = arc(WORLDS[q].c, x, y, z), e = Math.exp(-a * 7), c = tint[q]; if (a < best) { best = a; k = q; } tw += e; sea[0] += c[0] * e; sea[1] += c[1] * e; sea[2] += c[2] * e; } sea[0] /= tw; sea[1] /= tw; sea[2] /= tw;
    let col = sea; const id = WORLDS[k].id;
    if (best < .74) {
      if (id === 'crimson-keep') { const q = 5, bi = Math.floor(i / q), bj = Math.floor(j / q), [X, Y, Z] = at(bi * q + 2, bj * q + 2), a = arc(WORLDS[k].c, X, Y, Z) + nz(X, Y, Z) * .05, v = hash(bi, bj); col = a < .4 ? (v > .8 ? [47, 66, 82] : v > .3 ? [36, 52, 70] : [29, 43, 60]) : a < .435 ? [92, 112, 128] : a < .5 ? [44, 84, 122] : a < .62 && v > .9 ? [48, 86, 128] : sea; if (a < .37 && v > .93) col = [168, 28, 38]; }
      else { const n0 = nz(x, y, z); if (id === 'aqua-os') { const a = best + n0 * .045; col = a < .36 ? mix([112, 214, 46], [58, 168, 34], clamp((n0 + 1) / 2, 0, 1)) : a < .4 ? [255, 240, 190] : mix([96, 240, 232], sea, clamp((a - .4) / .2, 0, 1)); } else { const a = best + n0 * .06; col = a < .36 ? mix([150, 164, 190], [120, 136, 168], (n0 + 1) / 2) : mix([112, 150, 200], sea, clamp((a - .36) / .16, 0, 1)); } }
    }
    const o = (j * W + i) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

function build() {
  const cv = $('#globe'), R3 = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power' }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 50), planet = new THREE.Group(); scene.add(planet);
  R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFShadowMap; R3.shadowMap.autoUpdate = false;
  scene.add(new THREE.HemisphereLight('#eaf6ff', '#6f86b4', .84)); const sun = new THREE.DirectionalLight('#fff4de', .78); sun.position.set(-2.6, 3, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 9 }); sun.shadow.bias = -.002; scene.add(sun);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 44), new THREE.MeshPhongMaterial({ map: surface(), shininess: 22, specular: '#3a5c70' }));
  /* moving light on the water: only where the map is sea-blue */
  const wave = { value: 0 }; ball.material.onBeforeCompile = s => { s.uniforms.uT = wave; s.fragmentShader = 'uniform float uT;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float sea = smoothstep(.2, .34, diffuseColor.b - diffuseColor.r); vec2 q = vUv * vec2(150., 75.); float w1 = sin(q.x + sin(q.y * 1.3 + uT * .7) * 1.6 + uT * .5), w2 = sin(q.y * 1.7 + sin(q.x * .8 - uT * .6) * 1.7); diffuseColor.rgb += sea * vec3(.75, .95, 1.) * pow(max(0., 1. - abs(w1 + w2) * .8), 5.) * .17;'); };
  const air = new THREE.Mesh(new THREE.SphereGeometry(1.17, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ float a = pow(clamp(-dot(n, v) * 1.75, 0., 1.), 3.2); gl_FragColor = vec4(vec3(.5, .8, 1.) * a * .75, a); }' })); scene.add(air); ball.rotation.y = -Math.PI / 2; ball.receiveShadow = true; planet.add(ball);

  const flat = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o }), facet = c => new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 4 }), gloss = (c, o) => new THREE.MeshPhongMaterial({ color: c, shininess: 110, specular: '#ffffff', ...o });
  const box = new THREE.BoxGeometry(1, 1, 1), orb = new THREE.SphereGeometry(1, 14, 10), spire = new THREE.ConeGeometry(.72, 1, 4), tube = new THREE.CylinderGeometry(1, 1, 1, 24), cone = new THREE.ConeGeometry(1, 1, 16); spire.rotateY(Math.PI / 4);
  /* stand a group on the surface, e and n are steps east and north of the region's centre */
  const stand = (w, e, n, up = 0) => { const q = new THREE.Group(), p = w.c.clone().addScaledVector(w.e, e).addScaledVector(w.n, n).normalize(); q.position.copy(p).multiplyScalar(.995 + up); q.quaternion.setFromUnitVectors(new V(0, 1, 0), p); planet.add(q); return q; };
  const put = (q, geo, mat, x, y, z, sx, sy = sx, sz = sx, shade = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = shade; m.receiveShadow = shade; q.add(m); return m; };
  const spin = [], live = new Set(), alive = q => { live.add(q); return q; };
  /* everything that never moves becomes one mesh per material: a few draws in place of hundreds */
  function bake(root) {
    const by = new Map(), gone = []; root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert();
    (function walk(o) { for (const c of o.children) { if (live.has(c)) continue; if (c.isMesh) { const k = c.material; if (!by.has(k)) by.set(k, []); by.get(k).push(c); gone.push(c); } walk(c); } })(root);
    by.forEach((list, mat) => {
      const parts = list.map(m => { const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); return q.applyMatrix4(inv.clone().multiply(m.matrixWorld)); }), geo = new THREE.BufferGeometry();
      for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(parts.reduce((s, q) => s + q.attributes[k].array.length, 0)); let at = 0; parts.forEach(q => { a.set(q.attributes[k].array, at); at += q.attributes[k].array.length; }); geo.setAttribute(k, new THREE.BufferAttribute(a, n)); }
      const m = new THREE.Mesh(geo, mat); m.castShadow = list[0].castShadow && !mat.transparent; m.receiveShadow = list[0].receiveShadow; root.add(m); live.add(m);
    }); gone.forEach(m => m.parent.remove(m));
  }

  const looks = {
    'crimson-keep'(w) {
      const stone = flat('#ffffff', { map: pixelTex(16, 16, g => { g.fillStyle = '#28334a'; g.fillRect(0, 0, 16, 16); for (let y = 0; y < 16; y += 4) for (let x = (y / 4 % 2) * -4; x < 16; x += 8) { g.fillStyle = ['#5a6c8a', '#4d5f7d', '#66799a'][Math.floor(hash(x + 9, y) * 3)]; g.fillRect(x, y, 7, 3); } }) }), roof = facet('#9c2a3c'), lit = new THREE.MeshBasicMaterial({ color: '#ffc04a' }), wood = flat('#4a2a33'), reds = ['#c81e29', '#ee4642', '#8f1420'].map(c => flat(c)), pine = facet('#2c4c5e');
      const k = stand(w, -.03, .02); k.scale.setScalar(1.45); const tower = (x, z, s, h, r) => { put(k, box, stone, x, h / 2, z, s, h, s); put(k, box, stone, x, h, z, s * 1.22, .018, s * 1.22); if (r) put(k, spire, roof, x, h + r / 2, z, s * 1.35, r, s * 1.35); for (let y = h * .45; y < h - .03; y += .075) put(k, box, lit, x, y, z + s / 2, .014, .03, .006, false); };
      put(k, box, flat('#33435a'), 0, .015, 0, .42, .05, .36); tower(0, -.05, .1, .36, .17); tower(-.13, .02, .08, .23, .13); tower(.13, .03, .08, .2, .12); tower(-.05, .1, .055, .15, .08); tower(.07, .11, .055, .13, .08); put(k, box, stone, 0, .06, .07, .28, .12, .06); put(k, box, flat('#0d1119'), .01, .045, .105, .05, .07, .01, false); put(k, box, reds[0], .0, .27, .003, .036, .09, .006, false);
      const tree = (e, n, s) => { const q = stand(w, e, n); put(q, box, wood, 0, .06 * s, 0, .03 * s, .14 * s, .03 * s); for (let i = 0; i < 26; i++) { const a = hash(i, 5) * 6.28, d = Math.sqrt(hash(i, 6)) * .105 * s, y = .15 + hash(i, 7) * .11; put(q, box, reds[i % 5 === 0 ? 2 : y > .2 ? 1 : 0], Math.cos(a) * d, y * s, Math.sin(a) * d, .062 * s); } };
      tree(.27, -.12, 1.5); tree(-.31, .1, .8); tree(-.23, -.2, .8); tree(.24, .22, .7);
      for (let i = 0; i < 17; i++) { const a = i * 2.4, d = .3 + hash(i, 1) * .07; if (Math.sin(a) < .15) continue; const q = stand(w, Math.cos(a) * d, Math.sin(a) * d * .95), h = .07 + hash(i, 2) * .05; put(q, spire, pine, 0, h * .5, 0, .06, h, .06); put(q, spire, pine, 0, h * .9, 0, .042, h * .8, .042); }
      const m = alive(new THREE.Group()); planet.add(m); const moon = flat('#efecd8', { emissive: '#8d8a78' }); for (let x = -2; x < 3; x++) for (let y = -2; y < 3; y++) for (let z = -2; z < 3; z++) if (x * x + y * y + z * z < 7) put(m, box, moon, x * .032, y * .032, z * .032, .032, .032, .032, false); m.position.copy(w.c).multiplyScalar(1.42).addScaledVector(w.e, -.42).addScaledVector(w.n, .12); bake(m); spin.push(t => m.rotation.y = t * .3);
      const wyrm = alive(new THREE.InstancedMesh(box, new THREE.MeshPhongMaterial({ color: '#ffb52e', emissive: '#c43a10', emissiveIntensity: .55, flatShading: true, shininess: 30 }), 15)); wyrm.frustumCulled = false; const nest = alive(stand(w, -.03, .02, .26)), o = new THREE.Object3D(); nest.add(wyrm);
      spin.push(t => { for (let i = 0; i < 15; i++) { const wing = i > 12, j = wing ? 3 : i, a = t * .85 - j * .125, r = .4 + Math.sin(t * .6 - j * .05) * .04, s = i ? .062 - j * .0036 : .084; o.position.set(Math.cos(a) * r, Math.sin(t * 1.9 - j * .42) * .05 + .1, Math.sin(a) * r); o.rotation.set(0, -a, 0); o.scale.set(s, s * .85, s * 1.1); if (wing) { const f = i === 13 ? 1 : -1, up = Math.sin(t * 7) * .6; o.rotation.z = up * f; o.translateX(f * .1); o.scale.set(.17, .012, .09); } o.updateMatrix(); wyrm.setMatrixAt(i, o.matrix); } wyrm.instanceMatrix.needsUpdate = true; });
    },
    'aqua-os'(w) {
      const glass = gloss('#7fd8ff', { transparent: true, opacity: .86, emissive: '#0c5f93', emissiveIntensity: .35 }), white = gloss('#ffffff'), leaf = gloss('#5fcf2a', { emissive: '#1f6a10', emissiveIntensity: .3 }), leaf2 = gloss('#9ae63e', { emissive: '#3c7a10', emissiveIntensity: .3 }), trunk = gloss('#b98a52'), lake = gloss('#35c9f2', { emissive: '#0b6fa8', emissiveIntensity: .4 }), film = gloss('#ffffff', { transparent: true, opacity: .34, depthWrite: false, emissive: '#9fe6ff', emissiveIntensity: .8 });
      const c = stand(w, .02, .05); c.scale.setScalar(1.45); const tw = (x, z, r, h) => { put(c, tube, glass, x, h / 2, z, r, h, r); put(c, orb, glass, x, h, z, r, r * .8, r); for (let y = .05; y < h; y += .055) put(c, tube, white, x, y, z, r * 1.07, .007, r * 1.07, false); };
      tw(0, 0, .05, .36); tw(-.12, .03, .042, .25); tw(.11, .02, .045, .21); tw(.05, .12, .034, .13); put(c, orb, film, -.05, .02, .16, .085, .075, .085, false); put(c, orb, leaf2, -.05, .02, .16, .045, .045, .045, false); put(c, tube, white, -.05, .008, .16, .09, .014, .09);
      const pond = stand(w, -.02, -.23); put(pond, orb, lake, 0, 0, 0, .13, .014, .085, false);
      [[-.24, -.1, 1], [-.29, .06, .8], [.24, -.08, 1.1], [.3, .08, .75], [.14, -.27, .8], [-.16, .27, .8], [.17, .27, .9], [-.17, -.27, .7]].forEach(([e, n, s], i) => { const q = stand(w, e, n); put(q, tube, trunk, 0, .035 * s, 0, .01 * s, .08 * s, .01 * s); put(q, orb, i % 2 ? leaf : leaf2, 0, .11 * s, 0, .058 * s); });
      [[-.17, .13, .24], [.2, .16, .2]].forEach(([e, n, h], i) => { const q = stand(w, e, n); put(q, cone, white, 0, h / 2, 0, .012, h, .012); const r = alive(new THREE.Group()); r.position.set(0, h, .016); q.add(r); for (let j = 0; j < 3; j++) { const b = put(r, orb, white, 0, .06, 0, .011, .062, .004); const p = new THREE.Group(); p.rotation.z = j * 2.094; p.add(b); r.add(p); } put(r, orb, white, 0, 0, 0, .015); bake(r); spin.push(t => r.rotation.z = t * (1.6 + i)); });
      const bubs = Array.from({ length: 6 }, (_, i) => { const q = stand(w, (hash(i, 3) - .5) * .7, (hash(i, 4) - .5) * .7); const m = alive(put(q, orb, film, 0, 0, 0, .02 + hash(i, 8) * .034, undefined, undefined, false)); return [m, i]; }); spin.push(t => bubs.forEach(([m, i]) => { m.position.y = .08 + (t * .045 + hash(i, 6)) % .5; }));
      const f = alive(new THREE.Group()), or = gloss('#ff8a1e', { emissive: '#a33c00', emissiveIntensity: .35 }); put(f, orb, or, 0, 0, 0, .06, .042, .03); const tail = alive(put(f, cone, gloss('#ffc65a'), -.075, 0, 0, .04, .06, .01)); tail.rotation.z = -Math.PI / 2; put(f, orb, white, .035, .012, .02, .013); put(f, orb, gloss('#0b2237'), .042, .012, .029, .007); put(f, cone, gloss('#ffc65a'), -.005, .045, 0, .025, .035, .008); const o = stand(w, 0, 0, .43); o.add(f); bake(f); const arch = stand(w, .03, .3); ['#ff5a5a', '#ffb52e', '#fff27a', '#7ed321', '#35b8f2', '#9a6bff'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(.4 - i * .013, .0068, 5, 36, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .62, depthWrite: false })); m.position.y = -.03; arch.add(m); }); spin.push(t => { const a = t * .55; f.position.set(Math.cos(a) * .27, Math.sin(t * 1.7) * .03, Math.sin(a) * .2); f.rotation.y = -a - Math.PI / 2; tail.rotation.y = Math.sin(t * 9) * .5; });
    }
  };
  /* clouds: one instanced mesh, and they scatter when poked */
  const puff = flat('#ffffff', { emissive: '#7f8fb4', emissiveIntensity: .5 }), bits = [], poke = WORLDS.map(() => 0), bolt = { v: 0 };
  const mark = pixelTex(16, 16, g => { g.fillStyle = '#fff6c9'; ['..xxxxxx..', '.xx....xx.', '.xx....xx.', '.......xx.', '.....xxx..', '....xx....', '....xx....', '..........', '....xx....', '....xx....'].forEach((r, y) => [...r].forEach((c, x) => c === 'x' && g.fillRect(x + 3, y + 3, 1, 1))); }), glyph = new THREE.SpriteMaterial({ map: mark, color: '#ffe9a0' }), dusk = facet('#2c3a63');
  WORLDS.forEach((w, k) => {
    if (looks[w.id]) return looks[w.id](w); const core = stand(w, 0, 0); for (let i = 0; i < 11; i++) { const a = i * 2.4, d = Math.sqrt(i / 11) * .24, h = .08 + hash(i, k + 3) * .17; put(core, k % 2 ? box : spire, dusk, Math.cos(a) * d, h / 2, Math.sin(a) * d, .07, h, .07); } const q = alive(new THREE.Sprite(glyph)); q.position.set(0, .36, 0); q.scale.setScalar(.2); core.add(q); spin.push(() => q.visible = k === at);
    for (let i = 0; i < 34; i++) { const a = i * 2.4, d = Math.sqrt(i / 34) * .43, s = .1 + hash(i, k) * .055 - d * .08; bits.push({ w, k, e: Math.cos(a) * d, n: Math.sin(a) * d, up: .1 + (.43 - d) * .24, s, i: i + k * 7 }); }
  });
  for (let i = 0; i < 7; i++) { const w = { c: vec(48 - (i % 2) * 96 + hash(i, 1) * 10, i * 52) }; w.e = new V(w.c.z, 0, -w.c.x).normalize(); w.n = w.c.clone().cross(w.e); for (let j = 0; j < 4; j++) bits.push({ w, k: -1, e: j * .06 - .09, n: hash(i, j) * .04, up: .13, s: [.035, .055, .05, .032][j], i }); }
  const sky = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), puff, bits.length); sky.frustumCulled = false; planet.add(alive(sky)); const ob = new THREE.Object3D(), Y = new V(0, 1, 0);
  spin.push(t => { bits.forEach((b, j) => { const o = b.k < 0 ? 0 : poke[b.k], far = 1 + o * 1.15; ob.position.copy(b.w.c).addScaledVector(b.w.e, b.e * far).addScaledVector(b.w.n, b.n * far).normalize(); ob.quaternion.setFromUnitVectors(Y, ob.position); ob.position.multiplyScalar(.995 + b.up * (1 - o * .3) + Math.sin(t * .8 + b.i) * .008); const s = b.s * (1 - o * .5); ob.scale.set(s * 1.3, s * .9, s * 1.3); ob.updateMatrix(); sky.setMatrixAt(j, ob.matrix); }); sky.instanceMatrix.needsUpdate = true; });
  /* traffic: two little ships and a balloon going round the world */
  { const sail = flat('#fff6ea', { side: THREE.DoubleSide }), hull = flat('#7a3b2e'), flag = flat('#e02b36');
    const orbit = (lat, wob, speed, from, h, make) => { const q = alive(new THREE.Group()), tilt = new THREE.Group(); tilt.scale.setScalar(h < 1.1 ? 1.35 : 1.15); make(tilt); q.add(tilt); planet.add(q); bake(q); const dir = new V(), east = new V(), lean = new V(), m4 = new THREE.Matrix4(); spin.push(t => { const lon = from + t * speed, la = lat + Math.sin(t * .1 + from) * wob; dir.copy(vec(la, lon)); east.set(Math.cos(lon * rad), 0, -Math.sin(lon * rad)).multiplyScalar(Math.sign(speed)); lean.copy(dir).addScaledVector(Y, .95).normalize(); lean.addScaledVector(east, -lean.dot(east)).normalize(); m4.makeBasis(east, lean, east.clone().cross(lean)); q.quaternion.setFromRotationMatrix(m4); q.position.copy(dir).multiplyScalar(h + Math.sin(t * 1.6 + from) * .006); }); };
    const ship = g => { put(g, box, hull, 0, .014, 0, .1, .028, .038); put(g, box, hull, .055, .022, 0, .02, .02, .02); put(g, box, hull, 0, .07, 0, .007, .1, .007); put(g, box, sail, .008, .082, 0, .006, .062, .062); put(g, box, flag, -.012, .126, 0, .026, .014, .004); };
    orbit(-15, 2, 3.2, -52, .998, ship); orbit(41, 2, -2.6, 10, .998, ship);
    const stripe = flat('#ffffff', { map: pixelTex(12, 1, g => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#fff3dc' : '#e02b36'; g.fillRect(i, 0, 1, 1); } }) }); orbit(-3, 7, -4.2, 52, 1.34, g => { put(g, orb, stripe, 0, .08, 0, .062, .07, .062); put(g, cone, stripe, 0, .012, 0, .03, -.04, .03); put(g, box, hull, 0, -.035, 0, .024, .02, .024); }); }
  bake(planet);
  { const c = $('#stars'), q = c.getContext('2d'); c.width = 200; c.height = 200; c.style.width = c.style.height = '100%'; for (let i = 0; i < 90; i++) { q.fillStyle = `rgba(255,240,215,${.25 + hash(i, 9) * .7})`; q.fillRect(hash(i, 21) * 200 | 0, hash(i, 22) * 130 | 0, 1, 1); } }

  const tags = WORLDS.map(w => { const b = document.createElement('b'); b.textContent = w.page ? w.name : 'Locked'; $('#tags').append(b); return b; });
  let W = 0, H = 0, dist = 5;
  const size = () => { W = innerWidth; H = innerHeight; if (!W || !H) return; R3.setPixelRatio(Math.min(2, devicePixelRatio || 1) * World.smooth.scale); R3.setSize(W, H, false); cam.aspect = W / H; const low = H <= 560, wide = W >= 900 && !low, need = low || wide ? .74 : .66, fit = Math.min(W * (low ? .55 : 1.02), H * need); dist = 1.22 / (Math.tan(16 * rad) * fit / H) ; cam.setViewOffset(W, H, low ? W * .13 : wide ? -W * .15 : 0, low ? -H * .08 : wide ? -H * .07 : H * (W < 700 ? .02 : -.005), W, H); cam.updateProjectionMatrix(); };
  size(); addEventListener('resize', size);
  /* drag to spin, tap to choose */
  const ray = new THREE.Raycaster();
  cv.addEventListener('pointerdown', e => { World.music.play('globe'); drag = { x: e.clientX, y: e.clientY, m: 0 }; goal = null; vyaw = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = 2.6 / Math.min(W, H); drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy); yaw += dx * k; pitch = clamp(pitch + dy * k * .7, -1.2, .4); vyaw = dx * k; turned = 1; });
  const up = e => { if (!drag) return; const tap = drag.m < 8 && e.type === 'pointerup'; drag = null; if (!tap) return; ray.setFromCamera({ x: e.clientX / W * 2 - 1, y: 1 - e.clientY / H * 2 }, cam); const hit = ray.intersectObject(ball)[0]; if (!hit) return; const p = planet.worldToLocal(hit.point).normalize(); let b = 0, d = -2; WORLDS.forEach((w, i) => { const q = p.dot(w.c); if (q > d) { d = q; b = i; } }); if (b === at && WORLDS[b].page && Math.abs(wrap(-WORLDS[b].lon * rad - yaw)) < .5 && turned) enter(); else if (b === at && !WORLDS[b].page && Math.abs(wrap(-WORLDS[b].lon * rad - yaw)) < .5) { poke[b] = 1; hold = 1.3; bolt.v = 1; World.hit(110, 1.3, .5, -60); World.note(70, 1.2, 'sine', .16, -30); if (!still) $('#bolt').animate([{ opacity: .75 }, { opacity: 0, offset: .25 }, { opacity: .45, offset: .3 }, { opacity: 0 }], 520); navigator.vibrate?.(30); } else { turned = 1; go(b); World.note(480, .09, 'sine', .06); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  build.info = R3.info; const skies = [...document.querySelectorAll('.sky')], key = w => w.page ? w.id : 'clouds';
  let last = 0, hold = 0, was = '', arrive = still ? 1 : 0, seen = 9; const t0 = performance.now();
  return function loop(now) {
    requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (frame && zoom > .98 && $('#portal').classList.contains('open')) return; // resting while a world is open
    World.smooth.tick(now, size);
    const t = still ? 0 : (now - t0) / 1000;
    if (goal) { const k = still ? 1 : 1 - Math.exp(-dt * 5); yaw += wrap(goal.yaw - yaw) * k; pitch += (goal.pitch - pitch) * k; }
    else if (!drag) { yaw += vyaw; vyaw *= Math.exp(-dt * 3.2); if (Math.abs(vyaw) < .004 && turned) go(near(yaw)); }
    if (turned || goal) face(near(yaw));
    zoom += (zoomTo - zoom) * (still ? 1 : 1 - Math.exp(-dt * 4.5)); cam.position.set(0, 0, dist * (1 - zoom) + 2.1 * zoom); cam.position.y = .75 * zoom; cam.lookAt(0, .7 * zoom, 0);
    arrive = Math.min(1, arrive + dt / 1.9); const land = (1 - arrive) ** 3; planet.rotation.set(pitch, yaw - land * 4.4, 0, 'XYZ'); planet.scale.setScalar(1 - land * .55); air.scale.copy(planet.scale); if (arrive > .55) document.body.classList.remove('intro');
    hold -= dt; poke.forEach((v, i) => { if (hold < 0) poke[i] = v * Math.exp(-dt * 1.6); }); wave.value = t; spin.forEach(f => f(t)); planet.updateMatrixWorld(); R3.shadowMap.needsUpdate = World.smooth.scale > .7 || Math.abs(yaw - seen) > .01; seen = yaw;
    const share = {}; WORLDS.forEach(w => { const d = Math.abs(wrap(-w.lon * rad - yaw)); share[key(w)] = Math.max(share[key(w)] || 0, clamp(1.35 - d * 1.35, 0, 1)); });
    let sum = 0; const sig = skies.map(s => Math.round((share[s.id.slice(4)] || 0) * 60)).join(); if (sig !== was) { was = sig; skies.forEach(s => { const v = share[s.id.slice(4)] || 0; sum += v; s.style.opacity = sum ? v / sum : 0; }); $('#stars').style.opacity = share['crimson-keep'] || 0; }
    tags.forEach((b, i) => { const p = WORLDS[i].c.clone().applyMatrix4(planet.matrixWorld), show = p.z > .3 && i !== at && !zoomTo; b.style.opacity = show ? 1 : 0; if (!show) return; p.multiplyScalar(WORLDS[i].page ? 1.16 : 1.1).project(cam); const x = clamp((p.x + 1) / 2 * W, 62, W - 62); b.style.transform = `translate(${x}px,${(1 - p.y) / 2 * H}px) translate(-50%,-50%)`; });
    R3.render(scene, cam);
  };
}

face(0);
try { const loop = build(); ready = true; yaw = 0; at = -1; face(0); requestAnimationFrame(loop); setTimeout(() => { if (!turned && !goal && !frame) { turned = 1; go(0); } }, still ? 0 : 1500); window.__globe3 = build.info; }
catch (e) { document.body.classList.remove('intro'); console.warn('No 3D here, using the arrows instead.', e); } // the card and its arrows still work
if (location.hash) route();
window.__globe = { get at() { return at; }, go };
}
