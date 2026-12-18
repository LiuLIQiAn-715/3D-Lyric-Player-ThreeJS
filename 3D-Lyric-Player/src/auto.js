import { WebGLRenderer } from 'three';
import { ThreeLyricPlayer } from './index.js';

let instance;
export function mount(dataUrl = new URL(/* @vite-ignore */ '../UserData/', import.meta.url).href) {
  if (instance) return instance;
  const canvas = document.createElement('canvas');
  canvas.dataset.lyricOverlay = '';
  canvas.setAttribute('aria-hidden', 'true');
  // Keep the layer hidden until the first transparent clear has completed.
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:998;background:transparent;visibility:hidden';
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, depth: false, powerPreference: 'low-power' });
    // Clear colour must be fully transparent; never inherit an opaque default.
    renderer.setClearColor(0x000000, 0);
    renderer.setClearAlpha(0);
  } catch (error) {
    console.warn('3D-Lyric-Player: WebGL 2 unavailable. 宿主网页仍可使用。', error);
    const note = document.createElement('div');
    note.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:1000;background:#152035;color:white;padding:12px;pointer-events:none';
    note.textContent = '3D lyrics unavailable · 无法启动 WebGL 2 歌词层';
    document.body.append(note);
    setTimeout(() => note.remove(), 6000);
    return;
  }
  let player;
  try {
    player = new ThreeLyricPlayer({ renderer, dataUrl });
  } catch (error) {
    console.warn('3D-Lyric-Player: 初始化失败，已释放渲染层。', error);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    return;
  }
  document.body.append(canvas);
  const events = new AbortController();
  let frame, previous = -1, dirty = true, visible = false, revealed = false;
  function draw() {
    frame = 0;
    if (!revealed || document.hidden || events.signal.aborted) return;
    const audio = player.audio;
    const time = audio.currentTime;
    if (dirty || previous !== time) {
      previous = time;
      dirty = false;
      player.update(0);
      const active = player.overlay.pool.some(m => m.visible) ||
        player.overlay.secondaryPool.some(m => m.visible);
      if (visible || active) renderer.clear();
      if (active) player.renderOverlay();
      visible = active;
    }
    if (!audio.paused && player.song.hasLyrics && player.ui?.showLyrics) schedule();
  }
  function schedule() {
    if (!frame && !document.hidden && !events.signal.aborted) frame = requestAnimationFrame(draw);
  }
  function invalidate() {
    dirty = true;
    schedule();
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(innerWidth, innerHeight, false);
    player.resize();
    if (!revealed) {
      // First transparent clear happens before the canvas can cover the host.
      renderer.clear(true, true, true);
      canvas.style.visibility = 'visible';
      revealed = true;
    }
    invalidate();
  }
  function on(target, type, listener) {
    target.addEventListener(type, listener, { signal: events.signal });
  }
  on(window, 'resize', resize);
  on(document, 'visibilitychange', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    invalidate();
  });
  on(canvas, 'webglcontextlost', event => {
    event.preventDefault();
    revealed = false;
    canvas.style.visibility = 'hidden';
    cancelAnimationFrame(frame);
    frame = 0;
  });
  on(canvas, 'webglcontextrestored', () => {
    revealed = false;
    resize();
  });
  for (const type of ['playing','pause','ended','seeked','emptied']) on(player.audio, type, invalidate);
  player.invalidate = invalidate;
  player.init().then(invalidate).catch(error => console.warn('3D-Lyric-Player', error));
  resize();
  instance = { player, dispose() {
    if (events.signal.aborted) return;
    events.abort();
    cancelAnimationFrame(frame);
    player.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    instance = undefined;
  }};
  return instance;
}
if (import.meta.hot) import.meta.hot.dispose(() => instance?.dispose());
