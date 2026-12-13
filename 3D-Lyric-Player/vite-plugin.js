import { serveMusic } from './tools/serve-music.mjs';
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { files, generate, manifest, userData } from './tools/generate-music-manifest.mjs';

const prefix = '3D-Lyric-Player/UserData/';
const slash = path => path.replaceAll('\\', '/');

export function lyricAssets({ fallbackMusic, pages = [] } = {}) {
  let config, fallback, library, timer;
  const refresh = () => { library = generate(userData, fallback); };
  return {
    name: 'universal-3d-lyric-assets',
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
      if (config.command === 'build' || !library) refresh();
      this.addWatchFile(join(userData, 'Music'));
    },
    configurePreviewServer(server) {
      const music = resolve(config.root, config.build.outDir, prefix, 'Music');
      server.middlewares.use(serveMusic(config.base + prefix + 'Music/', () => music));
    },
    configureServer(server) {
      // Only allow runtime modules outside the app root, never the whole workspace.
      server.config.server.fs.allow.push(slash(resolve(userData,'../src')), slash(resolve(userData,'../config.js')));
      server.middlewares.use(serveMusic(config.base + prefix, () => userData, true));
      refresh();
      server.middlewares.use(serveMusic(config.base + prefix + 'Music/', () => library.music));
      const changed = (event, path) => {
        const name = slash(relative(userData, path));
        if (!/^Music\/(Audio|Lyrics)\/[^/]+\.(mp3|wav|ogg|lrc)$/i.test(name)) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          try {
            refresh();
            server.ws.send({ type: 'full-reload' });
          } catch (error) { server.config.logger.error(error.message); }
        }, 180);
      };
      server.watcher.add(join(userData, 'Music'));
      server.watcher.on('all', changed);
      server.httpServer?.once('close', () => {
        clearTimeout(timer);
        server.watcher.off('all', changed);
      });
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
      for (const [dir, pattern] of [['Fonts/Source', /\.ttf$/i], ['UI/Backgrounds', /\.(png|jpe?g)$/i]]) {
        for (const file of files(join(userData, dir), pattern)) copy(dir + '/' + file);
      }
    },
  };
}
