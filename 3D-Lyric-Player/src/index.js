import { defaults, parseLrc } from './core/lrc.js';
import { Overlay } from './three/Overlay.js';
import { Panel } from './ui/Panel.js';

export { parseLrc, sampleLyrics, defaults } from './core/lrc.js';

const formats = { mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg' };
const folder = url => new URL(url.replace(/\/?$/, '/'), document.baseURI).href;
const fileURL = (base, name, version) => new URL(encodeURIComponent(name) + (version ? '?v=' + encodeURIComponent(version) : ''), base).href;

async function read(url, signal) {
  const response = await fetch(url, { signal, cache: 'no-cache' });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  if (response.headers.get('content-type')?.includes('text/html')) throw new Error('收到 HTML，请检查 base 和静态路径 ' + url);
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
    this.fontUrl = fontUrl;
    this.fonts = base + 'Fonts/Source/';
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
    try {
      await this.reload();
    } catch (error) {
      if (!signal.aborted) {
        this.ui.message('无法读取曲库，请检查索引');
        console.warn('ThreeLyricPlayer', error);
        await this.ui.editor.resources({});
      }
    }
  }

  async reload(rescan = false) {
    const { signal } = this.events;
    const revision = this.revision = (this.revision || 0) + 1;
    const url = new URL(this.manifest, document.baseURI);
    if (rescan && import.meta.hot) url.searchParams.set('rescan','1');
    const manifest = await (await read(url, signal)).json();
    if (signal.aborted || this.revision !== revision) return;
    if (!Array.isArray(manifest.songs)) throw new Error('曲库索引格式错误');
    this.songs = manifest.songs.filter(s => typeof s.audio === 'string' && /\.(mp3|ogg|wav)$/i.test(s.audio));
    const resources = this.ui.editor.resources(manifest);
    const index = this.songs.findIndex(s => s.audio === this.current?.audio);
    if (index >= 0) {
      this.index = index;
      const next = this.songs[index];
      if (next.lyrics !== this.current.lyrics || next.lyricsVersion !== this.current.lyricsVersion) {
        this.current = next;
        await this.loadLyrics(next);
      }
    } else if (this.current && !this.audio.paused) {
      // Let already buffered sound finish. Next starts at the first remaining song.
      this.index = -1;
      this.ui.message('当前曲目已移除，可切换到其他歌曲');
    } else if (this.songs.length) await this.select(0);
    else this.empty();
    await resources;
  }

  empty() {
    this.pending?.abort();
    this.index = -1;
    this.current = null;
    this.audio.removeAttribute('src');
    this.audio.load();
    this.song = parseLrc();
    this.invalidate?.();
    this.ui.track('音乐播放器','',false);
    this.ui.message('曲库为空，请添加音乐并扫描');
  }

  async select(index, play = false) {
    const count = this.songs.length;
    if (!count || this.events.signal.aborted) return;
    this.pending?.abort();
    this.index = (index % count + count) % count;
    const previous = this.current;
    this.current = this.songs[this.index];
    if (previous && previous.audio !== this.current.audio) this.ui.editor.trackChanged();
    const { audio, audioVersion } = this.current;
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
    this.audio.src = fileURL(this.music, audio, audioVersion);
    const loaded = this.loadLyrics(this.current);
    if (play) this.toggle();
    await loaded;
  }

  async loadLyrics({audio, lyrics, lyricsVersion}) {
    this.pending?.abort();
    this.pending = new AbortController();
    const { signal } = this.pending;
    const name = audio.replace(/\.[^.]+$/, '');
    this.ui.track(name, '', true);
    this.song = parseLrc();
    this.invalidate?.();
    if (!lyrics) return this.ui.message('此曲暂无歌词');
    try {
      const text = await (await read(fileURL(this.lyrics, lyrics, lyricsVersion), signal)).text();
      if (/^\s*<(?:!doctype|html)/i.test(text)) throw new Error('歌词地址返回 HTML');
      if (signal.aborted) return;
      this.song = parseLrc(text, { bilingual: this.bilingual });
      this.invalidate?.();
      const { title, artist } = this.song.metadata;
      this.ui.track(title || name, artist, true);
      if (!this.song.hasLyrics) this.ui.message('此曲暂无有效歌词');
    } catch (error) {
      if (!signal.aborted) {
        console.warn('[3D-Lyric-Player] ' + lyrics, error);
        this.ui.message('歌词读取失败，仍可播放音乐');
      }
    }
  }

  async toggle() {
    if (!this.audio.src || this.events.signal.aborted) return;
    if (!this.audio.paused) return this.audio.pause();
    if (this.index < 0) return this.songs.length ? this.select(0,true) : this.empty();
    if (this.current?.audioVersion !== this.songs[this.index]?.audioVersion && this.audio.ended) return this.select(this.index,true);
    const signal = this.events.signal;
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
