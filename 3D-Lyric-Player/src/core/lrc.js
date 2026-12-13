const timeTag = /^(\d{1,8}):([0-5]\d)(?:[.:](\d{1,3}))?$/;

export function parseLrc(source = '') {
  const metadata = { title: '', artist: '', offsetMs: 0 };
  const entries = [];
  for (const line of source.replace(/^\uFEFF/, '').split(/\r\n?|\n/)) {
    const info = line.trim().match(/^\[(ti|ar|offset):([^\]]*)\]$/i);
    if (info) {
      const key = info[1].toLowerCase();
      const value = info[2].trim();
      if (key === 'ti') metadata.title = value;
      if (key === 'ar') metadata.artist = value;
      if (key === 'offset' && /^[+-]?\d{1,9}$/.test(value)) metadata.offsetMs = Number(value);
      continue;
    }
    let tail = line.trimStart();
    const times = [];
    while (tail.startsWith('[')) {
      const tag = tail.match(/^\[([^\]]*)\]/);
      if (!tag) break;
      tail = tail.slice(tag[0].length).trimStart();
      const time = tag[1].match(timeTag);
      if (time) times.push(Number(time[1]) * 60 + Number(time[2]) + Number('0.' + (time[3] ?? '0')));
    }
    for (const time of times) entries.push({ time, text: tail.trim() });
  }
  let order = 0;
  entries.sort((a, b) => a.time - b.time);
  for (const entry of entries) {
    // LRC positive offsets advance the lyrics.
    entry.time = Math.max(0, entry.time - metadata.offsetMs / 1000);
    if (entry.text) entry.order = order++;
  }
  return { metadata, entries, hasLyrics: order > 0 };
}

import { defaults } from '../../config.js';
export { defaults };

const smooth = (n) => n * n * (3 - 2 * n);

export function sampleLyrics(entries, time, settings = defaults) {
  if (!Number.isFinite(time) || time < 0) return [];
  let low = 0;
  let high = entries.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (entries[mid].time <= time) low = mid + 1;
    else high = mid;
  }
  const visible = [];
  const exit = settings.fadeIn + settings.hold;
  for (let index = low - 1; index >= 0 && visible.length < settings.maxVisible; index--) {
    const entry = entries[index];
    const age = time - entry.time;
    if (!entry.text || age >= exit + settings.fadeOut) break;
    const leave = age >= exit ? smooth((age - exit) / settings.fadeOut) : 0;
    const alpha = age < settings.fadeIn ? smooth(age / settings.fadeIn) : 1 - leave;
    const side = settings.position === 'alternate' ? entry.order % 2 ? 'right' : 'left' : settings.position;
    visible.push({ ...entry, side, alpha, leave });
  }
  return visible.reverse();
}
