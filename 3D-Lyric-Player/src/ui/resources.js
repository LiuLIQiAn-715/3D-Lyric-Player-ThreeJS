import { fallback } from '../three/Overlay.js';

const builtins = {
  'system-ui': '系统默认', serif: '衬线体', 'sans-serif': '无衬线体', monospace: '等宽体',
};
const fileURL = (base, name, version) => new URL(encodeURIComponent(name) +
  (version ? '?v=' + encodeURIComponent(version) : ''), base).href;

export function resourcePicker(player, values, fields, get, click, change) {
  const { host } = get('prefs').getRootNode();
  const { signal } = player.events;
  const cache = new Map();
  const requests = new Map();
  const status = new Map();
  const dirty = () => player.invalidate?.();
  let fonts = new Map(), pictures = new Map(), page = 0, revision = 0;
  let indexed = false;
  const limit = 6;

  function report(slot, message) {
    if (message) status.set(slot, message);
    else status.delete(slot);
    get('warning').textContent = [...status.values()].join(' · ');
  }

  function loadFace(url) {
    if (!cache.has(url)) {
      const face = new FontFace('Lyric' + crypto.getRandomValues(new Uint32Array(1))[0],
        'url(' + JSON.stringify(url) + ')');
      const promise = face.load().then(() => {
        if (!signal.aborted) document.fonts.add(face);
        return face;
      }).catch(error => {
        cache.delete(url);
        throw error;
      });
      cache.set(url, promise);
    }
    return cache.get(url);
  }

  function imageURL(name) {
    if (!name) return '';
    if (pictures.has(name) || !name.includes('/')) {
      return fileURL(player.backgrounds, name, pictures.get(name));
    }
    // Keep existing same-origin URL defaults and saved v2 settings working.
    const url = new URL(name, player.backgrounds);
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol) ||
        !/\.(png|jpe?g|webp)$/i.test(url.pathname)) throw new Error('image');
    return url.href;
  }

  async function apply(slot) {
    const image = slot === 'image';
    const ui = slot === 'font';
    const name = values[slot];
    const label = image ? '背景' : ui ? '界面字体' : slot === 'primaryFont' ? '主歌词字体' : '第二语言字体';
    const overlay = player.overlay;
    const setFont = family => {
      if (ui) host.style.setProperty('--font', family || 'system-ui');
      else {
        overlay[slot === 'primaryFont' ? 'font' : 'secondaryFont'] = family ? family + ', ' + fallback : fallback;
        dirty();
      }
    };
    let url;
    try {
      if (image) url = imageURL(name);
      else if (slot === 'primaryFont' && name === '@custom') url = player.fontUrl;
      else if (name && (!ui || /\.(ttf|otf|woff2?)$/i.test(name))) url = fileURL(player.fonts, name, fonts.get(name));
    } catch { url = null; }
    const id = JSON.stringify([name, url]);
    if (requests.get(slot)?.id === id) return;
    const request = { id };
    requests.set(slot, request);
    const current = () => !signal.aborted && requests.get(slot) === request;
    report(slot, '');
    if (url == null && image) {
      host.style.removeProperty('--image');
      return report(slot, '请使用同源背景图片');
    }
    if (!url) {
      if (image) host.style.removeProperty('--image');
      else setFont(ui ? name : '');
      return;
    }
    report(slot, label + '加载中…');
    try {
      if (indexed && (image ? !name.includes('/') && !pictures.has(name)
        : name !== '@custom' && !fonts.has(name))) throw new Error('Missing file');
      if (image) {
        const img = new Image();
        img.src = url;
        await img.decode();
        if (current()) host.style.setProperty('--image', 'url(' + JSON.stringify(url) + ')');
      } else {
        const face = await loadFace(url);
        if (current()) setFont('"' + face.family + '"');
      }
      if (current()) report(slot, '');
    } catch {
      if (!current()) return;
      requests.delete(slot);
      if (image) host.style.removeProperty('--image');
      else setFont('');
      report(slot, label + '加载失败' + (image ? '，请检查文件' : '，已用系统字体'));
    }
  }

  function thumbnails() {
    const box = get('thumbs');
    box.replaceChildren();
    if (get('imagesPage').hidden || get('prefs').hidden) return;
    const names = [...pictures.keys()];
    const pages = Math.ceil(names.length / limit);
    page = Math.max(0, Math.min(page, pages - 1));
    get('pager').hidden = pages < 2;
    get('pager').querySelector('span').textContent = (page + 1) + ' / ' + pages;
    get('back').disabled = !page;
    get('forward').disabled = page + 1 >= pages;
    for (const name of names.slice(page * limit, (page + 1) * limit)) {
      const button = document.createElement('button');
      button.title = name;
      button.setAttribute('aria-pressed', String(name === values.image));
      const img = new Image();
      img.loading = 'lazy';
      img.alt = name;
      img.src = imageURL(name);
      button.append(img);
      button.onclick = () => change('image', name);
      box.append(button);
    }
  }
  click('back', () => { page--; thumbnails(); });
  click('forward', () => { page++; thumbnails(); });
  click('removeImage', () => change('image', ''));

  function populate(slot) {
    const select = fields[slot];
    select.replaceChildren();
    if (slot === 'font') {
      for (const [value, label] of Object.entries(builtins)) select.add(new Option(label, value));
    } else select.add(new Option(slot === 'image' ? '无背景图片' : '系统默认', ''));
    if (slot === 'primaryFont' && player.fontUrl) select.add(new Option('自定义字体', '@custom'));
    for (const name of (slot === 'image' ? pictures : fonts).keys()) select.add(new Option(name, name));
    select.value = values[slot];
    if (select.selectedIndex < 0) {
      const value = values[slot];
      const file = slot === 'image' ? !value.includes('/') : /\.(ttf|otf|woff2?)$/i.test(value);
      const missing = indexed && file;
      const option = new Option(missing ? '资源已移除' : value, missing ? '@missing' : value, false, true);
      option.disabled = missing;
      select.add(option);
    }
  }

  function resources(manifest) {
    const { fonts: list = [], backgrounds = [] } = manifest;
    indexed = Array.isArray(manifest.fonts) && Array.isArray(manifest.backgrounds);
    const entries = items => new Map(items.map(item => [item.name, item.version]));
    fonts = entries(list);
    pictures = entries(backgrounds);
    // Release outdated faces on removal or replacement.
    const valid = new Set([player.fontUrl, ...list.map(f => fileURL(player.fonts, f.name, f.version))]);
    if (!indexed) for (const url of cache.keys()) valid.add(url);
    for (const [url, face] of cache) {
      if (valid.has(url)) continue;
      cache.delete(url);
      face.then(f => document.fonts.delete(f), () => {});
    }
    thumbnails();
    return Promise.all(['font', 'primaryFont', 'secondaryFont', 'image'].map(slot => {
      populate(slot);
      return apply(slot);
    }));
  }

  async function refresh() {
    const id = ++revision;
    try {
      const data = await player.readManifest();
      if (signal.aborted || id !== revision) return;
      report('manifest', '');
      await resources(data);
    } catch {
      if (!signal.aborted && id === revision) report('manifest', '读取资源索引失败');
    }
  }
  click('refresh', refresh);
  if (import.meta.hot) import.meta.hot.on('three-lyrics:resources', refresh);
  function dispose() {
    if (import.meta.hot) import.meta.hot.off('three-lyrics:resources', refresh);
    for (const face of cache.values()) face.then(f => document.fonts.delete(f), () => {});
    cache.clear();
  }
  return { report, apply, populate, thumbnails, resources, refresh, dispose };
}
