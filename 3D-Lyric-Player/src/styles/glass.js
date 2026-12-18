export const styles = `
:host {
  all:initial; position:fixed; z-index:1000;
  --gapx:24px; --gapy:24px; --scale:1; --blur:22px; --bw:1px;
  --font:system-ui; --image:none; --ink:#faf7f2; --secondary-ink:#c9c4bd; --glass:22 26 43; --opacity:.76; --line:#ffffff35;
  --menu-bg:#1b2030; --menu-ink:#faf7f2; --text-shadow:none;
  --tint:#ffffff14; --accent:#ffd497; --on-accent:#252034; --seek-track:#ffffff35;
  --sheen:linear-gradient(135deg,#ffffff10,transparent 70%);
  --shadow:inset 0 1px 1px #fff1,0 10px 34px #06061847;
  --effective-gap:min(var(--gapx),max(4px,100vw - 310px));
  --effective-scale:var(--scale);
  --ox:right; --oy:bottom; font:var(--size)/1.4 var(--font),sans-serif;
  color:var(--ink); pointer-events:none;
}
:host([data-corner^=b]) { bottom:max(var(--gapy),env(safe-area-inset-bottom)) }
:host([data-corner^=t]) { top:max(var(--gapy),env(safe-area-inset-top)); --oy:top }
:host([data-corner$=r]) { right:var(--effective-gap) }
:host([data-corner$=l]) { left:var(--effective-gap); --ox:left }
* { box-sizing:border-box }
[hidden] {display:none!important}
section {
  --shade:rgb(var(--glass) / var(--opacity)); pointer-events:auto;
  position:relative; isolation:isolate;
  background:var(--sheen),linear-gradient(var(--shade),var(--shade));
  border:var(--bw) solid var(--line); border-radius:40px; overflow:hidden;
  box-shadow:var(--shadow);
  text-shadow:var(--text-shadow);
  -webkit-backdrop-filter:blur(var(--blur)); backdrop-filter:blur(var(--blur));
  transform-origin:var(--ox) var(--oy); transform:scale(var(--effective-scale));
  transition:border-radius .25s,box-shadow .25s;
}
section::before {
  content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
  background:var(--image) var(--image-position)/var(--image-fit) no-repeat;
  opacity:var(--image-opacity);filter:blur(var(--image-blur));
}
header button,.controls button {color:var(--controls)}
:host([data-theme=outline]) section,:host([data-theme=minimal]) section {
  -webkit-backdrop-filter:none; backdrop-filter:none;
}
@supports not (backdrop-filter:blur(1px)) {
  :host(:not([data-theme=outline]):not([data-theme=minimal])) section { background-color:rgb(var(--glass) / .55) }
}
:host([open]) section {border-radius:22px}
button, select, input {font:inherit;color:inherit;cursor:pointer}
button,.disc,.badge {display:grid;place-items:center;flex:none;border:none;background:none;width:2.5em;height:2.5em;padding:0;border-radius:50%;transition:.2s}
button:hover,button:focus-visible {background-color:var(--tint);filter:brightness(1.12)}
button:active {transform:scale(.94)}
button:disabled {opacity:.5;cursor:default}
svg {width:1.36em;height:1.36em}
#mini {display:flex;gap:1em;padding:.6em .65em .6em 1.35em;width:auto;height:auto;border-radius:40px;animation:reveal .25s}
#mini strong {font-weight:500;letter-spacing:.09em;max-width:min(9em,32vw)}
.wave {display:flex;align-items:center;gap:3px;color:var(--accent)}
.wave i {width:2px;background:currentColor;border-radius:4px;height:8px}
.wave i:nth-child(2){height:17px;animation-delay:-.2s!important}
.wave i:nth-child(3){height:24px;animation-delay:-.4s!important}
.wave i:nth-child(4){height:14px;animation-delay:-.6s!important}
:host([playing]) i {animation:pulse .65s ease-in-out infinite alternate}
@keyframes pulse {to {transform:scaleY(.45)}}
@keyframes reveal {from {opacity:.2;transform:translateY(5px) scale(.96)}}
#panel {
  width:min(23em,calc((100vw - var(--effective-gap) - 6px) / var(--effective-scale)));
  max-height:calc((100dvh - var(--gapy) - 6px) / var(--effective-scale));
  overflow:auto;scrollbar-width:thin;overscroll-behavior:contain;
  padding:1.3em;animation:reveal .28s ease-out
}
header,.times,.controls,label {display:flex;align-items:center;justify-content:space-between}
.badge {background:var(--tint);color:var(--accent);margin-right:.8em;border-radius:14px;width:3em;height:3em}
.meta {flex:1;min-width:0}
strong,small {display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.meta strong {font-size:1.13em}
small,.times,.volume {font-size:.82em;color:var(--secondary-ink);opacity:.9;margin-top:.2em}
small strong {color:inherit}
[role=status]:not(:empty) {margin-top:.75em}
.times {font-variant-numeric:tabular-nums;margin-top:-.25em}
.controls {margin:.55em 0 1em}
.disc,#toggle {color:var(--on-accent);background:var(--accent)}
#toggle {width:3.35em;height:3.35em}
#toggle svg {width:1.62em;height:1.62em}
#lyrics {font-weight:bold}
#lyrics[aria-pressed=true],#settings[aria-expanded=true] {color:var(--accent);background:var(--tint)}
input[type=range] {margin:0;accent-color:var(--accent);height:20px}
#seek {width:100%;margin-top:.9em;appearance:none;background:linear-gradient(to right,var(--accent) var(--played),var(--seek-track) var(--played)) center/100% 4px no-repeat}
#seek::-webkit-slider-thumb {appearance:none;width:11px;height:11px;border-radius:50%;background:var(--accent)}
.volume input {width:83%}

#panel:has(#prefs:not([hidden])) {
  width:min(26em,calc((100vw - var(--effective-gap) - 6px) / var(--effective-scale)));
  padding:clamp(9px,3vw,1.2em);container-type:inline-size
}
#prefs {margin-top:1em; font:14px/1.4 system-ui,sans-serif;text-shadow:none;color:var(--menu-ink)}
#prefs nav,#prefs footer,#pager {display:flex;gap:5px;align-items:center}
#prefs button {width:auto;flex:1;min-width:0;border-radius:9px;color:var(--menu-ink);
  background:var(--menu-bg);font-size:13px;min-height:34px;height:auto;padding:5px 2px}
#prefs button:hover {box-shadow:inset 0 0 0 1px var(--menu-ink)}
#prefs button[aria-pressed=true],#prefs #save {color:var(--on-accent);background:var(--accent)}
#fields {max-height:min(37dvh,330px);overflow:auto;scrollbar-width:thin;margin:.55em 0}
#prefs label,.color {display:flex;align-items:center;gap:.45em;min-height:2.8em;justify-content:space-between}
#prefs label {padding:3px 6px;margin:2px 0;font-size:13px;border-radius:8px;
  background:color-mix(in srgb,var(--menu-bg) 87%,transparent)}
#prefs input,select {min-width:0;accent-color:var(--accent)}
#prefs select {width:58%}
#prefs input[type=range] {flex:1;width:0}
#prefs input[type=checkbox] {width:20px;height:20px}
#prefs output {width:3.4em;text-align:right;font-variant-numeric:tabular-nums}
.color label {flex:1}
#prefs input[type=color] {width:34px;height:30px;border:0;background:none;padding:0}
input[type=text],select {padding:.35em;border-radius:6px;border:1px solid var(--seek-track);background:var(--menu-bg);color:var(--menu-ink)}
input[type=text] {font:13px monospace;width:6.7em;cursor:text}
input[aria-invalid] {border-color:#ed6555}
option {background-color:var(--menu-bg);color:var(--menu-ink)}
option:checked,option:hover {background-color:var(--accent);color:var(--on-accent)}
select:focus-visible,input:focus-visible {outline:2px solid var(--accent);outline-offset:-2px}
#assetsPage,.preview {background:var(--menu-bg);border-radius:9px;padding:8px;overflow-wrap:anywhere}
.preview {font-size:17px;text-align:center;margin-bottom:.45em}
#assetsPage p {margin:0 0 6px}
#assetsPage button,#removeImage {background:var(--tint);width:100%}
#diagnostics {white-space:pre-wrap;font-size:13px;line-height:1.6}
#thumbs {display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin:.4em 0}
#thumbs button {padding:3px}
#thumbs img {width:100%;height:56px;object-fit:cover;border-radius:6px}
#warning:not(:empty),#pager span {color:var(--menu-ink);background:var(--menu-bg);border-radius:6px;padding:.3em .5em;white-space:normal;margin:0 0 .5em}
@media (max-width:380px) {
  :host {--effective-scale:min(1,var(--scale))}
}
@media (max-height:580px) {
  #panel:has(#prefs:not([hidden])) {font-size:min(14px,var(--size))}
  #panel:has(#prefs:not([hidden])) .volume {margin-top:0}
  #panel:has(#prefs:not([hidden])) .controls {margin:0}
  #prefs {margin-top:.5em}
}
@container (max-width:240px) {
  #prefs label,#prefs button {font-size:12px}
  #prefs select {width:51%}
  #prefs input[type=text] {width:5.9em;font-size:12px}
  .controls button,header button {width:2em;height:2em}
  .badge {display:none}
}
@media(prefers-reduced-motion:reduce) {*{animation:none!important;transition:none!important}}
`;