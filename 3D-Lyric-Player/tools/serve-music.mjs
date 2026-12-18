import { supported, manifest } from './generate-music-manifest.mjs';
import { createReadStream, lstatSync } from 'node:fs';
import { join, extname } from 'node:path';
import { pipeline } from 'node:stream';

const types = { '.json':'application/json','.ttf':'font/ttf','.otf':'font/otf','.woff':'font/woff','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.lrc': 'text/plain; charset=utf-8' };

// Serve only single filenames in the supported resource directories. Decode exactly
// once, so a literal "#" in the title is not consumed as a URL fragment.
export function serveMusic(prefix, directory, assets = false) {
  return (req, res, next) => {
    if (!req.url.startsWith(prefix) || !['HEAD', 'GET'].includes(req.method)) return next();
    const path = req.url.slice(prefix.length).split('?')[0];
    let name;
    try { name = decodeURIComponent(path); } catch { return next(); }
    if (assets) {
      if (name !== manifest && (!supported(name) || name.startsWith('Music/'))) return next();
    } else if (!supported('Music/' + name)) return next();
    const file = join(directory(), name);
    let info;
    try { info = lstatSync(file, { throwIfNoEntry: false }); }
    catch { res.writeHead(503, { 'Retry-After':'1' }).end(); return; }
    if (!info?.isFile()) {
      res.writeHead(404).end();
      return;
    }
    const { size } = info;
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    const start = range ? Number(range[1]) : 0;
    const end = range?.[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
    if (start > end) {
      res.writeHead(416, { 'Content-Range': 'bytes */' + size }).end();
      return;
    }
    res.setHeader('Content-Type', types[extname(file).toLowerCase()]);
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Length', end - start + 1);
    if (range) {
      res.statusCode = 206;
      res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
    }
    if (req.method === 'HEAD') res.end();
    else pipeline(createReadStream(file, { start, end }), res, () => {});
  };
}
