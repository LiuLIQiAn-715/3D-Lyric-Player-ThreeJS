import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { inspect } from '../3D-Lyric-Player/src/ui/diagnostics.js';
import { generate, monitor } from '../3D-Lyric-Player/tools/generate-music-manifest.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(),'lyrics-test-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  return root;
}

test('3.0.0 config without presets or player survives upgrade and remains usable', async t => {
  const root = fixture(t);
  const target = join(root,'3D-Lyric-Player');
  const save = (name, text) => writeFileSync(join(target,name),text);
  const read = name => readFileSync(join(target,name),'utf8');
  for (const d of ['tools','UserData/Config']) mkdirSync(join(target,d),{recursive:true});
  save('package.json','{"name":"universal-3d-lyric-player","version":"3.0.0","type":"module"}');
  const config = "export const defaults = {fontFile:'自选.ttf',color:'#112233'}; // custom";
  save('config.js',config);
  save('UserData/Config/prefs.txt','untouched');
  save('tools/install.mjs','// old');
  const run = () => spawnSync(process.execPath,['3D-Lyric-Player/tools/update.mjs',root],{
    env:{...process.env,HOME:root,USERPROFILE:root}, encoding:'utf8',
  });
  const result = run();
  assert.equal(result.status,0,result.stderr);
  assert.equal(read('config.js'),config);
  assert.equal(read('UserData/Config/prefs.txt'),'untouched');
  const {defaults,player,presets} = await import(pathToFileURL(join(target,'src/core/config.js')));
  assert.equal(defaults.fontFile,'自选.ttf');
  assert.equal(defaults.color,'#112233');
  assert.equal(defaults.bilingual.gap,.012);
  assert.equal(player.imageBlur,0);
  assert.equal(presets.default.tiltX,2);
  assert.match(run().stdout,/Already updated/);
});

test('metadata monitor waits for stable copies, updates once and recovers from deletion', t => {
  const data = fixture(t);
  const dir = join(data,'Fonts/Source');
  mkdirSync(dir,{recursive:true});
  const events = [];
  const tick = monitor(data,undefined,generate(data),library=>events.push(library));
  tick();
  const file = join(dir,'test.ttf');
  for (const part of ['a','ab','abc']) { writeFileSync(file,part); tick(); }
  assert.equal(events.length,0);
  for (let i=0;i<8;i++) tick();
  assert.equal(events.length,1);
  assert.equal(events[0].fonts.length,1);
  rmSync(file);
  tick(); tick();
  assert.equal(events[1].fonts.length,0);
});

test('reject HTML served with status 200 and invalid font signatures',async()=>{
  await assert.rejects(inspect('data:text/html,<html>',undefined,true),/HTML/);
  await assert.rejects(inspect('data:font/ttf,<html>',undefined,true),/HTML/);
  await assert.rejects(inspect('data:font/ttf,invalid',undefined,true),/字体文件头/);
});
