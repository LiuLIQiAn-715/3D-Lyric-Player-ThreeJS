import assert from 'node:assert/strict';
import test from 'node:test';
import { defaults, parseLrc, sampleLyrics } from '../3D-Lyric-Player/src/core/lrc.js';

test('BOM, CRLF, metadata, repeated times, fractional timestamps, empty and invalid cues', () => {
  const song = parseLrc('\uFEFF[ti:星光][oops]\r\n[ti:星光]\r\n[ar:森林]\r\n[offset:+200]\r\n' +
    '[00:04.200][00:01.20]风\r\n[00:01:200]星\r\n[00:70.1][garbage]\r\n[00:02.7]\r\n');
  assert.deepEqual(song.metadata, { title: '星光', artist: '森林', offsetMs: 200 });
  assert.deepEqual(song.entries, [
    { time: 1, text: '风', order: 0 }, { time: 1, text: '星', order: 1 },
    { time: 2.5, text: '' }, { time: 4, text: '风', order: 2 },
  ]);
  assert.equal(song.hasLyrics, true);
  assert.equal(parseLrc('[00:01.00]\n[0:99]错误').hasLyrics, false);
});

test('signed offset, stable sorting and start clipping', () => {
  assert.equal(parseLrc('[offset:-500]\n[00:00.5]x').entries[0].time, 1);
  assert.equal(parseLrc('[offset:+500]\n[00:00.1]x').entries[0].time, 0);
});

test('audio time alone determines fade, parity, cap, seek and cue clearing', () => {
  const { entries } = parseLrc('[00:01]一\n[00:02]二\n[00:03]三\n[00:04]\n[00:05]四');
  assert.deepEqual(sampleLyrics(entries, 3.5).map((line) => line.side), ['right', 'left']);
  assert.equal(sampleLyrics(entries, 3.5, { ...defaults, maxVisible: 1 }).length, 1);
  assert.equal(sampleLyrics(entries, 4.2).length, 0);
  assert.equal(sampleLyrics(entries, 1.1)[0].side, 'left');
  assert.equal(sampleLyrics(entries, 1.1)[0].alpha > 0, true);
  assert.equal(sampleLyrics(entries, 1.1)[0].alpha < 1, true);
  assert.equal(sampleLyrics(entries, 5.9)[0].side, 'right');
  assert.equal(sampleLyrics(entries, 9.6)[0].leave > 0, true);
  for (const time of [NaN, 0, 20]) assert.deepEqual(sampleLyrics(entries, time), []);
});
