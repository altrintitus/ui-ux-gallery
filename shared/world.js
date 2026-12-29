/* What both worlds share: the way back to the globe, best scores, and sound. */
const World = (() => {
  const get = k => { try { return localStorage.getItem('worlds.' + k); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem('worlds.' + k, v); } catch { /* private mode: fine without */ } };
  let ac, muted = get('muted') === '1';
  /* one short note. Only ever called after a tap, so phones allow it. */
  function note(freq, dur = .12, type = 'square', vol = .05, slide = 0, delay = 0) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + delay;
      o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
    } catch { /* no audio here */ }
  }
  function leave() { if (parent !== window) parent.postMessage('globe', '*'); else location.href = '../index.html'; }
  addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-leave]').forEach(b => b.addEventListener('click', leave));
    document.querySelectorAll('[data-mute]').forEach(b => { const p = () => { b.setAttribute('aria-pressed', muted); b.textContent = muted ? 'Sound off' : 'Sound on'; }; p(); b.addEventListener('click', () => { muted = !muted; set('muted', muted ? '1' : '0'); p(); note(660, .1, 'sine', .08); }); });
  });
  return { note, best: k => +get(k) || 0, record(k, v) { const n = v > (+get(k) || 0); if (n) set(k, v); return n; } };
})();
