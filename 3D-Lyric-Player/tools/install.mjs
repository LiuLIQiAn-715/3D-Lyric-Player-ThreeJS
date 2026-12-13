import { existsSync, readFileSync, readdirSync, writeFileSync, lstatSync, renameSync, unlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { discover } from './discover.mjs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = file => readFileSync(file, 'utf8');
const marker = '/* three-lyrics */';


async function parser(req) {
  const vite = createRequire(req.resolve('vite'));
  try {
    const { parseSync } = await import(pathToFileURL(vite.resolve('rolldown/utils')));
    return (file, code) => {
      const result = parseSync(file, code);
      if (result.errors.length) throw Error('Syntax: ' + file);
      return result.program;
    };
  } catch {
    const { parseAst } = await import(pathToFileURL(vite.resolve('rollup/parseAst')));
    const { stripTypeScriptTypes } = await import('node:module');
    return (file, code) => parseAst(/ts$/.test(file) ? stripTypeScriptTypes(code) : code);
  }
}



const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const state = join(homedir(), '.three-lyrics', hash(resolve(root)) + '.json');
const slash = s => s.replaceAll('\\','/');
const local = (dir,path) => './' + slash(relative(dir,path));
const plugin = join(root,'3D-Lyric-Player');
function replace(file, content) {
  const tmp = file + '.lyrics-' + process.pid;
  writeFileSync(tmp, content, {flag:'wx', mode:existsSync(file) ? lstatSync(file).mode : 0o644});
  try { renameSync(tmp,file); } catch (e) { unlinkSync(tmp); throw e; }
}
function restore(record) {
  if (record.original === null) unlinkSync(record.file);
  else replace(record.file,record.original);
}

async function run() {
  const uninstall = process.argv.includes('--uninstall');
  if (existsSync(state)) {
    const record = JSON.parse(read(state));
    if (relative(root,record.file).startsWith('..') || !lstatSync(record.file).isFile() ||
        hash(read(record.file)) !== record.digest) throw Error('Host changed. Keep edits; remove marked code manually. Backup: '+state);
    if (!uninstall) return console.log('Already configured / 已安装');
    restore(record);
    unlinkSync(state);
    return console.log('Uninstalled / 已卸载');
  }
  if (uninstall) return console.log('Nothing to uninstall / 无安装记录');
  const app = await discover(root,process.argv[2]);
  if (!app) throw Error('Select one HTML path / 请选择入口');
  const file = app.file || app.page;
  const original = existsSync(file) ? read(file) : null;
  const source = original ?? 'export default {};\n';
  if (source.includes(marker) || source.includes('3D-Lyric-Player/vite-plugin') || source.includes('3D-Lyric-Player/browser.js'))
    throw Error('Integration already present. Check manually.');
  let updated;
  if (app.file) {
    const req = createRequire(join(app.dir,'package.json'));
    req.resolve('three');
    const parse = await parser(req);
    const exp = parse(file,source).body.find(n=>n.type==='ExportDefaultDeclaration')?.declaration;
    const obj = exp?.callee?.name === 'defineConfig' ? exp.arguments[0] : exp;
    if (obj?.type !== 'ObjectExpression' || obj.properties.some(p=>p.computed || p.type !== 'Property'))
      throw Error('Dynamic config. Merge manually.');
    const plugins = obj.properties.find(p=>(p.key.name || p.key.value)==='plugins')?.value;
    if (plugins && plugins.type !== 'ArrayExpression') throw Error('Dynamic plugins');
    const at = (plugins || obj).start + 1;
    const call = '__threeLyricsAssets({pages:[' + JSON.stringify(slash(relative(app.base,app.page))) + ']})';
    const addition = marker + (plugins ? call + ',' : 'plugins:[' + call + '],');
    updated = source.slice(0,at) + addition + source.slice(at) +
      '\nimport { lyricAssets as __threeLyricsAssets } from ' +
      JSON.stringify(local(dirname(file),join(plugin,'vite-plugin.js'))) + ';\n';
    parse(file,updated);
  } else {
    if (!/["']three["']\s*:/.test(source) || !/<\/body>/i.test(source)) throw Error('HTML needs a three import map and body');
    updated = source.replace(/<\/body>/i, '<script type="module" src="' +
      local(dirname(file),join(plugin,'browser.js')) + '"></script>\n$&');
    const {generate} = await import('./generate-music-manifest.mjs');
    generate();
  }
  const record = {file,original,digest:hash(updated)};
  mkdirSync(dirname(state),{recursive:true,mode:0o700});
  if ((existsSync(file)?read(file):null)!==original) throw Error('Concurrent change');
  writeFileSync(state,JSON.stringify(record),{flag:'wx',mode:0o600});
  try {
    replace(file,updated);
    if (read(file)!==updated) throw Error('Write verification failed');
  } catch (error) {
    if (existsSync(file) && read(file)===updated) restore(record);
    if ((existsSync(file)?read(file):null)===original) unlinkSync(state);
    throw error;
  }
  console.log('Installed / 已安装: '+relative(root,app.page)+' via '+relative(root,file));
}
run().catch(error=>{
  console.error(error.message);
  console.error('See README / 请查看手动接入说明');
  process.exitCode=1;
});
