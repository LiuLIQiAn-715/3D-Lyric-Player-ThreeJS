// A successful SPA fallback can return HTML with status 200. Verify the payload too.
export async function inspect(url, signal, full = false) {
  const response = await fetch(url, {
    signal, cache:'no-cache', headers: full ? {} : { Range:'bytes=0-63' },
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const type = response.headers.get('content-type') || '';
  if (/text\/html/i.test(type)) throw new Error('HTTP ' + response.status + ' 返回 HTML，请检查资源路径');
  let bytes;
  if (full) bytes = new Uint8Array(await response.arrayBuffer());
  else {
    const reader = response.body.getReader();
    try { bytes = (await reader.read()).value; } finally { await reader.cancel(); }
  }
  if (!bytes?.length) throw new Error('资源为空');
  if (/^\s*<(?:!doctype|html|head|body)/i.test(new TextDecoder().decode(bytes.subarray(0,64)))) {
    throw new Error('资源内容为 HTML');
  }
  const magic = String.fromCharCode(...bytes.subarray(0,4));
  if (full && !['\x00\x01\x00\x00','OTTO','true','wOFF','wOF2'].includes(magic)) {
    throw new Error('字体文件头无效');
  }
  return { bytes, status:response.status };
}

// Compare actual raster output. Identical pixels can also mean identical outlines,
// so report suspected fallback rather than claiming full Unicode coverage.
function coverage(family, fallback, text) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  function raster(char,font) {
    ctx.clearRect(0,0,64,64);
    ctx.font = '42px ' + font;
    ctx.fillText(char,4,48);
    return ctx.getImageData(0,0,64,64).data;
  }
  const sample = [...new Set(text.replace(/\s/g,''))].slice(0,32);
  const missing = sample.filter(char => {
    const a = raster(char,family), b = raster(char,fallback);
    return a.every((v,i) => v === b[i]);
  });
  return '抽查 ' + sample.length + ' 字，' + (missing.length ? '疑似回退：' + missing.join('') : '均与系统字形不同');
}

export async function diagnose(player, applied, fallback, output) {
  const { signal } = player.events;
  const lines = ['当前资源检查'];
  const check = async (label, url) => {
    if (!url) return;
    try {
      const {status} = await inspect(url,signal);
      lines.push(label + ' HTTP ' + status + '，内容非 HTML');
    } catch (e) { lines.push(label + '：' + e.message); }
  };
  await check('索引',player.manifest);
  await check('音频',player.audio.src);
  const track = player.current;
  if (track?.lyrics) await check('歌词',new URL(encodeURIComponent(track.lyrics),player.lyrics));
  for (const [slot,label] of [['primaryFont','主歌词'],['secondaryFont','第二语言'],['font','界面']]) {
    const font = applied.get(slot);
    if (!font) { lines.push(label + '加载中'); continue; }
    lines.push(label + ' · ' + font.source + ' · ' + (font.name || '系统默认'));
    if (font.face) {
      await check(label, font.url);
      lines.push(document.fonts.has(font.face) && font.face.status === 'loaded' ? 'FontFace 已注册' : '字体未注册');
      const sample = player.song.entries.slice(0,5).map(c => slot === 'secondaryFont' ? c.secondary : c.text).join('');
      lines.push(coverage('"' + font.face.family + '", ' + fallback, fallback, '风光かなABC' + sample));
    }
  }
  const image = applied.get('image');
  if (image?.url) {
    await check('图片', image.url);
    lines.push(image.name + ' · ' + image.source + ' · 已解码');
  } else lines.push('当前无背景图片');
  if (!signal.aborted) output.textContent = lines.join('\n');
}
