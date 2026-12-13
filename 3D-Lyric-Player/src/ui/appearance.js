const key = 'threegc:universal-3d-lyrics:appearance:v2';
const defaults = {
  theme: 'dark', position: 'br', opacity: 76, accent: '#ffd497',
  font: 'system-ui', size: 14, scale: 100, image: '',
};

export const settings = `
<div id="prefs" hidden>
  <label>主题<select name="theme"><option value="dark">深色玻璃</option><option value="light">浅色玻璃</option></select></label>
  <label>位置<select name="position"><option value="br">右下</option><option value="bl">左下</option><option value="tr">右上</option><option value="tl">左上</option></select></label>
  <label>背景图片<input name="image" type="text" placeholder="文件名或同源 URL"></label>
  <small id="warning" role="status"></small>
  <label>不透明度<input name="opacity" type="range" min="30" max="95"></label>
  <label>强调色<input name="accent" type="color"></label>
  <label>界面字体<select name="font"><option value="system-ui">系统默认</option><option value="serif">衬线体</option><option value="sans-serif">无衬线体</option><option value="monospace">等宽体</option></select></label>
  <label>字号<input name="size" type="range" min="12" max="18"></label>
  <label>界面缩放<input name="scale" type="range" min="80" max="130"></label>
  <button id="reset">恢复默认设置</button>
</div>`;

export function appearance(host, backgrounds, get, on, click) {
  const fields = [...get('prefs').querySelectorAll('[name]')];
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  let previous;
  const paint = () => {
    const cfg = Object.fromEntries(fields.map(f => [f.name, f.value]));
    host.dataset.corner = cfg.position;
    host.dataset.theme = cfg.theme;
    for (const [k, value] of Object.entries({
      accent: cfg.accent, opacity: cfg.opacity / 100, scale: cfg.scale / 100,
      font: cfg.font, size: cfg.size + 'px',
    })) host.style.setProperty('--' + k, value);
    if (previous === cfg.image) return;
    previous = cfg.image;
    host.style.removeProperty('--image');
    get('warning').textContent = '';
    if (!cfg.image.trim()) return;
    const fail = () => {
      if (cfg.image === previous) get('warning').textContent = '请检查同源 PNG 或 JPG 地址';
    };
    try {
      const url = new URL(cfg.image.trim(), backgrounds);
      if (url.origin !== location.origin || !/^https?:$/.test(url.protocol) ||
          !/\.(png|jpe?g)$/i.test(url.pathname)) return fail();
      const image = new Image();
      image.onload = () => {
        if (cfg.image === previous) host.style.setProperty('--image', 'url("' + url.href + '")');
      };
      image.onerror = fail;
      image.src = url.href;
    } catch { fail(); }
  };
  const fill = settings => {
    for (const f of fields) {
      f.value = settings?.[f.name] ?? defaults[f.name];
      if (!f.value) f.value = defaults[f.name];
    }
    paint();
  };
  fill(saved);
  for (const field of fields) on(field, field.name === 'image' ? 'change' : 'input', () => {
    paint();
    try { localStorage.setItem(key, JSON.stringify(Object.fromEntries(fields.map(f => [f.name, f.value])))); } catch {}
  });
  click('reset', () => {
    fill(defaults);
    try { localStorage.removeItem(key); } catch {}
  });
}
