// The hi-fi home: a late-90s monitor on a desk by a rainy window over Dubai at night.
// Everything here is procedural: geometry, canvas-drawn textures, shaders and synthesized sound. No external models.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { SITE, ABOUT, WORK, PROJECTS, SKILLS, CORE, ONLINE, PAGES, STATS, SERVICES, INDUSTRIES } from "./content.js";

const $ = (s) => document.querySelector(s);
const osd = $("#osd"), bar = $("#bar"), pc = $("#pc");
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
let shown = 0;
async function progress(p) {
  // the VCR's meter: never goes backwards, steps like a real OSD
  p = Math.max(shown, Math.min(100, Math.round(p)));
  shown = p; bar.style.width = p + "%"; pc.textContent = p + "%";
  await nextFrame();
}

/* ================================================================== setup */
await progress(6);
const loadImg = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
const photoP = loadImg(SITE.photo);
const fontsReady = Promise.race([
  Promise.all([
    document.fonts.load('900 100px "Archivo"'),
    document.fonts.load('40px "VT323"'),
    document.fonts.load('600 40px "Caveat"'),
    document.fonts.load('20px "Courier Prime"'),
  ]),
  new Promise((r) => setTimeout(r, 3500)),
]);

const canvas = $("#gl");
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
} catch (e) {
  window.__lofi && window.__lofi();
  throw e;
}
const DPR = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
RectAreaLightUniformsLib.init();
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07080d);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.02, 60);

function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = MAX_ANISO;
  t.userData.ctx = g;
  return t;
}
const rand = (() => { let s = 1337; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const std = (o) => new THREE.MeshStandardMaterial(o);
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
const lerp = THREE.MathUtils.lerp;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

// tweens run inside the render loop; await them to sequence animations
const tweens = [];
const tween = (dur, fn) => new Promise((res) => tweens.push({ t: 0, dur, fn, res }));
const wait = (s) => tween(s, () => {});
// wall-clock pause, for sequences that must stay in step with the terminal (which streams on performance.now)
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

await fontsReady;
const photo = await photoP;
await progress(14);

/* ================================================================== room shell */
const DESK_Y = 0.76;
const WALL_Z = -0.55;
const WIN = { x0: -1.05, x1: 1.05, y0: 1.0, y1: 2.35 };

function plasterTex(base, spots) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = `rgba(${spots},${rand() * 0.05})`;
      const r = rand() * 3;
      g.fillRect(rand() * w, rand() * h, r, r);
    }
  });
}
const wallTex = plasterTex("#d9c7ac", "60,40,20");
wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
wallTex.repeat.set(3, 3);
const wallMat = std({ map: wallTex, color: 0xcfb89a, roughness: 0.95 });
const WT = 0.12;
function wallPiece(x0, x1, y0, y1) {
  const m = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, WT), wallMat, (x0 + x1) / 2, (y0 + y1) / 2, WALL_Z - WT / 2);
  m.castShadow = false;
}
wallPiece(-4.5, WIN.x0, 0, 3.4);
wallPiece(WIN.x1, 4.5, 0, 3.4);
wallPiece(WIN.x0, WIN.x1, 0, WIN.y0);
wallPiece(WIN.x0, WIN.x1, WIN.y1, 3.4);
mesh(new THREE.BoxGeometry(0.08, 3.4, 3.5), std({ color: 0x3a2618, roughness: 0.7 }), 2.45, 1.7, 1.1).castShadow = false;
const floorTex = canvasTex(1024, 1024, (g, w, h) => {
  for (let i = 0; i < 16; i++) {
    g.fillStyle = `hsl(25,35%,${(26 + rand() * 10) * 0.45}%)`;
    g.fillRect(0, (i * h) / 16, w, h / 16);
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, (i * h) / 16, w, 2);
  }
});
floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
floorTex.repeat.set(3, 3);
mesh(new THREE.PlaneGeometry(10, 10), std({ map: floorTex, roughness: 0.8 }), 0, 0, 1).rotation.x = -Math.PI / 2;

/* window frame + sill */
const frameMat = std({ color: 0x6b4a32, roughness: 0.55 });
const FZ = WALL_Z - 0.06;
const FT = 0.06;
mesh(new THREE.BoxGeometry(WIN.x1 - WIN.x0 + FT, FT, 0.08), frameMat, 0, WIN.y1 - FT / 2, FZ);
mesh(new THREE.BoxGeometry(WIN.x1 - WIN.x0 + FT, FT, 0.08), frameMat, 0, WIN.y0 + FT / 2, FZ);
mesh(new THREE.BoxGeometry(FT, WIN.y1 - WIN.y0, 0.08), frameMat, WIN.x0 + FT / 2, (WIN.y0 + WIN.y1) / 2, FZ);
mesh(new THREE.BoxGeometry(FT, WIN.y1 - WIN.y0, 0.08), frameMat, WIN.x1 - FT / 2, (WIN.y0 + WIN.y1) / 2, FZ);
mesh(new THREE.BoxGeometry(0.05, WIN.y1 - WIN.y0, 0.07), frameMat, 0, (WIN.y0 + WIN.y1) / 2, FZ);
mesh(new THREE.BoxGeometry(WIN.x1 - WIN.x0, 0.04, 0.07), frameMat, 0, 2.02, FZ);
const brass = std({ color: 0xc9a25a, metalness: 0.8, roughness: 0.35 });
mesh(new THREE.BoxGeometry(0.012, 0.09, 0.02), brass, -0.05, 1.55, FZ + 0.05);
mesh(new THREE.BoxGeometry(0.012, 0.09, 0.02), brass, 0.05, 1.55, FZ + 0.05);
mesh(new THREE.BoxGeometry(WIN.x1 - WIN.x0 + 0.2, 0.035, 0.2), std({ color: 0xd8cfc0, roughness: 0.6 }), 0, WIN.y0 - 0.015, WALL_Z + 0.06);

/* curtains */
const curtainTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = "#e3d5bc"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(90,70,40,${rand() * 0.06})`; g.fillRect(rand() * w, rand() * h, 1, 3); }
});
const curtainMat = std({ map: curtainTex, color: 0xe8dcc6, roughness: 0.9, side: THREE.DoubleSide });
const curtains = [];
function curtain(x, w) {
  const geo = new THREE.PlaneGeometry(w, 2.45, 60, 8);
  const m = mesh(geo, curtainMat, x, 1.72, WALL_Z + 0.09);
  m.userData.base = geo.attributes.position.array.slice();
  m.userData.x = x;
  curtains.push(m);
  return m;
}
function billow(t) {
  // the curtains breathe in the draught from the window
  curtains.forEach((m) => {
    const p = m.geometry.attributes.position, b = m.userData.base;
    for (let i = 0; i < p.count; i++) {
      const u = b[i * 3], v = b[i * 3 + 1], low = (1.22 - v) / 2.45;
      p.setZ(i, Math.sin(u * 38) * 0.025 + Math.sin(u * 13 + m.userData.x) * 0.015 + Math.sin(t * 0.7 + u * 6 + v) * 0.012 * low);
    }
    p.needsUpdate = true;
    m.geometry.computeVertexNormals();
  });
}
curtain(-1.3, 0.62);
curtain(1.2, 0.36);
billow(0);
const rod = mesh(new THREE.CylinderGeometry(0.012, 0.012, 3.2, 12), brass, 0, 2.97, WALL_Z + 0.09);
rod.rotation.z = Math.PI / 2;

await progress(22);

/* ================================================================== the city outside */
const CITY = { cx: 0, cy: 2.8, z: -9, w: 18, h: 10 };
const cityTex = canvasTex(2048, 1152, (g, W, H) => {
  const hz = H * 0.6;
  const sky = g.createLinearGradient(0, 0, 0, hz + 40);
  sky.addColorStop(0, "#04060d"); sky.addColorStop(0.55, "#0c1428"); sky.addColorStop(0.86, "#2a2236"); sky.addColorStop(1, "#5a3a32");
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const x = rand() * W, y = hz * (0.25 + rand() * 0.65), r = 60 + rand() * 220;
    const c = g.createRadialGradient(x, y, 0, x, y, r);
    c.addColorStop(0, `rgba(${110 + y / 6 | 0},${80 + y / 12 | 0},90,${0.05 + rand() * 0.06})`); c.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const haze = g.createLinearGradient(0, hz - 120, 0, hz + 60);
  haze.addColorStop(0, "rgba(255,150,90,0)"); haze.addColorStop(0.7, "rgba(255,150,90,.16)"); haze.addColorStop(1, "rgba(255,150,90,.05)");
  g.fillStyle = haze; g.fillRect(0, hz - 120, W, 180);
  const windows = (x, y, w, h, density, warm) => {
    for (let yy = y + 6; yy < y + h - 4; yy += 7) {
      for (let xx = x + 4; xx < x + w - 5; xx += 5) {
        if (rand() > density) continue;
        g.fillStyle = rand() < warm ? `rgba(255,${190 + rand() * 50 | 0},${110 + rand() * 60 | 0},${0.55 + rand() * 0.45})`
          : `rgba(${170 + rand() * 60 | 0},${200 + rand() * 40 | 0},255,${0.4 + rand() * 0.5})`;
        g.fillRect(xx, yy, 2, 3);
      }
    }
  };
  for (let x = 0; x < W;) {
    const w = 24 + rand() * 50, h = 14 + rand() * 50;
    g.fillStyle = "#0a0d17"; g.fillRect(x, hz - h, w, h + 400);
    windows(x, hz - h, w, h, 0.12, 0.5);
    x += w + rand() * 6;
  }
  const tx = W * 0.4;
  let ty = hz + 10;
  [[34, 52], [28, 40], [23, 36], [18, 30], [13, 27], [9, 24], [6, 20], [3, 24], [1.2, 34]].forEach(([hw, th]) => {
    g.fillStyle = "#0b0f1c"; g.fillRect(tx - hw, ty - th, hw * 2, th);
    g.fillStyle = "rgba(170,200,255,.55)"; g.fillRect(tx - hw, ty - th, 2, th); g.fillRect(tx + hw - 2, ty - th, 2, th);
    if (hw > 5) windows(tx - hw, ty - th, hw * 2, th, 0.35, 0.3);
    ty -= th;
  });
  for (let i = 0; i < 26; i++) {
    const x = rand() * W, w = 26 + rand() * 46, h = 40 + rand() * 110;
    if (Math.abs(x + w / 2 - tx) < 70) continue;
    g.fillStyle = `rgb(${10 + rand() * 6 | 0},${12 + rand() * 6 | 0},${22 + rand() * 8 | 0})`;
    g.fillRect(x, hz + 30 - h, w, h + 400);
    windows(x, hz + 30 - h, w, h, 0.3, 0.55);
    if (rand() < 0.4) { g.fillStyle = "rgba(255,60,60,.9)"; g.fillRect(x + w / 2 - 2, hz + 30 - h - 4, 3, 3); }
  }
  for (let x = 0; x < W;) {
    const w = 40 + rand() * 90, h = 20 + rand() * 60, y = hz + 70 + rand() * 40;
    g.fillStyle = "#07090f"; g.fillRect(x, y - h, w, H);
    windows(x, y - h, w, h + 80, 0.45, 0.75);
    x += w + 4;
  }
  for (let i = 0; i < 900; i++) {
    const x = rand() * W, y = H * 0.76 + Math.sin(x / 300) * 10 + rand() * 8;
    g.fillStyle = rand() < 0.5 ? "rgba(255,70,50,.85)" : "rgba(255,240,210,.9)";
    g.fillRect(x, y, 6 + rand() * 8, 2);
  }
  for (let i = 0; i < 140; i++) {
    const x = rand() * W, y = H * (0.68 + rand() * 0.14), r = 4 + rand() * 12;
    const c = g.createRadialGradient(x, y, 0, x, y, r);
    c.addColorStop(0, "rgba(255,190,110,.9)"); c.addColorStop(0.3, "rgba(255,160,80,.35)"); c.addColorStop(1, "rgba(255,140,60,0)");
    g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
});
cityTex.minFilter = THREE.LinearMipmapLinearFilter;
const cityMat = new THREE.MeshBasicMaterial({ map: cityTex });
const city = new THREE.Mesh(new THREE.PlaneGeometry(CITY.w, CITY.h), cityMat);
city.position.set(CITY.cx, CITY.cy, CITY.z);
scene.add(city);
const cityY = (frac) => CITY.cy + CITY.h * (0.5 - frac); // a height in the city texture → world y

function neon(text, color, x, y, z, s) {
  const t = canvasTex(512, 128, (g, w, h) => {
    g.font = '900 92px "Archivo"'; g.fontStretch = "condensed"; g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = color; g.shadowBlur = 18; g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 4);
    g.shadowBlur = 0; g.fillStyle = "#fff8e8"; g.globalAlpha = 0.6; g.fillText(text, w / 2, h / 2 + 4);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s * 4, s), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.material.color.setScalar(2.2);
  m.position.set(x, y, z);
  scene.add(m);
  return m;
}
const neons = [neon("METRO", "#ffd25a", 2.6, 1.15, -8.5, 0.34), neon("SOUK 24", "#5af0ff", -2.4, 0.95, -8.6, 0.26)];
const glowDot = (r, g, b, size) => new THREE.Mesh(new THREE.SphereGeometry(size, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }));
const tip = glowDot(4, 0.3, 0.2, 0.035);
tip.position.set(CITY.cx + CITY.w * (0.4 - 0.5), cityY((1152 * 0.6 + 10 - 287) / 1152), CITY.z + 0.05);
scene.add(tip);

// the elevated metro: a lit train glides across the skyline now and then
const TRACK_Y = 0.78;
const track = new THREE.Mesh(new THREE.PlaneGeometry(22, 0.035), new THREE.MeshBasicMaterial({ color: 0x0a0c14 }));
track.position.set(0, TRACK_Y - 0.05, -8.7); scene.add(track);
const trackLights = canvasTex(2048, 8, (g, w) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, 8); for (let x = 0; x < w; x += 40) { g.fillStyle = "rgba(160,200,255,.9)"; g.fillRect(x, 2, 3, 4); } });
const trackGlow = new THREE.Mesh(new THREE.PlaneGeometry(22, 0.012), new THREE.MeshBasicMaterial({ map: trackLights, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
trackGlow.position.set(0, TRACK_Y - 0.04, -8.69); scene.add(trackGlow);
const trainTex = canvasTex(1024, 64, (g, w, h) => {
  g.fillStyle = "#1a1f2e"; g.beginPath(); g.roundRect(0, 8, w, h - 16, 20); g.fill();
  for (let car = 0; car < 5; car++) {
    const x0 = car * (w / 5) + 14;
    for (let i = 0; i < 9; i++) { g.fillStyle = rand() < 0.9 ? "rgba(255,240,215,.95)" : "rgba(170,210,255,.9)"; g.fillRect(x0 + i * 21, 20, 14, 16); }
    g.fillStyle = "#05060a"; g.fillRect(car * (w / 5) - 2, 8, 4, h - 16);
  }
  g.fillStyle = "#c33"; g.fillRect(0, h - 18, w, 3);
  g.fillStyle = "#fff"; g.beginPath(); g.arc(w - 10, 32, 6, 0, 7); g.fill();
});
const train = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.15), new THREE.MeshBasicMaterial({ map: trainTex, transparent: true }));
train.material.color.setScalar(1.6);
train.position.set(-12, TRACK_Y + 0.03, -8.68); scene.add(train);
let trainNext = 3;

// a plane crossing the sky, strobes blinking
const planeG = new THREE.Group(); scene.add(planeG);
const planeRed = glowDot(4, 0.3, 0.2, 0.025), planeWhite = glowDot(4, 4, 4, 0.02);
planeWhite.position.x = 0.12; planeG.add(planeRed, planeWhite);
planeG.position.set(-9, 4.3, -8.8);

// lightning: a bolt drawn once, shown for a moment somewhere over the city
const boltTex = canvasTex(256, 1024, (g, w, h) => {
  const draw = (x, y, len, width, depth) => {
    g.lineWidth = width; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < len; i++) {
      x += (rand() - 0.5) * 30; y += 18 + rand() * 14; g.lineTo(x, y);
      if (depth < 2 && rand() < 0.08) { g.stroke(); draw(x, y, len / 3, width * 0.6, depth + 1); g.beginPath(); g.moveTo(x, y); }
    }
    g.stroke();
  };
  g.strokeStyle = "rgba(200,215,255,1)"; g.shadowColor = "rgba(150,180,255,1)"; g.shadowBlur = 16; g.lineCap = "round";
  draw(w / 2, 0, 36, 4, 0);
});
const bolt = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 4.6), new THREE.MeshBasicMaterial({ map: boltTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
bolt.material.color.setScalar(3);
bolt.position.set(1.5, 4.4, -8.95); scene.add(bolt);
const storm = { next: 7, f: 0, t: -1 };

// rain falling outside, between the glass and the city
const RAIN_N = 1400;
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(RAIN_N * 6);
const rainSpeed = new Float32Array(RAIN_N);
for (let i = 0; i < RAIN_N; i++) {
  const x = (rand() - 0.5) * 9, y = rand() * 7 - 1, z = -1 - rand() * 6.5, l = 0.08 + rand() * 0.1;
  rainPos.set([x, y, z, x - 0.01, y - l, z], i * 6);
  rainSpeed[i] = 6 + rand() * 4;
}
rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x9fb4dd, transparent: true, opacity: 0.28, depthWrite: false }));
scene.add(rain);

// the glass: raindrops that refract the city behind them, and mist the drops clear
const glassMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: {
    uCity: { value: cityTex }, uTime: { value: 0 }, uFlash: { value: 0 },
    uCityC: { value: new THREE.Vector3(CITY.cx, CITY.cy, CITY.z) }, uCitySize: { value: new THREE.Vector2(CITY.w, CITY.h) },
    uSize: { value: new THREE.Vector2(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0) },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv; varying vec3 vWorld;
    void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: /* glsl */`
    uniform sampler2D uCity; uniform float uTime, uFlash; uniform vec3 uCityC; uniform vec2 uCitySize; uniform vec2 uSize;
    varying vec2 vUv; varying vec3 vWorld;
    float h21(vec2 p){ p=fract(p*vec2(233.34,851.73)); p+=dot(p,p+23.45); return fract(p.x*p.y); }
    vec4 layer(vec2 UV, float t){
      vec2 a=vec2(2.,1.);
      vec2 uv=UV*a; uv.y+=t*.25;
      vec2 gv=fract(uv)-.5; vec2 id=floor(uv);
      float n=h21(id); t+=n*6.2831;
      float w=UV.y*10.;
      float x=(n-.5)*.8; x+=(.4-abs(x))*sin(3.*w)*pow(sin(w),6.)*.45;
      float y=-sin(t+sin(t+sin(t)*.5))*.45; y-=(gv.x-x)*(gv.x-x);
      vec2 dp=(gv-vec2(x,y))/a;
      float drop=smoothstep(.05,.03,length(dp));
      vec2 tp=(gv-vec2(x,t*.25))/a; tp.y=(fract(tp.y*8.)-.5)/8.;
      float trail=smoothstep(.03,.01,length(tp));
      float clear=smoothstep(-.05,.05,dp.y); clear*=smoothstep(.5,y,gv.y); trail*=clear;
      clear*=smoothstep(.05,.04,abs(dp.x));
      return vec4(dp*drop+tp*trail, max(drop,trail), clear);
    }
    float statics(vec2 uv, float t){
      uv*=52.; vec2 id=floor(uv); uv=fract(uv)-.5;
      float n=h21(id); vec2 p=(vec2(h21(id+3.1),h21(id+7.7))-.5)*.7;
      float fade=smoothstep(0.,1.,fract(t*.15+n));
      return smoothstep(.16,.0,length(uv-p))*step(.8,n)*(1.-fade)*fade*4.;
    }
    void main(){
      vec2 UV=vUv*uSize*2.1;
      float t=uTime*.55;
      vec4 l1=layer(UV,t), l2=layer(UV*1.7+7.3,t*1.13);
      float s=statics(vUv*uSize,uTime);
      vec2 offs=(l1.xy+l2.xy)*1.6;
      float mask=clamp(l1.z+l2.z*.8+s,0.,1.);
      float clear=clamp(l1.w+l2.w,0.,1.);
      vec3 dir=normalize(vWorld-cameraPosition); dir.xy+=offs*1.2;
      float k=(uCityC.z-vWorld.z)/dir.z; vec2 q=vWorld.xy+dir.xy*k;
      vec2 cuv=(q-uCityC.xy)/uCitySize+.5;
      vec3 sharp=texture2D(uCity,cuv).rgb, blur=texture2D(uCity,cuv,4.5).rgb;
      float mist=.5*(1.-clear)*mix(1.25,.85,vUv.y);
      vec3 col=mix(blur*.9+vec3(.012,.016,.03), sharp*1.4+vec3(.05,.06,.085), mask);
      col+=uFlash*vec3(.35,.4,.55)*(mask*.8+mist);
      gl_FragColor=vec4(col, max(mask*.95, mist));
    }`,
});
const glass = new THREE.Mesh(new THREE.PlaneGeometry(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0), glassMat);
glass.position.set(0, (WIN.y0 + WIN.y1) / 2, FZ - 0.005);
scene.add(glass);

await progress(36);

/* ================================================================== the desk */
const woodTex = canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = "#6a3f22"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const y = rand() * h;
    g.strokeStyle = rand() < 0.5 ? `rgba(30,14,4,${rand() * 0.12})` : `rgba(160,100,60,${rand() * 0.12})`;
    g.lineWidth = 1 + rand() * 3;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / 90 + i) * 4 + Math.sin(x / 23) * 1.2);
    g.stroke();
  }
});
const woodMat = std({ map: woodTex, roughness: 0.42, color: 0xe0a878 });
mesh(new THREE.BoxGeometry(2.5, 0.045, 0.86), woodMat, 0, DESK_Y - 0.0225, -0.02);
mesh(new THREE.BoxGeometry(2.42, 0.1, 0.03), woodMat, 0, DESK_Y - 0.1, 0.39);
[[-1.18, 0.36], [1.18, 0.36], [-1.18, -0.4], [1.18, -0.4]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.06, DESK_Y - 0.045, 0.06), woodMat, x, (DESK_Y - 0.045) / 2, z));

/* interactivity registry */
const hits = [];
const lifts = []; // objects that rise a little under the pointer
function hot(obj, label, act, extra = {}) {
  obj.traverse((o) => { if (o.isMesh) { o.userData.hot = obj; hits.push(o); } });
  Object.assign(obj.userData, { label, act, ...extra });
  if (extra.lift) { obj.userData.y0 = obj.position.y; obj.userData.s0 = obj.scale.x; obj.userData.h = 0; lifts.push(obj); }
  return obj;
}

/* ================================================================== VCR */
const blackPlastic = std({ color: 0x141418, roughness: 0.45, metalness: 0.1 });
const VCR_POS = new THREE.Vector3(0.02, DESK_Y, -0.13);
const vcr = new THREE.Group(); vcr.position.copy(VCR_POS); scene.add(vcr);
mesh(new RoundedBoxGeometry(0.52, 0.085, 0.36, 3, 0.008), blackPlastic, 0, 0.0425, 0, vcr);
const vcrFaceC = document.createElement("canvas"); vcrFaceC.width = 1024; vcrFaceC.height = 168;
const vcrGlowC = document.createElement("canvas"); vcrGlowC.width = 1024; vcrGlowC.height = 168;
const vcrFace = new THREE.CanvasTexture(vcrFaceC); vcrFace.colorSpace = THREE.SRGBColorSpace;
const vcrGlow = new THREE.CanvasTexture(vcrGlowC); vcrGlow.colorSpace = THREE.SRGBColorSpace;
const deck = { state: "stop", playing: -1, t0: 0, chain: Promise.resolve() };
function drawVCR(now) {
  const g = vcrFaceC.getContext("2d"), e = vcrGlowC.getContext("2d"), W = 1024, H = 168;
  g.fillStyle = "#18181d"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#0a0a0d"; g.fillRect(70, 40, 430, 60); // tape slot
  if (deck.state === "play") { g.fillStyle = WORK[deck.playing].color; g.fillRect(84, 60, 402, 8); g.fillStyle = "#e8e2d4"; g.fillRect(84, 68, 402, 14); }
  else { g.fillStyle = "#26262c"; g.fillRect(74, 44, 422, 8); }
  g.fillStyle = "#08100c"; g.fillRect(600, 36, 260, 80);
  g.font = '22px "VT323"'; g.fillStyle = "#77767f"; g.fillText("AA-4000  HQ  VIDEO CASSETTE RECORDER", 70, 135);
  g.fillText("◀◀   ▶   ■   ▶▶   ▲", 600, 148);
  e.clearRect(0, 0, W, H);
  e.fillStyle = "#57ffb0"; e.shadowColor = "#57ffb0"; e.shadowBlur = 10;
  const d = new Date(), blink = d.getMilliseconds() < 500;
  let big, small;
  if (deck.state === "play") {
    const s = Math.floor((now - deck.t0) / 1000);
    big = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; small = "PLAY ▶  SP";
  } else if (deck.state === "load") { big = blink ? "LOAD" : ""; small = "TAPE IN"; }
  else if (deck.state === "eject") { big = blink ? "EJECT" : ""; small = "▲ OPEN"; }
  else { const hh = String(d.getHours()).padStart(2, "0"), mm = String(d.getMinutes()).padStart(2, "0"); big = blink ? hh + ":" + mm : hh + " " + mm; small = "STOP ■"; }
  e.font = '60px "VT323"'; e.fillText(big, 640, 102);
  e.font = '26px "VT323"'; e.fillText(small, 612, 64);
  if (deck.state === "play") { e.fillStyle = "#ff5a4a"; e.shadowColor = "#ff5a4a"; e.beginPath(); e.arc(838, 56, 7, 0, 7); e.fill(); }
  g.drawImage(vcrGlowC, 0, 0);
  vcrFace.needsUpdate = true; vcrGlow.needsUpdate = true;
}
drawVCR(0);
const vcrFront = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.082), std({ map: vcrFace, emissiveMap: vcrGlow, emissive: new THREE.Color(2.2, 2.2, 2.2), roughness: 0.4 }));
vcrFront.position.set(0, 0.0425, 0.1805); vcr.add(vcrFront);
// where a tape goes in (world space)
const SLOT = new THREE.Vector3(VCR_POS.x + ((285 / 1024) - 0.5) * 0.5, DESK_Y + 0.0425 + (0.5 - 70 / 168) * 0.082, VCR_POS.z + 0.1805);

/* ================================================================== CRT monitor */
const mon = new THREE.Group(); mon.position.set(0.02, DESK_Y + 0.085, -0.14); scene.add(mon);
const monShell = std({ color: 0x1c1c21, roughness: 0.5, metalness: 0.05 });
mesh(new RoundedBoxGeometry(0.5, 0.42, 0.3, 4, 0.02), monShell, 0, 0.21, 0.06, mon);
mesh(new RoundedBoxGeometry(0.38, 0.32, 0.22, 3, 0.03), monShell, 0, 0.2, -0.17, mon);
const bezelTex = canvasTex(1000, 840, (g, w, h) => {
  g.fillStyle = "#1e1e24"; g.fillRect(0, 0, w, h);
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "rgba(255,255,255,.05)"); grd.addColorStop(1, "rgba(0,0,0,.2)");
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = "#08080a"; g.beginPath(); g.roundRect(100, 74, 800, 588, 28); g.fill();
  g.font = '800 30px "Archivo"'; g.fontStretch = "expanded"; g.fillStyle = "#c9c6cf"; g.fillText("ABRAHAM", 104, 50);
  g.font = 'italic 600 26px "Archivo"'; g.fontStretch = "normal"; g.textAlign = "right"; g.fillText("Pro Monitor 14", 896, 50);
  g.textAlign = "center"; g.font = '24px "VT323"'; g.fillStyle = "#8d8a96";
  ["ABOUT", "WORK", "PROJ", "SKILL", "ONLINE", "HOME"].forEach((s, i) => g.fillText(`${i + 1 < 6 ? i + 1 : 0} ${s}`, 238 + i * 95, 715));
  g.textAlign = "left"; g.fillText("POWER", 104, 800);
});
const bezel = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.42), std({ map: bezelTex, roughness: 0.5 }));
bezel.position.set(0, 0.21, 0.2105); mon.add(bezel);
const SW = 768, SH = 576;
const scrC = document.createElement("canvas"); scrC.width = SW; scrC.height = SH;
const scrG = scrC.getContext("2d");
const scrTex = new THREE.CanvasTexture(scrC); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = MAX_ANISO;
const screenMat = new THREE.ShaderMaterial({
  uniforms: { map: { value: scrTex }, uTime: { value: 0 }, uStatic: { value: 0 }, uBright: { value: 1.55 }, uTrack: { value: 0 } },
  vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D map; uniform float uTime, uStatic, uBright, uTrack; varying vec2 vUv;
    float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 uv=vUv-.5; float r=dot(uv,uv); uv*=1.+r*.1; uv+=.5;
      if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
      float jit=(rnd(vec2(floor(uTime*24.),floor(uv.y*90.)))-.5)*.004*uStatic*8.;
      // VHS tracking: a band of torn lines that rolls up the picture while a tape settles
      float band=fract(uv.y*.6+uTime*.9); float tr=uTrack*smoothstep(.1,0.,abs(band-.5)-.04);
      jit+=tr*(rnd(vec2(floor(uv.y*200.),floor(uTime*30.)))-.5)*.06;
      uv.x+=jit;
      float ab=.0016+uTrack*.004;
      vec3 c=vec3(texture2D(map,uv+vec2(ab,0.)).r, texture2D(map,uv).g, texture2D(map,uv-vec2(ab,0.)).b);
      c*=.8+.2*sin(uv.y*576.*3.14159);
      c*=.96+.04*sin(uTime*110.);
      float roll=fract(uv.y*.5-uTime*.07); c+=smoothstep(.0,.12,roll)*smoothstep(.24,.12,roll)*.035;
      float n=rnd(uv*vec2(640.,480.)+fract(uTime*7.)*91.);
      c=mix(c,vec3(n*.9),clamp(uStatic+tr*.6,0.,1.));
      c+=(n-.5)*.035;
      c*=smoothstep(.8,.25,length(vUv-.5))*.35+.75;
      gl_FragColor=vec4(c*uBright,1.);
    }`,
});
const scrGeo = new THREE.PlaneGeometry(0.38, 0.285, 24, 18);
{ const p = scrGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.19, y = p.getY(i) / 0.1425; p.setZ(i, (1 - (x * x + y * y) * 0.5) * 0.008); } }
const screen = new THREE.Mesh(scrGeo, screenMat);
screen.position.set(0, 0.235, 0.211); mon.add(screen);
const sheen = new THREE.Mesh(scrGeo, new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.35, transparent: true, opacity: 0.14, clearcoat: 0.6, clearcoatRoughness: 0.45 }));
sheen.position.copy(screen.position); sheen.position.z += 0.0015; mon.add(sheen);
hot(screen, "ZOOM THE TV · Z", () => toggleZoom());

const monButtons = [];
const btnGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 16); btnGeo.rotateX(Math.PI / 2);
const btnPages = ["about", "work", "projects", "skills", "online", "home"];
btnPages.forEach((pg, i) => {
  const b = new THREE.Mesh(btnGeo, std({ color: 0x3a3a42, roughness: 0.4 }));
  b.position.set(((238 + i * 95) / 1000 - 0.5) * 0.5, 0.21 + (0.5 - 745 / 840) * 0.42, 0.214);
  mon.add(b); monButtons.push(b);
  hot(b, pg === "home" ? "HOME · 0" : `${PAGES[pg].title.toUpperCase()} · ${i + 1}`, () => go(pg));
});
const powerLed = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 3, 1.2) }));
powerLed.position.set((204 / 1000 - 0.5) * 0.5, 0.21 + (0.5 - 792 / 840) * 0.42, 0.2112); mon.add(powerLed);

await progress(50);

/* ================================================================== the tapes: one per job */
const TAPE_BASE = new THREE.Vector3(0.56, DESK_Y, -0.12);
const TAPE_H = 0.0275;
const tapes = [];
WORK.forEach((job, i) => {
  const label = canvasTex(1024, 140, (g, w, h) => {
    g.fillStyle = "#111"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#f2eee4"; g.fillRect(40, 18, w - 80, h - 36);
    g.fillStyle = job.color; g.fillRect(40, 18, 120, h - 36); g.fillRect(w - 160, 18, 120, h - 36);
    g.fillStyle = "#16130f"; g.font = '900 70px "Archivo"'; g.fontStretch = "condensed"; g.textBaseline = "middle";
    g.fillText(job.tape, 190, h / 2 + 3, 520);
    g.font = '50px "VT323"'; g.textAlign = "right"; g.fillStyle = "#4a443a"; g.fillText(job.years, w - 180, h / 2 + 2);
  });
  const topLabel = canvasTex(512, 280, (g, w, h) => {
    g.fillStyle = "#141418"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#e9e3d5"; g.fillRect(60, 50, w - 120, h - 100);
    g.fillStyle = job.color; g.fillRect(60, 50, w - 120, 22);
    g.fillStyle = "#16130f"; g.font = '900 44px "Archivo"'; g.fontStretch = "condensed"; g.fillText(job.co.toUpperCase(), 80, 120, w - 160);
    g.font = '30px "VT323"'; g.fillStyle = "#4a443a"; g.fillText(job.role, 80, 160, w - 160); g.fillText(job.years + " · " + job.where, 80, 194, w - 160);
  });
  const mats = [blackPlastic, blackPlastic, std({ map: topLabel, roughness: 0.6 }), blackPlastic, std({ map: label, roughness: 0.6 }), blackPlastic];
  const t = mesh(new THREE.BoxGeometry(0.205, 0.027, 0.115), mats, TAPE_BASE.x, TAPE_BASE.y + 0.0135 + i * TAPE_H, TAPE_BASE.z);
  t.rotation.y = (rand() - 0.5) * 0.12;
  t.userData.ry = t.rotation.y; t.userData.out = 0; t.userData.busy = false;
  tapes.push(t);
  hot(t, `▶ PLAY TAPE · ${job.co.toUpperCase()}`, () => go("work", { sel: i }));
});
const stackY = (i) => {
  // tapes above a missing one drop down to close the gap
  let k = 0;
  for (let j = 0; j < i; j++) if (tapes[j].visible && !tapes[j].userData.busy) k++;
  return TAPE_BASE.y + 0.0135 + k * TAPE_H;
};

/* ================================================================== desk lamp */
const lampRed = std({ color: 0xb8432c, roughness: 0.35, metalness: 0.3 });
const lamp = new THREE.Group(); lamp.position.set(-0.62, DESK_Y, -0.1); scene.add(lamp);
mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.022, 32), lampRed, 0, 0.011, 0, lamp);
mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 10), lampRed, 0.04, 0.19, 0, lamp).rotation.z = -0.25;
mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.24, 10), lampRed, 0.15, 0.39, 0, lamp).rotation.z = -1.25;
mesh(new THREE.SphereGeometry(0.014, 12, 12), lampRed, 0.085, 0.365, 0, lamp);
const shade = new THREE.Group(); shade.position.set(0.26, 0.42, 0.02); shade.rotation.z = -0.55; lamp.add(shade);
mesh(new THREE.CylinderGeometry(0.03, 0.1, 0.11, 32, 1, true), std({ color: 0xc24a30, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }), 0, 0, 0, shade);
const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.2, 2.4) });
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 16), bulbMat); bulb.position.y = -0.02; shade.add(bulb);
const shadeIn = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.099, 0.108, 32, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.9, 0.5), side: THREE.BackSide }));
shade.add(shadeIn);
const lampLight = new THREE.SpotLight(0xffa860, 7, 3.5, 1.0, 0.65, 1.6);
lampLight.castShadow = true; lampLight.shadow.mapSize.set(2048, 2048); lampLight.shadow.bias = -0.0004; lampLight.shadow.radius = 4;
shade.add(lampLight); lampLight.position.set(0, -0.03, 0);
const lampTarget = new THREE.Object3D(); scene.add(lampTarget); lampTarget.position.set(-0.2, DESK_Y, 0.05); lampLight.target = lampTarget;
const lampFill = new THREE.PointLight(0xff9a50, 1.1, 4, 1.6); lampFill.position.set(-0.4, DESK_Y + 0.42, 0.0); scene.add(lampFill);
let lampOn = true, lampK = 1;
async function setLamp(on) {
  lampOn = on;
  sfx.click(on ? 1400 : 900);
  if (on) { for (const k of [0.6, 0.1, 0.9, 0.3, 1]) { lampK = k; await wait(0.05); } } // the bulb catches
  else lampK = 0;
}
hot(lamp, "DESK LAMP · L", () => setLamp(!lampOn));

// dust in the lamp light
const DUST_N = 180;
const dustGeo = new THREE.BufferGeometry();
const dustP = new Float32Array(DUST_N * 3), dustSeed = new Float32Array(DUST_N);
for (let i = 0; i < DUST_N; i++) { dustP.set([-0.6 + rand() * 0.7, DESK_Y + 0.02 + rand() * 0.45, -0.25 + rand() * 0.55], i * 3); dustSeed[i] = rand() * 100; }
dustGeo.setAttribute("position", new THREE.BufferAttribute(dustP, 3));
const softDot = canvasTex(64, 64, (g, w) => { const c = g.createRadialGradient(32, 32, 0, 32, 32, 32); c.addColorStop(0, "rgba(255,255,255,1)"); c.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = c; g.fillRect(0, 0, w, w); });
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: softDot, size: 0.006, color: 0xffc890, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(dust);

/* ================================================================== plant */
const plant = new THREE.Group(); plant.position.set(-1.0, DESK_Y, -0.16); scene.add(plant);
const potPts = [[0, 0], [0.085, 0], [0.09, 0.01], [0.125, 0.19], [0.135, 0.2], [0.135, 0.215], [0.12, 0.215]].map(([x, y]) => new THREE.Vector2(x, y));
mesh(new THREE.LatheGeometry(potPts, 40), std({ color: 0xb4603a, roughness: 0.85, side: THREE.DoubleSide }), 0, 0, 0, plant);
mesh(new THREE.CircleGeometry(0.12, 32), std({ color: 0x2a1c12, roughness: 1 }), 0, 0.2, 0, plant).rotation.x = -Math.PI / 2;
const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.bezierCurveTo(0.07, 0.04, 0.06, 0.14, 0, 0.2); leafShape.bezierCurveTo(-0.06, 0.14, -0.07, 0.04, 0, 0);
const leafGeo = new THREE.ShapeGeometry(leafShape, 10);
{ const p = leafGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setZ(i, y * y * 1.6 - Math.abs(x) * 0.25); } leafGeo.computeVertexNormals(); }
const leafMat = std({ color: 0x2f6a2a, roughness: 0.55, side: THREE.DoubleSide });
const stemMat = std({ color: 0x4a6a2a, roughness: 0.8 });
const leaves = [];
for (let i = 0; i < 15; i++) {
  const a = (i / 15) * Math.PI * 2 + rand() * 0.4, len = 0.16 + rand() * 0.22, tilt = 0.25 + rand() * 0.55;
  const stem = new THREE.Group(); stem.position.y = 0.2; stem.rotation.set(0, a, tilt); plant.add(stem);
  mesh(new THREE.CylinderGeometry(0.003, 0.004, len, 5), stemMat, 0, len / 2, 0, stem);
  const leaf = mesh(leafGeo, leafMat, 0, len, 0, stem);
  leaf.rotation.set(-0.4 - rand() * 0.6, rand() * Math.PI, 0.9 + rand() * 0.6);
  leaf.scale.setScalar(0.85 + rand() * 0.6);
  stem.userData.phase = rand() * 6; stem.userData.tilt = tilt;
  leaves.push(stem);
}

/* ================================================================== mug with steam */
const mug = new THREE.Group(); mug.position.set(-0.36, DESK_Y, 0.17); scene.add(mug);
const ceramic = std({ color: 0xe9e4da, roughness: 0.3 });
const mugPts = [[0, 0], [0.038, 0], [0.04, 0.004], [0.042, 0.095], [0.039, 0.095], [0.037, 0.008], [0, 0.008]].map(([x, y]) => new THREE.Vector2(x, y));
mesh(new THREE.LatheGeometry(mugPts, 32), ceramic, 0, 0, 0, mug);
mesh(new THREE.CircleGeometry(0.037, 24), std({ color: 0x2a160b, roughness: 0.15 }), 0, 0.082, 0, mug).rotation.x = -Math.PI / 2;
mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 20, Math.PI * 1.2), ceramic, 0.042, 0.05, 0, mug).rotation.z = -Math.PI * 0.6;
mug.rotation.y = -0.6;
const steamTex = canvasTex(128, 256, (g, w, h) => {
  const c = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  c.addColorStop(0, "rgba(255,255,255,.55)"); c.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = c; g.scale(1, 2); g.fillRect(0, 0, w, h);
});
const steam = [];
for (let i = 0; i < 6; i++) {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.1), new THREE.MeshBasicMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0 }));
  s.userData.t = i / 6; scene.add(s); steam.push(s);
}

/* ================================================================== framed photo */
const photoFrame = new THREE.Group(); photoFrame.position.set(-0.3, DESK_Y, -0.25); photoFrame.rotation.y = 0.32; scene.add(photoFrame);
const photoTex = canvasTex(400, 540, (g, w, h) => {
  g.fillStyle = "#efe8da"; g.fillRect(0, 0, w, h);
  if (photo) {
    const iw = w - 60, ih = h - 60, s = Math.max(iw / photo.width, ih / photo.height);
    g.save(); g.beginPath(); g.rect(30, 30, iw, ih); g.clip();
    g.drawImage(photo, 30 + (iw - photo.width * s) / 2, 30, photo.width * s, photo.height * s); g.restore();
  }
});
const frameMat2 = std({ color: 0x2a1d14, roughness: 0.5 });
const frameBox = mesh(new THREE.BoxGeometry(0.16, 0.215, 0.014), [frameMat2, frameMat2, frameMat2, frameMat2, std({ map: photoTex, roughness: 0.3 }), frameMat2], 0, 0.105, 0, photoFrame);
frameBox.rotation.x = -0.16;
mesh(new THREE.BoxGeometry(0.024, 0.15, 0.004), frameMat2, 0, 0.07, -0.045, photoFrame).rotation.x = 0.45;
hot(photoFrame, "ABOUT ME · 1", () => go("about"), { lift: true });

/* ================================================================== notepad and CV folder */
const pad = new THREE.Group(); pad.position.set(0.5, DESK_Y, 0.22); pad.rotation.y = -0.18; scene.add(pad);
const padTex = canvasTex(512, 660, (g, w, h) => {
  g.fillStyle = "#f6df6a"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#c33"; g.fillRect(56, 0, 2, h);
  g.strokeStyle = "rgba(60,90,160,.35)"; g.lineWidth = 2;
  for (let y = 120; y < h; y += 80) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = "#3a2a1a"; g.fillRect(0, 0, w, 30);
  g.fillStyle = "#0f1a52"; g.font = '600 50px "Caveat"';
  ["say hi :)", "abinabrahamcs", "    @gmail.com", "+971 54 773 6799", "github/abinabraham", "open to roles →"].forEach((s, i) => g.fillText(s, 72, 112 + i * 80));
});
const padMat = std({ color: 0xf6df6a, roughness: 0.9 });
mesh(new THREE.BoxGeometry(0.2, 0.012, 0.26), [padMat, padMat, std({ map: padTex, roughness: 0.85 }), padMat, padMat, padMat], 0, 0.006, 0, pad);
mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 8), std({ color: 0x1d2c6a, roughness: 0.3, metalness: 0.4 }), 0.12, 0.006, 0.02, pad).rotation.set(Math.PI / 2, 0, 0.3);
hot(pad, "CONTACT · 5", () => go("online"), { lift: true });

const folder = new THREE.Group(); folder.position.set(0.18, DESK_Y, 0.27); folder.rotation.y = 0.08; scene.add(folder);
const folderTex = canvasTex(640, 460, (g, w, h) => {
  g.fillStyle = "#d9b77a"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(120,80,30,${rand() * 0.08})`; g.fillRect(rand() * w, rand() * h, 2, 2); }
  g.fillStyle = "#f4efe2"; g.fillRect(60, 60, 360, 110);
  g.fillStyle = "#222"; g.font = '700 40px "Courier Prime"'; g.fillText("CV · RESUME", 80, 110);
  g.font = '400 30px "Courier Prime"'; g.fillText("A. ABRAHAM", 80, 150);
  g.save(); g.translate(470, 330); g.rotate(-0.2); g.strokeStyle = "#b3402c"; g.lineWidth = 6; g.strokeRect(-110, -45, 220, 90);
  g.fillStyle = "#b3402c"; g.font = '900 46px "Archivo"'; g.textAlign = "center"; g.fillText("HIRE ME", 0, 16); g.restore();
});
const manila = std({ color: 0xd9b77a, roughness: 0.85 });
mesh(new THREE.BoxGeometry(0.25, 0.008, 0.18), [manila, manila, std({ map: folderTex, roughness: 0.85 }), manila, manila, manila], 0, 0.004, 0, folder);
hot(folder, "DOWNLOAD CV ↗", () => { sfx.click(1200); window.open(SITE.resume, "_blank", "noopener"); }, { lift: true });

const remote = new THREE.Group(); remote.position.set(-0.08, DESK_Y, 0.32); remote.rotation.y = 0.25; scene.add(remote);
mesh(new RoundedBoxGeometry(0.16, 0.016, 0.045, 2, 0.006), blackPlastic, 0, 0.008, 0, remote);
for (let i = 0; i < 8; i++) mesh(new THREE.BoxGeometry(0.01, 0.004, 0.008), std({ color: i === 0 ? 0xc0392b : 0x55555e, roughness: 0.5 }), -0.06 + i * 0.016, 0.017, (i % 2) * 0.012 - 0.006, remote).castShadow = false;
hot(remote, "REMOTE · ZOOM TV", () => toggleZoom(), { lift: true });

/* ================================================================== the telephone */
const ivory = std({ color: 0xe9dfc8, roughness: 0.28, metalness: 0.02 });
const phoneG = new THREE.Group(); phoneG.position.set(0.98, DESK_Y, -0.06); phoneG.rotation.y = -0.42; scene.add(phoneG);
const phoneBody = new THREE.Group(); phoneG.add(phoneBody);
mesh(new RoundedBoxGeometry(0.2, 0.07, 0.17, 4, 0.026), ivory, 0, 0.035, 0, phoneBody);
mesh(new RoundedBoxGeometry(0.15, 0.03, 0.09, 3, 0.012), ivory, 0, 0.075, -0.035, phoneBody);
const dialTex = canvasTex(512, 512, (g, w) => {
  const c = w / 2;
  const grd = g.createRadialGradient(c, c, 20, c, c, c); grd.addColorStop(0, "#f4f1ea"); grd.addColorStop(0.75, "#cfc8b8"); grd.addColorStop(1, "#8d877a");
  g.fillStyle = grd; g.fillRect(0, 0, w, w);
  g.fillStyle = "#f7f2e6"; g.beginPath(); g.arc(c, c, 120, 0, 7); g.fill();
  g.fillStyle = "#b3402c"; g.font = '700 34px "Archivo"'; g.textAlign = "center"; g.fillText("ABIN", c, c - 12);
  g.fillStyle = "#333"; g.font = '30px "VT323"'; g.fillText("+971 54 773", c, c + 24); g.fillText("6799", c, c + 52);
  "1234567890".split("").forEach((d, i) => {
    const a = -Math.PI * 0.62 + i * 0.5, x = c + Math.cos(a) * 185, y = c + Math.sin(a) * 185;
    g.fillStyle = "#2a2a2e"; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill();
    g.fillStyle = "#f4f1ea"; g.font = '700 30px "Archivo"'; g.fillText(d, x, y + 11);
  });
});
const dialPlate = new THREE.Group(); dialPlate.position.set(0, 0.073, 0.035); dialPlate.rotation.x = 0.42; phoneBody.add(dialPlate);
const dial = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.008, 48), [std({ color: 0xbfb8a8, metalness: 0.6, roughness: 0.3 }), std({ map: dialTex, roughness: 0.35, metalness: 0.2 }), ivory], 0, 0, 0, dialPlate);
const prongs = [-0.062, 0.062].map((x) => mesh(new RoundedBoxGeometry(0.022, 0.03, 0.03, 2, 0.008), ivory, x, 0.095, -0.035, phoneBody));
const REST = { p: new THREE.Vector3(0, 0.122, -0.035), r: new THREE.Euler(0, 0, 0) };
const LIFT = { p: new THREE.Vector3(0.02, 0.27, 0.07), r: new THREE.Euler(0.55, 0.25, 0.22) };
const handset = new THREE.Group(); handset.position.copy(REST.p); phoneG.add(handset);
mesh(new THREE.CapsuleGeometry(0.014, 0.13, 6, 14), ivory, 0, 0, 0, handset).rotation.z = Math.PI / 2;
[-1, 1].forEach((sgn) => {
  const cup = mesh(new THREE.CylinderGeometry(0.026, 0.021, 0.034, 24), ivory, sgn * 0.088, -0.014, 0, handset);
  cup.rotation.z = sgn * 0.15;
  const grill = mesh(new THREE.CircleGeometry(0.019, 20), std({ color: 0x3a3632, roughness: 0.7 }), sgn * 0.09, -0.032, 0, handset);
  grill.rotation.x = Math.PI / 2;
});
// the coiled cord, rebuilt whenever the handset moves
const cordMat = std({ color: 0xe1d6bd, roughness: 0.4 });
let cord = null;
class Coil extends THREE.Curve {
  constructor(base) { super(); this.base = base; }
  getPoint(u, out = new THREE.Vector3()) {
    const p = this.base.getPoint(u), t = this.base.getTangent(u);
    const n1 = new THREE.Vector3(0, 1, 0).cross(t); if (n1.lengthSq() < 1e-6) n1.set(1, 0, 0); n1.normalize();
    const n2 = t.clone().cross(n1).normalize(), a = u * Math.PI * 2 * 34, r = 0.0055 * Math.min(1, u * 12, (1 - u) * 12);
    return out.copy(p).addScaledVector(n1, Math.cos(a) * r).addScaledVector(n2, Math.sin(a) * r);
  }
}
const cordEnd = new THREE.Vector3();
function buildCord() {
  handset.updateMatrixWorld(true);
  cordEnd.set(-0.105, -0.022, 0); handset.localToWorld(cordEnd); phoneG.worldToLocal(cordEnd);
  const A = new THREE.Vector3(-0.1, 0.02, 0.03);
  const mid = new THREE.Vector3(-0.17, 0.006, 0.07).lerp(new THREE.Vector3(-0.08, 0.01, 0.14), Math.min(1, (cordEnd.y - 0.1) * 6));
  const base = new THREE.CatmullRomCurve3([cordEnd, cordEnd.clone().add(new THREE.Vector3(-0.03, -0.04, 0.02)), mid, A.clone().add(new THREE.Vector3(-0.04, -0.012, 0.01)), A]);
  const geo = new THREE.TubeGeometry(new Coil(base), 420, 0.0022, 5, false);
  if (cord) { cord.geometry.dispose(); cord.geometry = geo; } else { cord = mesh(geo, cordMat, 0, 0, 0, phoneG); cord.castShadow = false; }
}
buildCord();
const phone = { state: "idle", ring0: 0, t0: 0, ringing: false };
hot(phoneG, "☎ CALL ME · 5", () => go("online"), { lift: true });

/* ================================================================== poster */
const posterTex = canvasTex(700, 980, (g, w, h) => {
  g.fillStyle = "#2b44c9"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${rand() * 0.05})`; g.fillRect(rand() * w, rand() * h, 1.5, 1.5); }
  g.fillStyle = "#f0f2ff"; g.font = '900 150px "Archivo"'; g.fontStretch = "condensed";
  g.fillText("BUILD", 46, 180); g.fillText("SCALE", 46, 830);
  g.strokeStyle = "rgba(240,242,255,.8)"; g.lineWidth = 3;
  g.save(); g.translate(w / 2, h / 2 - 10); g.rotate(-0.25);
  g.beginPath(); g.ellipse(0, 0, 250, 90, 0, 0, Math.PI * 2); g.stroke();
  g.rotate(0.6); g.beginPath(); g.ellipse(0, 0, 230, 70, 0, 0, Math.PI * 2); g.stroke(); g.restore();
  g.beginPath(); g.arc(w / 2, h / 2 - 10, 46, 0, Math.PI * 2); g.fillStyle = "#f0f2ff"; g.fill();
  g.fillStyle = "#2b44c9"; g.font = '900 36px "Archivo"'; g.textAlign = "center"; g.fillText("API", w / 2, h / 2 + 2); g.textAlign = "left";
  g.fillStyle = "#f0f2ff"; g.font = '30px "VT323"';
  ["PYTHON · FASTAPI · DJANGO · AWS", "POSTGRES · REDIS · DOCKER · LLM / RAG", "DUBAI · OPEN FOR SENIOR ROLES"].forEach((s, i) => g.fillText(s, 50, 880 + i * 30));
  g.save(); g.translate(w - 110, 120); g.beginPath();
  for (let i = 0; i < 8; i++) { const r = i % 2 ? 6 : 30, a = (i * Math.PI) / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore();
});
const poster = new THREE.Group(); poster.position.set(1.58, 1.66, WALL_Z + 0.004); poster.rotation.z = 0.012; poster.scale.setScalar(0.8); scene.add(poster);
mesh(new THREE.PlaneGeometry(0.5, 0.7), std({ map: posterTex, roughness: 0.75, emissive: 0xffffff, emissiveMap: posterTex, emissiveIntensity: 0.28 }), 0, 0, 0, poster).castShadow = false;
const tapeMat = std({ color: 0xece6d8, roughness: 0.9, transparent: true, opacity: 0.85 });
[[-0.24, 0.34, 0.6], [0.24, 0.34, -0.6], [-0.24, -0.34, -0.6], [0.24, -0.34, 0.6]].forEach(([x, y, r]) => { const t = mesh(new THREE.PlaneGeometry(0.08, 0.025), tapeMat, x, y, 0.002, poster); t.rotation.z = r; t.castShadow = false; });
hot(poster, "SKILLS · 4", () => go("skills"));

await progress(66);

/* ================================================================== lights */
scene.add(new THREE.HemisphereLight(0x7a80a0, 0x2a1a10, 0.22));
const winLight = new THREE.RectAreaLight(0x8ea4e0, 1.5, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0);
winLight.position.set(0, (WIN.y0 + WIN.y1) / 2, FZ + 0.02); winLight.lookAt(0, 1.2, 3); scene.add(winLight);
const cityWarm = new THREE.RectAreaLight(0xffa070, 0.8, WIN.x1 - WIN.x0, 0.4);
cityWarm.position.set(0, WIN.y0 + 0.2, FZ + 0.02); cityWarm.lookAt(0, 2.2, 3); scene.add(cityWarm);
const wash = new THREE.PointLight(0xffb27a, 0.7, 3, 1.6); wash.position.set(1.7, 2.3, 0.4); scene.add(wash);
const tvLight = new THREE.PointLight(0x6d8cff, 0.9, 2.4, 1.8); tvLight.position.set(0.02, DESK_Y + 0.32, 0.25); scene.add(tvLight);
const moon = new THREE.DirectionalLight(0x8090c0, 0.35); moon.position.set(-1.5, 4, -6); moon.target.position.set(0, DESK_Y, 0);
moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -2, right: 2, top: 2, bottom: -1 }); moon.shadow.bias = -0.0005;
scene.add(moon, moon.target);

/* ================================================================== post-processing */
const composer = new EffectComposer(renderer);
composer.setPixelRatio(DPR);
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.55, 0.86);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grain = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAmt: { value: 0.045 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uAmt; varying vec2 vUv;
    float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec2 d=(vUv-.5); float ab=dot(d,d)*.006;
      vec4 c=vec4(texture2D(tDiffuse,vUv+d*ab).r, texture2D(tDiffuse,vUv).g, texture2D(tDiffuse,vUv-d*ab).b, 1.);
      float n=rnd(vUv*vec2(1920.,1080.)+fract(uTime)*100.)-.5; c.rgb+=n*uAmt;
      float v=smoothstep(1.05,.35,length(d*vec2(1.15,1.))); c.rgb*=mix(.55,1.,v);
      gl_FragColor=c; }`,
});
composer.addPass(grain);

await progress(76);

/* ================================================================== sound (all synthesized) */
const sfx = (() => {
  let ctx = null, master = null, on = false;
  const bufs = {};
  const noiseBuf = (sec, brown) => {
    const key = sec + ":" + brown;
    if (bufs[key]) return bufs[key];
    const b = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * sec | 0), ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return (bufs[key] = b);
  };
  const env = (node, peak, t0, attack, decay) => { node.gain.setValueAtTime(0.0001, t0); node.gain.exponentialRampToValueAtTime(peak, t0 + attack); node.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay); };
  function noise(sec, { brown = false, type = "highpass", f = 900, q = 0.7, peak = 0.1, attack = 0.005, decay, at = 0 } = {}) {
    if (!on || !ctx) return;
    const t0 = ctx.currentTime + at, s = ctx.createBufferSource(); s.buffer = noiseBuf(sec, brown);
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ctx.createGain(); env(g, peak, t0, attack, decay ?? sec);
    s.connect(fl).connect(g).connect(master); s.start(t0); s.stop(t0 + sec + 0.1);
  }
  function tone(freq, { type = "sine", peak = 0.05, attack = 0.003, decay = 0.08, at = 0, slide } = {}) {
    if (!on || !ctx) return;
    const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + attack + decay);
    env(g, peak, t0, attack, decay); o.connect(g).connect(master); o.start(t0); o.stop(t0 + attack + decay + 0.05);
  }
  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const r = ctx.createBufferSource(); r.buffer = noiseBuf(4, true); r.loop = true;
    const rl = ctx.createBiquadFilter(); rl.type = "lowpass"; rl.frequency.value = 1100;
    const rg = ctx.createGain(); rg.gain.value = 0.55; r.connect(rl).connect(rg).connect(master); r.start();
    const h = ctx.createBufferSource(); h.buffer = noiseBuf(3, false); h.loop = true;
    const hb = ctx.createBiquadFilter(); hb.type = "bandpass"; hb.frequency.value = 5200; hb.Q.value = 0.6;
    const hg = ctx.createGain(); hg.gain.value = 0.035; h.connect(hb).connect(hg).connect(master); h.start();
    const o = ctx.createOscillator(); o.frequency.value = 50; const og = ctx.createGain(); og.gain.value = 0.012; o.connect(og).connect(master); o.start();
    const tap = () => { if (on) noise(0.03, { type: "bandpass", f: 1800 + Math.random() * 3000, q: 8, peak: 0.05 + Math.random() * 0.08 }); setTimeout(tap, 40 + Math.random() * 260); };
    tap();
  }
  return {
    get on() { return on; },
    set(v) { on = v; if (v) { init(); ctx.resume(); } if (ctx) master.gain.setTargetAtTime(v ? 0.6 : 0, ctx.currentTime, 0.4); },
    click: (f = 1200) => tone(f, { type: "square", peak: 0.04, decay: 0.05 }),
    static: (d = 0.25) => noise(d, { f: 900, peak: 0.12, decay: d }),
    clunk() { noise(0.12, { brown: true, type: "lowpass", f: 400, peak: 0.5, decay: 0.12 }); tone(140, { type: "triangle", peak: 0.12, decay: 0.1, slide: 70 }); tone(2400, { type: "square", peak: 0.02, decay: 0.02, at: 0.04 }); },
    whirr(d = 1.4) { tone(90, { type: "sawtooth", peak: 0.025, attack: 0.25, decay: d, slide: 140 }); noise(d, { type: "bandpass", f: 700, q: 2, peak: 0.03, attack: 0.2, decay: d }); },
    ring(at = 0) {
      // a bell phone: a clapper striking two bells, 20 strikes a second for a second
      for (let i = 0; i < 20; i++) { tone(1170, { type: "triangle", peak: 0.05, attack: 0.002, decay: 0.045, at: at + i * 0.05 }); tone(1480, { type: "sine", peak: 0.035, attack: 0.002, decay: 0.05, at: at + i * 0.05 + 0.002 }); }
    },
    pickup() { tone(1800, { type: "square", peak: 0.03, decay: 0.03 }); noise(0.15, { brown: true, type: "lowpass", f: 600, peak: 0.3, decay: 0.15, at: 0.02 }); tone(425, { peak: 0.02, attack: 0.05, decay: 0.6, at: 0.25 }); },
    hangup() { noise(0.1, { brown: true, type: "lowpass", f: 500, peak: 0.45, decay: 0.1 }); tone(2200, { type: "square", peak: 0.025, decay: 0.02, at: 0.03 }); },
    modem() {
      // a modem answering: answer tone, a few probing bips, then the screech and hiss of training (~3.4 s)
      tone(2100, { peak: 0.05, attack: 0.02, decay: 0.95 });
      [[1650, 1.05], [980, 1.17], [1650, 1.29], [980, 1.41], [1200, 1.55], [2400, 1.62]].forEach(([f, at]) => tone(f, { type: "square", peak: 0.025, attack: 0.005, decay: 0.08, at }));
      for (let i = 0; i < 14; i++) tone(600 + Math.random() * 2600, { type: "sawtooth", peak: 0.018, attack: 0.01, decay: 0.09, at: 1.75 + i * 0.085, slide: 400 + Math.random() * 3000 });
      noise(1.3, { type: "bandpass", f: 1800, q: 0.9, peak: 0.07, attack: 0.05, decay: 1.25, at: 1.8 });
      noise(0.8, { f: 3000, peak: 0.05, attack: 0.05, decay: 0.75, at: 2.9 });
    },
    thunder(at) { noise(4, { brown: true, type: "lowpass", f: 180, peak: 0.9, attack: 0.15, decay: 3.6, at }); noise(1.2, { brown: true, type: "lowpass", f: 420, peak: 0.4, attack: 0.02, decay: 1.1, at }); },
  };
})();

/* ================================================================== the TV picture */
// the portrait, tinted for the blue screen and faded into it at the edges
const portrait = (() => {
  if (!photo) return null;
  const sx = photo.width * 0.26, sy = photo.height * 0.12, sw = photo.width * 0.52, sh = photo.height * 0.52;
  const c = document.createElement("canvas"); c.width = 360; c.height = 360 * (sh / sw) | 0;
  const g = c.getContext("2d");
  g.drawImage(photo, sx, sy, sw, sh, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
  const lo = [22, 34, 110], hi = [236, 241, 255];
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const i = (y * c.width + x) * 4;
    let l = (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255;
    l = Math.min(1, Math.max(0, (l - 0.08) * 1.25));
    const nx = (x / c.width - 0.5) * 2, ny = (y / c.height - 0.42) * 2;
    const fade = Math.max(0, Math.min(1, (1.05 - Math.sqrt(nx * nx * 0.9 + ny * ny * 0.6)) * 2.2)) * Math.min(1, (c.height - y) / 40);
    for (let k = 0; k < 3; k++) px[i + k] = lo[k] + (hi[k] - lo[k]) * l;
    px[i + 3] = 255 * fade * (l > 0.78 ? (1 - (l - 0.78) * 3.2) : 1); // the studio's light backdrop melts into the screen
  }
  g.putImageData(d, 0, 0);
  return c;
})();
const BLUE = (g) => {
  const grd = g.createRadialGradient(SW * 0.48, SH * 0.42, 10, SW * 0.48, SH * 0.42, SW * 0.78);
  grd.addColorStop(0, "#5d7ddb"); grd.addColorStop(0.45, "#4c6ac9"); grd.addColorStop(1, "#3a55b3");
  g.fillStyle = grd; g.fillRect(0, 0, SW, SH);
};
function txt(g, s, x, y, font, align = "left", color = "#f4f5ff", maxW) {
  g.font = font; g.textAlign = align; g.fillStyle = color;
  g.shadowColor = "rgba(4,8,50,.55)"; g.shadowOffsetX = 3; g.shadowOffsetY = 3; g.shadowBlur = 0;
  maxW ? g.fillText(s, x, y, maxW) : g.fillText(s, x, y);
  g.shadowColor = "transparent";
}
function wrap(g, s, font, maxW) {
  g.font = font;
  const out = []; let line = "";
  s.split(" ").forEach((w) => { const t = line ? line + " " + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
  if (line) out.push(line);
  return out;
}
const VT = (px) => `${px}px "VT323"`;
const tc = (s) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(Math.floor(s) % 60).padStart(2, "0")}`;
const T0 = performance.now();
const tv = { page: "home", sel: -1, call: null, callT0: 0, typeT0: 0, skillCat: null, skillHi: null, rot: 0, last: 0 };
// typed text on the CRT: lines appear a character at a time, the view scrolls with the cursor
function typed(g, lines, x, y, lh, maxLines, t0, now, cps = 70, font = VT(30), color = "#f4f5ff") {
  let left = Math.floor(((now - t0) / 1000) * cps);
  const shown = [];
  for (const l of lines) { if (left <= 0) break; shown.push(l.slice(0, left)); left -= l.length; }
  const vis = shown.slice(-maxLines);
  vis.forEach((l, k) => txt(g, l, x, y + k * lh, font, "left", l.startsWith("▸") ? "#ffe08a" : color));
  const done = left > 0;
  if (!done || Math.floor(now / 400) % 2) {
    const last = vis[vis.length - 1] || "", k = Math.max(0, vis.length - 1);
    g.font = font; g.fillStyle = color; g.fillRect(x + g.measureText(last).width + 4, y + k * lh - lh * 0.72, lh * 0.45, lh * 0.8);
  }
  return done;
}
function header(g, label, right = "ABIN ABRAHAM") {
  g.fillStyle = "#f4f5ff"; g.fillRect(0, 34, SW, 58);
  txt(g, label, 40, 76, VT(46), "left", "#3a55b3");
  g.shadowColor = "transparent"; g.font = VT(34); g.fillStyle = "#3a55b3"; g.textAlign = "right"; g.fillText(right, SW - 40, 74);
}
function drawScreen(now) {
  const g = scrG, t = (now - T0) / 1000;
  g.save(); g.fontStretch = "normal";
  BLUE(g);
  const blinkOn = Math.floor(t * 1.4) % 2 === 0;
  if (tv.call) drawCall(g, now, blinkOn);
  else if (tv.page === "home") {
    if (portrait) { g.globalAlpha = 0.95; const h = SH * 0.86, w = h * portrait.width / portrait.height; g.drawImage(portrait, SW - w - 6, SH - h, w, h); g.globalAlpha = 1; }
    txt(g, "▶ PLAY", 48, 66, VT(40));
    txt(g, "CH 01", SW - 48, 66, VT(40), "right");
    g.fontStretch = "expanded";
    txt(g, "ABIN", 46, 222, '900 128px "Archivo"', "left", "#f4f5ff", SW - 92);
    txt(g, "ABRAHAM", 46, 340, '900 128px "Archivo"', "left", "#f4f5ff", SW - 92);
    g.fontStretch = "normal";
    txt(g, "SENIOR SOFTWARE ENGINEER", 50, 398, VT(38));
    txt(g, "BACKEND · CLOUD · AI   DUBAI", 50, 434, VT(30), "left", "rgba(244,245,255,.85)");
    g.save(); g.translate(SW * 0.6, SH * 0.5); g.rotate(-0.16);
    g.strokeStyle = "rgba(244,245,255,.65)"; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, 0, 330, 70, 0, 0, Math.PI * 2); g.stroke();
    const a = t * 0.6, sx = Math.cos(a) * 330, sy = Math.sin(a) * 70;
    g.fillStyle = "#f4f5ff"; g.beginPath();
    for (let i = 0; i < 8; i++) { const r = i % 2 ? 3 : 13, b = (i * Math.PI) / 4; g.lineTo(sx + Math.cos(b) * r, sy + Math.sin(b) * r); }
    g.fill(); g.restore();
    txt(g, "SP " + tc(t), 48, SH - 46, VT(34));
    if (blinkOn) txt(g, "1–5 ▸ MENU", SW - 48, SH - 46, VT(34), "right");
  } else if (tv.page === "work") drawWork(g, now, blinkOn);
  else if (tv.page === "skills") drawSkills(g, now, blinkOn);
  else if (tv.page === "about") {
    if (portrait) { const h = SH * 0.84, w = h * portrait.width / portrait.height; g.drawImage(portrait, SW - w + 30, SH - h, w, h); }
    header(g, "CH 01  ABOUT", "");
    const lines = [];
    ABOUT.slice(0, 2).forEach((p) => lines.push(...wrap(g, p, VT(30), SW * 0.56), ""));
    typed(g, lines, 42, 140, 30, 12, tv.typeT0, now, 90);
    if (blinkOn) txt(g, "◀ 0 HOME", 42, SH - 30, VT(32));
  } else {
    const P = PAGES[tv.page];
    header(g, `${P.ch}  ${P.title.toUpperCase()}`);
    let y = 146;
    const row = (n, a, b, sel) => {
      if (sel) { g.fillStyle = "#f4f5ff"; g.fillRect(30, y - 34, SW - 60, 46); }
      g.save(); g.font = VT(36); g.textAlign = "left"; g.fillStyle = sel ? "#3a55b3" : "#f4f5ff";
      if (!sel) { g.shadowColor = "rgba(4,8,50,.55)"; g.shadowOffsetX = 3; g.shadowOffsetY = 3; }
      g.fillText(`${n} ${a}`, 42, y, SW - 260); g.textAlign = "right"; g.fillText(b, SW - 42, y); g.restore();
      y += 56;
    };
    if (tv.page === "projects") {
      if (tv.sel >= 0) {
        const p = PROJECTS[tv.sel];
        g.fontStretch = "condensed"; txt(g, p.t.toUpperCase(), 42, 160, '900 52px "Archivo"', "left", "#f4f5ff", SW - 84); g.fontStretch = "normal";
        txt(g, p.tag.toUpperCase(), 42, 200, VT(32), "left", "#ffe08a");
        typed(g, [...wrap(g, p.text, VT(30), SW - 84), "", "▸ " + p.stack], 42, 250, 30, 9, tv.typeT0, now, 80);
      } else PROJECTS.forEach((p, i) => row(String(i + 1).padStart(2, "0"), p.t.toUpperCase(), p.tag.toUpperCase().slice(0, 12), false));
    } else if (tv.page === "online") ONLINE.forEach((o, i) => row(String(i + 1).padStart(2, "0"), o[0].toUpperCase(), "", tv.sel === i));
    if (blinkOn) txt(g, "◀ 0 HOME", 42, SH - 30, VT(32));
  }
  g.restore();
  scrTex.needsUpdate = true;
}
// every skill on a slowly turning globe; the card's tabs and chips steer it
const WORDS = SKILLS.flatMap((c, ci) => c.items.map((s) => ({ s, ci, core: CORE.includes(s) })));
WORDS.forEach((w, i, all) => {
  const y = 1 - ((i + 0.5) / all.length) * 2, r = Math.sqrt(1 - y * y), a = i * 2.399963;
  w.p = [Math.cos(a) * r, y, Math.sin(a) * r];
});
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function drawSkills(g, now, blinkOn) {
  const t = now / 1000, dt = Math.min(0.1, (now - (tv.last || now)) / 1000); tv.last = now;
  const k = easeOut(Math.min(1, Math.max(0, (now - tv.typeT0) / 1400)));
  const hiW = tv.skillHi && WORDS.find((w) => w.s === tv.skillHi);
  if (hiW) { const target = Math.atan2(-hiW.p[0], hiW.p[2]); tv.rot += wrapAngle(target - tv.rot) * Math.min(1, dt * 5); }
  else tv.rot += dt * 0.32;
  const ax = hiW ? Math.asin(hiW.p[1]) : -0.22 + Math.sin(t * 0.3) * 0.14;
  tv.ax = tv.ax === undefined ? ax : tv.ax + (ax - tv.ax) * Math.min(1, dt * 4);
  header(g, "CH 04  SKILLS", `${WORDS.length} SKILLS`);
  const cx = SW / 2, cy = SH * 0.55, R = 200 * k;
  const cY = Math.cos(tv.rot), sY = Math.sin(tv.rot), cX = Math.cos(tv.ax), sX = Math.sin(tv.ax);
  // wire globe behind the words
  g.save(); g.strokeStyle = `rgba(244,245,255,${0.14 * k})`; g.lineWidth = 1.5;
  for (let i = -2; i <= 2; i++) { const yy = i / 3, rr = Math.sqrt(1 - yy * yy); g.beginPath(); g.ellipse(cx, cy + (yy * cX) * R * 0.92, rr * R * 1.4, rr * R * 0.92 * Math.abs(sX) + 1, 0, 0, Math.PI * 2); g.stroke(); }
  for (let i = 0; i < 6; i++) { const a = tv.rot + (i * Math.PI) / 6; g.beginPath(); g.ellipse(cx, cy, Math.abs(Math.cos(a)) * R * 1.4 + 1, R * 0.92, 0, 0, Math.PI * 2); g.stroke(); }
  g.restore();
  const pts = WORDS.map((w) => {
    const [x, y, z] = w.p;
    const x1 = x * cY + z * sY, z1 = -x * sY + z * cY;
    const y1 = y * cX - z1 * sX, z2 = y * sX + z1 * cX;
    return { w, x: x1, y: y1, z: z2 };
  }).sort((a, b) => (a.w === hiW) - (b.w === hiW) || a.z - b.z);
  pts.forEach(({ w, x, y, z }, i) => {
    const d = (z + 1) / 2, hi = w === hiW, dim = tv.skillCat != null && w.ci !== tv.skillCat;
    const pop = Math.min(1, Math.max(0, k * 1.6 - (i / pts.length) * 0.6));
    const px = cx + x * R * 1.55, py = cy + y * R * 0.95;
    const focus = hiW || tv.skillCat != null;
    const size = hi ? 42 : (11 + d * d * 24) + (!dim && tv.skillCat != null ? 6 : 0);
    g.globalAlpha = pop * (hi ? 1 : dim ? 0.06 + d * 0.12 : d < 0.45 ? (focus ? 0.05 : 0.1) + d * 0.3 : 0.25 + d * 0.75 * (hiW ? 0.6 : 1));
    if (hi) {
      g.font = VT(size); const w2 = g.measureText(w.s).width + 24;
      g.fillStyle = "#e8c45a"; g.fillRect(px - w2 / 2, py - size * 0.78, w2, size * 1.02);
      g.fillStyle = "#16236e"; g.fillRect(px - w2 / 2, py + size * 0.24, w2, 4);
      g.font = VT(size); g.textAlign = "center"; g.fillStyle = "#16236e"; g.fillText(w.s, px, py);
    } else txt(g, (w.core ? "★" : "") + w.s, px, py, VT(size), "center", w.core ? "#ffe08a" : "#f4f5ff");
  });
  g.globalAlpha = 1;
  const c = tv.skillCat != null ? SKILLS[tv.skillCat] : null;
  txt(g, hiW ? `▸ ${hiW.s.toUpperCase()} · ${SKILLS[hiW.ci].cat.toUpperCase()}` : c ? `▸ ${c.cat.toUpperCase()} · ${c.items.length}` : "★ CORE STACK", 42, SH - 30, VT(32), "left", "#ffe08a");
  if (blinkOn) txt(g, "◀ 0 HOME", SW - 42, SH - 30, VT(32), "right");
}
function drawWork(g, now, blinkOn) {
  if (deck.state === "play" && deck.playing >= 0) {
    // the tape plays: a title card, then the highlights typed out under a VHS timecode
    const j = WORK[deck.playing], s = (now - deck.t0) / 1000;
    g.fillStyle = "rgba(6,10,40,.35)"; g.fillRect(0, 0, SW, SH);
    g.fillStyle = j.color; g.fillRect(0, 0, 14, SH);
    txt(g, "PLAY ▶", 44, 58, VT(38));
    txt(g, `TAPE ${String(deck.playing + 1).padStart(2, "0")} · SP`, SW - 44, 58, VT(34), "right");
    const k = easeOut(Math.min(1, s / 0.7));
    g.globalAlpha = k; g.fontStretch = "condensed";
    txt(g, j.co.toUpperCase(), 44 - (1 - k) * 40, 140, '900 76px "Archivo"', "left", "#f4f5ff", SW - 88);
    g.fontStretch = "normal";
    txt(g, `${j.role.toUpperCase()}`, 46, 182, VT(32), "left", "#ffe08a", SW - 92);
    txt(g, `${j.years}  ·  ${j.where.toUpperCase()}`, 46, 214, VT(30), "left", "rgba(244,245,255,.85)");
    g.globalAlpha = 1;
    g.fillStyle = "rgba(244,245,255,.5)"; g.fillRect(46, 232, SW - 92, 2);
    const lines = [];
    j.bullets.forEach((b) => wrap(g, b, VT(29), SW - 120).forEach((l, i) => lines.push((i ? "  " : "▸ ") + l)));
    if (s > 0.8) typed(g, lines, 46, 272, 29, 8, deck.t0 + 800, now, 75, VT(29));
    txt(g, tc(s), 44, SH - 26, VT(34));
    if (blinkOn) txt(g, "●REC", SW - 44, SH - 26, VT(30), "right", "#ff8a7a");
  } else {
    header(g, "CH 02  WORK", deck.state === "stop" ? "■ STOP" : deck.state === "load" ? "LOADING…" : "▲ EJECT");
    let y = 150;
    WORK.forEach((j, i) => {
      g.fillStyle = j.color; g.fillRect(42, y - 26, 10, 30);
      txt(g, `${j.tape}`, 66, y, VT(36));
      txt(g, j.years, SW - 42, y, VT(34), "right", "rgba(244,245,255,.85)");
      y += 52;
    });
    if (blinkOn) txt(g, deck.state === "stop" ? "▶ PICK A TAPE TO PLAY IT" : deck.state === "load" ? "▶ LOADING TAPE…" : "▲ EJECTING…", SW / 2, SH - 40, VT(36), "center", "#ffe08a");
  }
}
// The TV doubles as a modem terminal: it answers the phone's call and connects to ABIN·NET BBS, where the links live.
const ANSI = { bg: "#05060b", fg: "#c9cdd9", dim: "#6b7083", cyan: "#4fe3f0", mag: "#ff5ee0", yel: "#ffe24f", grn: "#5bff7f", red: "#ff5d4d", blue: "#5d7dff", white: "#ffffff" };
const term = { log: [], state: "idle", t0: 0 };
const termPrint = (text, color = ANSI.fg, delay = 0) => term.log.push({ at: performance.now() + delay, text, color });
const BBS_ROW0 = 262, BBS_ROWH = 33;
const callerNo = 1000 + Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1)) / 864e5) * 7;
function statusBar(g, now) {
  const s = Math.max(0, (now - term.t0) / 1000);
  const st = term.state === "bbs" ? `ONLINE │ ABIN·NET ${tc(s).slice(2)}` : term.state === "shake" ? "HANDSHAKE…" : term.state === "ring" ? "RING DETECT" : term.state === "down" ? "NO CARRIER" : "WAITING FOR CALL";
  g.fillStyle = "#d9dce6"; g.fillRect(0, SH - 40, SW, 40);
  g.font = VT(26); g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = "#05060b";
  g.fillText(` TERM 2.4 │ 28800 8N1 │ ANSI │ ${st}`, 14, SH - 12);
  if (term.state === "bbs") { g.textAlign = "right"; g.fillText("Q HANG UP ", SW - 10, SH - 12); }
}
function drawCall(g, now, blinkOn) {
  g.fillStyle = ANSI.bg; g.fillRect(0, 0, SW, SH);
  g.textBaseline = "alphabetic";
  if (term.state === "bbs") drawBBS(g, now, blinkOn);
  else {
    // the terminal log, streamed at modem speed, newest at the bottom
    const vis = term.log.filter((l) => l.at <= now).slice(-14);
    g.font = VT(30); g.textAlign = "left";
    vis.forEach((l, i) => {
      const n = Math.floor(((now - l.at) / 1000) * 260);
      g.fillStyle = l.color; g.fillText(l.text.slice(0, n), 34, 54 + i * 32);
    });
    if (blinkOn) { g.fillStyle = ANSI.fg; g.fillRect(34, 54 + vis.length * 32 - 24, 14, 26); }
    if (term.state === "ring") {
      // the line rings: rings pulse out from a handset glyph
      const s = (now - term.t0) / 1000;
      g.save(); g.translate(SW - 120, 150);
      for (let i = 0; i < 3; i++) { const r = ((s * 1.2 + i / 3) % 1) * 90; g.strokeStyle = `rgba(255,226,79,${1 - r / 90})`; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 26 + r, 0, 7); g.stroke(); }
      g.fillStyle = ANSI.yel; g.font = '900 46px "Archivo"'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("☎", 0, 3); g.restore();
      g.textBaseline = "alphabetic";
    }
  }
  statusBar(g, now);
}
function drawBBS(g, now, blinkOn) {
  const t = (now - term.t0) / 1000, show = (i) => t > i * 0.09; // lines arrive one after another, like over a modem
  // banner: big letters in an ANSI-style gradient with a hard drop shadow
  if (show(0)) {
    g.save(); g.font = '900 86px "Archivo"'; g.textAlign = "left";
    g.fillStyle = "#1b1f6b"; g.fillText("ABIN·NET", 40, 116);
    const grd = g.createLinearGradient(0, 40, 0, 112); grd.addColorStop(0, ANSI.cyan); grd.addColorStop(0.5, ANSI.blue); grd.addColorStop(1, ANSI.mag);
    g.fillStyle = grd; g.fillText("ABIN·NET", 34, 110);
    g.font = VT(34); g.fillStyle = ANSI.yel; g.textAlign = "right"; g.fillText("BBS", SW - 34, 66);
    g.fillStyle = ANSI.dim; g.font = VT(24); g.fillText("NODE 1 OF 1", SW - 34, 94); g.restore();
  }
  const line = (i, text, color, y) => { if (!show(i)) return; g.font = VT(26); g.textAlign = "left"; g.fillStyle = color; g.fillText(text, 34, y); };
  line(1, "THE BBS OF ABIN ABRAHAM · SR SOFTWARE ENGINEER · DUBAI", ANSI.yel, 150);
  line(2, "═".repeat(48), ANSI.cyan, 176);
  line(3, `WELCOME, CALLER #${callerNo}. CONNECTED AT 28800 BPS.`, ANSI.fg, 204);
  line(4, "MAIN MENU ─ PICK A LINE TO OPEN IT", ANSI.mag, 232);
  ONLINE.forEach(([n, , h], i) => {
    if (!show(5 + i)) return;
    const y = BBS_ROW0 + i * BBS_ROWH, sel = tv.sel === i;
    if (sel) { g.fillStyle = ANSI.cyan; g.fillRect(28, y - 25, SW - 56, BBS_ROWH - 2); }
    g.font = VT(29); g.textAlign = "left";
    g.fillStyle = sel ? ANSI.bg : ANSI.yel; g.fillText(`[${i + 1}]`, 36, y);
    g.fillStyle = sel ? ANSI.bg : ANSI.white; g.fillText(n.toUpperCase(), 88, y);
    g.fillStyle = sel ? ANSI.bg : ANSI.cyan; g.textAlign = "right"; g.fillText(h, SW - 36, y);
  });
  const after = 5 + ONLINE.length, yb = BBS_ROW0 + ONLINE.length * BBS_ROWH;
  line(after, "OPEN TO SENIOR BACKEND & CLOUD ROLES · IMMEDIATE JOINER", ANSI.grn, yb + 8);
  if (show(after + 1)) {
    g.font = VT(28); g.textAlign = "left"; g.fillStyle = ANSI.mag; g.fillText("COMMAND [1-6, Q]? ", 34, yb + 44);
    if (blinkOn) { g.fillStyle = ANSI.fg; g.fillRect(34 + g.measureText("COMMAND [1-6, Q]? ").width, yb + 22, 14, 26); }
  }
}
// which BBS menu line a point on the TV glass falls on (undoes the screen shader's barrel bend)
function bbsRow(uv) {
  if (!uv) return -1;
  let x = uv.x - 0.5, y = uv.y - 0.5; const r = x * x + y * y; x *= 1 + r * 0.1; y *= 1 + r * 0.1;
  const cy = (0.5 - y) * SH;
  for (let i = 0; i < ONLINE.length; i++) { const yy = BBS_ROW0 + i * BBS_ROWH; if (cy > yy - 27 && cy < yy + 7) return i; }
  return -1;
}
function openLink(i) {
  const [n, u] = ONLINE[i];
  tv.sel = i; sfx.click(1800); screenMat.uniforms.uStatic.value = 0.25;
  if (/^(mailto|tel):/.test(u)) location.href = u; else window.open(u, "_blank", "noopener");
  if (live) live.textContent = `Opening ${n}`;
}

await progress(86);

/* ================================================================== camera: views and flights */
const V = (p, t, fov = 38) => ({ p: new THREE.Vector3(...p), t: new THREE.Vector3(...t), fov });
function views() {
  const a = innerWidth / innerHeight, narrow = innerWidth < 720;
  const back = Math.pow(Math.max(1, 1.78 / a), 0.62);
  const home = V([0, 1.4 + (back - 1) * 0.12, 0.95 + 1.62 * back], [0, 1.2, -0.3]);
  const side = (obj, d, up = 0.05) => {
    const o = new THREE.Vector3(...obj), dx = narrow ? 0 : d * 0.19 * Math.min(1.5, Math.max(0.8, 1.78 / a));
    const dist = narrow ? d * back * 1.1 : d;
    return V([o.x + dx, o.y + up + 0.04, o.z + dist], [o.x + dx, o.y - (narrow ? dist * 0.2 : 0), o.z]);
  };
  return {
    home,
    zoom: V([0.02, DESK_Y + 0.31, 0.72 * Math.max(1, back * 0.9)], [0.02, DESK_Y + 0.3, -0.1]),
    about: side([-0.16, DESK_Y + 0.24, -0.14], 1.3),
    work: side([0.12, DESK_Y + 0.2, -0.08], 1.4, 0.16),
    projects: side([0.02, DESK_Y + 0.3, 0.06], 1.0),
    skills: side([0.02, DESK_Y + 0.3, 0.06], 0.95),
    bbs: side([0.02, DESK_Y + 0.3, 0.06], 0.95),
    online: narrow ? side([0.85, DESK_Y + 0.1, 0.02], 1.0, 0.3) : V([0.98, DESK_Y + 0.5, 0.8], [0.93, DESK_Y + 0.1, -0.02]),
  };
}
let VIEWS = views();
const cam = { from: null, to: VIEWS.home, t: 1, dur: 1.4, look: new THREE.Vector3(), pos: new THREE.Vector3() };
// the intro starts at the window, looking out over the city, and pulls back into the room
const intro = V([0.0, 1.62, -0.25], [0.15, 1.9, -9], 46);
camera.position.copy(intro.p); camera.lookAt(intro.t); camera.fov = intro.fov; camera.updateProjectionMatrix();
cam.pos.copy(intro.p); cam.look.copy(intro.t);
function fly(view, dur = 1.4) {
  cam.from = { p: cam.pos.clone(), t: cam.look.clone(), fov: camera.fov };
  cam.to = view; cam.t = 0; cam.dur = dur;
}

/* ================================================================== the deck: tapes in and out */
function playTape(i) {
  deck.chain = deck.chain.then(async () => {
    if (deck.playing === i) return;
    if (deck.playing >= 0) await eject();
    if (i >= 0 && page === "work") await insert(i);
  });
  return deck.chain;
}
async function insert(i) {
  const tp = tapes[i];
  tp.userData.busy = true; deck.state = "load"; tv.sel = i;
  sfx.click(700);
  const p0 = tp.position.clone(), r0 = tp.rotation.y;
  const lift = p0.clone().add(new THREE.Vector3(0, 0.05, 0.13));
  await tween(0.4, (k) => { const e = ease(k); tp.position.lerpVectors(p0, lift, e); tp.rotation.x = -0.3 * Math.sin(k * Math.PI); });
  const p1 = tp.position.clone(), front = SLOT.clone().add(new THREE.Vector3(0, 0, 0.0575 + 0.1));
  await tween(0.7, (k) => {
    const e = ease(k);
    tp.position.lerpVectors(p1, front, e); tp.position.y += Math.sin(k * Math.PI) * 0.1;
    tp.rotation.y = lerp(r0, 0, e); tp.rotation.z = Math.sin(k * Math.PI) * 0.35; tp.rotation.x = Math.sin(k * Math.PI * 2) * 0.15;
  });
  sfx.click(500);
  const p2 = tp.position.clone(), inside = SLOT.clone().add(new THREE.Vector3(0, 0, -0.064));
  await tween(0.5, (k) => tp.position.lerpVectors(p2, inside, k < 0.6 ? (k / 0.6) * 0.45 : 0.45 + easeOut((k - 0.6) / 0.4) * 0.55));
  sfx.clunk(); tp.visible = false;
  sfx.whirr();
  screenMat.uniforms.uTrack.value = 1; screenMat.uniforms.uStatic.value = 0.8;
  await wait(0.5);
  deck.playing = i; deck.state = "play"; deck.t0 = performance.now();
  const st = $("#deckst"); if (st) st.innerHTML = `<i class="rec"></i>NOW PLAYING · TAPE ${String(i + 1).padStart(2, "0")}`;
}
async function eject() {
  const i = deck.playing, tp = tapes[i];
  deck.state = "eject"; deck.playing = -1;
  sfx.whirr(0.6); sfx.clunk();
  screenMat.uniforms.uStatic.value = 1;
  tp.visible = true;
  const inside = tp.position.clone(), front = SLOT.clone().add(new THREE.Vector3(0, 0, 0.0575 + 0.08));
  await tween(0.45, (k) => tp.position.lerpVectors(inside, front, easeOut(k)));
  const p1 = tp.position.clone();
  await tween(0.65, (k) => {
    const e = ease(k), home = new THREE.Vector3(TAPE_BASE.x, stackY(i), TAPE_BASE.z);
    tp.position.lerpVectors(p1, home, e); tp.position.y += Math.sin(k * Math.PI) * 0.12;
    tp.rotation.y = lerp(0, tp.userData.ry, e); tp.rotation.z = -Math.sin(k * Math.PI) * 0.3;
  });
  tp.rotation.set(0, tp.userData.ry, 0);
  tp.userData.busy = false;
  sfx.click(500);
  deck.state = "stop";
}

/* ================================================================== the phone: rings, then picks up */
async function ringPhone() {
  if (phone.state !== "idle") return;
  phone.state = "ringing"; phone.ring0 = clock.elapsedTime;
  term.log = []; term.state = "idle"; term.t0 = performance.now();
  tv.call = "term"; tv.sel = -1; screenMat.uniforms.uStatic.value = 1;
  termPrint("TERM 2.4  (C) 1996 ABIN-NET  HOST MODE", ANSI.cyan, 0);
  termPrint("ATS0=2", ANSI.fg, 250);
  termPrint("OK", ANSI.grn, 520);
  termPrint("WAITING FOR CALLER…", ANSI.dim, 700);
  setTimeout(() => { if (phone.state === "ringing") { term.state = "ring"; term.t0 = performance.now(); } }, 850);
  termPrint("RING", ANSI.yel, 900); termPrint("RING", ANSI.yel, 2500);
  sfx.ring(0.9); sfx.ring(2.5);
  setCallStatus("ring");
  await sleep(3.7);
  if (phone.state !== "ringing") return;
  phone.state = "lifting";
  sfx.pickup();
  const p0 = handset.position.clone(), q0 = handset.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(LIFT.r);
  await tween(0.9, (k) => { const e = ease(k); handset.position.lerpVectors(p0, LIFT.p, e); handset.position.y += Math.sin(k * Math.PI) * 0.04; handset.quaternion.slerpQuaternions(q0, q1, e); buildCord(); });
  if (phone.state !== "lifting") return;
  phone.state = "lifted"; phone.t0 = clock.elapsedTime;
  // the modem answers on the second ring; the camera leaves the phone for the terminal
  term.state = "shake"; setCallStatus("shake");
  termPrint("ATA", ANSI.fg, 0);
  sfx.modem();
  if (page === "online") fly(VIEWS.bbs, 1.6);
  [["CARRIER 28800", 700], ["PROTOCOL: LAP-M", 1500], ["COMPRESSION: V.42BIS", 2100], ["CONNECT 28800/ARQ/V34/LAPM/V42BIS", 3000]].forEach(([l, d], i) => termPrint(l, i === 3 ? ANSI.white : ANSI.fg, d));
  await sleep(3.9);
  if (phone.state !== "lifted" || term.state !== "shake") return;
  term.state = "bbs"; term.t0 = performance.now(); screenMat.uniforms.uStatic.value = 0.7;
  setCallStatus("bbs");
}
async function hangUp() {
  if (phone.state === "idle" || phone.state === "down") return;
  const wasUp = phone.state !== "ringing";
  phone.state = "down"; tv.call = null; term.state = "idle";
  if (wasUp) {
    const p0 = handset.position.clone(), q0 = handset.quaternion.clone(), q1 = new THREE.Quaternion();
    await tween(0.6, (k) => { const e = ease(k); handset.position.lerpVectors(p0, REST.p, e); handset.quaternion.slerpQuaternions(q0, q1, e); buildCord(); });
    sfx.hangup();
  }
  handset.position.copy(REST.p); handset.quaternion.identity(); phoneBody.rotation.set(0, 0, 0); buildCord();
  phone.state = "idle";
}
// Q / the card's button: the terminal hangs up on screen (+++ ATH0, NO CARRIER), then back to the desk
async function hangUpBBS() {
  if (page !== "online" || term.state === "down") return;
  term.state = "down"; tv.call = "term"; term.log = term.log.filter((l) => l.at <= performance.now());
  termPrint("+++", ANSI.fg, 0); termPrint("ATH0", ANSI.fg, 300); termPrint("NO CARRIER", ANSI.red, 650);
  sfx.click(700); setCallStatus("down");
  await sleep(1.5);
  if (page === "online") go("home");
}
function setCallStatus(s) {
  const el = $("#callst"); if (!el) return;
  el.parentElement.classList.toggle("open", s === "shake" || s === "bbs");
  el.textContent = { ring: "RINGING… AUTO-ANSWER", shake: "HANDSHAKE · 28800 BPS", bbs: "CONNECTED · ABIN·NET", down: "NO CARRIER" }[s] || "RINGING…";
}

/* ================================================================== pages: routing, cards */
const panel = $("#panel"), pBody = $("#p-body"), pTitle = $("#p-title"), pCh = $("#p-ch"), unzoom = $("#unzoom"), live = $("#live");
let page = "home", zoomed = false;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ext = (u) => (/^https?:|\.pdf$/.test(u) ? ' target="_blank" rel="noopener"' : "");
function cardHTML(pg, sel) {
  if (pg === "about") {
    return `<figure class="polaroid"><img src="${SITE.photo}" alt="Abin Abraham"><figcaption>Abin · Dubai</figcaption></figure>
      <div class="stats">${STATS.map(([n, s, l]) => `<div><b data-count="${n}" data-suf="${s}">0${s}</b><span>${esc(l)}</span></div>`).join("")}</div>
      ${ABOUT.map((p) => `<p>${esc(p)}</p>`).join("")}
      <div class="sec">WHAT I DO</div>
      <div class="svc">${SERVICES.map(([t, d]) => `<div><h4>${esc(t)}</h4><p>${esc(d)}</p></div>`).join("")}</div>
      <div class="sec">INDUSTRIES</div><div class="chips">${INDUSTRIES.map((s) => `<span>${esc(s)}</span>`).join("")}</div>
      <div class="cta"><a class="btn" href="${SITE.resume}" target="_blank" rel="noopener">↓ Download CV</a><a class="btn alt" href="#online" data-go="online">☎ Call me</a></div>
      <div class="sign">— Abin</div>`;
  }
  if (pg === "work") {
    const d = sel >= 0 ? WORK[sel] : null;
    return (d ? `<div class="detail" style="--tape:${d.color}"><div class="deck" id="deckst">${deck.playing === sel ? `<i class="rec"></i>NOW PLAYING · TAPE ${String(sel + 1).padStart(2, "0")}` : "▶ LOADING TAPE…"}</div><h3>${esc(d.co)}</h3><div class="m">${esc(d.role)} · ${esc(d.years)} · ${esc(d.where)}</div><ul class="bul">${d.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul></div>`
      : `<p class="lead">Every tape on the desk is a job. Pick one and it goes in the deck.</p>`) +
      `<ul class="list">${WORK.map((j, i) => `<li><button data-sel="${i}" aria-pressed="${i === sel}" style="--tape:${j.color}"><span class="n">${String(i + 1).padStart(2, "0")}</span><span class="t">${esc(j.co)}</span><span class="m">${esc(j.years)} · ${esc(j.role)}</span></button></li>`).join("")}</ul>`;
  }
  if (pg === "projects") {
    const d = sel >= 0 ? PROJECTS[sel] : null;
    return (d ? `<div class="detail"><h3>${esc(d.t)}</h3><div class="m">${esc(d.tag)}</div><p>${esc(d.text)}</p><div class="chips">${d.stack.split(" · ").map((s) => `<span>${esc(s)}</span>`).join("")}</div></div>` : `<p class="lead">Selected work, on channel 3. Pick one to watch it on the TV.</p>`) +
      `<ul class="list">${PROJECTS.map((p, i) => `<li><button data-sel="${i}" aria-pressed="${i === sel}"><span class="n">${String(i + 1).padStart(2, "0")}</span><span class="t">${esc(p.t)}</span><span class="m">${esc(p.tag)}</span></button></li>`).join("")}</ul>`;
  }
  if (pg === "skills") {
    const all = SKILLS.flatMap((c) => c.items), chip = (s, i) => `<span data-s="${esc(s)}" class="${CORE.includes(s) ? "core" : ""}" style="--d:${i * 35}ms">${CORE.includes(s) ? "★ " : ""}${esc(s)}</span>`;
    return `<p class="lead">${all.length} skills across ${SKILLS.length} areas. Hover one to find it on the TV.</p>
      <div class="marq" aria-hidden="true"><div>${[...all, ...all].map((s) => `<span>${esc(s)}</span>`).join("<i>✦</i>")}</div></div>
      <div class="sk-tabs" role="tablist"><button data-f="-1" aria-pressed="true">ALL</button>${SKILLS.map((c, i) => `<button data-f="${i}" aria-pressed="false">${c.tag}</button>`).join("")}</div>
      <section class="sk-cat sk-core" data-c="core"><div class="sec"><b>★</b> CORE STACK <em>${CORE.length}</em></div><div class="chips">${CORE.map(chip).join("")}</div></section>
      ${SKILLS.map((c, i) => `<section class="sk-cat" data-c="${i}"><div class="sec"><b>${String(i + 1).padStart(2, "0")}</b> ${esc(c.cat.toUpperCase())} <em>${c.items.length}</em></div><div class="chips">${c.items.map(chip).join("")}</div></section>`).join("")}`;
  }
  if (pg === "online") {
    return `<div class="call"><i></i><b id="callst">RINGING…</b><span class="waves"><s></s><s></s><s></s></span></div>
      <div class="cta"><a class="btn" href="${SITE.phoneHref}">☎ ${esc(SITE.phone)}</a><a class="btn alt" href="mailto:${SITE.email}">✉ Email me</a><button type="button" class="btn alt" data-hang>⏏ Hang up</button></div>
      <p class="bbs-hint">The TV is a modem on auto-answer. Once it connects to <b>ABIN·NET BBS</b>, press <kbd>1</kbd>–<kbd>6</kbd> or click a line on the screen to open it, <kbd>Q</kbd> to hang up.</p>
      <ul class="list">${ONLINE.map(([n, u, h], i) => `<li><a class="row" href="${u}"${ext(u)} data-sel="${i}"><span class="n">${String(i + 1).padStart(2, "0")}</span><span class="t">${esc(n)}</span><span class="m">${esc(h)}</span></a></li>`).join("")}</ul>
      <p style="margin-top:12px">Based in ${esc(SITE.place)}. ${esc(SITE.availability)}.</p>`;
  }
  return "";
}
function countUp() {
  pBody.querySelectorAll("[data-count]").forEach((el, k) => {
    const n = +el.dataset.count, suf = el.dataset.suf, t0 = performance.now() + 250 + k * 120;
    const step = (now) => { const x = Math.max(0, Math.min(1, (now - t0) / 1100)); el.textContent = Math.round(easeOut(x) * n) + suf; if (x < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
function go(pg, opts = {}) {
  $("#tip").hidden = true;
  if (!PAGES[pg] && pg !== "home") pg = "home";
  const changed = pg !== page;
  const sel = opts.sel ?? -1;
  if (changed && page === "online") hangUp();
  if (changed && page === "work") playTape(-1);
  page = pg; zoomed = false;
  if (changed || sel !== tv.sel) { screenMat.uniforms.uStatic.value = 1; sfx.static(); }
  sfx.click(pg === "home" ? 800 : 1300);
  tv.page = pg; tv.sel = sel; tv.typeT0 = performance.now() + 350;
  if (changed) { tv.skillCat = null; tv.skillHi = null; tv.pin = null; }
  document.querySelectorAll("nav.menu a").forEach((a) => (a.dataset.page === pg ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  if (pg === "home") {
    panel.hidden = true; unzoom.hidden = true;
    fly(VIEWS.home);
    if (!opts.pop && location.hash) history.pushState(null, "", location.pathname + location.search);
    document.title = SITE.name;
    return;
  }
  pTitle.textContent = PAGES[pg].title; pCh.textContent = PAGES[pg].ch;
  pBody.innerHTML = cardHTML(pg, sel);
  pBody.classList.remove("in"); void pBody.offsetWidth; pBody.classList.add("in");
  if (!opts.keepScroll) pBody.scrollTop = 0;
  panel.hidden = false; unzoom.hidden = false;
  if (changed || !opts.keepScroll) fly(VIEWS[pg]);
  if (!opts.pop && location.hash !== "#" + pg) history.pushState(null, "", "#" + pg);
  document.title = `${PAGES[pg].title} · ${SITE.name}`;
  live.textContent = PAGES[pg].title;
  if (pg === "about") countUp();
  if (pg === "work") playTape(sel);
  if (pg === "online") { if (phone.state === "idle") ringPhone(); else setCallStatus(term.state === "bbs" ? "bbs" : term.state === "shake" ? "shake" : "ring"); }
}
pBody.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-sel]");
  if (b) { const i = +b.dataset.sel; go(page, { sel: i === tv.sel ? -1 : i, keepScroll: true }); return; }
  if (e.target.closest("[data-hang]")) { if (term.state === "bbs" || term.state === "shake") hangUpBBS(); else go("home"); return; }
  const g = e.target.closest("[data-go]");
  if (g) { e.preventDefault(); go(g.dataset.go); return; }
  const f = e.target.closest("button[data-f]");
  if (f) {
    const k = +f.dataset.f; tv.skillCat = k < 0 ? null : k; tv.skillHi = null; sfx.click(1500); screenMat.uniforms.uStatic.value = 0.35;
    pBody.querySelectorAll("button[data-f]").forEach((b) => b.setAttribute("aria-pressed", String(b === f)));
    pBody.querySelectorAll(".sk-cat").forEach((sec) => (sec.hidden = k >= 0 && sec.dataset.c !== String(k)));
    return;
  }
  const c = e.target.closest("span[data-s]");
  if (c) { tv.pin = tv.pin === c.dataset.s ? null : c.dataset.s; tv.skillHi = tv.pin; pBody.querySelectorAll("span[data-s]").forEach((x) => x.classList.toggle("on", x.dataset.s === tv.pin)); sfx.click(2000); }
});
pBody.addEventListener("mouseover", (e) => { const c = e.target.closest("span[data-s]"); if (c && page === "skills") tv.skillHi = c.dataset.s; });
pBody.addEventListener("mouseout", (e) => { const c = e.target.closest("span[data-s]"); if (c && page === "skills") tv.skillHi = tv.pin || null; });
pBody.addEventListener("mouseover", (e) => { const r = e.target.closest("a.row[data-sel]"); if (r && page === "online") tv.sel = +r.dataset.sel; });
$("#p-close").onclick = () => go("home");
unzoom.onclick = () => go("home");
$("#home-link").onclick = () => go("home");
document.querySelectorAll("nav.menu a").forEach((a) => (a.onclick = (e) => { e.preventDefault(); go(a.dataset.page); }));
function toggleZoom() {
  if (zoomed) { go("home"); return; }
  if (page === "online") hangUp();
  if (page === "work") playTape(-1);
  zoomed = true; page = "home"; panel.hidden = true; unzoom.hidden = false;
  tv.page = "home"; tv.sel = -1; screenMat.uniforms.uStatic.value = 0.6; sfx.click(1000);
  document.querySelectorAll("nav.menu a").forEach((a) => a.removeAttribute("aria-current"));
  fly(VIEWS.zoom, 1.2);
}
addEventListener("popstate", () => { const h = location.hash.slice(1); go(PAGES[h] ? h : "home", { pop: true }); });

/* ================================================================== pointer, keys */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), par = new THREE.Vector2(), parT = new THREE.Vector2();
const tipEl = $("#tip");
let hover = null, entered = false, pickUV = null;
function pick(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  for (const h of ray.intersectObjects(hits, false)) {
    let o = h.object, vis = true;
    while (o) { if (!o.visible) { vis = false; break; } o = o.parent; }
    if (vis) { pickUV = h.uv; return h.object.userData.hot; }
  }
  pickUV = null;
  return null;
}
canvas.addEventListener("pointermove", (e) => {
  parT.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  if (!entered || e.pointerType === "touch") return;
  const h = pick(e.clientX, e.clientY);
  if (h !== hover) { hover = h; canvas.classList.toggle("hover", !!h); if (h) sfx.click(2400); }
  let label = h && h.userData.label;
  if (h && h === screen.userData.hot && term.state === "bbs" && page === "online") { const r = bbsRow(pickUV); if (r >= 0 && tv.sel !== r) { tv.sel = r; sfx.click(2600); } label = r >= 0 ? `OPEN ${ONLINE[r][0].toUpperCase()} ↗` : "PICK A LINE · 1–6"; }
  if (h) { tipEl.hidden = false; tipEl.textContent = label; tipEl.style.left = e.clientX + "px"; tipEl.style.top = e.clientY + "px"; }
  else tipEl.hidden = true;
});
canvas.addEventListener("pointerleave", () => { hover = null; tipEl.hidden = true; canvas.classList.remove("hover"); });
canvas.addEventListener("click", (e) => {
  if (!entered) return;
  const h = pick(e.clientX, e.clientY);
  if (h && h === screen.userData.hot && term.state === "bbs" && page === "online") { const r = bbsRow(pickUV); if (r >= 0) openLink(r); return; }
  if (h) { tipEl.hidden = true; h.userData.act(); }
});
addEventListener("keydown", (e) => {
  if (!entered || e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (page === "online" && term.state === "bbs") {
    if (k >= "1" && k <= String(ONLINE.length)) { openLink(+k - 1); return; }
    if (k === "q") { hangUpBBS(); return; }
    if (k === "arrowdown" || k === "arrowup") { tv.sel = (Math.max(-1, tv.sel) + (k === "arrowdown" ? 1 : ONLINE.length - 1) + (tv.sel < 0 && k === "arrowup" ? 1 : 0)) % ONLINE.length; sfx.click(2600); e.preventDefault(); return; }
    if (k === "enter" && tv.sel >= 0) { openLink(tv.sel); return; }
  }
  if (k >= "1" && k <= "5") go(btnPages[+k - 1]);
  else if (k === "0" || k === "escape") go("home");
  else if (k === "z") toggleZoom();
  else if (k === "l") setLamp(!lampOn);
  else if (k === "m") setSound(!sfx.on);
  else if ((k === "arrowdown" || k === "arrowup") && (page === "work" || page === "projects")) {
    const n = page === "work" ? WORK.length : PROJECTS.length, d = k === "arrowdown" ? 1 : -1;
    go(page, { sel: (Math.max(-1, tv.sel) + d + n) % n, keepScroll: true }); e.preventDefault();
  }
});
const soundBtn = $("#sound"), gateSnd = $("#gate-sound");
let wantSound = true;
try { wantSound = localStorage.getItem("aa.sound") !== "off"; } catch (e) {}
function paintSound(v) {
  soundBtn.setAttribute("aria-pressed", String(v)); soundBtn.querySelector("span").textContent = v ? "SOUND ON" : "SOUND OFF";
  gateSnd.classList.toggle("on", v); gateSnd.setAttribute("aria-checked", String(v));
}
function setSound(v) { sfx.set(v); wantSound = v; paintSound(v); try { localStorage.setItem("aa.sound", v ? "on" : "off"); } catch (e) {} }
paintSound(wantSound);
soundBtn.onclick = () => setSound(!sfx.on);
gateSnd.onclick = (e) => { e.stopPropagation(); wantSound = !wantSound; paintSound(wantSound); try { localStorage.setItem("aa.sound", wantSound ? "on" : "off"); } catch (er) {} };

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h); bloom.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  VIEWS = views();
  if (entered) { cam.to = VIEWS[zoomed ? "zoom" : page === "online" && phone.state === "lifted" ? "bbs" : page] || VIEWS.home; if (cam.t >= 1) { cam.pos.copy(cam.to.p); cam.look.copy(cam.to.t); } }
}
addEventListener("resize", resize);

/* ================================================================== the loop */
const clock = new THREE.Clock();
let lastScreen = 0, lastVCR = 0, running = true;
const tmpP = new THREE.Vector3(), tmpT = new THREE.Vector3();
function frame(now) {
  if (!running) return;
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;

  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t = Math.min(1, tw.t + dt / tw.dur); tw.fn(tw.t);
    if (tw.t >= 1) { tweens.splice(i, 1); tw.res(); }
  }

  // camera flight, pointer parallax, and a slow handheld drift
  if (cam.t < 1) {
    cam.t = Math.min(1, cam.t + dt / cam.dur);
    const k = ease(cam.t);
    cam.pos.lerpVectors(cam.from.p, cam.to.p, k); cam.look.lerpVectors(cam.from.t, cam.to.t, k);
    camera.fov = lerp(cam.from.fov, cam.to.fov, k); camera.updateProjectionMatrix();
  }
  par.lerp(parT, 1 - Math.pow(0.001, dt));
  const amt = page === "home" && !zoomed ? 0.07 : 0.015;
  tmpP.copy(cam.pos); tmpP.x += par.x * amt + Math.sin(t * 0.21) * 0.006; tmpP.y += -par.y * amt * 0.6 + Math.sin(t * 0.33) * 0.004;
  tmpT.copy(cam.look); tmpT.x += par.x * amt * 0.25;
  camera.position.copy(tmpP); camera.lookAt(tmpT);

  // weather: rain, lightning, thunder
  const p = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) {
    const o = i * 6, d = rainSpeed[i] * dt;
    p[o + 1] -= d; p[o + 4] -= d; p[o] -= d * 0.06; p[o + 3] -= d * 0.06;
    if (p[o + 4] < -1.2) { p[o + 1] += 7.5; p[o + 4] += 7.5; p[o] += 0.45; p[o + 3] += 0.45; }
  }
  rainGeo.attributes.position.needsUpdate = true;
  glassMat.uniforms.uTime.value = t;
  if (entered && t > storm.next) {
    storm.t = t; storm.next = t + 14 + Math.random() * 16;
    bolt.position.x = (Math.random() - 0.5) * 6; bolt.scale.x = Math.random() < 0.5 ? -1 : 1;
    sfx.thunder(0.6 + Math.random() * 1.4);
  }
  const ls = t - storm.t;
  storm.f = ls >= 0 && ls < 0.9 ? Math.max(0, (ls < 0.08 ? 1 : ls < 0.16 ? 0.25 : ls < 0.26 ? 0.85 : 0) * 1, Math.exp(-ls * 6) * 0.35) : 0;
  cityMat.color.setScalar(1 + storm.f * 1.6);
  bolt.material.opacity = ls >= 0 && ls < 0.3 ? storm.f : 0;
  glassMat.uniforms.uFlash.value = storm.f;
  winLight.intensity = 1.5 + storm.f * 7;

  // the city lives: metro, plane, neon, the tower's light
  if (t > trainNext) { train.position.x += dt * 2.2; if (train.position.x > 12) { train.position.x = -12; trainNext = t + 10 + Math.random() * 14; } }
  planeG.position.x += dt * 0.28; if (planeG.position.x > 9) planeG.position.x = -9;
  planeRed.visible = t % 1.4 < 0.15; planeWhite.visible = (t + 0.7) % 1.4 < 0.08;
  neons[0].material.opacity = Math.sin(t * 31) > 0.97 || (t % 7 > 6.7 && t % 7 < 6.85) ? 0.25 : 1;
  neons[1].material.opacity = 0.85 + Math.sin(t * 2.3) * 0.15;
  tip.visible = t % 1.6 < 0.35;

  // TV and deck
  if (now - lastScreen > 50) { drawScreen(now); lastScreen = now; }
  const su = screenMat.uniforms;
  su.uTime.value = t; su.uStatic.value = Math.max(0, su.uStatic.value - dt * 3.2); su.uTrack.value = Math.max(0, su.uTrack.value - dt * 0.9);
  tvLight.intensity = 0.8 + Math.sin(t * 9) * 0.04 + Math.sin(t * 23.7) * 0.03 + su.uStatic.value * 0.6 + storm.f * 0.3;
  if (now - lastVCR > 250) { drawVCR(now); lastVCR = now; }

  // tapes: hover slides one out, the stack settles when one leaves it
  tapes.forEach((tp, i) => {
    if (tp.userData.busy) return;
    const target = hover === tp ? 1 : 0;
    tp.userData.out += (target - tp.userData.out) * Math.min(1, dt * 10);
    tp.position.z = TAPE_BASE.z + tp.userData.out * 0.05;
    tp.position.y += (stackY(i) - tp.position.y) * Math.min(1, dt * 12);
  });
  monButtons.forEach((b, i) => {
    const on = btnPages[i] === page || hover === b;
    b.material.emissive.setRGB(on ? 0.5 : 0, on ? 0.6 : 0, on ? 1.2 : 0);
    b.position.z = 0.214 - (btnPages[i] === page ? 0.004 : 0);
  });
  lifts.forEach((o) => {
    o.userData.h += ((hover === o ? 1 : 0) - o.userData.h) * Math.min(1, dt * 10);
    o.position.y = o.userData.y0 + o.userData.h * 0.012;
    o.scale.setScalar(o.userData.s0 * (1 + o.userData.h * 0.03));
  });

  // the phone rings: the handset rattles in its cradle
  if (phone.state === "ringing") {
    const rt = t - phone.ring0, on = rt % 1.6 < 1.0;
    handset.position.set(REST.p.x, REST.p.y + (on ? Math.abs(Math.sin(rt * 62)) * 0.006 : 0), REST.p.z);
    handset.rotation.set(0, 0, on ? Math.sin(rt * 90) * 0.05 : 0);
    phoneBody.rotation.z = on ? Math.sin(rt * 70) * 0.012 : 0;
    dial.rotation.y += on ? dt * 0.4 : 0;
  } else if (phone.state === "lifted") {
    handset.position.set(LIFT.p.x, LIFT.p.y + Math.sin((t - phone.t0) * 2) * 0.006, LIFT.p.z);
    handset.rotation.set(LIFT.r.x, LIFT.r.y + Math.sin((t - phone.t0) * 0.8) * 0.08, LIFT.r.z);
    if (Math.floor(t * 20) % 3 === 0) buildCord();
  }

  // the lamp, its dust, the plant, the curtains, the steam
  const lk = lampOn ? lampK * (0.985 + Math.sin(t * 13) * 0.008 + Math.sin(t * 31) * 0.007) : 0;
  lampLight.intensity = 7 * lk; lampFill.intensity = 1.1 * lk;
  bulbMat.color.setRGB(0.15 + 5.85 * lk, 0.13 + 4.07 * lk, 0.1 + 2.3 * lk);
  shadeIn.material.color.setRGB(0.05 + 1.55 * lk, 0.04 + 0.86 * lk, 0.03 + 0.47 * lk);
  dust.material.opacity = 0.55 * lk;
  const dp = dustGeo.attributes.position.array;
  for (let i = 0; i < DUST_N; i++) {
    const s = dustSeed[i];
    dp[i * 3] += Math.sin(t * 0.3 + s) * dt * 0.006; dp[i * 3 + 1] += (Math.sin(t * 0.2 + s * 2) * 0.5 - 0.15) * dt * 0.012; dp[i * 3 + 2] += Math.cos(t * 0.25 + s) * dt * 0.006;
    if (dp[i * 3 + 1] < DESK_Y + 0.01) dp[i * 3 + 1] = DESK_Y + 0.46;
  }
  dustGeo.attributes.position.needsUpdate = true;
  leaves.forEach((s) => (s.rotation.z = s.userData.tilt + Math.sin(t * 0.8 + s.userData.phase) * 0.025));
  if (Math.floor(t * 30) % 2 === 0) billow(t);
  steam.forEach((s) => {
    s.userData.t = (s.userData.t + dt * 0.22) % 1;
    const k = s.userData.t;
    s.position.set(mug.position.x + Math.sin(k * 6 + s.id) * 0.012, DESK_Y + 0.1 + k * 0.16, mug.position.z);
    s.scale.setScalar(0.6 + k * 1.3);
    s.material.opacity = Math.sin(k * Math.PI) * 0.22;
    s.quaternion.copy(camera.quaternion);
  });

  grain.uniforms.uTime.value = t;
  composer.render(dt);
}

/* ================================================================== boot: compile, then wait at the gate */
drawScreen(performance.now());
await progress(93);
renderer.compile(scene, camera);
composer.render(0.016);
await progress(100);
osd.classList.add("enter");
const enterBtn = $("#enter");
enterBtn.hidden = false;
enterBtn.focus({ preventScroll: true });
requestAnimationFrame(frame);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) running = false;
  else if (!running) { running = true; clock.getDelta(); requestAnimationFrame(frame); }
});
function enter() {
  if (entered) return;
  entered = true;
  enterBtn.hidden = true;
  setSound(wantSound);
  sfx.static(0.45);
  osd.classList.add("out");
  canvas.classList.add("ready");
  document.body.classList.add("in");
  setTimeout(() => osd.classList.add("gone"), 1100);
  storm.next = clock.elapsedTime + 2.6; // a flash over the city as the room comes in
  const h = location.hash.slice(1);
  fly(VIEWS.home, 3.4);
  if (PAGES[h]) setTimeout(() => go(h, { pop: true }), 3000);
  screenMat.uniforms.uStatic.value = 1;
}
enterBtn.addEventListener("click", enter);
addEventListener("keydown", (e) => { if (!entered && (e.key === "Enter" || e.key === " ") && e.target !== gateSnd) { e.preventDefault(); enter(); } });

// for headless screenshots: ?enter=1 skips the gate, ?fast=1 skips the intro flight
if (/[?&]enter=1\b/.test(location.search)) {
  wantSound = false; enter();
  if (/[?&]fast=1\b/.test(location.search)) { cam.t = 1; cam.pos.copy(VIEWS.home.p); cam.look.copy(VIEWS.home.t); camera.fov = 38; camera.updateProjectionMatrix(); }
}
