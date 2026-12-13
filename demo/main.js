import * as THREE from 'three';
import { ThreeLyricPlayer } from '../3D-Lyric-Player/src/index.js';

const get = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
get('stage').append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, .1, 100);
camera.rotation.order = 'YXZ';

// Mirror the forest around the horizon and blend into twilight at the poles.
const forest = new THREE.TextureLoader().load(new URL('./forest.jpg', import.meta.url).href);
forest.colorSpace = THREE.SRGBColorSpace;
forest.wrapS = THREE.MirroredRepeatWrapping;
const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 64, 48), new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { forest: { value: forest } },
  vertexShader: `
    varying vec3 direction;
    void main(){
      direction = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
    }`,
  fragmentShader: `
    varying vec3 direction;
    uniform sampler2D forest;
    void main(){
      vec3 d = normalize(direction);
      float angle = atan(d.x,-d.z);
      float t = mod(angle + .785398, 1.570796) - .785398;
      vec2 uv = vec2(.5 + floor((angle + .785398)/1.570796) + tan(t)*.5,
                     .5 + d.y/max(.001,length(d.xz)*cos(t))*.892);
      vec3 c = texture2D(forest, uv).rgb;
      vec3 pole = d.y>0. ? vec3(.089,.071,.19) : vec3(.009,.006,.018);
      gl_FragColor = vec4(mix(c,pole,smoothstep(.49,.75,abs(uv.y-.5))),1.);
      #include <colorspace_fragment>
    }`,
}));
scene.add(sky);

const seeds = [];
for (let i = 0; i < 520; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 4 + 17 * Math.random();
  seeds.push(Math.sin(a) * r, (Math.random() - .58) * 14, -Math.cos(a) * r);
}
const points = new THREE.BufferGeometry();
points.setAttribute('position', new THREE.Float32BufferAttribute(seeds, 3));
const lights = new THREE.Points(points, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { time: { value: 0 }, ratio: { value: renderer.getPixelRatio() } },
  vertexShader: `
    uniform float time, ratio;
    varying float glow;
    void main(){
      vec3 p = position;
      glow = .55 + .45*sin(time*1.4+p.z*7.);
      p.y += .22*sin(time*.55 + p.x);
      p.x += .18*cos(time*.74 + p.z);
      gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize = ratio * clamp(170./gl_Position.w,6.,35.);
    }`,
  fragmentShader: `
    varying float glow;
    void main(){
      float r = length(gl_PointCoord-.5);
      gl_FragColor = vec4(1.,.70,.32, glow*(exp(-r*r*170.)+.28*exp(-r*r*20.)));
    }`,
}));
scene.add(lights);

const player = new ThreeLyricPlayer({
  renderer, preview: true,
  dataUrl: import.meta.env.BASE_URL + '3D-Lyric-Player/UserData/',
});
player.init();

let paused = false, drag;
const canvas = renderer.domElement;
canvas.onpointerdown = e => {
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY };
};
canvas.onpointermove = e => {
  if (!drag || paused) return;
  camera.rotation.y += (e.clientX - drag.x) * .004;
  camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x + (e.clientY - drag.y) * .004, -Math.PI/2, Math.PI/2);
  drag = { x: e.clientX, y: e.clientY };
};
canvas.onlostpointercapture = () => { drag = null; };
get('resetView').onclick = canvas.ondblclick = () => camera.rotation.set(0, 0, 0);
get('freeze').onclick = () => {
  paused = !paused;
  player.setPaused(paused);
  get('freeze').setAttribute('aria-pressed', String(paused));
  get('freeze').querySelector('span').textContent = paused ? '继续场景' : '暂停场景';
  get('freeze').querySelector('path').setAttribute('d', paused ? 'M7 5L18 12 7 19Z' : 'M8 5v14M16 5v14');
};
if (!document.fullscreenEnabled) get('full').style.display = 'none';
get('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.min(.555, .99 / camera.aspect)));
  camera.updateProjectionMatrix();
  player.resize();
}
resize();
window.addEventListener('resize', resize);
let last = 0;
renderer.setAnimationLoop(now => {
  const delta = Math.min((now - last) / 1000, .1);
  last = now;
  if (!paused) lights.material.uniforms.time.value += delta;
  player.update(delta);
  renderer.render(scene, camera);
  player.renderOverlay();
});

if (import.meta.env.DEV) window.lyricDemo = { renderer, scene, camera, player, THREE };
