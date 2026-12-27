// Watching full screen: one video, or a week that runs as one film.
import { h, $, icon, playerBar, toggle, glide, ready, unready, wait, EASE } from './ui.js';

const SOFT = 'cubic-bezier(.45,.05,.25,1)';
// How one vlog of the week turns into the next: each entry is [what the old one does, what the new one does, milliseconds].
const TURNS = [
  [[{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.09)' }], [{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'none' }], 900],
  [[{ transform: 'none' }, { transform: 'translateY(-34%) scale(1.02)' }], [{ clipPath: 'inset(100% 0 0 0)', transform: 'translateY(12%)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }], 820],
  [[{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.55)' }], [{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'none' }], 760],
  [[{ transform: 'none', filter: 'brightness(1)' }, { transform: 'translateX(-22%)', filter: 'brightness(.45)' }], [{ transform: 'translateX(100%)' }, { transform: 'none' }], 780],
];

// `list` holds { src, poster, duration, slots, title }. `from` is the video on the page it grows out of. `week` joins them all.
export const cinema = ({ list, at = 0, from = null, start = 0, week = false, muted = false }) => {
  const phone = $('phone').getBoundingClientRect(), w = Math.min(phone.width, phone.height * 9 / 16), tall = w * 16 / 9, left = (phone.width - w) / 2, top = (phone.height - tall) / 2, back = document.activeElement;
  const layer = () => { const img = h('img', { alt: '', draggable: 'false' }), v = h('video', { playsinline: true, preload: 'auto', muted }); return { img, v, i: -1, el: h('div', { class: 'layer' }, img, v) }; };
  let on = layer(), off = layer(), turning = false, closed = false, fast = false;
  const last = list.length - 1, length = i => { const l = [on, off].find(x => x.i === i), d = l?.v.duration; return isFinite(d) && d > 0 ? d : list[i].duration || 0; }, before = i => (week ? list.slice(0, i).reduce((n, _, k) => n + length(k), 0) : 0);
  const put = (l, i) => { if (l.i === i) return; l.i = i; l.img.src = list[i].poster || ''; l.img.hidden = !list[i].poster; l.v.src = list[i].src; l.v.defaultPlaybackRate = l.v.playbackRate = fast ? 2 : 1; };
  const pace = () => { for (const l of [on, off]) l.v.defaultPlaybackRate = l.v.playbackRate = fast ? 2 : 1; };

  // What the bar sees: the vlog on the screen, or the whole week as if it were one video.
  const film = new EventTarget();
  Object.defineProperties(film, {
    duration: { get: () => (week ? before(last + 1) : length(on.i)) }, paused: { get: () => on.v.paused }, ended: { get: () => on.v.ended && (!week || on.i === last) },
    currentTime: { get: () => before(on.i) + on.v.currentTime, set: t => {
      let i = on.i;
      if (week) { i = 0; while (i < last && t >= before(i + 1)) i++; t -= before(i); }
      if (i !== on.i && !turning) { const go = !on.v.paused; put(on, i); named(); if (go) on.v.play().catch(() => {}); }
      if (i === on.i) seek(on.v, t);
    } },
    playbackRate: { get: () => 1, set: pace },
  });
  film.play = () => on.v.play(); film.pause = () => { on.v.pause(); if (turning) off.v.pause(); };
  const seek = (v, t) => { if (v.readyState) v.currentTime = t; else v.addEventListener('loadedmetadata', () => { v.currentTime = t; }, { once: true }); };
  for (const l of [on, off]) for (const n of ['loadedmetadata', 'seeked', 'pause', 'play', 'timeupdate', 'ended']) l.v.addEventListener(n, () => {
    if (l !== on) return;
    if (n === 'ended' && week && !closed) { if (on.i < last) turn(on.i + 1); else shut(); return; }
    film.dispatchEvent(new Event(n));
  });

  const marks = week ? list.map((e, i) => h('button', { style: `flex-grow:${Math.max(1, e.duration || 1)}`, 'aria-label': e.title, onclick: () => { if (i !== on.i) turn(i); else seek(on.v, 0); } }, h('i', {}))) : [], name = h('b', {});
  const chip = h('span', { class: 'fast', 'aria-hidden': true }, '2x'), under = h('div', { class: 'under' });
  const box = h('button', { class: 'zoom', 'aria-label': 'Play or pause', style: `left:${left}px;top:${top}px;width:${w}px;height:${tall}px` }, on.el), dark = h('div', { class: 'dark' });
  const close = h('button', { class: 'round', 'aria-label': 'Minimize the video', title: 'Minimize', onclick: () => shut() }, icon('shrink', 22)), over = h('div', { class: 'over' }, week && h('div', { class: 'marks' }, ...marks), list.length > 1 && name);
  const full = h('div', { class: 'full' + (week ? ' inrow' : ''), role: 'dialog', 'aria-label': week ? 'Play the week' : 'Full-screen video' }, dark, box, over, under, chip, close);
  const named = () => {
    name.textContent = list[on.i].title || '';
    marks.forEach((m, n) => { m.className = n < on.i ? 'past' : ''; m.firstChild.style.transform = ''; m.toggleAttribute('aria-current', n === on.i); });
    if (!week) under.replaceChildren(playerBar(film, { duration: list[on.i].duration, slots: list[on.i].slots || [] }));
  };

  // One vlog makes way for another. `way` is 1 going down and -1 going up; a week without a finger on it uses its own turns.
  const turn = async (i, way = 0, pulled = 0) => {
    if (turning || closed || i < 0 || i > last || i === on.i) return;
    turning = true;
    const a = on, b = off, going = !a.v.paused || a.v.ended || !!way, slide = [[{ transform: `translateY(${pulled}px)` }, { transform: `translateY(${-way * 100}%)` }], [{ transform: `translateY(calc(${way * 100}% + ${pulled}px))` }, { transform: 'none' }], 380];
    const [out, into, ms] = way ? slide : TURNS[Math.max(0, i - 1) % TURNS.length], o = { duration: ms, easing: way ? EASE : SOFT, fill: 'both' };
    put(b, i); pace();
    if (b.v.readyState && b.v.currentTime) b.v.currentTime = 0;
    b.el.style.transform = a.el.style.transform = '';
    box.append(b.el);
    on = b; off = a; b.v.muted = muted;
    if (going) b.v.play().catch(x => { if (x.name === 'NotAllowedError') { b.v.muted = true; b.v.play().catch(() => {}); } });
    named(); film.dispatchEvent(new Event('play'));
    // The sound crosses over with the picture. A phone may not let a page set the volume, so the old one also goes quiet halfway.
    const t0 = performance.now(), mix = setInterval(() => { const t = Math.min(1, (performance.now() - t0) / ms); a.v.volume = 1 - t; b.v.volume = t; if (t > .5) a.v.muted = true; }, 40);
    const run = [a.el.animate(out, o), b.el.animate(into, o)];
    await Promise.race([run[1].finished.catch(() => {}), wait(ms + 400)]);
    clearInterval(mix); a.v.pause(); a.el.remove(); run.forEach(r => r.cancel());
    a.v.volume = b.v.volume = 1; a.v.muted = muted;
    turning = false;
    if (!closed && on.i < last) put(off, on.i + 1);
  };
  // The next vlog of a week starts a moment before this one ends, so the two overlap.
  const watch = () => {
    if (closed) return;
    requestAnimationFrame(watch);
    const v = on.v, d = v.duration;
    if (!week || turning || !d) return;
    marks[on.i].firstChild.style.transform = `scaleX(${Math.min(1, v.currentTime / d)})`;
    if (on.i < last && !v.paused && d - v.currentTime < .85 * v.playbackRate) turn(on.i + 1);
  };

  // A finger pulls the next day up or the one before down. Held still, it plays at double speed until it lets go.
  let hand = null, quiet = 0;
  const speedUp = yes => { fast = yes; glide(on.v, yes ? 2 : 1); off.v.defaultPlaybackRate = off.v.playbackRate = yes ? 2 : 1; full.classList.toggle('isfast', yes); };
  box.addEventListener('pointerdown', e => { if (!e.isPrimary || turning) return; hand = { y: e.clientY, at: performance.now(), dy: 0, soon: setTimeout(() => { if (hand && !hand.on && !on.v.paused) ready(on.v, 2); }, 110), timer: setTimeout(() => { if (hand && !hand.on && !on.v.paused) { hand.held = true; speedUp(true); } }, 320) }; });
  box.addEventListener('pointermove', e => {
    if (!hand || hand.held) return;
    const dy = e.clientY - hand.y;
    if (!hand.on) { if (Math.abs(dy) < 9) return; clearTimeout(hand.timer); clearTimeout(hand.soon); unready(on.v); hand.on = true; box.setPointerCapture(e.pointerId); }
    const way = dy < 0 ? 1 : -1, to = on.i + way, is = to >= 0 && to <= last;
    hand.dy = is ? dy : dy / 4;
    on.el.style.transform = `translateY(${hand.dy}px)`;
    if (is) { put(off, to); if (!off.el.isConnected) box.append(off.el); off.el.style.transform = `translateY(calc(${way * 100}% + ${dy}px))`; } else off.el.remove();
  });
  const letGo = e => {
    const was = hand; hand = null;
    if (!was) return;
    clearTimeout(was.timer); clearTimeout(was.soon); if (!was.held) unready(on.v);
    if (was.held) { speedUp(false); quiet = performance.now(); return; }
    if (!was.on) return;
    quiet = performance.now();
    const way = was.dy < 0 ? 1 : -1, to = on.i + way, quick = Math.abs(was.dy) / (performance.now() - was.at) > .4;
    if (e.type === 'pointerup' && to >= 0 && to <= last && (Math.abs(was.dy) > tall * .18 || quick && Math.abs(was.dy) > 24)) return turn(to, way, was.dy);
    for (const l of [on, off]) if (l.el.isConnected) { const t = l.el.style.transform; l.el.style.transform = ''; const r = l.el.animate([{ transform: t }, { transform: l === on ? 'none' : `translateY(${way * 100}%)` }], { duration: 240, easing: EASE }); if (l === off) r.finished.catch(() => {}).then(() => { if (l !== on) l.el.remove(); }); }
  };
  box.addEventListener('pointerup', letGo); box.addEventListener('pointercancel', letGo);
  box.addEventListener('contextmenu', e => e.preventDefault());
  box.addEventListener('click', e => { if (performance.now() - quiet < 120) { e.preventDefault(); return; } toggle(film); });
  let rolled = 0;
  full.addEventListener('wheel', e => { e.preventDefault(); if (turning || performance.now() - rolled < 650 || Math.abs(e.deltaY) < 12) return; rolled = performance.now(); const way = e.deltaY > 0 ? 1 : -1; turn(on.i + way, way); }, { passive: false });
  full.addEventListener('keydown', e => {
    if (e.key === 'Escape') shut();
    if (e.target.matches('input')) return;
    const way = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (way) { e.preventDefault(); turn(on.i + way, way); }
  });

  // It grows out of its place on the page and shrinks back into it.
  const home = frame => { const r = frame.getBoundingClientRect(); return `translate3d(${r.left - phone.left - left}px,${r.top - phone.top - top}px,0) scale(${r.width / w},${r.height / tall})`; };
  const o = { duration: 420, easing: EASE, fill: 'both' }, away = [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }];
  const frame = from;
  const shut = async () => {
    if (closed) return;
    closed = true; full.inert = true; speedUp(false); on.v.pause(); off.v.pause();
    for (const x of [close, under, over]) x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'both' });
    dark.animate([{ opacity: 1 }, { opacity: 0 }], { ...o, duration: 360 });
    await box.animate(frame ? [{ transform: 'none' }, { transform: home(frame) }] : [...away].reverse(), { ...o, duration: 360 }).finished.catch(() => {});
    if (frame) frame.style.visibility = '';
    full.remove();
    const page = frame?.querySelector('video'), t = on.v.ended ? 0 : on.v.currentTime;
    if (page?.readyState && on.i === at) page.currentTime = t;
    for (const l of [on, off]) { l.v.removeAttribute('src'); l.v.load(); }
    (frame?.querySelector('.press') || back)?.focus?.({ preventScroll: true });
  };
  put(on, at);
  if (start) seek(on.v, start);
  if (week) under.append(playerBar(film, { duration: before(last + 1), slots: list.flatMap((e, i) => (e.slots || []).map(s => ({ ...s, at: s.at + list.slice(0, i).reduce((n, x) => n + (x.duration || 0), 0) }))) }));
  named();
  $('over').append(full);
  // Playing has to start inside the tap, or the phone refuses the sound. The second player is woken in the same tap.
  on.v.play().catch(() => {});
  if (list.length > 1) { put(off, at < last ? at + 1 : at - 1); off.v.muted = true; off.v.play().then(() => { if (off.i !== on.i && !turning) { off.v.pause(); off.v.currentTime = 0; off.v.muted = muted; } }).catch(() => {}); }
  if (frame) frame.style.visibility = 'hidden';
  box.animate(frame ? [{ transform: home(frame) }, { transform: 'none' }] : away, o);
  dark.animate([{ opacity: 0 }, { opacity: 1 }], o);
  for (const x of [close, under, over]) x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 260, fill: 'both' });
  close.focus({ preventScroll: true });
  watch();
};

// The box in the corner of a video. The same corner makes it small again.
export const corner = onclick => h('button', { class: 'corner', 'aria-label': 'Maximize the video', title: 'Maximize', onclick }, icon('grow', 18));
// A video on the page, made full screen.
export const fill = (video, frame, { duration = 0, slots = [] } = {}) => {
  video.pause();
  cinema({ list: [{ src: video.currentSrc || video.src, poster: video.poster, duration, slots }], from: frame, start: video.ended ? 0 : video.currentTime, muted: video.muted });
};
