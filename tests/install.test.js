import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

for (const lang of ['js', 'ts']) {
  test('installer preserves ' + lang + ' source, refuses ambiguity and runs once', t => {
    const root = mkdtempSync(join(process.cwd(), '.install-test-'));
    t.after(() => rmSync(root, { recursive: true }));
    const tools = join(root, '3D-Lyric-Player', 'tools');
    mkdirSync(tools, { recursive: true });
    for (const file of ['install.mjs', 'discover.mjs']) {
      copyFileSync(join('3D-Lyric-Player', 'tools', file), join(tools, file));
    }
    const run = () => spawnSync(process.execPath, [join(tools, 'install.mjs')], { cwd: root, encoding: 'utf8' });
    writeFileSync(join(root, 'package.json'), '{"type":"module","scripts":{"dev":"vite"}}');
    writeFileSync(join(root, 'index.html'), '<body></body>');
    const entry = join(root, 'main.' + lang);
    const config = join(root, 'vite.config.' + (lang === 'ts' ? 'ts' : 'mjs'));
    const code = `import * as THREE from 'three';
      const view = new THREE.WebGLRenderer();
      function tick(t${lang === 'ts' ? ': number' : ''}) {
        requestAnimationFrame(tick);
        view.render(scene, camera);
      }`;
    writeFileSync(entry, code + 'const extra = new THREE.WebGLRenderer();');
    writeFileSync(join(root,'second.html'), '<body></body>');
    assert.equal(run().status, 1);
    rmSync(join(root,'second.html'));
    assert.ok(!readdirSync(root).some(name => name.startsWith('vite.config')));
    writeFileSync(entry, code);
    if (lang === 'ts') writeFileSync(config, "export default defineConfig({ base: '/game/', plugins: [existing()] });");
    const first = run();
    assert.equal(first.status, 0, first.stderr);
    const updated = readFileSync(config, 'utf8');
    assert.ok(updated.includes('index.html'));
    if (lang === 'ts') assert.ok(updated.includes('existing()') && updated.includes('/game/'));
    assert.equal(run().status, 0);
    assert.equal(readFileSync(config, 'utf8'), updated);
    assert.equal(readFileSync(entry, 'utf8'), code);
    const uninstall = () => spawnSync(process.execPath,[join(tools,'install.mjs'),'--uninstall'],{cwd:root});
    writeFileSync(config, updated + '// user edit');
    assert.equal(uninstall().status,1);
    assert.ok(readFileSync(config,'utf8').endsWith('// user edit'));
    writeFileSync(config,updated);
    assert.equal(uninstall().status,0);
  });
}
