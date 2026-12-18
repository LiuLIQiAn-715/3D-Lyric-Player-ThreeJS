import { player as config } from '../core/config.js';
import { resourcePicker } from './resources.js';
export { settings } from './settings.js';

const key = 'threegc:universal-3d-lyrics:appearance:v2';

// 主题只负责结构与默认颜色，config.js / 用户设置会覆盖具体值。
const themes = {
  'glass-dark': {
    ui: 'dark', opacity: .76, glass: '22 26 43', line: '#ffffff35', ink: '#faf7f2',
    secondary: '#c9c4bd', menu: '#1b2030', menuInk: '#faf7f2',
    accent: '#ffd497', tint: '#ffffff14', track: '#ffffff35', blur: '22px', width: '1px',
    sheen: 'linear-gradient(135deg,#ffffff10,transparent 70%)',
    shadow: 'inset 0 1px 1px #fff1,0 10px 34px #06061847',
    textShadow: 'none', scheme: 'dark',
  },
  'glass-light': {
    ui: 'light', opacity: .76, glass: '249 248 245', line: '#ffffffa0', ink: '#212438',
    secondary: '#5a5f73', menu: '#f7f4ee', menuInk: '#212438',
    accent: '#9a5f13', tint: '#232b4019', track: '#21243833', blur: '22px', width: '1px',
    sheen: 'linear-gradient(135deg,#ffffff30,transparent 70%)',
    shadow: 'inset 0 1px 1px #fff8,0 10px 34px #5c534026',
    textShadow: 'none', scheme: 'light',
  },
  outline: {
    ui: 'outline', opacity: 0, glass: '0 0 0', line: '#111111', ink: '#111111',
    secondary: '#444444', menu: '#ffffff', menuInk: '#111111',
    accent: '#111111', tint: '#11111114', track: '#11111133', blur: 'none', width: '1.5px',
    sheen: 'none', shadow: 'none', textShadow: '0 1px 2px #ffffffb0', scheme: 'light',
  },
  minimal: {
    ui: 'minimal', opacity: 0, glass: '0 0 0', line: 'transparent', ink: '#ffffff',
    secondary: '#d8d8d8', menu: '#1b1b1b', menuInk: '#ffffff',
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
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value)) return '#ffffff';
  const [r, g, b] = [0, 2, 4].map(i => parseInt(value.slice(i, i + 2), 16));
  return .299 * r + .587 * g + .114 * b > 148 ? '#111111' : '#ffffff';
}

const slots = ['font','primaryFont','secondaryFont','image'];
const layout = ['leftMargin','rightMargin','y','maxWidth','tiltX','tiltY','roll','depth',
  'perspective','float','effect','dissolveMode','dissolveGroupSize','dissolveDirection','fadeOut'];

function themeDefaults(theme) {
  const p = themes[alias(theme)];
  return {
    textColor: config.textColor || p.ink,
    controlColor: config.controlColor || config.textColor || p.ink,
    borderColor: config.borderColor || p.line,
    accent: config.buttonColor || p.accent,
  };
}

function defaults(player) {
  const o = player.overlay;
  const c = o.cfg;
  const p = themes[alias(config.theme)];
  const base = {
    theme: p.ui, position: config.corner, opacity: Math.round((config.opacity ?? .76) * 100),
    size: config.uiSize, scale: Math.round(config.uiScale * 100),
    gapX: config.gapX, gapY: config.gapY, autoFold: config.autoFold,
    expandOnHover: config.expandOnHover, font: config.uiFontFile || config.uiFont,
    image: config.backgroundImage || '@auto', imageBlur: config.imageBlur, imageOpacity: config.imageOpacity,
    imageFit: config.imageFit, imagePosition: config.imagePosition,
    primaryFont: player.fontUrl != null ? (player.fontUrl ? '@custom' : '') : c.bilingual.primary.fontFile || c.fontFile,
    secondaryFont: c.bilingual.secondary.fontFile,
    primaryColor: o.primaryColor, secondaryColor: o.secondaryColor,
    primarySize: o.primaryFontSize, secondarySize: o.secondaryFontSize,
    side: c.position, gap: o.bilingualGap,
  };
  for (const name of layout) base[name] = c[name];
  // Overlay converts these names to numeric shader values.
  base.dissolveMode = o.options.dissolveMode;
  base.dissolveDirection = o.options.dissolveDirection;
  return base;
}

function paint(host, v) {
  const p = themes[alias(v.theme)];
  const transparent = !p.opacity;
  host.dataset.corner = v.position;
  host.dataset.theme = p.ui;
  host.style.colorScheme = p.scheme;
  const vars = {
    glass: p.glass, opacity: transparent ? 0 : v.opacity / 100, line: v.borderColor,
    ink: v.textColor, controls: v.controlColor, 'secondary-ink': config.secondaryTextColor || p.secondary,
    'menu-bg': config.menuBackground || p.menu, 'menu-ink': config.menuTextColor || p.menuInk,
    'text-shadow': config.textShadow ?? p.textShadow, accent: v.accent, 'on-accent': readable(v.accent),
    tint: p.tint, 'seek-track': p.track, blur: p.blur, shadow: p.shadow, bw: p.width,
    sheen: p.sheen, scale: v.scale / 100, size: v.size + 'px', gapx: v.gapX + 'px', gapy: v.gapY + 'px',
    'image-blur': v.imageBlur + 'px', 'image-opacity': v.imageOpacity, 'image-fit': v.imageFit, 'image-position': v.imagePosition,
  };
  for (const [key, value] of Object.entries(vars)) host.style.setProperty('--' + key, value);
}

function lyrics(player, v) {
  const changes = { position: v.side };
  for (const name of layout) changes[name] = v[name];
  const b = player.bilingual;
  changes.bilingual = {
    ...b, gap: v.gap,
    primary: { ...b.primary, color: v.primaryColor, fontSize: v.primarySize },
    secondary: { ...b.secondary, color: v.secondaryColor, fontSize: v.secondarySize },
  };
  player.overlay.configure(changes);
  player.invalidate?.();
}

export function appearance(host, player, get, on, click) {
  const prefs = get('prefs');
  const fields = Object.fromEntries([...prefs.querySelectorAll('[name]')].map(f => [f.name, f]));
  const base = defaults(player);
  const values = {};
  const picker = resourcePicker(player, values, fields, get, click, change, base, name => Object.hasOwn(edits, name));
  const automatic = ['primaryFont','secondaryFont','image'];
  const hex = /^#(?:[\da-f]{6}|[\da-f]{8})$/i;
  const swatch = document.createElement('canvas').getContext('2d');
  let edits = {};
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    for (const name of Object.keys(fields)) if (saved?.[name] != null) edits[name] = saved[name];
  } catch {}

  function show(name) {
    const f = fields[name], value = values[name];
    if (slots.includes(name)) return picker.populate(name);
    if (f.type === 'color') {
      swatch.fillStyle = '#000000';
      swatch.fillStyle = value;
      f.value = hex.test(value) ? value.slice(0, 7) : swatch.fillStyle.slice(0, 7);
      const text = prefs.querySelector('[data-hex="' + name + '"]');
      text.value = value === 'transparent' ? '#00000000' : hex.test(value) ? value : f.value;
      text.removeAttribute('aria-invalid');
    } else if (f.type === 'checkbox') f.checked = value;
    else {
      f.value = value;
      if (f.type === 'range') f.nextElementSibling.value = f.value;
      if (f.selectedIndex === -1) f.value = base[name];
    }
  }

  function fill() {
    const colors = themeDefaults(edits.theme || base.theme);
    Object.assign(values, base, colors, edits);
    for (const name of automatic) if (!Object.hasOwn(edits,name)) values[name] = '@auto';
    for (const [name, f] of Object.entries(fields)) {
      if (f.type === 'range') {
        if (!Number.isFinite(+values[name])) values[name] = base[name];
        values[name] = Math.min(+f.max, Math.max(+f.min, +values[name]));
      }
      if (f.type === 'color' && edits[name] && !hex.test(edits[name])) values[name] = colors[name] || base[name];
      if (slots.includes(name) && typeof values[name] !== 'string') values[name] = base[name];
      show(name);
      if (f.tagName === 'SELECT' && !slots.includes(name)) values[name] = f.value;
    }
    paint(host, values);
    lyrics(player, values);
  }

  function save(message) {
    try {
      if (Object.keys(edits).length) localStorage.setItem(key, JSON.stringify(edits));
      else localStorage.removeItem(key);
      picker.report('save', message);
    } catch { picker.report('save', '浏览器无法保存设置'); }
  }

  function change(name, value) {
    values[name] = value;
    const reference = { ...base, ...themeDefaults(values.theme) };
    if (automatic.includes(name) ? value === '@auto' : value === reference[name]) delete edits[name];
    else edits[name] = value;
    if (name === 'theme') {
      for (const color of Object.keys(themeDefaults(value))) {
        values[color] = edits[color] ?? reference[color];
        show(color);
      }
    }
    if (slots.includes(name)) {
      fields[name].value = value;
      picker.apply(name);
      if (name === 'image') picker.thumbnails();
    } else {
      show(name);
      if (get('lyricsPage').contains(fields[name])) lyrics(player, values);
      else paint(host, values);
    }
    save('');
  }

  for (const [name, f] of Object.entries(fields)) {
    on(f, 'input', () => change(name, f.type === 'range' ? +f.value : f.type === 'checkbox' ? f.checked : f.value));
  }
  for (const input of prefs.querySelectorAll('[data-hex]')) {
    const name = input.dataset.hex;
    on(input, 'input', () => {
      const value = '#' + input.value.trim().replace(/^#/, '');
      if (hex.test(value)) change(name, value);
      else input.setAttribute('aria-invalid', 'true');
    });
    on(input, 'blur', () => show(name));
  }
  const tabs = prefs.querySelectorAll('[data-page]');
  for (const tab of tabs) on(tab, 'click', () => {
    for (const button of tabs) {
      get(button.dataset.page).hidden = button !== tab;
      button.setAttribute('aria-pressed', String(button === tab));
    }
    get('fields').scrollTop = 0;
    picker.thumbnails();
  });
  click('save', () => save('已保存到此浏览器'));
  click('reset', () => {
    edits = {};
    fill();
    for (const slot of slots) picker.apply(slot);
    picker.thumbnails();
    save('已恢复默认设置');
  });
  fill();
  return { values, ...picker };
}
