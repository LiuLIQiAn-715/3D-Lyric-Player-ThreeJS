export const styles = `
:host {
  all:initial; position:fixed; z-index:1000;
  --gapx:24px; --gapy:24px; --scale:1; --blur:22px; --bw:1px;
  --image:none; --ink:#faf7f2; --secondary-ink:#c9c4bd; --glass:22 26 43; --opacity:.76; --line:#ffffff35;
  --menu-bg:#1b2030; --menu-ink:#faf7f2; --field-bg:#ffffff14; --field-ink:#faf7f2; --text-shadow:none;
  --tint:#ffffff14; --accent:#ffd497; --on-accent:#252034; --seek-track:#ffffff35;
  --sheen:linear-gradient(135deg,#ffffff10,transparent 70%);
  --shadow:inset 0 1px 1px #fff1,0 10px 34px #06061847;
  --ox:right; --oy:bottom; font:var(--size)/1.4 var(--font),sans-serif;
  color:var(--ink); pointer-events:none;
}
:host([data-corner^=b]) { bottom:max(var(--gapy),env(safe-area-inset-bottom)) }
:host([data-corner^=t]) { top:max(var(--gapy),env(safe-area-inset-top)); --oy:top }
:host([data-corner$=r]) { right:var(--gapx) }
:host([data-corner$=l]) { left:var(--gapx); --ox:left }
* { box-sizing:border-box }
[hidden] {display:none!important}
section {
  --shade:rgb(var(--glass) / var(--opacity)); pointer-events:auto;
  background:var(--sheen),linear-gradient(var(--shade),var(--shade)),var(--image,none) center/cover;
  border:var(--bw) solid var(--line); border-radius:40px; overflow:hidden;
  box-shadow:var(--shadow);
  text-shadow:var(--text-shadow);
  -webkit-backdrop-filter:blur(var(--blur)); backdrop-filter:blur(var(--blur));
  transform-origin:var(--ox) var(--oy); transform:scale(var(--scale));
  transition:border-radius .25s,box-shadow .25s;
}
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
  width:min(23em,calc((100vw - 2 * var(--gapx) - 2px) / var(--scale)));
  max-height:calc((100dvh - 2 * var(--gapy) - 4px) / var(--scale));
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
#prefs {margin-top:1.15em;padding-top:.5em;border-top:1px solid var(--line)}
#prefs label {min-height:2.75em;font-size:.93em}
#prefs input,select {width:60%;min-width:0}
input[type=text],select {padding:.32em .55em;border-radius:.6em;border:1px solid var(--line);background:var(--field-bg);color:var(--field-ink)}
option {background-color:var(--menu-bg);color:var(--menu-ink)}
option:checked,option:hover {background-color:var(--accent);color:var(--on-accent)}
select:focus-visible,input:focus-visible {outline:2px solid var(--accent);outline-offset:2px}
#reset {width:100%;border-radius:12px;background:var(--tint);margin-top:.65em}

@media(prefers-reduced-motion:reduce) {*{animation:none!important;transition:none!important}}
`;