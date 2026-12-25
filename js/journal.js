// The journal: every Entry fills the screen and they scroll up and down, with the written entry as the caption. A vlog plays,
// a voice note plays over its photo, and a written Entry has music.
import { h, icon, logo, libraryButton, pickDay, glide, ready, unready, playerBar, sheet, twice, toast, problem, say, longDate, wait } from './ui.js';
import { fill, corner } from './player.js';
import { emblem } from './art.js';
import { store } from './store.js';
import { path } from './session.js';

const RANK = { video: 0, audio: 1, text: 2 };

export const saveEntry = entry => store.set(path('entries', entry.id), entry);
const files = e => [e.videoId, e.posterId, e.photoId, e.audioId, e.framesId, e.tileId].filter(Boolean);

export const journal = async (nav, wanted, entries) => {
  if (!entries) try { entries = await store.list(path('entries')); } catch (e) { entries = []; toast(problem(e)); }
  const byDay = new Map();
  for (const e of entries.sort((a, b) => RANK[a.kind] - RANK[b.kind] || (a.createdAt < b.createdAt ? -1 : 1))) byDay.set(e.date, [...(byDay.get(e.date) || []), e]);
  const days = [...byDay.keys()].sort(), first = byDay.has(wanted) ? wanted : days.at(-1);
  const page = h('div', { class: 'day' }), el = h('div', { class: 'screen journal' }, h('header', {}, logo(() => nav.library('home')), h('span', { class: 'gap' }), libraryButton(() => nav.library('home'))), page);
  if (!days.length) {
    page.append(h('div', { class: 'blank' }, h('div', { class: 'still', art: emblem('rest') }), h('div', { class: 'paper' }, h('h2', {}, 'Your journal is empty'), h('p', { class: 'quiet' }, 'Everything you finish shows up here, by day.'), nav.add && h('button', { class: 'big', onclick: () => nav.add() }, 'Add an Entry'))));
    return el;
  }

  // Every Entry fills the screen, in the order of the days: the next day is below and the day before is above.
  // It opens at the newest.
  const all = days.flatMap(d => byDay.get(d)), feed = h('div', { class: 'feed', tabindex: '-1' }), slides = [];
  el.classList.add('reels'); page.remove(); el.append(feed);
  let on = -1, live = false, ahead = 0, moving = false, rest = 0;
  const url = async id => (id ? store.fileUrl(id).catch(() => '') : '');
  const slide = e => {
    const wide = longDate(e.date), it = { e, unit: null };
    const seen = h('div', { class: 'seen' }), bar = h('div', { class: 'barhold' }), words = h('p', { class: 'words' }), more = h('button', { class: 'more', onclick: () => open(!cap.classList.contains('open')), 'aria-expanded': 'false' }, 'See more'), song = h('small', { class: 'song' }), label = h('b', { class: 'tag' }, 'Journal Entry:');
    const pick = h('button', { class: 'title', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', title: 'Choose a day', onclick: () => choose(e.date, pick) }, wide, h('small', {}, say(e.date, { weekday: 'long' }), icon('calendar', 17)));
    const cap = h('div', { class: 'cap' }, h('h2', {}, pick), song, h('div', { class: 'said' }, label, h('div', { class: 'body' }, words), more), bar);
    const open = yes => { if (!yes) cap.querySelector('.body').scrollTop = 0; cap.classList.toggle('open', yes); more.textContent = yes ? 'See less' : 'See more'; more.setAttribute('aria-expanded', String(!!yes)); };
    const rail = h('div', { class: 'rail' },
      e.kind === 'video' && h('button', { 'data-short': 'Save', 'aria-label': 'Download video', onclick: x => download(e, x.currentTarget) }, icon('save', 24), h('span', {}, 'Save')),
      e.kind === 'video' && nav.post?.({ id: e.id, date: e.date, videoId: e.videoId }),
      !nav.reading && h('button', { 'aria-label': e.text ? 'Edit Entry' : 'Write Entry', onclick: () => write(e, it) }, icon('pen', 24), h('span', {}, 'Edit')));
    const flash = h('i', { class: 'flash', 'aria-hidden': true }), chip = h('span', { class: 'fast', 'aria-hidden': true }, '2x'), hush = h('span', { class: 'hush' }, 'Tap for sound');
    const face = h('button', { class: 'face', 'aria-label': `Play or pause ${wide}` });
    it.page = h('div', { class: 'read' }, h('b', { class: 'tag' }, 'Journal Entry:'), h('p', {}));
    Object.assign(it, { el: h('article', { class: 'rl is-' + e.kind, 'data-entry': e.id, 'data-day': e.date }, seen, face, flash, chip, hush, rail, cap), seen, bar, open });
    it.tell = () => {
      const alone = e.kind === 'text' && !e.photoId;
      words.textContent = e.text || (nav.reading ? '' : 'Nothing written for this day yet.');
      label.hidden = !words.textContent;
      words.classList.toggle('none', !e.text);
      if (alone) { it.page.lastChild.textContent = e.text || ''; it.page.classList.toggle('short', (e.text || '').length < 160); if (!it.page.parentNode) it.el.insertBefore(it.page, flash); cap.classList.add('bare'); }
      more.hidden = !e.text || alone;
    };
    // A tap stops and starts it. Held down, it runs at double speed until it is let go.
    let timer = 0, soon = 0, held = false, last = 0;
    const end = () => { clearTimeout(timer); clearTimeout(soon); if (!held) unready(it.unit?.v); if (held) { held = false; last = performance.now(); it.el.classList.remove('isfast'); if (it.unit) glide(it.unit.v, 1); } };
    for (const top of [face, it.page]) {
      top.addEventListener('pointerdown', () => { clearTimeout(timer); clearTimeout(soon); soon = setTimeout(() => { const v = it.unit?.v; if (v && !v.paused) ready(v, 2); }, 110); timer = setTimeout(() => { const v = it.unit?.v; if (v && !v.paused) { held = true; glide(v, 2); it.el.classList.add('isfast'); } }, 340); });
      for (const n of ['pointerup', 'pointercancel', 'pointerleave']) top.addEventListener(n, end);
      top.addEventListener('contextmenu', x => x.preventDefault());
      top.addEventListener('click', () => {
        if (performance.now() - last < 250) return;
        const v = it.unit?.v;
        if (cap.classList.contains('open')) return open(false);
        if (!v) return;
        if (muted) { muted = false; for (const u of POOL) u.v.muted = false; el.classList.remove('muted'); if (v.paused) play(it); return; }
        if (v.paused) play(it); else v.pause();
        flash.replaceChildren(icon(v.paused ? 'pause' : 'play', 44));
        flash.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'scale(1)', offset: .25 }, { opacity: 0, transform: 'scale(1.15)' }], { duration: 620, easing: 'ease-out' });
      });
    }
    it.song = text => { song.replaceChildren(icon('note', 13), text); };
    it.tell();
    return it;
  };
  for (const e of all) { const it = slide(e); slides.push(it); feed.append(it.el); }
  // The picture in front, made shortly before it is needed.
  // The small picture from the overview is on the device already, so it stands in until the sharp one is there.
  const sketch = async it => {
    const src = it.e.kind === 'video' && await url(it.e.tileId);
    if (!src || it.dressed) return;
    const i = h('img', { src, alt: '', class: 'sketch', draggable: 'false' });
    it.seen.prepend(i);
    await i.decode().catch(() => {});
  };
  const dress = async it => {
    if (it.dressed) return it.dressed;
    const { e } = it;
    return (it.dressed = (async () => {
      const src = await url(e.kind === 'video' ? e.posterId : e.photoId);
      if (src) { const i = h('img', { src, alt: e.kind === 'video' ? '' : 'Photo for ' + longDate(e.date), draggable: 'false' }); await Promise.race([i.decode().catch(() => {}), wait(4000)]); const before = it.seen.querySelector('.sketch'); it.seen.insertBefore(i, before ? before.nextSibling : it.seen.firstChild); if (before) setTimeout(() => before.remove(), 400); }
      else if (e.kind !== 'video') it.seen.prepend(h('div', { class: 'still', art: emblem('sway') }));
    })());
  };
  // Three players take turns: the one on the screen, and the ones above and below it, already loading.
  const load = async i => {
    const it = slides[i], u = POOL[i % 3];
    if (!it || u.it === it) return;
    if (u.it) { u.it.unit = null; u.it.el.classList.remove('playing', 'begun'); }
    u.v.pause(); u.it = it; it.unit = u;
    const { e } = it;
    let src = '';
    if (e.kind === 'text') { const t = await songFor(e).catch(() => null); if (t) { src = t.file; it.song(`${t.title}, ${t.artist}`); } } else src = await url(e.kind === 'video' ? e.videoId : e.audioId);
    if (u.it !== it || !live) return;
    it.seen.append(u.v); it.bar.replaceChildren(u.bar);
    u.v.muted = muted; u.v.volume = e.kind === 'text' ? .6 : 1;
    if (src) { u.v.src = src; u.v.defaultPlaybackRate = u.v.playbackRate = 1; if (slides[on] === it) play(it); }
  };
  const play = it => {
    const v = it.unit?.v;
    if (!v?.getAttribute('src') || !live) return;
    v.play().catch(x => {
      if (x.name !== 'NotAllowedError' || slides[on] !== it) return;
      muted = true; el.classList.add('muted');
      for (const u of POOL) u.v.muted = true;
      v.play().catch(() => {});
    });
  };
  const turn = i => {
    if (i === on || !slides[i]) return;
    slides[on]?.open(false); slides[on]?.unit?.v.pause();
    on = i; el.dataset.today = slides[i].e.date;
    dress(slides[i]);
    const now = slides[i].unit?.v;
    if (now?.getAttribute('src')) { now.currentTime = 0; play(slides[i]); }
    // The video on the screen comes first; its neighbors start loading once it has had a moment to itself.
    load(i);
    // Nothing is loaded or drawn for them while a finger moves the page.
    const near = [[dress, i + 1], [load, i + 1], [dress, i - 1], [load, i - 1], [dress, i + 2]], go = async () => {
      if (!live || on !== i) return;
      if (moving) { ahead = setTimeout(go, 150); return; }
      const [what, k] = near.shift(); if (slides[k]) await what(what === dress ? slides[k] : k);
      if (near.length && on === i) ahead = setTimeout(go, 40);
    };
    clearTimeout(ahead); ahead = setTimeout(go, 450);
  };
  // The next video starts once the page has come to rest, so that nothing holds up the movement itself.
  const rested = () => { clearTimeout(rest); if (!moving) return; moving = false; if (live) turn(Math.round(feed.scrollTop / feed.clientHeight)); };
  feed.addEventListener('scroll', () => { if (!live) return; moving = true; clearTimeout(rest); rest = setTimeout(rested, 90); }, { passive: true });
  feed.addEventListener('scrollend', rested);
  // On a computer one push of the wheel or the trackpad is one day. A trackpad keeps sending for a second after the fingers
  // are gone, so what follows only counts after a pause or when it gets stronger again.
  let last = 0, force = 0, toward = 0;
  feed.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const way = e.deltaY > 0 ? 1 : -1, words = e.target.closest('.open .body, .read');
    if (words && words.scrollHeight > words.clientHeight + 1 && (way > 0 ? words.scrollTop + words.clientHeight < words.scrollHeight - 1 : words.scrollTop > 0)) { last = performance.now(); return; }
    e.preventDefault();
    const now = performance.now(), push = Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1), fresh = now - last > 140 || push > force * 1.5 + 6 || way !== toward;
    last = now; force = push; toward = way;
    if (fresh && !moving && push > 3 && slides[on + way]) { moving = true; clearTimeout(rest); rest = setTimeout(rested, 400); to(on + way); }
  }, { passive: false });
  feed.addEventListener('keydown', e => {
    const way = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!way || e.target.matches('input')) return;
    e.preventDefault(); to(on + way);
  });
  const to = (i, smooth = true) => { if (slides[i]) feed.scrollTo({ top: i * feed.clientHeight, behavior: smooth && Math.abs(i - on) < 4 ? 'smooth' : 'auto' }); };
  const choose = (date, pick) => pickDay(pick, { value: date, marked: byDay, onpick: d => to(all.findIndex(e => e.date === d)) });
  const write = (e, it) => {
    it.unit?.v.pause();
    const t = h('textarea', { class: 'write', 'aria-label': 'Journal Entry', maxlength: '20000', placeholder: 'Write about this day' }), box = h('div', { class: 'stack' });
    t.value = e.text || '';
    const shut = sheet(longDate(e.date), box), save = h('button', { class: 'big', onclick: async () => { save.disabled = true; try { const next = { ...e, text: t.value.trim(), changedAt: new Date().toISOString() }; await saveEntry(next); Object.assign(e, next); it.tell(); shut(); play(it); } catch (x) { toast(problem(x)); save.disabled = false; } } }, 'Save');
    box.append(t, save, twice('Delete this Entry', 'Tap again to delete', async () => { await remove(e); shut(); }));
  };
  const remove = async e => {
    await store.remove(path('entries', e.id));
    for (const id of files(e)) store.removeFile(id).catch(() => {});
    toast('Deleted');
    nav.journal(byDay.get(e.date).length > 1 ? e.date : undefined, 'fade');
  };
  const start = Math.max(0, all.findIndex(e => e.date === first));
  // Only the day that opens is made ready, and never for longer than a blink. The rest waits until the screen has arrived.
  const front = all[start].kind === 'video' && all[start].tileId ? sketch(slides[start]) : dress(slides[start]);
  for (const k of [start - 1, start + 1, start - 2, start + 2]) if (slides[k]) sketch(slides[k]).catch(() => {});
  await Promise.race([front, wait(160)]);
  el.dataset.today = all[start].date;
  el.placed = () => { feed.scrollTop = start * feed.clientHeight; };
  el.arrived = () => { live = true; feed.scrollTop = start * feed.clientHeight; turn(start); };
  // The picture stays while the screen moves away; the players are emptied after that.
  el.leave = () => { live = false; clearTimeout(ahead); const mine = POOL.filter(u => slides.includes(u.it)); for (const u of mine) { u.v.pause(); setTimeout(() => { if (!slides.includes(u.it)) return; u.it = null; u.v.remove(); u.v.removeAttribute('src'); u.v.load(); }, 700); } };
  return el;
};
// The players are made once and moved from Entry to Entry. The first tap anywhere in the app wakes them, because a phone only
// lets a player start by itself, with sound, once a tap has touched it.
let muted = false;
const POOL = Array.from({ length: 3 }, () => {
  const v = h('video', { playsinline: true, preload: 'auto' }), u = { v, bar: playerBar(v, { duration: 0 }), it: null, going: false };
  for (const n of ['play', 'playing', 'pause']) v.addEventListener(n, () => { if (v.ended) return; u.going = !v.paused; if (!u.it) return; u.it.el.classList.toggle('playing', !v.paused); if (n === 'playing') u.it.el.classList.add('begun'); });
  // It starts over by itself: with the loop attribute, Safari's engine jumps to the start when the speed changes.
  v.addEventListener('ended', () => { if (!u.it || !u.going) return; v.currentTime = 0; v.play().catch(() => {}); });
  return u;
});
addEventListener('click', () => { for (const u of POOL) if (!u.v.getAttribute('src')) { u.v.play().catch(() => {}); u.v.pause(); } }, { capture: true, once: true });
// A written Entry gets one of the app's free tracks, always the same one.
let tracks = null;
const songFor = async e => { tracks ||= (await fetch('music/tracks.json')).json(); const list = await tracks; let n = 0; for (const c of e.id) n = (n * 31 + c.charCodeAt(0)) >>> 0; return list[n % list.length]; };
// The moments of a vlog: shots in a row with the same words are one.
export const momentsOf = slots => (slots || []).filter((s, i, all) => s.label !== all[i - 1]?.label);

// The color around a picture: its own, spread out until only the hue is left. It is painted once, so nothing has to blur it
// while the page moves.
export const glow = (src, stage) => {
  const light = h('i', { class: 'glow', 'aria-hidden': true });
  stage.prepend(light);
  if (!src) return;
  const i = new Image(); i.src = src;
  i.decode().then(() => {
    const at = (w, h2, from) => { const c = document.createElement('canvas'); c.width = w; c.height = h2; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, w, h2); return c; };
    let c = at(6, 9, at(48, 80, i));
    const g = c.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, 6, 9);
    // Dull and dark colors are lifted, so that every video has one.
    for (let k = 0; k < d.data.length; k += 4) { const p = d.data, l = (p[k] + p[k + 1] + p[k + 2]) / 3, up = Math.max(1, 92 / (l + 1)); for (let n = 0; n < 3; n++) p[k + n] = Math.min(235, (l + (p[k + n] - l) * 2.4) * Math.min(up, 3)); }
    g.putImageData(d, 0, 0);
    for (const n of [12, 24, 48, 96]) c = at(n, n * 1.5, c);
    light.style.backgroundImage = `url(${c.toDataURL('image/jpeg', .9)})`;
  }).catch(() => {});
};

export const download = async (e, button) => {
  const label = button.lastChild, short = button.dataset.short, filename = (e.name ? e.name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'video' : e.date + ' SLV’s Journal') + '.mp4';
  button.disabled = true; label.textContent = short ? 'Getting' : 'Getting your video';
  const step = at => { const n = Math.floor(at * 100); label.textContent = short ? n + '%' : `Downloading ${n}%`; button.style.setProperty('--got', n + '%'); button.classList.add('getting'); };
  try {
    const data = await store.readFile(e.videoId, step);
    if (!data) throw new Error('This video isn’t on this device.');
    if (window.claude) {
      const save = await window.claude.use('downloads');
      if (!save) throw new Error('Downloading isn’t available in this view.');
      await save.save({ filename, data });
    } else {
      const url = URL.createObjectURL(data);
      h('a', { href: url, download: filename }).click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
  } catch (x) { if (x?.code !== 'declined') toast(x instanceof Error ? x.message : 'The video could not be downloaded here.'); }
  finally { button.disabled = false; button.classList.remove('getting'); label.textContent = short || 'Download video'; }
};
export { fill, corner };
