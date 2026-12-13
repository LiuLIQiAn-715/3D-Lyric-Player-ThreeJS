import { MathUtils, OrthographicCamera, PerspectiveCamera, Scene, Vector2 } from 'three';
import { defaults, presets } from '../../config.js';
import { sampleLyrics } from '../core/lrc.js';
import { GlyphMesh } from './GlyphMesh.js';

const { clamp, degToRad } = MathUtils;
const fallback = '"Songti SC", "STSong", SimSun, "Noto Serif CJK SC", serif';
const modes = { character: 0, pixel: 1, line: 2 };
const directions = { 'left-to-right': 0, 'right-to-left': 1, random: 2, 'center-out': 3 };

export class Overlay {
  constructor(renderer, options) {
    this.renderer = renderer;
    this.scene = new Scene();
    this.camera = new OrthographicCamera(-1, 1, 1, -1, .1, 2000);
    this.camera.position.z = 500;
    this.size = new Vector2();
    this.font = fallback;
    this.secondaryFont = fallback;
    const cfg = this.cfg = { ...defaults, ...options };

    const preset = Object.hasOwn(presets, cfg.preset) ? presets[cfg.preset] : presets.default;
    if (!Object.hasOwn(presets, cfg.preset)) console.warn('3D-Lyric-Player: 未知歌词预设 "' + cfg.preset + '"，使用 default');
    for (const key of Object.keys(preset)) if (cfg[key] == null) cfg[key] = preset[key];

    for (const key of Object.keys(defaults)) {
      if (typeof defaults[key] === 'number' && cfg[key] != null && !Number.isFinite(cfg[key])) throw new TypeError(key);
    }
    if (!['left', 'right', 'alternate'].includes(cfg.position)) throw new RangeError('position');
    cfg.maxVisible = clamp(Math.round(cfg.maxVisible), 1, 6);
    cfg.margin = clamp(cfg.margin, .02, .3);
    cfg.leftMargin = cfg.leftMargin == null ? cfg.margin : clamp(cfg.leftMargin, .02, .3);
    cfg.rightMargin = cfg.rightMargin == null ? cfg.margin : clamp(cfg.rightMargin, .02, .3);
    cfg.maxWidth = clamp(cfg.maxWidth, .10, .47 - Math.max(cfg.leftMargin, cfg.rightMargin));
    cfg.y = clamp(cfg.y, .08, .92);
    cfg.fontSize = clamp(cfg.fontSize, .03, .12);
    for (const key of ['fadeIn', 'hold', 'fadeOut']) cfg[key] = Math.max(0, cfg[key]);
    for (const key of ['tiltX', 'tiltY', 'roll']) cfg[key] = clamp(cfg[key], -45, 45);
    cfg.float = clamp(cfg.float, 0, .05);
    cfg.perspective = clamp(cfg.perspective, 0, 1.5);
    cfg.depth = clamp(cfg.depth, 0, .4);
    cfg.arc = clamp(cfg.arc, 0, .06);
    cfg.dissolveGroupSize = clamp(Math.round(cfg.dissolveGroupSize), 1, 10);
    cfg.dissolveMode = Object.hasOwn(modes, cfg.dissolveMode) ? modes[cfg.dissolveMode] : modes.character;
    cfg.dissolveDirection = Object.hasOwn(directions, cfg.dissolveDirection)
      ? directions[cfg.dissolveDirection] : directions['left-to-right'];

    const bilingual = cfg.bilingual = { ...defaults.bilingual, ...(cfg.bilingual || {}) };
    bilingual.primary = { ...defaults.bilingual.primary, ...(bilingual.primary || {}) };
    bilingual.secondary = { ...defaults.bilingual.secondary, ...(bilingual.secondary || {}) };
    this.secondaryEnabled = bilingual.enabled !== false;
    this.primaryColor = bilingual.primary.color || cfg.color;
    this.secondaryColor = bilingual.secondary.color || cfg.color;
    this.primaryFontSize = clamp(Number(bilingual.primary.fontSize) || cfg.fontSize, .02, .14);
    this.secondaryFontSize = clamp(Number(bilingual.secondary.fontSize) || .048, .02, .14);
    this.bilingualGap = clamp(Number(bilingual.gap) || 0, 0, .2);

    if (cfg.perspective > 0 || cfg.depth > 0) {
      this.fov = clamp(40 + 12 * Math.max(cfg.perspective, .35), 30, 62);
      this.camera = new PerspectiveCamera(this.fov, 1, 1, 4000);
    }
    this.pool = [];
    this.secondaryPool = [];
    this.resize();
  }

  async loadFonts(primaryUrl, secondaryUrl) {
    await Promise.all([
      this.loadFont(primaryUrl, 'primary'),
      this.loadFont(secondaryUrl, 'secondary'),
    ]);
  }

  async loadFont(url, slot = 'primary') {
    if (!url) return;
    try {
      const face = new FontFace('Lyric' + crypto.getRandomValues(new Uint32Array(1))[0],
        'url(' + JSON.stringify(url) + ')');
      await face.load();
      if (this.disposed) return;
      document.fonts.add(face);
      if (slot === 'secondary') {
        this.secondaryFace = face;
        this.secondaryFont = '"' + face.family + '", ' + fallback;
      } else {
        this.face = face;
        this.font = '"' + face.family + '", ' + fallback;
      }
      this.clearLayouts();
      this.resize();
    } catch { console.warn('歌词字体无法加载，使用系统字体'); }
  }

  clearLayouts() {
    for (const pool of [this.pool, this.secondaryPool]) {
      for (const mesh of pool) if (mesh) mesh.cue = null;
    }
  }

  resize() {
    this.renderer.getSize(this.size);
    const { x, y } = this.size;
    const camera = this.camera;
    if (camera.isPerspectiveCamera) {
      camera.fov = this.fov;
      camera.aspect = x / (y || 1);
      const distance = (y / 2) / Math.tan(degToRad(camera.fov) / 2);
      camera.position.set(x / 2, y / 2, distance);
      camera.near = Math.max(1, distance * .05);
      camera.far = distance * 4;
      camera.updateProjectionMatrix();
    } else {
      Object.assign(camera, { left: 0, right: x || 1, top: y || 1, bottom: 0 });
      camera.updateProjectionMatrix();
    }
    this.clearLayouts();
  }

  update(entries, time, preview) {
    const { x: w, y: h } = this.size;
    const cfg = this.cfg;
    for (const mesh of this.pool) if (mesh) mesh.visible = false;
    for (const mesh of this.secondaryPool) if (mesh) mesh.visible = false;
    if (!w || !h) return;
    const lanes = cfg.position === 'alternate' ? Math.ceil(cfg.maxVisible / 2) : cfg.maxVisible;
    const pitch = .68 / lanes;
    if (preview && this.previewSource !== entries) {
      this.previewSource = entries;
      this.previewCues = entries
        .filter(line => line.text).slice(0, cfg.maxVisible).map(line => ({
          ...line, alpha: 1, leave: 0,
          side: cfg.position === 'alternate' ? line.order % 2 ? 'right' : 'left' : cfg.position,
        }));
    }
    const cues = preview ? this.previewCues : sampleLyrics(entries, time, cfg);
    const scale = Math.min(h, w * .9);
    const primarySize = clamp(scale * this.primaryFontSize, 12, 84);
    const secondarySize = clamp(scale * this.secondaryFontSize, 10, 84);
    for (const cue of cues) {
      const id = cue.order % cfg.maxVisible;
      let mesh = this.pool[id];
      if (!mesh) {
        mesh = this.pool[id] = new GlyphMesh();
        this.scene.add(mesh);
      }
      const sign = cue.side === 'left' ? -1 : 1;
      const slot = (cfg.position === 'alternate' ? Math.floor(cue.order / 2) : cue.order) % lanes;
      const offset = lanes === 1 ? sign * (w < h ? .108 : .077) : (slot - (lanes - 1) / 2) * pitch;
      const boxH = Math.min(.30, pitch * .80);
      const safe = .08 + boxH / 2 + (lanes - 1) * pitch / 2;
      const mid = lanes === 1 ? clamp(cfg.y + offset, safe, 1 - safe)
        : clamp(cfg.y, safe, 1 - safe) + offset;
      const width = w * cfg.maxWidth;
      const inset = w * (cue.side === 'left' ? cfg.leftMargin : cfg.rightMargin);
      const style = this.primaryColor + '|' + this.font + '|' + cfg.arc;
      if (mesh.cue !== entries || mesh.order !== cue.order || mesh.style !== style) {
        mesh.layout(cue.text, this.font, this.primaryColor, width, h * boxH, primarySize, cfg.arc);
        mesh.cue = entries;
        mesh.order = cue.order;
        mesh.style = style;
        mesh.setDissolve(cfg.dissolveMode, cfg.dissolveGroupSize, cfg.dissolveDirection);
      }

      const x = inset + width / 2;
      const float = Math.sin(time * 1.25 + id) * cfg.float + cue.leave * .012;
      const level = lanes > 1 ? slot / Math.max(1, lanes - 1) : 0;
      const depth = this.camera.isPerspectiveCamera
        ? -cfg.depth * w * (.25 + .5 * level + (cue.side === 'left' ? 0 : .15)) : 0;
      const rx = degToRad(cfg.tiltX), ry = -sign * degToRad(cfg.tiltY), rz = -sign * degToRad(cfg.roll);
      const opacity = cfg.effect === 'dissolve' && cue.leave ? Math.sqrt(cue.alpha) : cue.alpha;
      mesh.rotation.set(rx, ry, rz);
      mesh.dissolve.value = cfg.effect === 'dissolve' ? cue.leave : 0;
      mesh.material.opacity = opacity;

      let secondary = null;
      if (this.secondaryEnabled && cue.secondary) {
        const sid = id;
        secondary = this.secondaryPool[sid];
        if (!secondary) {
          secondary = this.secondaryPool[sid] = new GlyphMesh();
          this.scene.add(secondary);
        }
        const sstyle = this.secondaryColor + '|' + this.secondaryFont + '|' + cfg.arc;
        if (secondary.cue !== entries || secondary.order !== cue.order || secondary.style !== sstyle) {
          secondary.layout(cue.secondary, this.secondaryFont, this.secondaryColor,
            width, h * boxH, secondarySize, cfg.arc);
          secondary.cue = entries;
          secondary.order = cue.order;
          secondary.style = sstyle;
          secondary.setDissolve(cfg.dissolveMode, cfg.dissolveGroupSize, cfg.dissolveDirection);
        }
        secondary.rotation.set(rx, ry, rz);
        secondary.dissolve.value = mesh.dissolve.value;
        secondary.material.opacity = opacity;
      }

      const gap = this.bilingualGap * h;
      const primaryBox = mesh.rows * 1.35 * mesh.scale.x;
      const secondaryBox = secondary ? secondary.rows * 1.35 * secondary.scale.x : 0;
      const total = primaryBox + (secondary ? gap + secondaryBox : 0);
      const centerY = (1 - mid + float) * h;
      const primaryY = centerY + (total - primaryBox) / 2;
      mesh.position.set(sign < 0 ? x : w - x, primaryY, depth);
      mesh.visible = true;
      if (secondary) {
        secondary.position.set(sign < 0 ? x : w - x,
          primaryY - primaryBox / 2 - gap - secondaryBox / 2, depth);
        secondary.visible = true;
      }
    }
  }

  render() {
    if (!this.pool.some(mesh => mesh.visible) && !this.secondaryPool.some(mesh => mesh.visible)) return;
    const r = this.renderer;
    const autoClear = r.autoClear;
    try {
      r.autoClear = false;
      r.render(this.scene, this.camera);
    } finally { r.autoClear = autoClear; }
  }

  dispose() {
    this.disposed = true;
    if (this.face) document.fonts.delete(this.face);
    if (this.secondaryFace) document.fonts.delete(this.secondaryFace);
    this.pool.forEach(mesh => mesh.dispose());
    this.secondaryPool.forEach(mesh => mesh.dispose());
    this.scene.clear();
  }
}