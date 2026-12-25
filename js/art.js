// The pictures in the app. The butterfly is a photograph of a real Giant Blue Morpho from the Smithsonian's open collection
// (CC0, free for any use). The blue prints, the other three theme pictures and the cover patterns were made for this app.
const at = name => new URL(`../img/${name}.webp`, import.meta.url).href;
export const PICTURES = ['wing-left', 'wing-right', 'body', 'e-camera', 'e-note', 'e-pen'].map(at);

// Themes. Every color in the app comes from one hue (`--h`) and how strong it is (`--s`). The photographs and prints are
// blue, so `tint` turns them to the same hue.
export const THEMES = [
  ['navy', 'Navy', 223, 1, 'brightness(1)'], ['green', 'Green', 150, 1, 'hue-rotate(-82deg) saturate(.8) brightness(.95)'], ['red', 'Red', 352, 1, 'hue-rotate(132deg) saturate(1.5) brightness(1.12)'], ['pink', 'Pink', 328, 1, 'hue-rotate(104deg) saturate(1.15) brightness(1.25)'],
  ['purple', 'Purple', 268, 1, 'hue-rotate(58deg) saturate(1.05) brightness(1.12)'], ['orange', 'Orange', 24, 1, 'hue-rotate(166deg) saturate(1.7) brightness(1.15)'], ['teal', 'Teal', 186, 1, 'hue-rotate(-36deg) saturate(.9)'], ['silver', 'Silver', 223, .12, 'saturate(.1) brightness(1.15)'],
];
export const themeOf = name => THEMES.find(t => t[0] === name) || THEMES[0];
export const EMBLEMS = [['butterfly', 'Butterfly'], ['camera', 'Camera'], ['ball', 'Soccer ball'], ['book', 'Book']];
const chosen = () => document.documentElement.dataset.emblem || 'butterfly';
export const emblemOf = name => (EMBLEMS.some(e => e[0] === name) ? name : 'butterfly');

// The theme's picture. The butterfly's wings turn around the middle, and so does the book's one loose page; the camera and the ball are one
// piece. `cls` is 'rest', 'sway' or 'flap'.
const piece = (cls, name) => `<img class="${cls}" src="${at(name)}" alt="" draggable="false">`;
export const emblem = (cls = 'rest', kind = chosen()) => {
  const parts = { butterfly: [['wl', 'wing-left'], ['wr', 'wing-right'], ['bd', 'body']], book: [['one', 'e-book'], ['leaf', 'e-leaf']], ball: [['one', 'e-ball']], camera: [['one', 'e-camera']] }[kind];
  const inside = parts.map(p => piece(...p)).join('');
  return `<span class="fly e-${kind} ${cls}" aria-hidden="true">${inside}</span>`;
};
export const moving = (el, cls) => { el.classList.remove('rest', 'sway', 'flap'); el.classList.add(cls); };
export const kindOf = fly => ['butterfly', 'camera', 'ball', 'book'].find(k => fly.classList.contains('e-' + k));
// What each picture does when it arrives: the butterfly beats its wings, the ball rolls, the camera takes a picture and the
// book turns one page. All of them end at rest.
export const perform = (fly, ms, way = 1) => {
  const part = c => fly.querySelector('.' + c), kind = kindOf(fly), turn = (e, deg) => ({ transform: `perspective(600px) rotateY(${deg.toFixed(1)}deg)` });
  moving(fly, 'rest');
  if (kind === 'ball') return part('one').animate([{ transform: `rotate(${-540 * way}deg)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.3,.2,.25,1)', fill: 'backwards' });
  if (kind === 'camera') {
    const light = document.createElement('i'); light.className = 'shot'; fly.append(light);
    const at = { duration: 420, delay: Math.max(0, ms * .12), fill: 'both' };
    light.animate([{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1)', offset: .22 }, { opacity: 0, transform: 'scale(1.25)' }], { ...at, easing: 'ease-out' }).finished.catch(() => {}).then(() => light.remove());
    return part('one').animate([{ transform: 'none' }, { transform: 'scale(.94) rotate(-2deg)', offset: .18 }, { transform: 'scale(1.03) rotate(1deg)', offset: .5 }, { transform: 'none' }], { duration: Math.max(500, ms * .75), easing: 'ease-in-out' });
  }
  if (kind === 'book') return part('leaf').animate([{ transform: 'perspective(900px) rotateY(0deg)', opacity: 1 }, { transform: 'perspective(900px) rotateY(-180deg)', opacity: 1 }], { duration: Math.max(700, ms * .8), easing: 'cubic-bezier(.45,.05,.3,1)' });
  const steps = 48, pose = t => 66 * (.5 - .5 * Math.cos(t * Math.PI * 2 * Math.max(3, Math.round(ms / 230)))) * Math.min(1, (1 - t) * 3.2);
  const side = k => Array.from({ length: steps + 1 }, (_, i) => turn(0, k * pose(i / steps)));
  part('wl').animate(side(1), { duration: ms, easing: 'linear' });
  return part('wr').animate(side(-1), { duration: ms, easing: 'linear' });
};
// The opening's big picture becomes the small one in the corner, along the path that suits it. `from` holds the big one and
// `button` the small one, which takes over where the big one lands.
export const settle = (from, button, pace = 1) => {
  const big = from.firstChild, small = button.firstChild, a = from.getBoundingClientRect(), b = small.getBoundingClientRect(), kind = kindOf(big);
  const X = b.left + b.width / 2 - a.left - a.width / 2, Y = b.top + b.height / 2 - a.top - a.height / 2, size = small.offsetWidth / big.offsetWidth;
  const soft = t => (t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2), way = [], wait = kind === 'camera' ? .24 : 0;
  // The ball rolls off to the right first and then up; the others rise in one line, and the butterfly flutters.
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, e = soft(Math.max(0, (t - wait) / (1 - wait)) ** .8), x = kind === 'ball' ? 1 - (1 - e) ** 1.7 : e, y = kind === 'ball' ? e ** 1.9 : e ** 1.3;
    const air = kind === 'butterfly' ? Math.sin(t * 15) * 9 * (1 - t) * Math.min(1, t * 6) : 0, tilt = kind === 'butterfly' ? 14 * Math.sin(Math.PI * e) : kind === 'camera' ? -7 * Math.sin(Math.PI * e) : 0;
    way.push({ transform: `translate3d(${(X * x).toFixed(2)}px,${(Y * y + air).toFixed(2)}px,0) rotate(${tilt.toFixed(2)}deg) scale(${(1 + (size - 1) * e).toFixed(4)})` });
  }
  perform(big, 1050 * pace);
  return from.animate(way, { duration: 1080 * pace, easing: 'linear', fill: 'forwards' });
};
// The front of the opening's journal.
export const COVER = at('cover');
export const picture = name => `url("${at(name)}")`;

// Covers: a pattern printed in white on a colored book, with a label for the initials. Until one is picked, the cover
// follows the theme.
// The colors are the themes' own, the same in Settings and on every cover.
const PRINTED = { navy: '#0a1c4b', green: '#12502f', red: '#96172a', pink: '#a82a68', purple: '#43206f', orange: '#a8480f', teal: '#0b4f58', silver: '#5a6070' };
export const COLORS = THEMES.map(([id, name]) => [id, name, PRINTED[id]]);
export const PATTERNS = [['butterfly', 'Butterfly'], ['camera', 'Camera'], ['soccer', 'Soccer balls'], ['book', 'Book'], ['grass', 'Grass'], ['waves', 'Waves'], ['stars', 'Night sky'], ['mountains', 'Mountains']];
export const themeCover = settings => ({ color: themeOf(settings?.theme)[0], pattern: { ball: 'soccer' }[settings?.emblem] || emblemOf(settings?.emblem) });
export const colorOf = name => (COLORS.find(c => c[0] === name) || COLORS[0])[2];
export const patternOf = name => at(PRINTS[name] ? PRINTS[name][0] : 'c-' + (PATTERNS.some(p => p[0] === name) ? name : 'butterfly'));
// A single picture stands in the middle of the cover's face, right of the spine, above the nameplate; its numbers are the
// middle of the picture in its file. The others fill the whole cover.
const ALONE = { butterfly: [240, 236], camera: [232, 300], book: [232, 255] };
export const bookCover = (letters, { color, pattern } = {}) => { const mid = ALONE[pattern] || (PATTERNS.some(p => p[0] === pattern) ? null : ALONE.butterfly); return `<span class="book" style="background-color:${colorOf(color)}"><img src="${patternOf(pattern)}" alt="" draggable="false"${mid ? ` class="alone" style="--mx:${mid[0] / 464};--my:${mid[1] / 464}"` : ''}><span class="spine"></span><span class="label${letters.replace(/[^\p{L}]/gu, '').length > 2 ? ' three' : ''}" style="color:${colorOf(color)}">${letters.replace(/[^\p{L}]/gu, '')}</span></span>`; };
// The other albums are flat: a color or a photo, a pattern if one is picked, and what the album is for drawn on top.
const PLUS = '<path d="M100 56v88M56 100h88" stroke="#fff" stroke-width="3"/>';
const TOPS = { add: PLUS, addEdits: PLUS, edits: '', video: PLUS, audio: PLUS, text: PLUS };
// Blue prints that belong to one album: the file, and which part of it shows.
const PRINTS = { reel: ['reel', '50%'], video: ['e-camera', '50%'], audio: ['e-note', '50%'], text: ['e-pen', '50%'] };
export const FIRST = { journal: [], add: [['plain', 'Plain']], addEdits: [['plain', 'Plain']], edits: [['reel', 'Film reel']], video: [['video', 'Camera']], audio: [['audio', 'Music note']], text: [['text', 'Pen']] };
const THINGS = ['video', 'audio', 'text'];
export const plate = (kind, { color, pattern, src }) => {
  // The camera, the music note and the pen stand on the color by themselves.
  if (!src && THINGS.includes(pattern)) return `<span class="plate"${color ? ` style="background-color:${colorOf(color)}"` : ''}><span class="thing" style="background-image:url('${at(PRINTS[pattern][0])}')"></span></span>`;
  const under = src ? `<img src="${src}" alt="" draggable="false">${TOPS[kind] ? '<span class="dim"></span>' : ''}` : PRINTS[pattern] ? `<span class="print${color ? ' dyed' : ''}" style="background-image:url('${at(PRINTS[pattern][0])}');background-position:${PRINTS[pattern][1]}"></span>${TOPS[kind] ? '<span class="dim deep"></span>' : ''}` : pattern === 'plain' ? '' : `<img class="pattern${TOPS[kind] ? ' faint' : ''}" src="${patternOf(pattern)}" alt="" draggable="false">`;
  return `<span class="plate"${color ? ` style="background-color:${colorOf(color)}"` : ''}>${under}${TOPS[kind] ? `<svg viewBox="0 0 200 200" aria-hidden="true">${TOPS[kind]}</svg>` : ''}</span>`;
};
