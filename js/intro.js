// The opening: a journal lying on dark linen. Its name is stamped on the cover in silver. The journal then comes closer
// by itself, until the page behind it takes over, while the initials and the theme's picture move to the places they keep in the app.
import { h, wait } from './ui.js';
import { emblem, perform, settle, COVER } from './art.js';

const loaded = src => { const i = new Image(); i.src = src; return i.decode(); };

export const intro = (mine, label = `${mine}’s Journal`) => {
  const slv = h('span', { class: 'slv' }, mine), lines = [h('div', {}, slv, h('span', { class: 'rest' }, '’s')), h('div', {}, h('span', { class: 'rest' }, 'Journal'))], name = h('div', { class: 'mark' }, ...lines);
  const bug = h('div', { class: 'bigfly', art: emblem('rest') }), linen = h('i', { class: 'linen' });
  const tome = h('div', { class: 'tome', 'aria-hidden': true }, h('i', { class: 'boards' }), h('i', { class: 'leather', style: `background-image:url("${COVER}")` })), top = h('div', { class: 'tome stamp', 'aria-hidden': true }, bug, name);
  const hint = h('p', { class: 'hint' }, h('b', {}, new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })));
  const el = h('div', { class: 'opening', role: 'img', 'aria-label': label }, linen, tome, top, hint);

  // Script letters reach out of the space they are given, on one side more than the other. Every line is moved so that what
  // is seen of it stands in the middle.
  const center = () => {
    const g = document.createElement('canvas').getContext('2d'); g.font = '200px Italianno';
    [mine + '’s', 'Journal'].forEach((t, i) => { const m = g.measureText(t); lines[i].style.left = ((m.width - m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 400).toFixed(3) + 'em'; });
  };
  // Nothing shows until the lettering and the pictures are there, so nothing pops in late.
  const ready = () => Promise.race([Promise.all([document.fonts.load('116px Italianno', mine + '’s Journal'), ...[...bug.querySelectorAll('img')].map(i => i.decode()), loaded(COVER)]).catch(() => {}), wait(2500)]).then(center);
  // The journal comes into the light, and the name appears on it, whole letters at a time.
  let begun = [];
  const write = () => {
    const play = (e, frames, o) => begun.push(e.animate(frames, { fill: 'backwards', ...o }));
    play(linen, [{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    for (const t of [tome, top]) play(t, [{ opacity: 0, transform: 'translate3d(0,10px,0) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.7,.2,1)' });
    play(bug, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 80, easing: 'ease-in-out' });
    lines.forEach((line, i) => play(line, [{ opacity: 0, transform: 'translate3d(0,6px,0)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 120 + i * 100, easing: 'cubic-bezier(.2,.7,.2,1)' }));
    play(hint, [{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: 240, easing: 'ease-out' });
  };

  // `page` already lies underneath. It resolves when the page can be used.
  const open = async page => {
    begun.forEach(a => a.finish()); begun = [];
    const mark = page.querySelector('.logo span'), corner = page.querySelector('.flybutton'), s = slv.getBoundingClientRect(), m = mark.getBoundingClientRect();
    const same = mark.textContent === mine, o = { fill: 'forwards' }, run = [];
    mark.style.opacity = 0; if (corner) corner.style.opacity = 0;
    el.classList.add('leaving');
    hint.animate([{ opacity: 1 }, { opacity: 0 }], { ...o, duration: 135 });
    // The journal comes a little closer and gives way to the page.
    const near = { ...o, duration: 465, easing: 'cubic-bezier(.4,0,.2,1)' };
    run.push(tome.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .25 }, { transform: 'scale(1.12)', opacity: 0 }], near));
    run.push(linen.animate([{ opacity: 1 }, { opacity: 0 }], { ...near, delay: 90 }));
    for (const x of name.querySelectorAll('.rest')) x.animate([{ opacity: 1 }, { opacity: 0 }], { ...o, duration: 195 });
    // The initials glide to the corner they stand in from then on.
    const color = getComputedStyle(mark).color, ink = getComputedStyle(slv).color;
    if (same) {
      slv.style.transformOrigin = '0 0';
      run.push(slv.animate([{ transform: 'none', color: ink }, { transform: `translate3d(${m.left - s.left}px,${m.top - s.top}px,0) scale(${m.width / s.width})`, color }], { ...o, duration: 675, delay: 90, easing: 'cubic-bezier(.55,0,.12,1)' }));
      slv.animate([{ textShadow: getComputedStyle(name).textShadow }, { textShadow: '0 0 0 transparent' }], { ...o, duration: 375, delay: 225 });
    } else {
      slv.animate([{ opacity: 1 }, { opacity: 0 }], { ...o, duration: 225, delay: 75 });
      run.push(mark.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 285, delay: 525, easing: 'ease-out', fill: 'both' }));
    }
    // The picture gets its color on the way to its corner, each kind in its own manner. Without a corner it leaves.
    bug.firstChild.animate([{ filter: getComputedStyle(bug.firstChild).filter }, { filter: 'grayscale(0) brightness(1) contrast(1)' }], { ...o, duration: 525, delay: 45, easing: 'ease-in-out' });
    if (corner) run.push(settle(bug, corner, .75));
    else { perform(bug.firstChild, 525); run.push(bug.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,-60px,0) scale(.8)' }], { ...o, duration: 390, delay: 105, easing: 'cubic-bezier(.5,0,.8,.5)' })); }
    page.arrive?.(465, !!corner);
    await Promise.all(run.map(a => a.finished));
    mark.style.opacity = ''; if (corner) corner.style.opacity = '';
    el.remove();
  };
  // From nothing to the page: it appears, stands long enough to be read, and opens. `next` is the page, put in its place.
  const play = async next => { write(); const [page] = await Promise.all([next, wait(700)]); await open(page); };
  return { el, ready, play };
};
