// Run with two local TTF files and a JPEG. Only a disposable Vite fixture gets copies.
import { chromium } from 'playwright';
import { build, createServer, preview } from 'vite';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const [first, second, image] = process.argv.slice(2);
assert.ok(image, 'node tests/appearance.mjs first.ttf second.ttf background.jpg');
const root = mkdtempSync(join(process.cwd(), '.lyric-host-'));
const plugin = join(root, '3D-Lyric-Player');
const data = join(plugin, 'UserData');
const a = '主 字#1.ttf', b = 'かな 2.ttf', bg = '月 夜#%.jpg';
const font = name => join(data, 'Fonts/Source', name);
const picture = join(data, 'UI/Backgrounds', bg);
let browser, server;
try {
  cpSync('3D-Lyric-Player', plugin, {recursive:true, filter:p => !p.endsWith('UserData')});
  for (const dir of ['Music/Audio','Music/Lyrics','Fonts/Source','UI/Backgrounds']) {
    mkdirSync(join(data, dir), {recursive:true});
  }
  copyFileSync('demo/Music/Audio/song01.mp3', join(data, 'Music/Audio/test.mp3'));
  writeFileSync(join(data, 'Music/Lyrics/test.lrc'), Array.from({length:10}, (_, i) =>
    '[00:' + String(i * 3).padStart(2,'0') + '.00]春风明月\n[00:' +
    String(i * 3).padStart(2,'0') + '.00]Test ABC').join('\n'));
  const client = join(root, 'site', 'client');
  mkdirSync(client, {recursive:true});
  writeFileSync(join(client,'index.html'), `<link rel="icon" href="data:,"><body style="background:#759293">
    <script type="module">
      import { mount } from 'virtual:three-lyrics';
      window.p = mount(import.meta.env.BASE_URL + '3D-Lyric-Player/UserData/').player;
    </script></body>`);
  const { lyricAssets } = await import(pathToFileURL(join(plugin, 'vite-plugin.js')));
  const config = () => ({
    root:client, configFile:false, publicDir:'static', base:'/custom/', plugins:[lyricAssets()],
    logLevel:'error', server:{host:'127.0.0.1',port:0}, preview:{host:'127.0.0.1',port:0},
  });
  browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']});
  const page = await browser.newPage({ viewport:{width:960,height:720} });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('response', r => { if (r.status() >= 400) console.warn(r.status(),r.url()); });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') console.warn(m.text().slice(0,180)); });
  const select = (slot, value) => page.selectOption('[name=' + slot + ']', value);
  const tab = name => page.click('[data-page=' + name + 'Page]');
  const open = async () => {
    await page.waitForFunction(() => window.p?.song.hasLyrics);
    await page.evaluate(() => p.ui.open(true));
    await page.click('#settings');
  };
  const loaded = () => page.waitForFunction(() =>
    p.overlay.font.includes('Lyric') && p.overlay.secondaryFont.includes('Lyric') &&
    p.ui.host.style.getPropertyValue('--image').includes('url('));
  server = await createServer(config());
  await server.listen();
  await page.goto(server.resolvedUrls.local[0]);
  await open();
  await page.evaluate(() => { window.original = p; localStorage.setItem('host','keep'); });
  copyFileSync(first, font(a));
  copyFileSync(second, font(b));
  copyFileSync(image, picture);
  await page.waitForFunction(name => [...p.ui.host.shadowRoot.querySelector('[name=font]').options]
    .some(o => o.value === name), a);
  await select('font', a);
  await select('theme', 'outline');
  await page.fill('[data-hex=textColor]', '#223344');
  await page.fill('[data-hex=controlColor]', '#123456');
  await page.fill('[data-hex=borderColor]', '#996633');
  await page.waitForFunction(() => getComputedStyle(p.ui.get('next')).color === 'rgb(18, 52, 86)');
  assert.deepEqual(await page.evaluate(() => {
    const section = getComputedStyle(p.ui.host.shadowRoot.querySelector('section'));
    return [getComputedStyle(p.ui.get('title')).color, section.borderTopColor, section.backdropFilter];
  }), ['rgb(34, 51, 68)', 'rgb(153, 102, 51)', 'none']);
  await tab('images');
  await page.click('#thumbs button');
  await select('imageFit','contain');
  await select('imagePosition','top');
  await tab('lyrics');
  await page.evaluate(() => { p.audio.currentTime = 1; });
  await page.waitForFunction(() => !!p.overlay.secondaryPool[0]?.visible);
  const atlas = () => page.evaluate(() => [p.overlay.pool[0],p.overlay.secondaryPool[0]].map(m =>
    m.ctx.getImageData(0,0,800,96).data.reduce((sum,x,i) => sum + x * (i % 37),0)));
  await select('primaryFont','');
  await select('secondaryFont','');
  await page.waitForFunction(() => !p.overlay.pool[0].ctx.font.includes('Lyric') && !p.overlay.secondaryPool[0].ctx.font.includes('Lyric'));
  const before = await atlas();
  await select('primaryFont',a);
  await select('secondaryFont',b);
  await loaded();
  await page.waitForFunction(() => p.overlay.secondaryPool[0].ctx.font.includes('Lyric'));
  const after = await atlas();
  assert.ok(after.every((x,i) => x !== before[i]));
  assert.ok(await page.evaluate(() => p === original && p.overlay.font !== p.overlay.secondaryFont &&
    p.ui.host.style.getPropertyValue('--font').includes('Lyric') &&
    getComputedStyle(p.ui.host.shadowRoot.querySelector('section'),'::before').backgroundImage.includes('url(')));
  const range = (name, value) => page.locator('[name=' + name + ']').evaluate((el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input'));
  }, value);
  await range('perspective', 1);
  await range('depth', .25);
  await select('side','right');
  await select('dissolveMode','line');
  await page.waitForFunction(() => p.overlay.camera.isPerspectiveCamera &&
    p.overlay.pool[0].position.x > 480 && p.overlay.pool[0].mode.value === 2 &&
    p.overlay.secondaryPool[0].mode.value === 2);
  const previous = await page.evaluate(() => p.overlay.font);
  copyFileSync(second, font(a));
  await page.waitForFunction(old => p.overlay.font !== old && p.overlay.font.includes('Lyric'), previous);
  await page.click('#toggle');
  await page.waitForFunction(() => !p.audio.paused && p.audio.currentTime > 1.1);
  await page.fill('[data-hex=primaryColor]', '#ff0000');
  await page.fill('[name=secondaryColor]', '#00ff00');
  await page.waitForFunction(() => p.overlay.pool.some((m,i) => m.visible && m.color === '#ff0000' &&
    p.overlay.secondaryPool[i]?.color === '#00ff00' && m.order === p.overlay.secondaryPool[i].order));
  assert.ok(await page.evaluate(() => !p.audio.paused && p.audio.currentTime > 1.1 && p === original));
  await page.click('#toggle');
  await page.evaluate(() => { p.audio.currentTime = 7; });
  await page.waitForFunction(() => p.overlay.pool[0].order === 2 && p.overlay.pool[0].visible);
  const ink = await page.evaluate(() => [p.overlay.pool[0],p.overlay.secondaryPool[0]].map((m,i) => {
    const d = m.ctx.getImageData(0,0,800,96).data;
    return d.some((x,j) => j % 4 === i && x > 245 && d[j+3-i] > 240 && d[j+1-2*i] < 10);
  }));
  assert.deepEqual(ink,[true,true]);
  await page.click('#save');
  await page.reload();
  await open();
  await loaded();
  assert.deepEqual(await page.evaluate(() => [p.overlay.primaryColor,p.overlay.secondaryColor]), ['#ff0000','#00ff00']);
  await page.evaluate(() => { p.audio.currentTime = 1; });
  await page.waitForFunction(() => p.overlay.pool[0]?.visible);
  rmSync(font(b));
  rmSync(picture);
  await page.waitForFunction(() => p.ui.get('warning').textContent.includes('第二语言字体加载失败') &&
    p.overlay.secondaryFont.includes('Lyric') && p.overlay.secondaryFont === p.overlay.font && p.overlay.secondaryPool[0]?.visible &&
    !p.ui.host.style.getPropertyValue('--image'));
  await page.click('#reset');
  assert.ok(await page.evaluate(() => p.overlay.camera.isOrthographicCamera));
  assert.deepEqual(await page.evaluate(() => [p.overlay.primaryColor,p.overlay.secondaryColor,
    localStorage.getItem('host'),p.ui.host.style.getPropertyValue('--image')]),['#fff2d7','#b8c8d5','keep','']);
  await page.waitForFunction(name => ![...p.ui.host.shadowRoot.querySelector('[name=font]').options]
    .some(o => o.value === name) && p.ui.host.shadowRoot.querySelector('[name=image]').length === 4, b);
  await server.close();
  console.log('Development: live lists, replacement, removal, glyph pixels, playback, storage and reset passed');
  copyFileSync(second,font(b));
  copyFileSync(image,picture);
  await build(config());
  server = await preview(config());
  await page.goto(server.resolvedUrls.local[0]);
  await open();
  await tab('lyrics');
  await select('primaryFont', a);
  await select('secondaryFont', b);
  await tab('images');
  await select('image',bg);
  await loaded();
  await page.click('#removeImage');
  assert.equal(await page.evaluate(() => p.ui.host.style.getPropertyValue('--image')), '');
  assert.deepEqual(errors,[]);
  console.log('Production: nested root, publicDir, base, fonts and image passed');
} finally {
  await browser?.close();
  await server?.close();
  rmSync(root,{recursive:true,force:true,maxRetries:5});
}
