import { player as config } from '../../config.js';

const key = 'threegc:universal-3d-lyrics:appearance:v2';

// 主题只负责结构与默认颜色，config.js / 用户设置会覆盖具体值。
const themes = {
  'glass-dark': {
    ui: 'dark', opacity: .76, glass: '22 26 43', line: '#ffffff35', ink: '#faf7f2',
    secondary: '#c9c4bd', menu: '#1b2030', menuInk: '#faf7f2', field: '#ffffff14',
    accent: '#ffd497', tint: '#ffffff14', track: '#ffffff35', blur: '22px', width: '1px',
    sheen: 'linear-gradient(135deg,#ffffff10,transparent 70%)',
    shadow: 'inset 0 1px 1px #fff1,0 10px 34px #06061847',
    textShadow: 'none', scheme: 'dark',
  },
  'glass-light': {
    ui: 'light', opacity: .76, glass: '249 248 245', line: '#ffffffa0', ink: '#212438',
    secondary: '#5a5f73', menu: '#f7f4ee', menuInk: '#212438', field: '#232b4012',
    accent: '#9a5f13', tint: '#232b4019', track: '#21243833', blur: '22px', width: '1px',
    sheen: 'linear-gradient(135deg,#ffffff30,transparent 70%)',
    shadow: 'inset 0 1px 1px #fff8,0 10px 34px #5c534026',
    textShadow: 'none', scheme: 'light',
  },
  outline: {
    ui: 'outline', opacity: 0, glass: '0 0 0', line: '#111111', ink: '#111111',
    secondary: '#444444', menu: '#ffffff', menuInk: '#111111', field: '#ffffffd9',
    accent: '#111111', tint: '#11111114', track: '#11111133', blur: 'none', width: '1.5px',
    sheen: 'none', shadow: 'none', textShadow: '0 1px 2px #ffffffb0', scheme: 'light',
  },
  minimal: {
    ui: 'minimal', opacity: 0, glass: '0 0 0', line: 'transparent', ink: '#ffffff',
    secondary: '#d8d8d8', menu: '#1b1b1b', menuInk: '#ffffff', field: '#000000a8',
    accent: '#ffffff', tint: '#ffffff1f', track: '#ffffff55', blur: 'none', width: '0px',
    sheen: 'none', shadow: 'none', textShadow: '0 1px 3px #000000cc', scheme: 'dark',
  },
};

const aliases = {
  dark: 'glass-dark', light: 'glass-light',
  'glass-dark': 'glass-dark', 'glass-light': 'glass-light',
  outline: 'outline', minimal: 'minimal',
};
const alias = value => Object.hasOwn(aliases, value) ? aliases[value] : 'glass-dark';

// 根据强调色亮度选择能看清的按钮图标颜色。
function readable(color) {
  const hex = String(color).replace('#', '');
  const value = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex;
  if (!/^[0-9a-f]{6}$/i.test(value)) return '#ffffff';
  const [r, g, b] = [0, 2, 4].map(i => parseInt(value.slice(i, i + 2), 16));
  return .299 * r + .587 * g + .114 * b > 148 ? '#111111' : '#ffffff';
}

export const settings = `
<div id="prefs" hidden>
  <label>主题<select name="theme"><option value="dark">深色玻璃</option><option value="light">浅色玻璃</option><option value="outline">透明线框</option><option value="minimal">极简透明</option></select></label>
  <label>位置<select name="position"><option value="br">右下</option><option value="bl">左下</option><option value="tr">右上</option><option value="tl">左上</option></select></label>
  <label>背景图片<input name="image" type="text" placeholder="文件名或同源 URL"></label>
  <small id="warning" role="status"></small>
  <label>不透明度<input name="opacity" type="range" min="0" max="100"></label>
  <label>强调色<input name="accent" type="color"></label>
  <label>界面字体<select name="font"><option value="system-ui">系统默认</option><option value="serif">衬线体</option><option value="sans-serif">无衬线体</option><option value="monospace">等宽体</option></select></label>
  <label>字号<input name="size" type="range" min="12" max="18"></label>
  <label>界面缩放<input name="scale" type="range" min="80" max="130"></label>
  <button id="reset">恢复默认设置</button>
</div>`;

export function appearance(host, backgrounds, get, on, click) {
  const fields = [...get('prefs').querySelectorAll('[name]')];
  const themeName = alias(config.theme);
  const theme = themes[themeName];
  const fontField = get('prefs').querySelector('[name=font]');
  if (config.uiFont && ![...fontField.options].some(option => option.value === config.uiFont)) {
    fontField.add(new Option(config.uiFont, config.uiFont));
  }
  const corner = ['tl', 'tr', 'bl', 'br'].includes(config.corner) ? config.corner : 'br';
  const gap = (value, fallback) => Number.isFinite(Number(value))
    ? Math.min(80, Math.max(0, Number(value))) : fallback;
  const base = {
    theme: theme.ui,
    position: corner,
    opacity: Math.round((config.opacity == null ? theme.opacity
      : Math.min(1, Math.max(0, Number(config.opacity)))) * 100),
    accent: config.buttonColor || theme.accent,
    font: config.uiFont || 'system-ui',
    size: Math.min(18, Math.max(12, Number(config.uiSize) || 14)),
    scale: Math.round(Math.min(1.3, Math.max(.8, Number(config.uiScale) || 1)) * 100),
    image: config.backgroundImage || '',
  };
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  let previous;
  let customAccent = Boolean(config.buttonColor);
  const paint = () => {
    const cfg = Object.fromEntries(fields.map(f => [f.name, f.value]));
    const name = alias(cfg.theme);
    const preset = themes[name];
    const transparent = name === 'outline' || name === 'minimal';
    host.dataset.corner = cfg.position;
    host.dataset.theme = preset.ui;
    host.style.colorScheme = preset.scheme;
    host.style.setProperty('--glass', preset.glass);
    host.style.setProperty('--opacity', transparent ? 0 : cfg.opacity / 100);
    host.style.setProperty('--line', config.borderColor || preset.line);
    host.style.setProperty('--ink', config.textColor || preset.ink);
    host.style.setProperty('--secondary-ink', config.secondaryTextColor || preset.secondary);
    host.style.setProperty('--menu-bg', config.menuBackground || preset.menu);
    host.style.setProperty('--menu-ink', config.menuTextColor || preset.menuInk);
    host.style.setProperty('--field-bg', config.menuBackground || preset.field);
    host.style.setProperty('--field-ink', config.menuTextColor || preset.menuInk);
    host.style.setProperty('--text-shadow', config.textShadow ?? preset.textShadow);
    host.style.setProperty('--accent', cfg.accent || preset.accent);
    host.style.setProperty('--on-accent', readable(cfg.accent || preset.accent));
    host.style.setProperty('--tint', preset.tint);
    host.style.setProperty('--seek-track', preset.track);
    host.style.setProperty('--blur', preset.blur);
    host.style.setProperty('--shadow', preset.shadow);
    host.style.setProperty('--bw', preset.width);
    host.style.setProperty('--sheen', preset.sheen);
    host.style.setProperty('--scale', cfg.scale / 100);
    host.style.setProperty('--font', cfg.font);
    host.style.setProperty('--size', cfg.size + 'px');
    host.style.setProperty('--gapx', gap(config.gapX, 24) + 'px');
    host.style.setProperty('--gapy', gap(config.gapY, 24) + 'px');
    const picture = name + '|' + cfg.image;
    if (previous === picture) return;
    previous = picture;
    host.style.removeProperty('--image');
    get('warning').textContent = '';
    if (!cfg.image.trim() || transparent) return;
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
  const fill = values => {
    for (const f of fields) {
      f.value = values?.[f.name] ?? base[f.name];
      if (!f.value) f.value = base[f.name];
    }
    if (values && values.accent == null) {
      const name = alias(get('prefs').querySelector('[name=theme]').value);
      get('prefs').querySelector('[name=accent]').value = config.buttonColor || themes[name].accent;
    }
    const name = alias(get('prefs').querySelector('[name=theme]').value);
    if (values?.accent != null) customAccent = values.accent !== themes[name].accent;
    paint();
  };
  const save = () => {
    const current = Object.fromEntries(fields.map(f => [f.name, f.value]));
    const name = alias(current.theme);
    const changed = {};
    for (const f of fields) {
      const reference = f.name === 'accent' ? themes[name].accent : base[f.name];
      if (current[f.name] !== String(reference)) changed[f.name] = current[f.name];
    }
    try {
      if (Object.keys(changed).length) localStorage.setItem(key, JSON.stringify(changed));
      else localStorage.removeItem(key);
    } catch {}
  };
  fill(saved);
  for (const field of fields) on(field, field.name === 'image' ? 'change' : 'input', () => {
    if (field.name === 'theme' && !customAccent) {
      const name = alias(field.value);
      get('prefs').querySelector('[name=accent]').value = themes[name].accent;
    }
    if (field.name === 'accent') customAccent = true;
    paint();
    save();
  });
  click('reset', () => {
    fill(base);
    try { localStorage.removeItem(key); } catch {}
  });
}