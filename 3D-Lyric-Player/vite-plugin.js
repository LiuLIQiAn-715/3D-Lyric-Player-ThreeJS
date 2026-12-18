import { serveMusic } from './tools/serve-music.mjs';
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { monitor, scan, save, generate, manifest, userData } from './tools/generate-music-manifest.mjs';

const prefix = '3D-Lyric-Player/UserData/';
const slash = path => path.replaceAll('\\', '/');

export function lyricAssets({ fallbackMusic, pages = [] } = {}) {
  let config, fallback, library, stop;
  const refresh = () => { library = generate(userData, fallback); };
  return {
    name: 'universal-3d-lyric-assets',
    config() {
      // Nested projects can also include this directory in Vite's own watcher.
      return { server: { watch: { ignored: [slash(userData) + '/**'] } } };
    },
    resolveId(id, importer) {
      if (id === 'three' && importer && slash(importer).startsWith(slash(resolve(userData,'../src')) + '/')) {
        return this.resolve('three', join(config.root, 'index.html'), { skipSelf:true });
      }
      if (id === 'virtual:three-lyrics') return slash(resolve(userData, '../src/auto.js'));
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const page = slash(relative(config.root, ctx.filename));
        if (!pages.includes(page) || html.includes('virtual:three-lyrics')) return;
        const base = config.base === './' || !config.base
          ? '../'.repeat(page.split('/').length - 1) + './' : config.base;
        return [{ tag: 'script', attrs: { type: 'module' }, injectTo: 'body',
          children: "import { mount } from 'virtual:three-lyrics';mount(" + JSON.stringify(base + prefix) + ");" }];
      },
    },
    configResolved(value) {
      config = value;
      fallback = fallbackMusic && resolve(config.root, fallbackMusic);
    },
    buildStart() {
      if (config.command === 'build') refresh();
    },
    configurePreviewServer(server) {
      const data = resolve(config.root, config.build.outDir, prefix);
      server.middlewares.use(serveMusic(config.base + prefix, () => data, true));
      const music = join(data, 'Music');
      server.middlewares.use(serveMusic(config.base + prefix + 'Music/', () => music));
    },
    closeBundle() { stop?.(); },
    configureServer(server) {
      stop?.();
      // Only allow runtime modules outside the app root, never the whole workspace.
      server.config.server.fs.allow.push(slash(resolve(userData,'../src')), slash(resolve(userData,'../config.js')));

      library = scan(userData, fallback);
      const warn = message => server.config.logger.warn('[3D-Lyric-Player] ' + message);
      try { save(userData, library); } catch (e) { warn(e.message); }
      const tick = monitor(userData, fallback, library, next => {
        library = next;
        server.ws.send({ type:'custom', event:'three-lyrics:resources' });
      }, warn);
      server.middlewares.use((req, res, next) => {
        if (req.url === config.base + prefix + manifest + '?rescan=1') tick(true);
        next();
      });
      server.middlewares.use(serveMusic(config.base + prefix, () => userData, true));
      tick();
      const timer = setInterval(tick, 650);
      timer.unref();
      stop = () => clearInterval(timer);
      server.httpServer?.once('close', stop);
      server.watcher.once('close', stop);
      server.middlewares.use(serveMusic(config.base + prefix + 'Music/', () => library.music));
    },
    writeBundle(options) {
      const out = resolve(config.root, options.dir || config.build.outDir, prefix);
      const copy = (path, src = join(userData, path)) => {
        const dest = join(out, path);
        mkdirSync(dirname(dest), { recursive: true });
        copyFileSync(src, dest);
      };
      copy(manifest);
      for (const { audio, lyrics } of library.songs) {
        copy('Music/Audio/' + audio, join(library.music, 'Audio', audio));
        if (lyrics) copy('Music/Lyrics/' + lyrics, join(library.music, 'Lyrics', lyrics));
      }
      for (const { name } of library.fonts) copy('Fonts/Source/' + name);
      for (const { name } of library.backgrounds) copy('UI/Backgrounds/' + name);
    },
  };
}
