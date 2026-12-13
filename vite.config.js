import { defineConfig } from 'vite';
import { lyricAssets } from './3D-Lyric-Player/vite-plugin.js';

export default defineConfig({
  base: './',
  plugins: [lyricAssets({ fallbackMusic: 'demo/Music' })],
});
