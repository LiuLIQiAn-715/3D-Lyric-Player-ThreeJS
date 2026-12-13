import { chromium } from 'playwright';
import { build, createServer, preview } from 'vite';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']});
async function verify(url, admin = false) {
  const page = await browser.newPage({ viewport:{ width:900,height:540 } });
  page.setDefaultTimeout(20000);
  page.on('pageerror', e=>console.warn(e.message.slice(0,150)));
  page.on('response', r=>{if (!r.ok() && r.url().includes('Lyric')) console.warn(r.status(),r.url());});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#mini').waitFor();
  await page.waitForFunction(()=>document.querySelector('canvas[data-lyric-overlay]')?.style.visibility==='visible');
  const initial = await page.evaluate(()=>{
    const view = document.querySelector('canvas[data-lyric-overlay]');
    const probe = document.createElement('canvas');
    probe.width=160;probe.height=90;
    const ctx=probe.getContext('2d');
    ctx.drawImage(view,0,0,160,90);
    const data=ctx.getImageData(0,0,160,90).data;
    let max=0;
    for(let i=3;i<data.length;i+=4) max=Math.max(max,data[i]);
    return {max,visibility:getComputedStyle(view).visibility};
  });
  assert.equal(initial.visibility,'visible');
  assert.equal(initial.max,0,'lyric layer must start fully transparent');
  await page.waitForTimeout(process.env.LYRIC_LONG ? 30000 : 1200);
  const stable = await page.evaluate(()=>{
    const view = document.querySelector('canvas[data-lyric-overlay]');
    const probe = document.createElement('canvas');
    probe.width=160;probe.height=90;
    const ctx=probe.getContext('2d');
    ctx.drawImage(view,0,0,160,90);
    const data=ctx.getImageData(0,0,160,90).data;
    let max=0;
    for(let i=3;i<data.length;i+=4) max=Math.max(max,data[i]);
    return max;
  });
  assert.equal(stable,0,'lyric layer must stay transparent before playback');
  await page.mouse.move(897,538);
  await page.click('#toggle');
  await page.waitForFunction(()=>document.querySelector('[data-lyric-player]').shadowRoot.querySelector('#now').textContent!=='0:00');
  await page.waitForFunction(()=>{
    const view = document.querySelector('[data-lyric-overlay]');
    const c = document.createElement('canvas');
    c.width=160;c.height=90;
    const ctx=c.getContext('2d');
    ctx.drawImage(view,0,0,160,90);
    return ctx.getImageData(0,0,160,90).data.some((x,i)=>i%4===3 && x>40);
  });
  assert.equal(await page.locator('canvas[data-lyric-overlay]').count(),1);
  assert.equal(await page.locator('canvas[data-lyric-overlay]').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  if(admin){
    await page.goto(url+'admin.html');
    await page.waitForTimeout(500);
    assert.equal(await page.locator('[data-lyric-player]').count(),0);
  } else {
    assert.equal(await page.locator('#original').count(),1);
    assert.equal(await page.locator('canvas').count(),2);
  }
  await page.close();
  console.log(url, 'playback + transparent canvas pixels OK');
}

async function host(ts) {
  const root = mkdtempSync(join(process.cwd(),'.lyric-host-'));
  const plugin = join(root,'3D-Lyric-Player');
  const write = (file,text)=>writeFileSync(join(root,file),text);
  const run = (...args)=>{
    const result = spawnSync(process.execPath,[join(plugin,'tools/install.mjs'),...args],{cwd:root,encoding:'utf8'});
    assert.equal(result.status,0,result.stderr);
    return result.stdout;
  };
  try {
    cpSync('3D-Lyric-Player',plugin,{recursive:true,filter:p=>!p.endsWith('UserData')});
    cpSync('demo/Music',join(plugin,'UserData/Music'),{recursive:true});
    write('package.json',JSON.stringify({type:'module',scripts:{dev:'vite',build:'vite build'}}));
    const ext = ts?'ts':'js';
    const dir = ts?'client/':'';
    if(ts) mkdirSync(join(root,dir));
    const config = "export default {root:'client', publicDir:'static',base:'/music/',plugins:[]}";
    if(ts)write('vite.config.ts',config);
    write(dir+'index.html','<body><audio id="original"></audio><script type="module" src="./main.'+ext+'"></script></body>');
    write(dir+'main.'+ext,`import * as T from 'three';
      import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
      import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
      const view = new T.WebGLRenderer();
      document.body.append(view.domElement);
      const scene = new T.Scene(), cam = new T.PerspectiveCamera();
      const fx = new EffectComposer(view);
      fx.addPass(new RenderPass(scene,cam));
      fx.render(); // The host deliberately stops drawing here.
    `);
    assert.match(run(),/Installed/);
    assert.match(run(),/Already/);
    const options={logLevel:'error',server:{host:'127.0.0.1'},preview:{host:'127.0.0.1'}};
    // Run Vite with the same cwd as the user's npm script.
    const previous = process.cwd();
    process.chdir(root);
    try {
      for(const dev of [true,false]){
        if(!dev) await build(options);
        const server=dev?await createServer(options):await preview(options);
        try{
          if(dev) await server.listen();
          await verify(server.resolvedUrls.local[0]);
        } finally { await server.close(); }
      }
    } finally { process.chdir(previous); }
    run('--uninstall');
    if(ts) assert.equal(readFileSync(join(root,'vite.config.ts'),'utf8'),config);
    else assert.ok(!existsSync(join(root,'vite.config.mjs')));
  } finally {
    if(existsSync(join(plugin,'tools/install.mjs'))) run('--uninstall');
    rmSync(root,{recursive:true,force:true,maxRetries:4});
  }
}

try {
  if(process.argv[2]) await verify(process.argv[2],true);
  else { await host(false); await host(true); }
} finally {await browser.close();}
