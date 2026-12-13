export const styles = `
:host {
  all:initial; position:fixed; z-index:1000; --gap:clamp(12px,3vw,24px);
  --image:none; --ink:#faf7f2; --glass:22 26 43; --line:#ffffff35; --tint:#ffffff14;
  --ox:right; --oy:bottom; font:var(--size)/1.4 var(--font),sans-serif;
  color:var(--ink); color-scheme:dark; pointer-events:none;
}
:host([data-theme=light]) { --ink:#212438; --glass:249 248 245; --line:#ffffffa0; --tint:#232b4019; color-scheme:light }
:host([data-corner^=b]) { bottom:max(var(--gap),env(safe-area-inset-bottom)) }
:host([data-corner^=t]) { top:max(var(--gap),env(safe-area-inset-top)); --oy:top }
:host([data-corner$=r]) { right:var(--gap) }
:host([data-corner$=l]) { left:var(--gap); --ox:left }
* { box-sizing:border-box }
[hidden] {display:none!important}
section {
  --shade:rgb(var(--glass) / var(--opacity)); pointer-events:auto;
  background:linear-gradient(135deg,#ffffff10,transparent 70%),linear-gradient(var(--shade),var(--shade)),var(--image,none) center/cover;
  border:1px solid var(--line); border-radius:40px; overflow:hidden;
  box-shadow:inset 0 1px 1px #fff1,0 10px 34px #06061847;
  -webkit-backdrop-filter:blur(22px); backdrop-filter:blur(22px);
  transform-origin:var(--ox) var(--oy); transform:scale(var(--scale));
  transition:border-radius .25s,box-shadow .25s;
}
@supports not (backdrop-filter:blur(1px)) { section { background-color:rgb(var(--glass) / .55) } }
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
  width:min(23em,calc((100vw - 2 * var(--gap) - 2px) / var(--scale)));
  max-height:calc((100dvh - 2 * var(--gap) - 4px) / var(--scale));
  overflow:auto;scrollbar-width:thin;overscroll-behavior:contain;
  padding:1.3em;animation:reveal .28s ease-out
}
header,.times,.controls,label {display:flex;align-items:center;justify-content:space-between}
.badge {background:var(--tint);color:var(--accent);margin-right:.8em;border-radius:14px;width:3em;height:3em}
.meta {flex:1;min-width:0}
strong,small {display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.meta strong {font-size:1.13em}
small,.times,.volume {font-size:.82em;opacity:.75;margin-top:.2em}
[role=status]:not(:empty) {margin-top:.75em}
.times {font-variant-numeric:tabular-nums;margin-top:-.25em}
.controls {margin:.55em 0 1em}
.disc,#toggle {color:#252034;background:var(--accent)}
#toggle {width:3.35em;height:3.35em}
#toggle svg {width:1.62em;height:1.62em}
#lyrics {font-weight:bold}
#lyrics[aria-pressed=true],#settings[aria-expanded=true] {color:var(--accent);background:#31304399}
input[type=range] {margin:0;accent-color:var(--accent);height:20px}
#seek {width:100%;margin-top:.9em;appearance:none;background:linear-gradient(to right,var(--accent) var(--played),var(--line) var(--played)) center/100% 4px no-repeat}
#seek::-webkit-slider-thumb {appearance:none;width:11px;height:11px;border-radius:50%;background:var(--accent)}
.volume input {width:83%}
#prefs {margin-top:1.15em;padding-top:.5em;border-top:1px solid var(--line)}
#prefs label {min-height:2.75em;font-size:.93em}
#prefs input,select {width:60%;min-width:0}
input[type=text],select {padding:.32em .55em;border-radius:.6em;border:1px solid var(--line);background:var(--tint)}
option {background:rgb(var(--glass))}
#reset {width:100%;border-radius:12px;background:var(--tint);margin-top:.65em}

@media(prefers-reduced-motion:reduce) {*{animation:none!important;transition:none!important}}
`;
