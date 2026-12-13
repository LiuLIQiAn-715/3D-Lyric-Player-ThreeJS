import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const browser = await chromium.launch({
  channel: process.env.LYRIC_BROWSER || 'chrome', args: ['--enable-unsafe-swiftshader'],
});
let server;
try {
  server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1000, height: 680 } });
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', req => { if (!req.url().startsWith(url)) errors.push(req.url()); });
  page.setDefaultTimeout(15000);
  await page.goto(url);
  await page.waitForFunction(() => window.lyricDemo?.player.overlay.pool.length === 2);
  const visible = id => page.locator('#' + id).waitFor({ state: 'visible' });
  await visible('mini');
  assert.equal(await page.evaluate(() => lyricDemo.player.audio.paused), true);
  await page.mouse.move(999, 679);
  await visible('panel');
  await page.mouse.move(500, 200);
  await visible('mini');
  await page.click('#freeze');
  await page.click('#toggle');
  await page.waitForFunction(() => lyricDemo.player.audio.currentTime > .6);
  await page.click('#toggle');
  await page.evaluate(() => {
    const input = lyricDemo.player.ui.get('seek');
    input.value = 4.1;
    input.dispatchEvent(new Event('input'));
  });
  await page.waitForFunction(() => lyricDemo.player.overlay.pool.every(m => m.visible));
  const dissolve = await page.evaluate(() => {
    const { overlay, song } = lyricDemo.player;
    overlay.update(song.entries, song.entries[0].time + 4.525);
    return overlay.pool[0].dissolve.value;
  });
  assert.ok(dissolve > .45 && dissolve < .55);
  await page.click('#lyrics');
  assert.ok(await page.evaluate(() => lyricDemo.player.overlay.pool.every(m => !m.visible)));
  await page.click('#lyrics');

  const result = await page.evaluate(() => {
    const { THREE, camera, renderer, player } = lyricDemo;
    const overlay = player.overlay;
    const initial = overlay.pool.map(m => m.position.x);
    const scene = new THREE.Scene();
    const blocker = new THREE.Mesh(new THREE.SphereGeometry(.3), new THREE.MeshBasicMaterial({
      side: THREE.BackSide, color: 0xff0000,
    }));
    scene.add(blocker);
    const target = new THREE.WebGLRenderTarget(400, 272);
    const pixels = new Uint8Array(400 * 272 * 4);
    const saved = camera.rotation.clone();
    let ok = true;
    try {
      renderer.setRenderTarget(target);
      for (const x of [0, Math.PI/2, -Math.PI/4, -Math.PI/2]) {
        camera.rotation.set(x, x * 6, 0);
        renderer.render(scene, camera);
        player.update(0);
        player.renderOverlay();
        renderer.readRenderTargetPixels(target, 0, 0, 400, 272, pixels);
        ok &&= pixels[0] > 245 && pixels[1] === 0 &&
          pixels.filter((v,i) => i % 4 === 1 && v > 90).length > 20 &&
          renderer.autoClear && renderer.getRenderTarget() === target &&
          camera.rotation.x === x && overlay.pool.every((m,i) => m.position.x === initial[i]);
      }
    } finally {
      renderer.setRenderTarget(null);
      camera.rotation.copy(saved);
      target.dispose();
      blocker.geometry.dispose();
      blocker.material.dispose();
    }
    const meshes = overlay.pool.slice();
    for (let i = 0; i < 60; i++) overlay.update(player.song.entries, i % 28);
    player.update(0);
    return [ok, initial[0] < 500 && initial[1] > 500,
      overlay.pool.length === 2 && meshes.every((m,i) => m === overlay.pool[i])];
  });
  assert.deepEqual(result,[true,true,true]);
  await page.click('#next');
  await page.waitForFunction(() => lyricDemo.player.song.metadata.title === '月下回声');
  await page.click('#prev');
  await page.waitForFunction(() => lyricDemo.player.song.metadata.title === '星光小径');

  const bilingual = await page.evaluate(async () => {
    const { parseLrc } = await import('/3D-Lyric-Player/src/core/lrc.js');
    const { overlay } = lyricDemo.player;
    const song = parseLrc('[00:10.00]风吹过樱花盛开的街道\n[00:10.00]桜の咲く街を風が吹き抜ける\n' +
      '[00:14.00]星光落在遥远的山谷\n[00:14.00]星明かりが遠い谷に降り注ぐ');
    overlay.primaryColor = '#ff6b6b';
    overlay.secondaryColor = '#6bd5ff';
    overlay.clearLayouts();
    overlay.update(song.entries, 14.1, false);
    const groups = overlay.pool.map((mesh, i) => ({
      order: mesh.order, color: mesh.color, x: mesh.position.x, y: mesh.position.y,
      secondaryOrder: overlay.secondaryPool[i]?.order,
      secondaryColor: overlay.secondaryPool[i]?.color,
      secondaryX: overlay.secondaryPool[i]?.position.x,
      secondaryY: overlay.secondaryPool[i]?.position.y,
    }));
    return { entries: song.entries, pool: overlay.pool.length, secondary: overlay.secondaryPool.length, groups };
  });
  assert.equal(bilingual.entries.length, 2);
  assert.deepEqual(bilingual.entries.map(e => [e.primary, e.secondary, e.order]), [
    ['风吹过樱花盛开的街道', '桜の咲く街を風が吹き抜ける', 0],
    ['星光落在遥远的山谷', '星明かりが遠い谷に降り注ぐ', 1],
  ]);
  assert.equal(bilingual.pool, 2);
  assert.equal(bilingual.secondary, 2);
  assert.ok(bilingual.groups[0].x < bilingual.groups[1].x);
  for (const group of bilingual.groups) {
    assert.equal(group.color, '#ff6b6b');
    assert.equal(group.secondaryColor, '#6bd5ff');
    assert.equal(group.order, group.secondaryOrder);
    assert.equal(group.x, group.secondaryX);
    assert.ok(group.y > group.secondaryY, 'primary language sits above secondary');
  }
  assert.deepEqual(bilingual.groups.map(g => g.order), [0, 1]);
  await page.click('#settings');
  await page.selectOption('[name=theme]', 'light');
  await page.selectOption('[name=position]', 'bl');
  await page.reload();
  await visible('mini');
  await page.locator('[data-lyric-player][data-theme=light][data-corner=bl]').waitFor();
  await page.click('#freeze');
  await page.click('#settings');
  await page.click('#reset');
  await page.click('#freeze');
  await visible('mini');
  await page.evaluate(() => lyricDemo.player.dispose());
  assert.equal(await page.locator('[data-lyric-player]').count(), 0);
  await page.close();

  const touch = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  touch.on('pageerror', e => errors.push(e.message));
  await touch.goto(url);
  await touch.tap('#mini');
  await touch.tap('#fold');
  await touch.locator('#mini').waitFor();
  const safe = await touch.evaluate(() => {
    const { player, THREE } = lyricDemo;
    const { overlay } = player;
    overlay.update([{ text: '测试很长的歌词。'.repeat(20), order: 0, time: 0 }], 1);
    const m = overlay.pool[0];
    m.updateMatrixWorld();
    const p = new THREE.Vector3();
    for (let i=0; i<m.geometry.drawRange.count; i++) {
      p.fromBufferAttribute(m.geometry.attributes.position, m.geometry.index.getX(i)).applyMatrix4(m.matrixWorld);
      if (p.x < 0 || p.x > 195 || p.y < 0 || p.y > 844) return false;
    }
    return true;
  });
  assert.ok(safe);
  assert.deepEqual(errors, []);
  console.log('Chrome WebGL: playback, seek, controls, scene pause, hover, occlusion, angles, pool, settings, disposal and touch passed');
} finally {
  await browser.close();
  await server?.close();
}
