import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, parse, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const userData = fileURLToPath(new URL('../UserData', import.meta.url));
export const manifest = 'Config/music-manifest.json';

export function files(dir, pattern) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter(f => f.isFile() && !f.name.startsWith('.') && pattern.test(f.name))
    .map(f => f.name).sort((a, b) => a.localeCompare(b, 'zh-CN', { numeric: true }));
}

export const formats = {
  'Fonts/Source': /\.(ttf|otf|woff2?)$/i,
  'UI/Backgrounds': /\.(png|jpe?g|webp)$/i,
};

export function isAppearanceFile(path) {
  const dir = path.slice(0, path.lastIndexOf('/'));
  const name = path.slice(dir.length + 1);
  return Object.hasOwn(formats, dir) && /^[^./\\:\0][^/\\:\0]*$/.test(name) && formats[dir].test(name);
}

function resources(data, folder) {
  const dir = join(data, folder);
  return files(dir, formats[folder]).map(name => {
    const info = statSync(join(dir, name), { bigint: true });
    return { name, version: info.mtimeNs + '-' + info.ctimeNs + '-' + info.size };
  });
}

const stem = file => parse(file).name.normalize('NFC').toLowerCase();

export function scanMusic(dir, warn = console.warn) {
  const audio = files(join(dir, 'Audio'), /\.(mp3|wav|ogg)$/i);
  const lyrics = files(join(dir, 'Lyrics'), /\.lrc$/i);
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

export function generate(data = userData, fallbackMusic) {
  let music = join(data, 'Music');
  let songs = scanMusic(music);
  if (!songs.length && fallbackMusic) {
    music = fallbackMusic;
    songs = scanMusic(music);
  }
  const path = join(data, manifest);
  const fonts = resources(data, 'Fonts/Source');
  const backgrounds = resources(data, 'UI/Backgrounds');
  const json = JSON.stringify({ songs, fonts, backgrounds }, null, 2) + '\n';
  mkdirSync(join(data, 'Config'), { recursive: true });
  if (!existsSync(path) || readFileSync(path, 'utf8') !== json) writeFileSync(path, json);
  return { songs, music, fonts, backgrounds };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { songs, fonts, backgrounds } = generate();
  console.log(songs.length + ' 首歌曲，' + fonts.length + ' 个字体，' + backgrounds.length + ' 张背景图 → ' + join(userData, manifest));
}
