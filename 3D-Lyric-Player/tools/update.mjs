import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync,
  unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';

// Only shipped program files are replaceable. Neither tree's UserData is traversed.
export const core = [
  'Install.bat','Uninstall.bat','Update.bat','Reindex.bat','browser.js','vite-plugin.js',
  'vite-plugin.d.ts','src/auto.js','src/auto.d.ts','src/index.js','src/core/lrc.js','src/core/config.js',
  'src/styles/glass.js','src/three/GlyphMesh.js','src/three/Overlay.js','src/ui/Panel.js',
  'src/ui/icons.js','src/ui/appearance.js','src/ui/settings.js','src/ui/resources.js',
  'src/ui/diagnostics.js','tools/install.mjs','tools/discover.mjs','tools/update.mjs',
  'tools/generate-music-manifest.mjs','tools/serve-music.mjs','package.json',
];
const source = realpathSync(fileURLToPath(new URL('../',import.meta.url)));
const info = root => JSON.parse(readFileSync(join(root,'package.json'),'utf8'));

function put(file, bytes) {
  mkdirSync(dirname(file), {recursive:true});
  const temp = file + '.update-' + process.pid;
  writeFileSync(temp, bytes, {flag:'wx'});
  try { renameSync(temp,file); }
  catch (error) { unlinkSync(temp); throw error; }
}

export function update(destination) {
  let target = realpathSync(destination);
  if (existsSync(join(target,'3D-Lyric-Player/package.json'))) target = realpathSync(join(target,'3D-Lyric-Player'));
  const old = info(target), current = info(source);
  if (target === source || old.name !== 'universal-3d-lyric-player' || old.name !== current.name ||
      !existsSync(join(target,'tools/install.mjs'))) throw Error('请指定已安装的 3D-Lyric-Player 文件夹');
  if (old.version.localeCompare(current.version,'en',{numeric:true}) > 0) throw Error('目标版本较新，已停止升级');
  const files = [...core];
  if (!existsSync(join(target,'config.js'))) files.push('config.js');
  const plan = files.map(name => {
    const path = join(target,name);
    for (let p = path; p !== target; p = dirname(p)) {
      if (lstatSync(p,{throwIfNoEntry:false})?.isSymbolicLink()) throw Error('不支持链接路径 ' + p);
    }
    const bytes = readFileSync(join(source,name));
    const original = existsSync(path) ? readFileSync(path) : null;
    return {name,path,bytes,original};
  }).filter(item => !item.original?.equals(item.bytes));
  if (!plan.length) return console.log('Already updated / 已是最新版本');
  const folder = join(homedir(),'.three-lyrics','updates');
  mkdirSync(folder,{recursive:true});
  const backup = mkdtempSync(join(folder,'backup-'));
  console.log('Backup / 备份：' + backup);
  for (const file of plan) if (file.original) put(join(backup,file.name),file.original);
  const done = [];
  try {
    for (const file of plan) {
      if (file.original ? !readFileSync(file.path).equals(file.original) : existsSync(file.path)) {
        throw Error('升级中检测到文件变化 ' + file.name);
      }
      put(file.path,file.bytes);
      done.push(file);
      if (!readFileSync(file.path).equals(file.bytes)) throw Error('校验失败 ' + file.name);
    }
  } catch (error) {
    for (const file of done.reverse()) {
      try {
        if (file.original) put(file.path,file.original);
        else unlinkSync(file.path);
      } catch (e) { console.error('请从备份恢复 ' + file.name, e.message); }
    }
    throw error;
  }
  console.log('Updated / 已升级 ' + old.version + ' → ' + current.version + '，请重启开发服务或重新构建');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    let target = process.argv[2];
    if (!target) {
      const ui = createInterface({input:process.stdin,output:process.stdout});
      try { target = await ui.question('Stop Vite. 请关闭开发服务，将旧插件目录拖入此窗口后回车：'); }
      finally { ui.close(); }
    }
    if (!target?.trim()) throw Error('未指定升级目录');
    update(target.trim().replace(/^"|"$/g,''));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
