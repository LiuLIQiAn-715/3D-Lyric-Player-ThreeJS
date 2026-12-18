import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync,
  statSync, writeFileSync, unlinkSync } from 'node:fs';
import { join, parse, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const userData = fileURLToPath(new URL('../UserData', import.meta.url));
export const manifest = 'Config/music-manifest.json';
export const formats = {
  'Music/Audio': /\.(mp3|wav|ogg)$/i,
  'Music/Lyrics': /\.lrc$/i,
  'Fonts/Source': /\.(ttf|otf|woff2?)$/i,
  'UI/Backgrounds': /\.(png|jpe?g|webp)$/i,
};

export function supported(path) {
  const dir = path.slice(0, path.lastIndexOf('/'));
  const name = path.slice(dir.length + 1);
  return Object.hasOwn(formats, dir) && /^[^./\\:\0][^/\\:\0]*$/.test(name) && formats[dir].test(name);
}

const collator = new Intl.Collator('zh-CN', { numeric: true });
const compare = (a,b) => collator.compare(a,b) || (a < b ? -1 : a > b ? 1 : 0);
const stem = file => parse(file).name.normalize('NFC').toLowerCase();

function list(dir, folder, warn) {
  let items;
  try { items = readdirSync(dir, { withFileTypes: true }); }
  catch (e) { if (e.code !== 'ENOENT') warn(folder + ': ' + e.code); return []; }
  const names = [];
  for (const item of items) {
    if (!item.isFile() || item.name.startsWith('.')) continue;
    if (supported(folder + '/' + item.name)) names.push(item.name);
    else warn('不支持的格式或文件名 ' + folder + '/' + item.name);
  }
  return names.sort(compare);
}

function pair(audio, lyrics, warn) {
  const byName = new Map(lyrics.map(name => [stem(name), name]));
  const used = new Set();
  const songs = audio.map(file => {
    const lrc = byName.get(stem(file)) ?? null;
    if (lrc) used.add(lrc);
    else warn('缺少歌词：' + file);
    return { audio: file, lyrics: lrc };
  });
  for (const file of lyrics) if (!used.has(file)) warn('缺少匹配音频：' + file);
  return songs;
}

export function scanMusic(dir, warn = console.warn) {
  return pair(list(join(dir,'Audio'),'Music/Audio',()=>{}), list(join(dir,'Lyrics'),'Music/Lyrics',()=>{}), warn);
}

export function scan(data = userData, fallbackMusic, warn = () => {}, accept = () => true) {
  let music = join(data, 'Music');
  function collect(folder, dir = join(data, folder)) {
    const result = [];
    for (const name of list(dir, folder, warn)) {
      try {
        const info = statSync(join(dir, name), { bigint:true });
        if (info.size === 0n) { warn('空文件：' + name); continue; }
        const version = info.mtimeNs + '-' + info.ctimeNs + '-' + info.size;
        if (accept(join(dir,name),version)) result.push({ name, version });
      } catch (e) { warn(name + ': ' + e.code); }
    }
    return result;
  }
  let audio = collect('Music/Audio');
  if (!audio.length && fallbackMusic) {
    music = fallbackMusic;
    audio = collect('Music/Audio', join(music,'Audio'));
  }
  const lyrics = collect('Music/Lyrics', join(music,'Lyrics'));
  const versions = new Map(lyrics.map(item => [item.name,item.version]));
  const songs = pair(audio.map(item => item.name), [...versions.keys()], warn);
  songs.forEach((song,i) => {
    song.audioVersion = audio[i].version;
    if (song.lyrics) song.lyricsVersion = versions.get(song.lyrics);
  });
  return { music, songs, fonts:collect('Fonts/Source'), backgrounds:collect('UI/Backgrounds') };
}

export function paths(data, library) {
  const paths = new Map();
  for (const s of library.songs) {
    paths.set(join(library.music,'Audio',s.audio), s.audioVersion);
    if (s.lyrics) paths.set(join(library.music,'Lyrics',s.lyrics), s.lyricsVersion);
  }
  for (const f of library.fonts) paths.set(join(data,'Fonts/Source',f.name),f.version);
  for (const f of library.backgrounds) paths.set(join(data,'UI/Backgrounds',f.name),f.version);
  return paths;
}

function serialize({songs,fonts,backgrounds}) {
  return JSON.stringify({ songs, fonts, backgrounds }, null, 2) + '\n';
}

export function save(data, library) {
  const path = join(data, manifest);
  const json = serialize(library);
  mkdirSync(join(data, 'Config'), { recursive:true });
  if (existsSync(path) && readFileSync(path, 'utf8') === json) return;
  const tmp = path + '.' + process.pid + '.tmp';
  writeFileSync(tmp, json, {flag:'wx'});
  try { renameSync(tmp, path); } catch (e) { unlinkSync(tmp); throw e; }
}

export function generate(data = userData, fallbackMusic) {
  const library = scan(data, fallbackMusic, console.warn);
  save(data, library);
  return library;
}

// Poll directory metadata only. Never attach a Windows file handle to each resource.
// Two equal samples debounce copies. Probe only changed files for exclusive locks.
export function monitor(data, fallback, initial, publish, warn = console.warn) {
  let last = JSON.stringify(initial), pending, attempts = 0;
  const probes = new Map();
  return function tick(retry = false) {
    if (retry) {
      for (const p of probes.values()) if (!p.ready) p.attempts = 0;
      attempts = 0;
    }
    const seen = new Set();
    const library = scan(data, fallback, undefined, (path, version) => {
      seen.add(path);
      let probe = probes.get(path);
      if (probe?.version !== version) {
        probe = { version, attempts:0 };
        probes.set(path, probe);
        return false;
      }
      if (probe.ready) return true;
      if (probe.attempts >= 5) return false;
      try {
        closeSync(openSync(path,'r'));
        probe.ready = true;
        return true;
      } catch (e) {
        if (++probe.attempts === 5) warn('暂时跳过 ' + path + ': ' + e.code + '，解除占用后请重新扫描');
        return false;
      }
    });
    for (const path of probes.keys()) if (!seen.has(path)) probes.delete(path);
    const next = JSON.stringify(library);
    if (next !== pending) { pending = next; attempts = 0; return; }
    if ((next === last && !retry) || attempts >= 5) return;
    try {
      save(data,library);
      if (next !== last) publish(library);
      last = next;
    } catch (e) {
      if (++attempts === 5) warn('资源索引暂时无法更新：' + e.message);
    }
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const issues = [];
  const lib = scan(userData, undefined, m => issues.push(m));
  for (const path of paths(userData,lib).keys()) {
    try { closeSync(openSync(path,'r')); } catch (e) { issues.push(path + ': ' + e.code); }
  }
  const path = join(userData, manifest);
  if (check) {
    if (!existsSync(path) || readFileSync(path,'utf8') !== serialize(lib)) issues.push('索引缺失或过期，请运行 Reindex.bat');
  } else save(userData, lib);
  for (const message of issues) console.warn(message);
  if (check && issues.length) process.exitCode = 1;
  console.log(lib.songs.length + ' 首歌曲，' + lib.songs.filter(s=>s.lyrics).length + ' 份已配对歌词，' +
    lib.fonts.length + ' 个字体，' + lib.backgrounds.length + ' 张背景图 → ' + path);
}
