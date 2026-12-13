import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { createInterface } from 'node:readline/promises';

const ignore = /^(?:\.|node_modules$|3D-Lyric-Player$|dist$|build$|coverage$|cache$|logs?$|public$|assets$|api$|server$|backend$|database$|db$|tests?$|vendor$|out$|docs$)/i;
const admin = /(^|[\\/_.-])(admin|dashboard|manage|backoffice)([\\/_.-]|$)/i;
const read = path => readFileSync(path, 'utf8');
const inside = (dir, path) => path === dir || path.startsWith(dir + sep);
export const slash = path => path.replaceAll('\\', '/');

export async function discover(directory, choice) {
  const root = resolve(directory);
  const html = [], configs = [], packages = [], sources = new Set();
  function scan(dir) {
    for (const item of readdirSync(dir,{withFileTypes:true})) {
      if (ignore.test(item.name)) continue;
      const path = join(dir,item.name);
      if (item.isDirectory()) scan(path);
      if (!item.isFile()) continue;
      if (/\.html$/i.test(item.name) && !admin.test(relative(root,path))) html.push(path);
      if (/^vite\.config\.[mc]?[jt]s$/.test(item.name)) configs.push(path);
      if (item.name === 'package.json') packages.push(path);
      if (/\.(?:m?[tj]sx?|vue)$/.test(item.name) && !/config|secret|credential|private/i.test(item.name)) sources.add(path);
    }
  }
  scan(root);
  const apps = [];
  for (const pkg of packages) {
    const dir = dirname(pkg);
    const { scripts = {}, dependencies = {}, devDependencies = {} } = JSON.parse(read(pkg));
    const commands = [scripts.dev, scripts.start, scripts.build].filter(Boolean);
    if (!commands.some(s => /\bvite\b/.test(s)) && !dependencies.vite && !devDependencies.vite) continue;
    for (const command of commands.filter(s => /\bvite\b/.test(s)).concat(['vite'])) {
      const args = command.split(/\bvite\b/)[1].trim().replace(/^(build|dev|serve)\b/, '').trim();
      const cli = args.match(/^["']?([\w./-]+)["']?(?:\s|$)/)?.[1];
      let base = resolve(dir, cli && !cli.startsWith('-') ? cli : '.');
      const explicit = args.match(/(?:--config|-c)\s+["']?([^ "'&]+)/)?.[1];
      const found = configs.filter(c => explicit ? c === resolve(dir, explicit) : dirname(c) === base);
      if (!inside(root, base) || found.length > 1 || (explicit && !found.length)) continue;
      const file = found[0] || join(base, 'vite.config.mjs');
      if (found.length && !cli?.match(/^[^'-]/)) {
        const code = read(file);
        const custom = code.match(/\broot\s*:\s*['"]([^'"]+)['"]/);
        const resolved = code.match(/\broot\s*:\s*(?:path\.)?resolve\(\s*(?:__dirname|import\.meta\.dirname)\s*,\s*['"]([^'"]+)['"]/);
        if (custom) base = resolve(dir, custom[1]);
        else if (resolved) base = resolve(dirname(file), resolved[1]);
        else if (/\broot\s*:/.test(code)) continue;
      }
      if (html.some(p=>inside(base,p))) { apps.push({base,file,dir}); break; }
    }
  }
  function score(page, base) {
    const seen = new Set();
    function usesThree(code, dir) {
      if (/(?:from\s*|import\s*\(?\s*)['"](?:three(?:\/|['"])|@react-three\/)|THREE\.|three\.module/.test(code)) return true;
      for (const [,path] of code.matchAll(/(?:src\s*=\s*|from\s*|import\s*\(?\s*)['"]([./@][^'"]+)['"]/g)) {
        const target = path.startsWith('/') ? resolve(base, '.'+path) :
          path.startsWith('@/') ? resolve(base,'src',path.slice(2)) : resolve(dir,path);
        for (const ext of ['', '.ts','.js','.jsx','.tsx','.vue','/index.ts','/index.js']) {
          const source = target + ext;
          if (!sources.has(source) || seen.has(source)) continue;
          seen.add(source);
          if (usesThree(read(source),dirname(source))) return true;
        }
      }
      return false;
    }
    return usesThree(read(page),dirname(page));
  }
  const candidates = html.map(page => {
    const app = apps.filter(a=>inside(a.base,page)).sort((a,b)=>b.base.length-a.base.length)[0];
    if (!app && (apps.length || configs.length)) return;
    return { ...app, page, three: score(page,app?.base || root) };
  }).filter(Boolean);
  if (!candidates.length) throw Error('No safe HTML entry / 未找到安全入口');
  const preferred = candidates.filter(c=>c.three);
  if (!choice && preferred.length === 1) return preferred[0];
  if (!choice && candidates.length === 1) return candidates[0];
  if (!choice && process.stdin.isTTY) {
    candidates.forEach((c,i)=>console.log(i+1,relative(root,c.page)));
    const ui = createInterface({input:process.stdin,output:process.stdout});
    try { return candidates[Number(await ui.question('Page number / 选择页面: '))-1] || null; }
    finally { ui.close(); }
  }
  return candidates.find(c=>choice && resolve(root,choice)===c.page);
}
