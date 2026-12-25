// Small building blocks shared by every screen.

export const $ = id => document.getElementById(id);
// Keeps the screen on while something runs that would stop with it. Returns what lets it go again.
export const awake = () => { const lock = navigator.wakeLock?.request('screen').catch(() => null); return () => lock?.then(l => l?.release()).catch(() => {}); };
// A file read piece by piece, with how much of it has arrived.
export const readBody = async (res, step) => {
  const all = +res.headers.get('content-length') || 0;
  if (!step || !all || !res.body) return res.blob();
  const reader = res.body.getReader(), parts = [];
  let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; step(Math.min(1, got / all)); }
  return new Blob(parts, { type: res.headers.get('content-type') || '' });
};
export const wait = ms => new Promise(done => setTimeout(done, ms));
export const EASE = 'cubic-bezier(.32,.72,0,1)';

// h('button', {class: 'big', onclick}, 'Text', child…). Text is always set as text, never as markup.
export const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false || (k === 'src' && !v)) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k.startsWith('aria-')) el.setAttribute(k, String(v));
    else if (k === 'art') el.innerHTML = v;           // drawings from art.js only
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  if (tag === 'button' && !props.type) el.type = 'button';
  return el;
};

const LINES = {
  plus: 'M12 3v18M3 12h18', back: 'M15 4 7 12l8 8', next: 'm9 4 8 8-8 8', down: 'm4 8 8 8 8-8', grow: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', pin: 'M8 3h8M9.500 3v6.500L6 13v2h12v-2l-3.500-3.500V3M12 15v6', shrink: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5', shut: 'm5 5 14 14M19 5 5 19', send: 'M12 20V4M5 11l7-7 7 7',
  note: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', mic: 'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11.500a7 7 0 0 0 14 0M12 18.500V22', film: 'M3 5h18v14H3zM8 5v14M16 5v14M3 12h5M16 12h5', pen: 'm4 20 1-5L16.500 3.500l4 4L9 19zM14 6l4 4', photo: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15.500 9h.01',
  home: 'M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z',
  none: 'M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 1 0 0-17M6 6l12 12',
  face: 'M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3M9 9v1.500M15 9v1.500M8.500 14.500c1.800 2 5.200 2 7 0',
  flip: 'M4 12a8 8 0 0 1 13.700-5.600L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.700 5.600L4 15M4 20v-5h5',
  camera: 'M3 8h4l2-3h6l2 3h4v11H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  calendar: 'M4 6h16v14H4zM4 10.500h16M8.500 3v5M15.500 3v5', dots: 'M5 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2zM12 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2zM19 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2z',
  save: 'M12 3v12M6.500 9.500 12 15l5.500-5.500M4 20h16',
  style: 'M4 20 14.500 9.500M12.500 7.500l4 4M18 3v4M16 5h4M20.500 11v3M19 12.500h3M9 3v3M7.500 4.500h3', gear: 'M4 7h9M18 7h2M4 17h3M12 17h8M13 7a2.500 2.500 0 1 0 5 0 2.500 2.500 0 0 0-5 0M7 17a2.500 2.500 0 1 0 5 0 2.500 2.500 0 0 0-5 0', lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4', out: 'M13 4H5v16h8M10 12h10M16 8l4 4-4 4',
};
const SOLID = { pinned: 'M7.500 2h9v2h-1.200v5L19 12.700V16h-6v6h-2v-6H5v-3.300L8.700 9V4H7.500z', play: 'M7 4v16l13-8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', stop: 'M6 6h12v12H6z' };
export const icon = (name, size = 22) => { const s = h('span', { class: 'ic' }); s.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${SOLID[name] ? `<path fill="currentColor" d="${SOLID[name]}"/>` : `<path fill="none" stroke="currentColor" stroke-width="${size < 18 ? 2.6 : 1.7}" stroke-linejoin="miter" d="${LINES[name]}"/>`}</svg>`; return s; };

// Dates are plain 'YYYY-MM-DD' text in the person's own time zone. A day runs until 2 AM, as in the video editor.
const two = n => String(n).padStart(2, '0');
export const isoDay = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const today = () => { const d = new Date(); d.setHours(d.getHours() - 2); return isoDay(d); };
export const say = (date, options) => { const [y, m, d] = date.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', options); };
export const longDate = date => say(date, { month: 'long', day: 'numeric' });
export const shortDate = date => say(date, { month: 'short', day: 'numeric' });
export const clock = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + two(s % 60); };
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

let toastTimer;
export const toast = text => {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, text);
  $('over').append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), 4200);
};
export const problem = e => (e?.friendly || e instanceof Error ? e.message : 'Something went wrong. Try again.');
export const friendly = text => Object.assign(new Error(text), { friendly: true });

// A panel that rises from the bottom. Returns a function that closes it.
export const sheet = (title, ...kids) => {
  const before = document.activeElement;
  const box = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': true, 'aria-label': title, tabindex: '-1' }, h('div', { class: 'sheethead' }, h('h2', {}, title), h('button', { class: 'round', 'aria-label': 'Close', onclick: () => close() }, icon('shut', 18))), ...kids);
  const shade = h('div', { class: 'shade', onclick: e => e.target === shade && close() }, box);
  $('over').append(shade);
  shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
  box.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 420, easing: EASE });
  box.focus({ preventScroll: true });
  const close = async () => {
    if (shade.inert) return;
    shade.inert = true;
    box.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    await shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 270, fill: 'forwards' }).finished.catch(() => {});
    shade.remove();
    before?.focus?.({ preventScroll: true });
  };
  shade.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  return close;
};

// Things that can't be undone ask for a second tap.
export const twice = (label, again, action, cls = 'text') => {
  let sure = false;
  const b = h('button', { class: cls, onclick: async () => {
    if (!sure) { sure = true; b.textContent = again; setTimeout(() => { sure = false; b.textContent = label; }, 4000); return; }
    b.disabled = true;
    try { await action(); } catch (e) { toast(problem(e)); b.disabled = false; }
  } }, label);
  return b;
};

export const filePick = (label, accept, onpick, { cls = 'big line', many = false, camera = '' } = {}) => h('label', { class: 'pick ' + cls }, label,
  h('input', { type: 'file', accept, multiple: many, ...(camera ? { capture: camera } : {}), onchange: e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) onpick(many ? f : f[0]); } }));

// The logo is the person's own initials once they are signed in, and SLV before that.
export const markNow = () => document.documentElement.dataset.mine || 'SLV';
export const logo = onclick => h('button', { class: 'logo', 'aria-label': markNow() + '’s Journal', onclick }, h('span', {}, markNow()));
export const libraryButton = onclick => h('button', { class: 'pill up', 'aria-label': 'Back to Overview', onclick }, icon('back', 13), 'Overview');
export const addButton = (onclick, page) => h('button', { class: 'pill up', 'aria-label': 'Back to ' + page, onclick }, icon('back', 13), 'Add');

// A month to choose a day from. `marked` days are filled; `any` lets every day up to today be chosen.
export const calendar = ({ value, marked, any, onpick }) => {
  let month = value.slice(0, 7);
  const root = h('div', { class: 'cal' }), now = today();
  const draw = () => {
    const [y, m] = month.split('-').map(Number), days = new Date(y, m, 0).getDate(), first = new Date(y, m - 1, 1).getDay();
    const move = n => () => { month = isoDay(new Date(y, m - 1 + n, 1)).slice(0, 7); draw(); };
    const grid = h('div', { class: 'days' }, ...'SMTWTFS'.split('').map(d => h('i', { 'aria-hidden': true }, d)));
    for (let d = 1; d <= days; d++) {
      const date = `${month}-${two(d)}`, has = marked.has(date);
      const b = h('button', { class: (has ? 'has' : '') + (date === value ? ' on' : ''), disabled: date > now || (!any && !has), 'aria-label': longDate(date) + (has ? ', has an Entry' : ''), onclick: () => onpick(date) }, String(d));
      if (d === 1) b.style.gridColumnStart = first + 1;
      grid.append(b);
    }
    root.replaceChildren(h('div', { class: 'calhead' }, h('button', { class: 'round', 'aria-label': 'Earlier month', onclick: move(-1) }, icon('back', 18)), h('b', {}, say(month + '-01', { month: 'long', year: 'numeric' })), h('button', { class: 'round', 'aria-label': 'Later month', disabled: month >= now.slice(0, 7), onclick: move(1) }, icon('next', 18))), grid);
  };
  draw();
  return root;
};

// The same month in a panel that opens beside `button`, above it where there is no room below. `foot` goes under the days.
export const pickDay = (button, { foot, onpick, ...rest }) => {
  const box = h('div', { class: 'popover', role: 'dialog', 'aria-label': 'Choose a day' }, calendar({ ...rest, onpick: d => { shut(); onpick(d); } }), foot && h('button', { class: 'text', onclick: () => { shut(); foot[1](); } }, foot[0]));
  const shade = h('div', { class: 'clear', onclick: e => e.target === shade && shut(), onkeydown: e => e.key === 'Escape' && shut() }, box), shut = () => { shade.remove(); button.setAttribute('aria-expanded', 'false'); button.focus({ preventScroll: true }); };
  button.setAttribute('aria-expanded', 'true');
  $('over').append(shade);
  const r = button.getBoundingClientRect(), p = $('phone').getBoundingClientRect(), below = r.bottom - p.top + 8, high = box.offsetHeight, above = r.top - p.top - high - 8, up = below + high > p.height - 12 && above > 12;
  box.style.top = (up ? above : Math.max(12, Math.min(below, p.height - high - 12))) + 'px';
  box.animate([{ opacity: 0, transform: `translateY(${up ? 8 : -8}px)` }, { opacity: 1, transform: 'none' }], { duration: 200, easing: EASE });
  (box.querySelector('.on') || box.querySelector('button')).focus({ preventScroll: true });
};

// Runs a video at another speed. A video stands still for a moment when its speed changes. So a silent copy, already
// running at the new speed, is on screen through that moment, and the video itself changes under it.
const copies = new WeakMap();
const until = (video, names, ms) => new Promise(ok => { const t = setTimeout(() => ok(false), ms); for (const n of names) video.addEventListener(n, () => { clearTimeout(t); ok(true); }, { once: true }); });
const drop = (video, soft) => {
  const c = copies.get(video);
  if (!c) return;
  copies.delete(video);
  const gone = () => { c.remove(); c.pause(); c.removeAttribute('src'); c.load(); };
  if (soft) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }).finished.then(gone, gone); else gone();
};
// Gets the copy going as soon as a finger rests on the video, so that it is there when the hold begins.
export const ready = (video, to) => {
  drop(video);
  const copy = video.cloneNode(false);
  copy.removeAttribute('poster'); copy.removeAttribute('id'); copy.muted = true; copy.playsInline = true; copy.style.opacity = 0; copy.setAttribute('aria-hidden', 'true');
  copies.set(video, copy);
  for (const n of ['emptied', 'pause']) video.addEventListener(n, () => { if (copies.get(video) === copy) drop(video); }, { once: true });
  video.after(copy);
  copy.running = (async () => {
    if (!copy.readyState) await until(copy, ['loadedmetadata'], 900);
    if (copies.get(video) !== copy) return;
    copy.defaultPlaybackRate = copy.playbackRate = to;
    copy.currentTime = video.currentTime + .3;
    await until(copy, ['seeked'], 900);
    if (copies.get(video) !== copy) return;
    copy.play().catch(() => {});
    // Its first frames can hold still too, so it counts once it is really moving.
    for (let n = 0, from = copy.currentTime; n < 60 && copies.get(video) === copy; n++) { if (copy.currentTime > from + .1) return copies.get(video) === copy; await new Promise(requestAnimationFrame); }
  })();
};
export const unready = video => { if (video && video.playbackRate === 1) drop(video); };
export const glide = async (video, to) => {
  const up = to > video.playbackRate, turn = video.turn = {}, mine = () => video.turn === turn;
  if (up) {
    if (!copies.has(video)) ready(video, to);
    const copy = copies.get(video), there = await Promise.race([copy.running, new Promise(ok => setTimeout(ok, 700))]);
    if (!mine()) return;
    if (there && copies.get(video) === copy && !copy.ended) copy.style.opacity = 1; else drop(video);
    video.playbackRate = to;
    return;
  }
  const old = copies.get(video);
  if (!old || old.style.opacity !== '1' || old.ended) { drop(video); video.playbackRate = to; return; }
  // Back down: the copy eases the picture down while the video finds the same place and sets off again.
  video.playbackRate = to;
  video.currentTime = Math.min(video.duration - .05, old.currentTime + .5);
  await until(video, ['seeked'], 600);
  if (!mine()) return;
  for (let n = 0; n < 60 && mine() && !old.ended && old.currentTime < video.currentTime - .04; n++) await new Promise(requestAnimationFrame);
  if (mine()) drop(video, true);
};

// The bar under a video or a voice note: play, a slider, the times and the moment that is playing.
export const playerBar = (media, { duration = 0, slots = [] } = {}) => {
  const play = h('button', { class: 'play', 'aria-label': 'Play' }), seek = h('input', { type: 'range', min: '0', max: '1000', value: '0', 'aria-label': 'Position' });
  const now = h('span', {}, '0:00'), left = h('span', {}, clock(duration)), chapter = h('b', {});
  const length = () => (isFinite(media.duration) && media.duration > 0 ? media.duration : duration);
  let held = false, state = '';
  const tick = () => {
    const d = length(), t = held ? (seek.value / 1000) * d : media.currentTime;
    if (!held) seek.value = d ? (t / d) * 1000 : 0;
    seek.style.setProperty('--at', (d ? (t / d) * 100 : 0) + '%');
    seek.setAttribute('aria-valuetext', clock(t) + ' of ' + clock(d));
    now.textContent = clock(t); left.textContent = '-' + clock(d - Math.floor(t));
    const s = slots.findLast(x => t >= x.at - .05);
    chapter.textContent = s && (t > 0 || !media.paused) ? `${s.time}  ${s.label}` : '';
    const next = media.paused ? 'play' : 'pause';
    if (next !== state) { state = next; play.replaceChildren(icon(next, 24)); play.setAttribute('aria-label', next === 'play' ? 'Play' : 'Pause'); }
  };
  const flow = () => { tick(); if (!media.paused && play.isConnected) requestAnimationFrame(flow); };
  for (const e of ['loadedmetadata', 'seeked', 'pause', 'ended']) media.addEventListener(e, tick);
  media.addEventListener('play', flow);
  play.onclick = () => toggle(media);
  seek.oninput = () => { held = true; const d = length(); if (d) media.currentTime = (seek.value / 1000) * d; tick(); };
  seek.onchange = () => { held = false; tick(); };
  tick();
  return h('div', { class: 'player' }, play, h('div', { class: 'track' }, seek, h('div', { class: 'times' }, now, chapter, left)));
};
export const toggle = media => (media.paused || media.ended ? media.play().catch(e => { if (e.name !== 'AbortError') toast('This could not play here. Reload the app and try again.'); }) : media.pause());
