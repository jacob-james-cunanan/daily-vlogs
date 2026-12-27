// The third album, for the owner's account: videos that aren't daily vlogs. The newest one plays in front, and the others
// lie on a strip of film under it.
import { h, icon, logo, libraryButton, playerBar, twice, toast, problem, isoDay, say, wait } from './ui.js';
import { emblem } from './art.js';
import { store } from './store.js';
import { fill, corner, download, glow } from './journal.js';

const SHOWN = 5;
const dayOf = f => isoDay(new Date(f.approvedAt));
export const listFilms = async () => (await store.list('films')).sort((a, b) => (a.approvedAt < b.approvedAt ? 1 : -1));

export const otherEdits = async (nav, wanted, films) => {
  if (!films) try { films = await listFilms(); } catch (e) { films = []; toast(problem(e)); }
  const el = h('div', { class: 'screen journal films' }, h('header', {}, logo(() => nav.library()), h('span', { class: 'gap' }), libraryButton(() => nav.library())));
  if (!films.length) {
    el.append(h('div', { class: 'blank' }, h('div', { class: 'still', art: emblem('rest') }), h('div', { class: 'paper' }, h('h2', {}, 'No other edits yet'), h('p', { class: 'quiet' }, nav.reading ? 'New videos show up here.' : 'Videos that aren’t part of your journal show up here.'), nav.addEdit && h('button', { class: 'big', onclick: () => nav.addEdit() }, 'Add an edit'))));
    return el;
  }
  let shown = SHOWN, find = '', here = films.find(f => f.id === wanted) || films[0];
  const title = h('h1', { class: 'filmtitle' }), body = h('div', { class: 'filmbody' }), strip = h('div', { class: 'strip', role: 'group', 'aria-label': 'Other edits' });
  const search = h('input', { type: 'search', placeholder: 'Find by title', 'aria-label': 'Find an edit by title', oninput: () => { find = search.value.trim().toLowerCase(); frames(); } }), more = h('button', { class: 'text', onclick: () => { shown += SHOWN; frames(); } }), none = h('p', { class: 'quiet' }, 'No edit has that title.');
  el.append(title, body, h('div', { class: 'reel' }, strip, none, h('div', { class: 'row' }, more), films.length > 1 ? h('label', { class: 'field find' }, search) : ''));
  el.leave = () => body.querySelectorAll('video').forEach(v => v.pause());

  const frames = async () => {
    const list = (find ? films.filter(f => f.title.toLowerCase().includes(find)) : films.slice(0, shown));
    none.hidden = list.length > 0; strip.hidden = !list.length;
    const left = films.length - shown;
    more.hidden = !!find || left <= 0; more.textContent = `Show previous ${Math.min(SHOWN, left)}`;
    const pictures = await Promise.all(list.map(async f => {
      const b = h('button', { 'aria-label': f.title, 'aria-pressed': String(f === here), onclick: () => { if (f !== here) { here = f; show(); for (const x of strip.children) x.setAttribute('aria-pressed', String(x === b)); el.scrollTo({ top: 0, behavior: 'smooth' }); } } }, h('img', { src: f.posterId ? await store.fileUrl(f.posterId).catch(() => '') : '', alt: '' }), h('span', {}, f.title));
      return b;
    }));
    strip.replaceChildren(...pictures);
  };
  const show = async () => {
    const f = here, url = async id => (id ? store.fileUrl(id).catch(() => '') : ''), [src, poster] = await Promise.all([url(f.videoId), url(f.posterId)]);
    if (f !== here) return;
    body.querySelectorAll('video').forEach(v => v.pause());
    const v = h('video', { src, poster, playsinline: true, preload: 'metadata' }), front = h('div', { class: 'front is-video' }, v, h('button', { class: 'press', 'aria-label': 'Play the video full screen', onclick: () => fill(v, front, f) }, icon('play', 34)), corner(() => fill(v, front, f))), stage = h('div', { class: 'stage' }, front);
    for (const n of ['play', 'pause', 'ended']) v.addEventListener(n, () => front.classList.toggle('playing', !v.paused && !v.ended));
    glow(poster, stage);
    title.replaceChildren(h('span', {}, f.title), h('small', {}, say(dayOf(f), { month: 'long', day: 'numeric', year: 'numeric' })));
    title.classList.toggle('long', f.title.length > 16);
    const post = nav.post?.({ id: f.id, title: f.title, date: dayOf(f), videoId: f.videoId });
    body.replaceChildren(stage, playerBar(v, { duration: f.duration, slots: f.slots || [] }), h('div', { class: 'actions' }, h('button', { class: 'big line', onclick: e => download({ ...f, name: f.title }, e.currentTarget) }, icon('save', 19), h('span', {}, 'Download video')), post),
      nav.remove === false ? '' : h('div', { class: 'row' }, twice('Delete', 'Tap again to delete', async () => { await store.remove('films/' + f.id); for (const id of [f.videoId, f.posterId]) if (id) store.removeFile(id).catch(() => {}); toast('Deleted'); nav.edits(undefined, 'fade'); })));
    for (const x of [title, body]) x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
  };
  await Promise.all([show(), frames()]);
  await Promise.race([Promise.all([...el.querySelectorAll('img')].map(i => i.decode().catch(() => {}))), wait(1200)]);
  return el;
};
