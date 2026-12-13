import { defaults } from '../../config.js';

export { defaults };

const timeTag = /^(\d{1,8}):([0-5]\d)(?:[.:](\d{1,3}))?$/;
const kana = /[\u3040-\u30ff]/;
const hangul = /[\uac00-\ud7af]/;
const han = /[\u4e00-\u9fff]/;
const latin = /[a-z]/i;
const cyrillic = /[\u0400-\u04ff]/;
const otherScript = /[\u0600-\u06ff\u0e00-\u0e7f]/;

// Broad script buckets only. This is not language detection: it keeps two cues in
// the same script (for example Chinese + Chinese) apart unless the user opts in.
function scriptOf(text) {
  if (kana.test(text)) return 'kana';
  if (hangul.test(text)) return 'hangul';
  if (cyrillic.test(text)) return 'cyrillic';
  if (otherScript.test(text)) return 'other';
  if (latin.test(text)) return 'latin';
  if (han.test(text)) return 'han';
  return 'other';
}

// Group raw cues that share a timestamp (or fall inside the optional tolerance)
// and pair exactly two distinct texts as a bilingual line. Anything ambiguous is
// kept as ordinary cues; the parser never guesses languages.
function groupCues(raw, tolerance) {
  const groups = [];
  for (let index = 0; index < raw.length;) {
    const first = raw[index];
    const group = [first];
    let next = index + 1;
    while (next < raw.length && raw[next].time - first.time <= tolerance) {
      group.push(raw[next]);
      next++;
    }
    groups.push(group);
    index = next;
  }
  return groups;
}

export function parseLrc(source = '', options = {}) {
  const metadata = { title: '', artist: '', offsetMs: 0 };
  const raw = [];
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
    for (const time of times) raw.push({ time, text: tail.trim() });
  }

  raw.sort((a, b) => a.time - b.time);
  // LRC positive offsets advance the lyrics.
  for (const cue of raw) cue.time = Math.max(0, cue.time - metadata.offsetMs / 1000);

  const bilingual = options.bilingual ?? defaults.bilingual ?? {};
  const pairing = bilingual.enabled !== false && bilingual.sameTimestampPairing !== false;
  const tolerance = Math.max(0, Number(bilingual.pairTolerance) || 0);
  const pairSameScript = bilingual.pairSameScript === true;
  const entries = [];
  let order = 0;

  for (const group of groupCues(raw, tolerance)) {
    const texts = [];
    for (const cue of group) {
      if (cue.text && !texts.includes(cue.text)) texts.push(cue.text);
    }
    if (!texts.length) {
      entries.push({ time: group[0].time, text: '' });
      continue;
    }
    if (pairing && texts.length === 2 && (pairSameScript || scriptOf(texts[0]) !== scriptOf(texts[1]))) {
      // One slot, one order, one fade/dissolve: primary and secondary travel together.
      entries.push({
        time: group[0].time,
        text: texts[0], primary: texts[0], secondary: texts[1],
        order: order++,
      });
      continue;
    }
    // Three or more distinct lines, or pairing disabled: preserve every line as
    // its own cue so no text is silently dropped or merged.
    for (const text of texts) {
      const cue = group.find(item => item.text === text);
      entries.push({ time: cue.time, text, order: order++ });
    }
  }

  return { metadata, entries, hasLyrics: order > 0 };
}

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