/* What the globe and every world share: saving, sound, music, goals, looks to unlock, and the daily run. */
const World = (() => {
  const raw = { get(k) { try { return localStorage.getItem('worlds.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('worlds.' + k, v); } catch { /* private mode: play on without saving */ } } };
  const load = (k, d) => { try { return JSON.parse(raw.get(k)) ?? d; } catch { return d; } }, save = (k, v) => raw.set(k, JSON.stringify(v));

  /* ---------- sound ---------- */
  let ac, out, bus, hiss, muted = raw.get('muted') === '1';
  function audio() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : 1;
      const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); bus = ac.createGain(); bus.gain.value = .5; bus.connect(out);
      hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume(); return ac;
  }
  function tone(to, freq, t, dur, type, vol, slide = 0) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.012, dur / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(to); o.start(t); o.stop(t + dur + .02);
  }
  function noise(to, t, dur, vol, freq, type = 'bandpass', sweep = 0) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; f.type = type; f.frequency.setValueAtTime(freq, t); if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + sweep), t + dur); f.Q.value = .8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f).connect(g).connect(to); s.start(t, Math.random() * .5); s.stop(t + dur);
  }
  const quiet = f => (...a) => { if (muted || document.hidden) return; try { audio(); f(...a); } catch { /* no audio here */ } };
  const note = quiet((freq, dur = .12, type = 'square', vol = .05, slide = 0, delay = 0) => tone(out, freq, ac.currentTime + delay, dur, type, vol, slide));
  const hit = quiet((freq = 900, dur = .18, vol = .16, sweep = -600) => noise(out, ac.currentTime, dur, vol, freq, 'bandpass', sweep));
  const chime = (list, gap = .07, type = 'square', vol = .045) => list.forEach((f, i) => note(f, .22, type, vol, 0, i * gap));

  /* ---------- music: a 16-step sequencer that adds layers as the run heats up ---------- */
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const SONGS = {
    keep: { bpm: 138, chords: [[45, 57, 60, 64], [41, 57, 60, 65], [38, 57, 62, 65], [40, 56, 59, 64]], lead: [76, 0, 0, 74, 0, 72, 0, 71, 72, 0, 69, 0, 0, 0, 0, 0, 77, 0, 0, 76, 0, 74, 0, 72, 74, 0, 72, 0, 69, 0, 0, 0, 74, 0, 0, 77, 0, 81, 0, 79, 77, 0, 76, 0, 74, 0, 0, 0, 76, 0, 0, 0, 80, 0, 0, 0, 83, 0, 0, 80, 76, 0, 0, 0] },
    aqua: { bpm: 112, soft: 1, chords: [[36, 60, 64, 67, 71], [45, 57, 60, 64, 67], [41, 57, 60, 65, 69], [43, 59, 62, 67, 69]], lead: [79, 0, 0, 0, 0, 0, 76, 0, 0, 0, 74, 0, 76, 0, 0, 0, 72, 0, 0, 0, 0, 0, 0, 0, 0, 0, 67, 0, 71, 0, 0, 0, 72, 0, 0, 0, 0, 0, 76, 0, 0, 0, 77, 0, 76, 0, 0, 0, 74, 0, 0, 0, 0, 0, 0, 0, 0, 0, 71, 0, 74, 0, 0, 0] },
    globe: { bpm: 84, soft: 1, chords: [[36, 60, 64, 67, 71], [45, 60, 64, 67, 72], [41, 60, 65, 69, 72], [43, 59, 62, 67, 74]], lead: [] }
  };
  let song = null, step = 0, at = 0, level = 0, timer = 0;
  function beat() {
    if (!song || muted || !ac || ac.state !== 'running' || document.hidden) { at = 0; return; }
    if (at < ac.currentTime) at = ac.currentTime + .06; const len = 60 / song.bpm / 4;
    while (at < ac.currentTime + .22) {
      const s = step % 64, b = s % 16, c = song.chords[s >> 4], n = c.length - 1;
      if (song.soft) {
        if (!b) c.slice(1).forEach(m => tone(bus, hz(m), at, len * 17, 'sine', .035)); if (!b || b === 10) tone(bus, hz(c[0]), at, len * 6, 'triangle', .13);
        if ([0, 3, 6, 8, 11, 14].includes(b)) tone(bus, hz(c[1 + (b * 3 + (s >> 4)) % n] + 12), at, .34, 'sine', .07);
        if (level > 0 && b % 4 === 0) tone(bus, 120, at, .16, 'sine', .22, -75); if (level > 0 && b % 2) noise(bus, at, .04, .035, 7500, 'highpass');
        if (level > 1 && b % 8 === 4) noise(bus, at, .12, .1, 1900); if (level > 1 && song.lead[s]) { tone(bus, hz(song.lead[s]), at, .5, 'triangle', .1); tone(bus, hz(song.lead[s] + 12), at, .3, 'sine', .04); }
        if (level > 2) tone(bus, hz(c[1 + b % n] + 24), at, .1, 'triangle', .04);
      } else {
        if (b % 2 === 0) tone(bus, hz(c[0] - (b % 8 === 6 ? -12 : 0)), at, len * 1.7, 'triangle', .2); if (b % 2 === 0 || level > 1) tone(bus, hz(c[1 + b % n] + (b % 8 > 3 ? 12 : 0)), at, len * 1.1, 'square', .028);
        if (level > 0) { if (b % 8 === 0) tone(bus, 150, at, .13, 'sine', .34, -105); if (b % 8 === 4) noise(bus, at, .11, .13, 1700); if (b % 2) noise(bus, at, .03, .04, 8000, 'highpass'); }
        if (level > 1 && song.lead[s]) { tone(bus, hz(song.lead[s]), at, len * 2.6, 'square', .05); tone(bus, hz(song.lead[s]) * 1.005, at, len * 2.6, 'sawtooth', .018); } if (level > 2) { tone(bus, hz(c[1 + b % n] + 24), at, len, 'square', .024); if (b % 4 === 2) tone(bus, 150, at, .1, 'sine', .24, -100); }
      }
      step++; at += len;
    }
  }
  const music = { play(name, l = 0) { if (song !== SONGS[name]) { song = SONGS[name]; step = 0; at = 0; } level = l; try { if (!muted) audio(); } catch { /* no audio here */ } clearInterval(timer); timer = setInterval(beat, 60); }, level(l) { level = l; }, stop() { song = null; clearInterval(timer); } };
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });

  /* ---------- the same luck for everyone, once a day ---------- */
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const day = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return day(d); };
  const daily = { rng: () => rng(day()), get(k) { const s = load(k + '.daily', {}); return { best: s.day === day() ? s.best : 0, streak: s.day === day() || s.day === yesterday() ? s.streak || 0 : 0, played: s.day === day() }; }, done(k, v) { const s = daily.get(k), best = Math.max(s.best, v); save(k + '.daily', { day: day(), best, streak: s.played ? s.streak : s.streak + 1 }); return daily.get(k); } };

  /* ---------- goals: finishing them unlocks looks ---------- */
  function goals(key, list, onDone) {
    const got = new Set(load(key + '.goals', []));
    return { list, has: id => got.has(id), count: () => list.filter(g => got.has(g.id)).length, next: n => list.filter(g => !got.has(g.id)).slice(0, n), check(run) { for (const g of list) if (!got.has(g.id) && g.test(run)) { got.add(g.id); save(key + '.goals', [...got]); onDone?.(g); } } };
  }

  /* ---------- staying smooth: if frames keep arriving late, draw fewer pixels ---------- */
  const smooth = { scale: 1, last: 0, late: 0, n: 0, sum: 0, was: 0, done: false, tick(now, resize) {
    const d = now - smooth.last; smooth.last = now; if (d > 250 || d <= 0 || smooth.done) return; smooth.n++; smooth.sum += d; if (d > 21) smooth.late++; if (smooth.n < 50) return;
    const mean = smooth.sum / smooth.n, bad = smooth.late > 16; smooth.n = smooth.late = smooth.sum = 0; if (!bad) return;
    if (smooth.was && mean > smooth.was * .93) { smooth.done = true; smooth.scale = 1; return resize(); } // no faster with fewer pixels, so the phone itself is holding the rate (Low Power Mode): stay sharp
    if (smooth.scale > .55) { smooth.was = mean; smooth.scale *= .78; resize(); } } };

  const paint = [], refresh = () => { muted = raw.get('muted') === '1'; if (out) out.gain.value = muted ? 0 : 1; paint.forEach(f => f()); }; // a world may have changed it
  function leave() { music.stop(); if (parent !== window) parent.postMessage('globe', '*'); else location.href = '../index.html'; }
  addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-leave]').forEach(b => b.addEventListener('click', leave));
    document.querySelectorAll('[data-mute]').forEach(b => { const p = () => { b.setAttribute('aria-pressed', muted); b.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off'); b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9Z" fill="currentColor"/>${muted ? '<path d="m17 9 5 6m0-6-5 6"/>' : '<path d="M17 9c1.6 1.8 1.6 4.200 0 6m2.700-8.500c3 3.200 3 7.800 0 11"/>'}</svg>`; }; paint.push(p); p(); b.addEventListener('click', () => { muted = !muted; raw.set('muted', muted ? '1' : '0'); try { audio(); out.gain.value = muted ? 0 : 1; } catch { /* no audio here */ } p(); note(660, .1, 'sine', .08); }); });
  });
  return { note, hit, chime, music, rng, daily, goals, smooth, refresh, load, save, leave, best: k => +raw.get(k) || 0, record(k, v) { const n = v > (+raw.get(k) || 0); if (n) raw.set(k, v); return n; } };
})();
