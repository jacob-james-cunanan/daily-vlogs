// The public site: the app's opening, library, journal and other edits, for watching only.
import { $, h, wait, EASE, logo } from './ui.js';
import { emblem, bookCover, plate, themeOf, emblemOf, themeCover } from './art.js';
import { intro } from './intro.js';
import { data, store } from './store.js';
import { journal } from './journal.js';
import { otherEdits } from './edits.js';

const view = $('view'), root = document.documentElement, [, , hue, strength, tint] = themeOf(data.theme);
root.dataset.emblem = emblemOf(data.emblem);
root.style.setProperty('--h', hue); root.style.setProperty('--s', strength); root.style.setProperty('--tint', tint); root.style.setProperty('--photo', 'none,none');

let leave = null, busy = false;
const MOVES = {
  push: [[{ transform: 'translateX(100%)' }, { transform: 'none' }], [{ transform: 'none' }, { transform: 'translateX(-28%)' }]],
  pop: [[{ transform: 'translateX(-28%)' }, { transform: 'none' }], [{ transform: 'none' }, { transform: 'translateX(100%)' }]],
};
const show = async (screen, how) => {
  if (busy) return;
  busy = true;
  let el;
  try { el = await screen(); } catch (e) { busy = false; throw e; }
  leave?.(); leave = el.leave || null;
  const old = [...view.children];
  for (const o of old) o.inert = true;
  if (how === 'pop') view.prepend(el); else view.append(el);
  el.placed?.(); el.inert = true;
  const options = { duration: 400, easing: EASE, fill: 'both' }, run = [el.animate(MOVES[how][0], options), ...old.slice(-1).map(o => o.animate(MOVES[how][1], options))];
  run.forEach(a => a.pause());
  await Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), wait(90)]);
  run.forEach(a => a.play());
  await run[0].finished.catch(() => {});
  old.forEach(o => o.remove()); run[0].cancel(); el.inert = false; busy = false;
  el.arrived?.();
};
const nav = { library: () => show(library, 'pop'), edits: id => show(() => otherEdits(nav, id), 'push'), reading: true, remove: false };
const many = (n, one) => (n ? `${n} ${one}${n === 1 ? '' : 's'}` : 'Nothing here yet');

const library = () => {
  const look = { ...themeCover(data), ...data.covers?.journal }, corner = h('span', { class: 'flybutton', art: emblem('rest') });
  const album = (art, name, about, go) => h('button', { class: 'album', onclick: go }, h('i', { class: 'cover', art }), h('b', {}, name), h('small', {}, about));
  const albums = h('div', { class: 'albums' }, album(bookCover('JC', look), 'SLV’s Journal', many(data.entries.length, 'day'), () => show(() => journal(nav), 'push')), album(plate('edits', { color: '', pattern: 'reel', ...data.covers?.edits }), 'Other Edits', many(data.films.length, 'video'), () => nav.edits()));
  const newest = data.entries.at(-1), up = newest ? 'Newest: ' + new Date(newest.date + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : '';
  const el = h('div', { class: 'screen library' }, h('header', {}, logo(() => {}), h('span', { class: 'gap' }), corner), albums, h('p', { class: 'quiet newest' }, up));
  el.arrive = delay => [...el.children].slice(1).forEach((c, i) => c.animate([{ opacity: 0, transform: 'translate3d(0,14px,0)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: delay + i * 45, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }));
  return el;
};

// A link to one video opens it right after the opening.
const asked = async () => {
  const id = decodeURIComponent(location.hash.slice(1));
  if (data.entries.some(e => e.date === id)) return journal(nav, id);
  if (data.films.some(f => f.id === id)) return otherEdits(nav, id);
  return library();
};
const opening = async () => {
  const { el, ready, play } = intro('SLV'), next = asked().catch(library);
  await ready();
  view.replaceChildren(el);
  let under;
  await play(next.then(page => { under = page; under.inert = true; view.prepend(under); under.placed?.(); leave = under.leave || null; return under; }));
  under.inert = false; under.arrived?.();
};
opening();
