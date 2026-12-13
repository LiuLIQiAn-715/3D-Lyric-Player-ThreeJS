import {
  BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, MeshBasicMaterial,
  SRGBColorSpace,
} from 'three';

// A reusable 10 × 10 local glyph atlas. The bottom strip holds the ornament.
// Glyphs are laid out in 3D, never composited into a subtitle bitmap.
const cell = 96, em = 63, side = cell * 10, limit = 90;
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

function ornament(ctx) {
  ctx.save();
  ctx.translate(side / 2, side - cell / 2);
  const gold = ctx.createLinearGradient(-310, 0, 310, 0);
  for (const [x, a] of [[0, 0], [.44, 1], [.56, 1], [1, 0]]) {
    gold.addColorStop(x, 'rgba(255,213,151,' + a + ')');
  }
  ctx.fillStyle = gold;
  ctx.shadowColor = '#ffac51';
  ctx.shadowBlur = 10;
  for (const sign of [-1, 1]) {
    ctx.fillRect(sign * 44, -1.5, sign * 266, 3);
    ctx.fillRect(sign * 34 - 3, -3, 6, 6);
  }
  ctx.beginPath();
  ctx.moveTo(0, -26);
  for (let i = 0; i < 4; i++) {
    ctx.quadraticCurveTo(3, -3, 26, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.fill();
  ctx.restore();
}

export class GlyphMesh extends Mesh {
  constructor() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = side;
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(new Float32Array((limit + 1) * 12), 3));
    geo.setAttribute('uv', new Float32BufferAttribute(new Float32Array((limit + 1) * 8), 2));
    const indices = [];
    for (let i = 0; i <= limit * 4; i += 4) indices.push(i, i+1, i+2, i+2, i+3, i);
    geo.setIndex(indices);
    super(geo, new MeshBasicMaterial({
      map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    }));
    this.dissolve = { value: 0 };
    this.material.onBeforeCompile = shader => {
      shader.uniforms.lyricDissolve = this.dissolve;
      shader.fragmentShader = 'uniform float lyricDissolve;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>', `
        #include <map_fragment>
        if (lyricDissolve > 0.) {
          vec2 cell = floor(vMapUv * 320.);
          float grain = fract(52.982 * fract(dot(cell, vec2(.06711, .00584))));
          if (grain < lyricDissolve) discard;
        }`);
    };
    this.ctx = canvas.getContext('2d');
    this.frustumCulled = false;
    this.visible = false;
    this.renderOrder = 1000;
  }

  layout(text, font, color, width, height, size) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, side, side);
    ctx.font = em + 'px ' + font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    const chars = [];
    for (const { segment } of graphemes.segment(text)) {
      if (chars.length === limit) { chars[limit - 1] = '…'; break; }
      chars.push(segment);
    }
    const advances = chars.map(char => Math.min(1.13, ctx.measureText(char).width / em) + .07);
    const wrap = columns => {
      const rows = [{ width: 0, glyphs: [] }];
      for (const [i, advance] of advances.entries()) {
        let row = rows.at(-1);
        if (row.width + advance > columns && row.width) {
          row = { width: 0, glyphs: [] };
          rows.push(row);
        }
        row.glyphs.push({ i, center: row.width + advance / 2 });
        row.width += advance;
      }
      return rows;
    };
    // Keep short cues on one line when a small reduction suffices.
    const total = advances.reduce((a, b) => a + b, 0);
    if ((total + .7) * size < width * 1.25) size = Math.min(size, width / (total + .71));
    let rows;
    do {
      rows = wrap(width / size - .7);
      if ((rows.length * 1.35 + .9) * size <= height &&
          rows.every(row => (row.width + .7) * size <= width)) break;
      size *= .94;
    } while (size > .1);

    if (rows.length > 1) {
      const columns = width / size - .7;
      const balanced = wrap(Math.min(columns, total / rows.length + .55));
      if (balanced.length === rows.length) rows = balanced;
    }

    const { position, uv } = this.geometry.attributes;
    // Bend each glyph along a shallow cylindrical arc, in local em units.
    function quad(i, x, y, w, h, col, row, span = 1) {
      for (let corner = 0; corner < 4; corner++) {
        const u = Number(corner === 1 || corner === 2), v = Number(corner >= 2);
        const px = x + (u - .5) * w;
        position.setXYZ(i * 4 + corner, px, y + (v - .5) * h, -.023 * px * px);
        uv.setXY(i * 4 + corner, (col + u * span) / 10, 1 - (row + 1 - v) / 10);
      }
    }
    rows.forEach(({ width, glyphs }, line) => {
      const y = ((rows.length - 1) / 2 - line) * 1.35;
      for (const { i, center } of glyphs) {
        const col = i % 10, row = Math.floor(i / 10);
        const x0 = (col + .5) * cell, y0 = (row + .5) * cell;
        ctx.save();
        ctx.beginPath();
        ctx.rect(col * cell + 2, row * cell + 2, cell - 4, cell - 4);
        ctx.clip();
        ctx.shadowColor = '#180d22';
        ctx.shadowOffsetY = 3;
        ctx.shadowBlur = 8;
        ctx.fillText(chars[i], x0, y0, em * 1.13);
        ctx.shadowColor = '#ffb261';
        ctx.shadowOffsetY = 0;
        ctx.shadowBlur = 13;
        ctx.fillText(chars[i], x0, y0, em * 1.13);
        ctx.restore();
        quad(i, center - width / 2, y, cell / em, cell / em, col, row);
      }
    });
    ornament(ctx);
    quad(chars.length, 0, -(rows.length - 1) * .675 - .92, 4.6, .46, 0, 9, 10);
    this.geometry.setDrawRange(0, (chars.length + 1) * 6);
    position.needsUpdate = uv.needsUpdate = this.material.map.needsUpdate = true;
    this.scale.setScalar(size);
  }

  dispose() {
    this.geometry.dispose();
    this.material.map.dispose();
    this.material.dispose();
  }
}
