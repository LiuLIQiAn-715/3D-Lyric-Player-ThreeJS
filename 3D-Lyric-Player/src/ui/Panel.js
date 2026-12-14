import { icon } from './icons.js';
import { styles } from '../styles/glass.js';
import { appearance, settings } from './appearance.js';

const time = s => Number.isFinite(s)
  ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00';

function button(id, label, symbol = id) {
  return '<button id="' + id + '" title="' + label + '" aria-label="' + label + '">' +
    (symbol === '词' ? symbol : icon(symbol)) + '</button>';
}

const template = `
<section aria-label="音乐播放器">
  <button id="mini" aria-label="展开音乐播放器" aria-expanded="false">
    <span class="wave"><i></i><i></i><i></i><i></i><i></i></span>
    <strong id="summary">音乐播放器</strong><span class="disc">${icon('play')}</span>
  </button>
  <div id="panel" hidden>
    <header>
      <span class="badge">${icon('music')}</span>
      <div class="meta"><strong id="title">音乐播放器</strong><small id="artist"></small></div>
      ${button('settings','外观设置')}${button('fold','折叠播放器')}
    </header>
    <small id="message" role="status"></small>
    <input type="range" id="seek" min="0" max="1" value="0" step="0.01" aria-label="播放进度">
    <div class="times"><span id="now">0:00</span><span id="end">0:00</span></div>
    <div class="controls">
      ${button('lyrics','显示歌词','词')}${button('prev','上一首')}${button('toggle','播放','play')}
      ${button('next','下一首')}${button('speaker','静音')}
    </div>
    <label class="volume">音量<input id="volume" type="range" min="0" max="1" value=".7" step=".01"></label>
    ${settings}
  </div>
</section>`;

export class Panel {
  constructor(player, signal) {
    const audio = player.audio;
    this.showLyrics = true;
    const host = this.host = document.createElement('div');
    host.dataset.lyricPlayer = '';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + styles + '</style>' + template;
    document.body.append(host);
    const get = this.get = id => root.getElementById(id);
    const on = (node, type, fn) => node.addEventListener(type, fn, { signal });
    const click = (id, fn) => on(get(id), 'click', fn);
    this.track('音乐播放器', '', false);
    this.editor = appearance(host, player, get, on, click);
    const config = this.editor.values;

    on(window, 'pointermove', e => {
      if (config.expandOnHover === false || e.pointerType !== 'mouse' || this.paused) return;
      const corner = host.dataset.corner;
      const reach = Math.max(.5, Math.min(2, config.scale / 100));
      const dx = corner.endsWith('r') ? innerWidth - e.clientX : e.clientX;
      const dy = corner.startsWith('b') ? innerHeight - e.clientY : e.clientY;
      if (dx < 205 * reach && dy < 88 * reach) {
        clearTimeout(this.timer);
        this.timer = null;
        if (!this.locked && !get('mini').hidden) this.open(true);
      } else {
        this.locked = false;
        if (get('mini').hidden && !host.matches(':hover') && !this.timer) this.schedule();
      }
    });
    on(host, 'pointerenter', e => {
      clearTimeout(this.timer);
      this.timer = null;
      if (config.expandOnHover !== false && e.pointerType === 'mouse' && !this.locked && !get('mini').hidden) {
        this.timer = setTimeout(() => this.open(true), 180);
      }
    });
    on(host, 'pointerleave', e => {
      this.locked = false;
      if (e.pointerType === 'mouse') this.schedule();
    });
    on(root, 'focusout', () => { if (!host.matches(':hover')) this.schedule(); });
    on(root, 'keydown', e => {
      if (e.key === 'Escape') this.open(false);
    });
    click('mini', e => {
      this.open(true);
      get('toggle').focus();
      if (e.target.closest('.disc')) player.toggle();
    });
    click('fold', () => { this.locked = true; this.open(false); });
    click('settings', () => {
      get('prefs').hidden = !get('prefs').hidden;
      if (get('prefs').hidden) {
        if (!host.matches(':hover')) this.schedule();
      } else {
        clearTimeout(this.timer);
        this.timer = null;
        this.editor.refresh();
      }
      get('settings').setAttribute('aria-expanded', String(!get('prefs').hidden));
    });
    click('toggle', () => player.toggle());
    click('prev', () => player.select(player.index - 1, !audio.paused));
    click('next', () => player.select(player.index + 1, !audio.paused));
    click('speaker', () => { audio.muted = !audio.muted; });
    get('lyrics').setAttribute('aria-pressed', 'true');
    click('lyrics', () => {
      this.showLyrics = !this.showLyrics;
      get('lyrics').setAttribute('aria-pressed', String(this.showLyrics));
      player.update(0);
      player.invalidate?.();
    });
    on(get('volume'), 'input', e => {
      audio.muted = false;
      audio.volume = +e.target.value;
    });
    on(get('seek'), 'input', e => {
      if (Number.isFinite(audio.duration)) audio.currentTime = +e.target.value;
      progress();
    });
    const progress = () => {
      const seek = get('seek');
      seek.disabled = !Number.isFinite(audio.duration);
      seek.max = seek.disabled ? 1 : audio.duration;
      seek.value = audio.currentTime;
      seek.style.setProperty('--played', (100 * seek.value / seek.max) + '%');
      get('now').textContent = time(audio.currentTime);
      get('end').textContent = time(audio.duration);
    };
    const state = () => {
      const label = audio.paused ? '播放' : '暂停';
      get('toggle').title = label;
      get('toggle').setAttribute('aria-label', label);
      get('toggle').innerHTML = get('mini').lastElementChild.innerHTML = icon(audio.paused ? 'play' : 'pause');
      host.toggleAttribute('playing', !audio.paused);
    };
    on(audio, 'volumechange', () => {
      get('volume').value = audio.muted ? 0 : audio.volume;
      get('speaker').innerHTML = icon(audio.muted || !audio.volume ? 'mute' : 'speaker');
      get('speaker').setAttribute('aria-pressed', String(audio.muted));
    });
    for (const name of ['play', 'pause', 'ended', 'emptied']) on(audio, name, state);
    for (const name of ['timeupdate', 'durationchange', 'emptied']) on(audio, name, progress);
    progress();
  }

  schedule() {
    clearTimeout(this.timer);
    this.timer = null;
    if (!this.get('prefs').hidden) return;
    const value = Number(this.editor.values.autoFold);
    const delay = Number.isFinite(value) ? Math.min(10, Math.max(0, value)) : .65;
    if (!delay) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      if (!this.paused && this.get('prefs').hidden && !this.host.shadowRoot.activeElement?.matches(':focus-visible')) this.open(false);
    }, delay * 1000);
  }

  pauseScene(value) {
    this.paused = value;
    this.locked = false;
    this.open(value);
  }

  open(value) {
    clearTimeout(this.timer);
    this.timer = null;
    this.get('mini').hidden = value;
    this.get('mini').setAttribute('aria-expanded', String(value));
    this.get('panel').hidden = !value;
    this.host.toggleAttribute('open', value);
    if (!value) {
      this.get('prefs').hidden = true;
      this.get('settings').setAttribute('aria-expanded', 'false');
    }
  }

  track(title, artist, playable) {
    this.get('title').textContent = this.get('summary').textContent = title;
    this.get('artist').textContent = artist || '本地音乐';
    this.get('toggle').disabled = !playable;
    this.message('');
  }

  message(text) { this.get('message').textContent = text; }

  dispose() {
    clearTimeout(this.timer);
    this.timer = null;
    this.editor.dispose();
    this.host.remove();
  }
}
