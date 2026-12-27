// The public site's storage: a list of videos in data.json and their files in media/. Read only.
import { readBody } from './ui.js';
const phone = matchMedia('(max-width:600px)').matches;
export const data = await (await fetch('data.json', { cache: 'no-cache' })).json();
const small = new Map([...data.entries, ...data.films].filter(v => v.lightId).map(v => [v.videoId, v.lightId]));
export const store = {
  list: async name => data[name] || [],
  fileUrl: async id => 'media/' + ((phone && small.get(id)) || id),
  readFile: async (id, step) => { const r = await fetch('media/' + id); if (!r.ok) throw new Error('The video did not download. Check your connection and try again.'); return readBody(r, step); },
};
