const paths = {
  prev: 'M5 5v14M19 5 8 12l11 7Z',
  next: 'M19 5v14M5 5l11 7-11 7Z',
  play: 'M6 4.8Q6 3 7.7 4l12 7q1.7 1 0 2l-12 7Q6 21 6 19Z',
  pause: 'M6 5h3v14H6zM15 5h3v14h-3z',
  fold: 'm5 9 7 7 7-7',
  settings: 'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  speaker: 'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6m3-9q6 6 0 12',
  mute: 'M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5',
  music: 'M8 17V6l12-3v11M8 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0m12-3a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
};

export function icon(name) {
  const fill = ['play','pause','prev','next'].includes(name) ? 'currentColor' : 'none';
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="' + fill +
    '" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[name] + '"/></svg>';
}
