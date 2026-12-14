import { createServer } from 'node:http';
import { serveMusic } from '../3D-Lyric-Player/tools/serve-music.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generate, scanMusic, manifest } from '../3D-Lyric-Player/tools/generate-music-manifest.mjs';

test('scan pairs Unicode stems, warns both ways, and reflects removal without touching originals', t => {
  const root = mkdtempSync(join(tmpdir(), 'lyrics-'));
  t.after(() => rmSync(root, { recursive: true }));
  const music = join(root, 'Music');
  assert.deepEqual(generate(root).songs, []);
  for (const dir of ['Audio', 'Lyrics']) mkdirSync(join(music, dir), { recursive: true });
  for (const path of ['Audio/晨 光#.MP3','Audio/b.wav','Audio/A.OGG','Audio/no.aiff',
                      'Lyrics/晨 光#.LRC','Lyrics/a.lrc','Lyrics/orphan.lrc']) {
    writeFileSync(join(music, path), 'original');
  }
  const warnings = [];
  const songs = scanMusic(music, msg => warnings.push(msg));
  assert.equal(songs.length, 3);
  assert.equal(songs.find(s => s.audio === 'A.OGG').lyrics, 'a.lrc');
  assert.equal(songs.find(s => s.audio === 'b.wav').lyrics, null);
  assert.equal(songs.find(s => s.audio.endsWith('.MP3')).lyrics, '晨 光#.LRC');
  assert.equal(warnings.length, 2);
  rmSync(join(music,'Audio/b.wav'));
  rmSync(join(music,'Lyrics/orphan.lrc'));
  generate(root);
  assert.equal(JSON.parse(readFileSync(join(root, manifest))).songs.length, 2);
  assert.equal(readFileSync(join(music, 'Lyrics/a.lrc'), 'utf8'), 'original');
});

test('Vite media serving preserves #, spaces, Unicode and byte ranges', async t => {
  const root = mkdtempSync(join(tmpdir(), 'lyrics-'));
  mkdirSync(join(root, 'Audio'));
  const name = '晨 光#1.wav';
  writeFileSync(join(root, 'Audio', name), '0123456789');
  const serve = serveMusic('/music/', () => root);
  const server = createServer((req, res) => serve(req, res, () => res.writeHead(404).end()));
  t.after(() => {
    server.close();
    rmSync(root, { recursive: true });
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const url = 'http://127.0.0.1:' + server.address().port + '/music/Audio/' + encodeURIComponent(name);
  const response = await fetch(url, { headers: { Range: 'bytes=2-5' } });
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('Content-Range'), 'bytes 2-5/10');
  assert.equal(await response.text(), '2345');
  assert.equal((await fetch(url, { headers: { Range: 'bytes=10-' } })).status, 416);
});

test('appearance assets share the music manifest and change version on replacement', t => {
  const root = mkdtempSync(join(tmpdir(), 'lyrics-'));
  t.after(() => rmSync(root, { recursive:true, force:true }));
  const fonts = join(root,'Fonts/Source'), pictures = join(root,'UI/Backgrounds');
  for (const dir of [fonts,pictures]) mkdirSync(dir, {recursive:true});
  for (const ext of ['TTF','otf','woff','WOFF2','txt']) writeFileSync(join(fonts,'明 朝.' + ext),'a');
  for (const ext of ['PNG','JPG','jpeg','webp','gif']) writeFileSync(join(pictures,'かな #.' + ext),'b');
  const before = generate(root);
  assert.equal(before.fonts.length,4);
  assert.equal(before.backgrounds.length,4);
  const file = before.backgrounds[0];
  writeFileSync(join(pictures,file.name),'replacement');
  rmSync(join(fonts,before.fonts[0].name));
  generate(root);
  const after = JSON.parse(readFileSync(join(root,manifest)));
  assert.equal(after.fonts.length,3);
  assert.notEqual(after.backgrounds[0].version,file.version);
  assert.equal(after.backgrounds[0].name,file.name);
});
