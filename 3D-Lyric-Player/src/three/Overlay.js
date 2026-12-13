import { Scene, OrthographicCamera, Vector2, MathUtils } from 'three';
import { defaults, sampleLyrics } from '../core/lrc.js';
import { GlyphMesh } from './GlyphMesh.js';

const { clamp } = MathUtils;
const fallback = '"Songti SC", "STSong", SimSun, "Noto Serif CJK SC", serif';

export class Overlay {
  constructor(renderer, options) {
    this.renderer = renderer;
    this.scene = new Scene();
    this.camera = new OrthographicCamera(-1, 1, 1, -1, .1, 2000);
    this.camera.position.z = 500;
    this.size = new Vector2();
    this.font = fallback;
    const cfg = this.cfg = { ...defaults, ...options };
    for (const key of Object.keys(defaults)) {
      if (typeof defaults[key] === 'number' && !Number.isFinite(cfg[key])) throw new TypeError(key);
    }
    if (!['left', 'right', 'alternate'].includes(cfg.position)) throw new RangeError('position');
    cfg.maxVisible = clamp(Math.round(cfg.maxVisible), 1, 6);
    cfg.margin = clamp(cfg.margin, .02, .3);
    cfg.maxWidth = clamp(cfg.maxWidth, .10, .47 - cfg.margin);
    for (const key of ['fadeIn', 'hold', 'fadeOut']) cfg[key] = Math.max(0, cfg[key]);
    this.pool = [];
    this.resize();
  }

  async loadFont(url) {
    if (!url) return;
    try {
      const face = new FontFace('Lyric' + crypto.getRandomValues(new Uint32Array(1))[0],
        'url(' + JSON.stringify(url) + ')');
      await face.load();
      if (this.disposed) return;
      document.fonts.add(face);
      this.face = face;
      this.font = '"' + face.family + '", ' + fallback;
      this.resize();
    } catch { console.warn('歌词字体无法加载，使用系统字体'); }
  }

  resize() {
    this.renderer.getSize(this.size);
    const { x, y } = this.size;
    Object.assign(this.camera, { left: 0, right: x || 1, top: y || 1, bottom: 0 });
    this.camera.updateProjectionMatrix();
    for (const mesh of this.pool) if (mesh) mesh.cue = null;
  }

  update(entries, time, preview) {
    const { x: w, y: h } = this.size;
    const cfg = this.cfg;
    for (const mesh of this.pool) if (mesh) mesh.visible = false;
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
      const size = clamp(Math.min(h, w * .9) * cfg.fontSize, 12, 84);
      if (mesh.cue !== entries || mesh.order !== cue.order) {
        mesh.layout(cue.text, this.font, cfg.color, width, h * boxH, size);
        mesh.cue = entries;
        mesh.order = cue.order;
      }
      const x = w * cfg.margin + width / 2;
      const float = Math.sin(time * 1.25 + id) * .004 + cue.leave * .012;
      mesh.position.set(sign < 0 ? x : w - x, (1 - mid + float) * h, 0);
      mesh.rotation.set(.035, -sign * .16, -sign * .038);
      mesh.dissolve.value = cfg.effect === 'dissolve' ? cue.leave : 0;
      mesh.material.opacity = mesh.dissolve.value ? Math.sqrt(cue.alpha) : cue.alpha;
      mesh.visible = true;
    }
  }

  render() {
    if (!this.pool.some(mesh => mesh.visible)) return;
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
    this.pool.forEach(mesh => mesh.dispose());
    this.scene.clear();
  }
}
