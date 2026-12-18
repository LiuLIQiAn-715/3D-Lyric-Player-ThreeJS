import { inspect, diagnose } from './diagnostics.js';
import { fallback } from '../three/Overlay.js';

const builtins = {
  'system-ui': '系统默认', serif: '衬线体', 'sans-serif': '无衬线体', monospace: '等宽体',
};
const fileURL = (base, name, version) => new URL(encodeURIComponent(name) +
  (version ? '?v=' + encodeURIComponent(version) : ''), base).href;

export function resourcePicker(player, values, fields, get, click, change, base, saved) {
  const { host } = get('prefs').getRootNode();
  const { signal } = player.events;
  const cache = new Map();
  const requests = new Map();
  const status = new Map();
  const dirty = () => player.invalidate?.();
  let fonts = new Map(), pictures = new Map(), page = 0;
  let indexed = false;
  const limit = 6;

  function report(slot, message) {
    if (message) status.set(slot, message);
    else status.delete(slot);
    get('warning').textContent = [...status.values()].join(' · ');
  }

  const applied = new Map();
  let randomImage = '', previousMode;
  const labels = { font:'界面字体', primaryFont:'主歌词字体', secondaryFont:'第二语言字体', image:'背景' };

  function loadFace(url) {
    if (!cache.has(url)) {
      const promise = inspect(url, signal, true).then(async ({bytes}) => {
        const face = new FontFace('Lyric' + crypto.getRandomValues(new Uint32Array(1))[0], bytes);
        await face.load();
        if (!signal.aborted && cache.get(url) === promise) document.fonts.add(face);
        return face;
      }).catch(error => {
        if (cache.get(url) === promise) cache.delete(url);
        throw error;
      });
      cache.set(url, promise);
    }
    return cache.get(url);
  }

  function imageURL(name) {
    if (!name) return '';
    if (pictures.has(name) || !name.includes('/')) return fileURL(player.backgrounds,name,pictures.get(name));
    const url = new URL(name, player.backgrounds);
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol) ||
        !/\.(png|jpe?g|webp)$/i.test(url.pathname)) throw new Error('需要同源图片');
    return url.href;
  }

  function imageMode() {
    return values.image === '@auto' ? base.image : values.image;
  }

  function choosePicture(nextTrack = false) {
    const mode = imageMode();
    const names = [...pictures.keys()];
    const source = saved('image') ? '个人设置' : 'config.js';
    if (mode === '@random' || mode === '@track') {
      if (mode !== previousMode || !pictures.has(randomImage) || (nextTrack && mode === '@track')) {
        const others = names.filter(name => name !== randomImage);
        randomImage = others[Math.floor(Math.random() * others.length)] || names[0] || '';
      }
      previousMode = mode;
      return { name:randomImage, source:mode === '@track' ? '切歌随机' : '随机' };
    }
    previousMode = mode;
    if (!mode || mode === '@none') return { name:'', source };
    if (mode !== '@auto' && (pictures.has(mode) || !indexed || mode.includes('/'))) return { name:mode, source };
    return { name:names.length === 1 ? names[0] : '', source:'自动' };
  }

  function candidates(slot) {
    const options = new Map();
    const add = (name,source) => {
      if (name !== '@auto' && !options.has(name)) options.set(name,source);
    };
    const ui = slot === 'font';
    if (saved(slot)) add(values[slot],'个人设置');
    if (base[slot]) add(base[slot],'config.js');
    if (!ui) for (const name of fonts.keys()) add(name,'自动');
    add(ui ? 'system-ui' : '', '系统后备');
    return options;
  }

  function setFont(slot, item) {
    const family = item.face ? '"' + item.face.family + '"' : '';
    if (slot === 'font') host.style.setProperty('--font', family || item.name || 'system-ui');
    else {
      const stack = family ? family + ', ' + fallback : fallback;
      const primary = slot === 'primaryFont';
      player.overlay[primary ? 'font' : 'secondaryFont'] = stack;
      get(primary ? 'primarySample' : 'secondarySample').style.fontFamily = stack;
      dirty();
    }
    applied.set(slot,item);
  }

  async function apply(slot, nextTrack = false) {
    const image = slot === 'image';
    const options = image ? choosePicture(nextTrack) : candidates(slot);
    const id = image ? JSON.stringify([options, pictures.get(options.name)]) :
      JSON.stringify([...options].map(([name,source]) => [name,source,fonts.get(name)]));
    if (requests.get(slot)?.id === id) return requests.get(slot).promise;
    const request = { id };
    requests.set(slot, request);
    const current = () => !signal.aborted && requests.get(slot) === request;
    const label = labels[slot];
    report(slot,'');
    request.promise = (async () => {
      if (image) {
        const {name,source} = options;
        try {
          const url = imageURL(name);
          if (url) {
            report(slot,'背景加载中…');
            const img = new Image();
            img.src = url;
            await img.decode();
          }
          if (!current()) return;
          if (url) host.style.setProperty('--image', 'url(' + JSON.stringify(url) + ')');
          else host.style.removeProperty('--image');
          applied.set(slot,{name,source,url});
          report(slot,'');
        } catch (error) {
          if (!current()) return;
          applied.delete(slot);
          requests.delete(slot);
          host.style.removeProperty('--image');
          console.warn('[3D-Lyric-Player] 图片解码失败 ' + name, error);
          report(slot,'背景加载失败，请检查文件或网址');
        }
        return;
      }
      const failed = [];
      for (const [name,source] of options) {
        if (!current()) return;
        try {
          const custom = name === '@custom' && player.fontUrl;
          const file = name && (slot !== 'font' || /\.(ttf|otf|woff2?)$/i.test(name));
          if (file && !custom && indexed && !fonts.has(name)) throw new Error('索引中不存在');
          const url = custom || (file && fileURL(player.fonts,name,fonts.get(name)));
          if (url) report(slot,label + '加载中…');
          const face = url ? await loadFace(url) : null;
          if (!current()) return;
          setFont(slot,{name,source,url,face});
          report(slot,failed.length ? label + '加载失败，已改用 ' + (name || '系统默认') : '');
          if (values[slot] === '@auto') fields[slot].options[0].text = '自动 · ' + (name || '系统默认');
          return;
        } catch (e) {
          if (!current()) return;
          if (!failed.length) console.warn('[3D-Lyric-Player] ' + label + ' ' + name + '：' + e.message);
          failed.push(name);
        }
      }
    })();
    return request.promise;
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
    } else {
      const image = slot === 'image';
      const current = applied.get(slot);
      select.add(new Option(!image && current ? '自动 · ' + (current.name || '系统默认') : '自动', '@auto'));
      select.add(new Option(image ? '无背景图片' : '系统默认', ''));
      if (image) {
        select.add(new Option('随机一张','@random'));
        select.add(new Option('切歌时随机','@track'));
      }
    }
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
    const songs = player.songs;
    get('counts').textContent = '歌曲 ' + songs.length + ' · 配对歌词 ' + songs.filter(s=>s.lyrics).length +
      ' · 字体 ' + fonts.size + ' · 图片 ' + pictures.size;
    thumbnails();
    return Promise.all(['font', 'primaryFont', 'secondaryFont', 'image'].map(slot => {
      populate(slot);
      return apply(slot);
    }));
  }

  async function refresh(manual = false) {
    try {
      if (manual === true) {
        requests.clear();
        report('manifest','正在检查索引…');
      }
      await player.reload(manual === true);
      report('manifest',manual === true ? '已读取资源索引' : '');
    } catch (e) {
      if (signal.aborted) return;
      report('manifest', '读取资源索引失败：' + e.message);
      console.warn('[3D-Lyric-Player] 索引', e);
    }
  }
  function trackChanged() { apply('image',true); }
  click('refresh', () => refresh(true));
  click('diagnose', async () => {
    const output = get('diagnostics');
    output.textContent = '正在检查…';
    await refresh(true);
    if (!signal.aborted) await diagnose(player, applied, fallback, output);
  });
  if (import.meta.hot) import.meta.hot.on('three-lyrics:resources', refresh);
  function dispose() {
    if (import.meta.hot) import.meta.hot.off('three-lyrics:resources', refresh);
    for (const face of cache.values()) face.then(f => document.fonts.delete(f), () => {});
    cache.clear();
  }
  return { report, apply, populate, thumbnails, resources, refresh, trackChanged, dispose };
}
