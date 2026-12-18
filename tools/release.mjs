import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { core } from '../3D-Lyric-Player/tools/update.mjs';

const git = (...args) => execFileSync('git',args,{encoding:'utf8'}).trim();
const version = JSON.parse(readFileSync('package.json')).version;
if (git('status','--porcelain')) throw Error('Commit changes before packaging');
if (JSON.parse(readFileSync('3D-Lyric-Player/package.json')).version !== version ||
    JSON.parse(readFileSync('package-lock.json')).version !== version) throw Error('Version mismatch');

const output = join('Build','v' + version);
mkdirSync(output,{recursive:true});
const plugin = [...core,'config.js','.gitignore', ...['Config','Music/Audio','Music/Lyrics','Fonts/Source','UI/Backgrounds']
  .map(dir=>'UserData/' + dir + '/.gitkeep')];
const demo = ['LICENSE','README.md','README.en.md','docs/demo.png','Start.bat','package.json','package-lock.json',
  'index.html','vite.config.js','demo/main.js','demo/style.css','demo/forest.jpg',
  'demo/Music/Audio/song01.mp3','demo/Music/Audio/song02.mp3',
  'demo/Music/Lyrics/song01.lrc','demo/Music/Lyrics/song02.lrc'];

function archive(name, ...args) {
  const file = join(output,name + '.zip');
  git('archive','-9','--format=zip','--output=' + file,...args);
  console.log(file, statSync(file).size, createHash('sha256').update(readFileSync(file)).digest('hex'));
}
archive('3D-Lyric-Player','--prefix=3D-Lyric-Player/','--add-file=LICENSE','HEAD:3D-Lyric-Player','--',...plugin);
archive('3D-Lyric-Player-Demo','--prefix=3D-Lyric-Player-Demo/','HEAD','--',...demo,
  ...plugin.map(path=>'3D-Lyric-Player/' + path));
