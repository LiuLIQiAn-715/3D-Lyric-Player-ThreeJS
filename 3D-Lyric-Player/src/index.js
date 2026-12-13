import { defaults, parseLrc } from './core/lrc.js';
import { Overlay } from './three/Overlay.js';
import { Panel } from './ui/Panel.js';

export { parseLrc, sampleLyrics, defaults } from './core/lrc.js';

const formats = { mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg' };
const folder = url => new URL(url.replace(/\/?$/, '/'), document.baseURI).href;
const fileURL = (base, name) => new URL(encodeURIComponent(name), base).href;

async function read(url, signal) {
  const response = await fetch(url, { signal, cache: 'no-cache' });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response;
}

export class ThreeLyricPlayer {
  constructor({ renderer, dataUrl = './3D-Lyric-Player/UserData/', musicBaseUrl, lyricsBaseUrl,
                manifestUrl, fontUrl, lyrics, preview = false }) {
    const base = folder(dataUrl);
    this.music = folder(musicBaseUrl || base + 'Music/Audio/');
    this.lyrics = folder(lyricsBaseUrl || base + 'Music/Lyrics/');
    this.manifest = manifestUrl || base + 'Config/music-manifest.json';
    const bilingual = { ...defaults.bilingual, ...(lyrics?.bilingual || {}) };
    bilingual.primary = { ...defaults.bilingual.primary, ...(bilingual.primary || {}) };
    bilingual.secondary = { ...defaults.bilingual.secondary, ...(bilingual.secondary || {}) };
    this.bilingual = bilingual;
    const font = bilingual.primary.fontFile || lyrics?.fontFile || defaults.fontFile;
    this.fontUrl = fontUrl ?? (font && fileURL(base + 'Fonts/Source/', font));
    this.secondaryFontUrl = bilingual.secondary.fontFile
      ? fileURL(base + 'Fonts/Source/', bilingual.secondary.fontFile) : null;
    this.backgrounds = base + 'UI/Backgrounds/';
    this.audio = new Audio();
    this.audio.preload = 'metadata';
    this.audio.volume = .7;
    this.overlay = new Overlay(renderer, lyrics);
    this.index = -1;
    this.songs = [];
    this.song = parseLrc('', { bilingual });
    this.preview = preview;
    this.events = new AbortController();
  }

  init() {
    return this.ready ??= this.start();
  }

  async start() {
    const { signal } = this.events;
    if (signal.aborted) return;
    this.ui = new Panel(this, signal);
    this.audio.addEventListener('play', () => { this.preview = false; }, { signal });
    this.audio.addEventListener('error', () => {
      this.ui.message('音频加载失败，请检查路径或编码');
    }, { signal });
    const font = this.overlay.loadFonts(this.fontUrl, this.secondaryFontUrl);
    try {
      const { songs } = await (await read(this.manifest, signal)).json();
      if (signal.aborted) return;
      this.songs = songs.filter(s => typeof s.audio === 'string' && /\.(mp3|ogg|wav)$/i.test(s.audio));
      if (this.songs.length) await this.select(0);
      else this.ui.message('曲库为空，请添加音乐并扫描');
    } catch (error) {
      if (!signal.aborted) {
        this.ui.message('无法读取曲库，请检查索引');
        console.warn('ThreeLyricPlayer', error);
      }
    }
    await font;
  }

  async select(index, play = false) {
    const count = this.songs.length;
    if (!count || this.events.signal.aborted) return;
    this.pending?.abort();
    this.pending = new AbortController();
    const { signal } = this.pending;
    this.index = (index % count + count) % count;
    const { audio, lyrics } = this.songs[this.index];
    const name = audio.replace(/\.[^.]+$/, '');
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    this.song = parseLrc();
    this.update(0);
    this.ui.track(name, '', false);
    const mime = formats[audio.split('.').at(-1).toLowerCase()];
    if (!this.audio.canPlayType(mime)) {
      this.ui.message('浏览器不支持此音频格式');
      return;
    }
    this.audio.src = fileURL(this.music, audio);
    this.ui.track(name, '', true);
    if (play) this.toggle();
    if (!lyrics) return this.ui.message('此曲暂无歌词');
    try {
      const text = await (await read(fileURL(this.lyrics, lyrics), signal)).text();
      if (signal.aborted) return;
      this.song = parseLrc(text, { bilingual: this.bilingual });
      this.invalidate?.();
      const { title, artist } = this.song.metadata;
      this.ui.track(title || name, artist, true);
      if (!this.song.hasLyrics) this.ui.message('此曲暂无有效歌词');
    } catch {
      if (!signal.aborted) this.ui.message('歌词读取失败，仍可播放音乐');
    }
  }

  async toggle() {
    if (!this.audio.src || this.events.signal.aborted) return;
    if (!this.audio.paused) return this.audio.pause();
    const signal = this.pending.signal;
    try { await this.audio.play(); }
    catch (error) {
      if (!signal.aborted && error.name !== 'AbortError') this.ui.message('无法播放，请检查音频或再次点击');
    }
  }

  update(delta) {
    if (this.events.signal.aborted) return;
    const time = this.ui?.showLyrics && !this.audio.ended ? this.audio.currentTime : NaN;
    this.overlay.update(this.song.entries, time, this.preview && time === 0);
  }

  renderOverlay() { if (!this.events.signal.aborted) this.overlay.render(); }
  resize() { if (!this.events.signal.aborted) this.overlay.resize(); }
  setPaused(value) { this.ui?.pauseScene(Boolean(value)); }

  dispose() {
    if (this.events.signal.aborted) return;
    this.events.abort();
    this.pending?.abort();
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    this.ui?.dispose();
    this.overlay.dispose();
  }
}
