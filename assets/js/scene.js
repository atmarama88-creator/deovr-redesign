/* ============================================================
   DeoVR redesign — immersive WebGL scene
   Three.js (ESM). Floating video panels + particle field + fog + bloom.
   Camera drifts along the tunnel with scroll; subtle mouse parallax.
   Fully guarded: any failure leaves the CSS / 2D-canvas fallback intact.
   ============================================================ */
import * as THREE from "three";

const mount = document.getElementById("webgl");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// shared input bus written by main.js
window.__deo = window.__deo || { scroll: 0, mx: 0, my: 0 };

function supportsWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
  } catch (e) { return false; }
}

async function init() {
  if (!mount || !supportsWebGL()) return;

  const W = () => window.innerWidth;
  const H = () => window.innerHeight;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W(), H());
  renderer.setClearColor(0x05060b, 0);
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x06070e, 0.05);

  const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 120);
  camera.position.set(0, 0, 7);

  // ---- procedural "video panel" textures ----
  const palettes = [
    ["#5b7cfa", "#9a6cf0"],
    ["#9a6cf0", "#e87bb6"],
    ["#e87bb6", "#ffb088"],
    ["#5b7cfa", "#e87bb6"],
    ["#9a6cf0", "#ffb088"]
  ];
  function panelTexture(i) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 160;
    const g = c.getContext("2d");
    const p = palettes[i % palettes.length];
    const grd = g.createLinearGradient(0, 0, 256, 160);
    grd.addColorStop(0, p[0]); grd.addColorStop(1, p[1]);
    g.fillStyle = "#0a0b14"; g.fillRect(0, 0, 256, 160);
    g.globalAlpha = 0.92; g.fillStyle = grd; g.fillRect(6, 6, 244, 148);
    g.globalAlpha = 1;
    // soft vignette
    const v = g.createRadialGradient(128, 80, 20, 128, 80, 150);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.45)");
    g.fillStyle = v; g.fillRect(6, 6, 244, 148);
    // play glyph
    g.fillStyle = "rgba(255,255,255,.92)";
    g.beginPath(); g.moveTo(112, 56); g.lineTo(112, 104); g.lineTo(152, 80); g.closePath(); g.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ---- floating panels arranged down a drifting tunnel ----
  const panels = new THREE.Group();
  scene.add(panels);
  const COUNT = 26;
  for (let i = 0; i < COUNT; i++) {
    const tex = panelTexture(i);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.96, side: THREE.DoubleSide });
    const w = 1.4 + Math.random() * 1.6;
    const geo = new THREE.PlaneGeometry(w, w * 0.62);
    const m = new THREE.Mesh(geo, mat);
    const ang = Math.random() * Math.PI * 2;
    const rad = 2.4 + Math.random() * 3.4;
    m.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.7, -i * 1.7 - Math.random() * 1.2);
    m.rotation.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.4);
    m.userData.spin = (Math.random() - 0.5) * 0.12;
    m.userData.bob = Math.random() * Math.PI * 2;
    panels.add(m);
  }

  // ---- central glowing "lens" ----
  const lens = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.15, 1),
    new THREE.MeshBasicMaterial({ color: 0x9a6cf0, wireframe: true, transparent: true, opacity: 0.55 })
  );
  lens.position.set(0, 0, -2);
  scene.add(lens);

  // ---- particle starfield ----
  const pCount = Math.min(1600, Math.floor((W() * H()) / 1400));
  const pos = new Float32Array(pCount * 3);
  const col = new Float32Array(pCount * 3);
  const tints = [[0.36, 0.49, 0.98], [0.6, 0.42, 0.94], [0.91, 0.48, 0.71], [1, 0.69, 0.53]];
  for (let i = 0; i < pCount; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 24;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 16;
    pos[i * 3 + 2] = -Math.random() * 60 + 6;
    const t = tints[(Math.random() * tints.length) | 0];
    col[i * 3] = t[0]; col[i * 3 + 1] = t[1]; col[i * 3 + 2] = t[2];
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 0.05, vertexColors: true, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  scene.add(particles);

  // ---- optional bloom post-processing (degrades to plain render) ----
  let composer = null;
  try {
    const { EffectComposer } = await import("three/addons/postprocessing/EffectComposer.js");
    const { RenderPass } = await import("three/addons/postprocessing/RenderPass.js");
    const { UnrealBloomPass } = await import("three/addons/postprocessing/UnrealBloomPass.js");
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(W(), H()), 0.9, 0.75, 0.2);
    composer.addPass(bloom);
    composer.setSize(W(), H());
    composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  } catch (e) {
    composer = null; // plain render fallback
  }

  // success → hand the background over from the 2D fallback to WebGL
  mount.classList.add("on");
  const fallback = document.getElementById("bg-canvas");
  if (fallback) fallback.style.opacity = "0";

  // ---- interaction + render loop ----
  let mx = 0, my = 0, scroll = 0;
  function render() {
    const d = window.__deo;
    scroll += (d.scroll - scroll) * 0.06;
    mx += (d.mx - mx) * 0.05;
    my += (d.my - my) * 0.05;

    // camera flies down the tunnel with scroll, parallax with mouse
    camera.position.z = 7 - scroll * 34;
    camera.position.x += (mx * 1.6 - camera.position.x) * 0.06;
    camera.position.y += (-my * 1.1 - camera.position.y) * 0.06;
    camera.lookAt(0, 0, camera.position.z - 6);

    const t = performance.now() * 0.001;
    panels.children.forEach((m, i) => {
      m.rotation.z += m.userData.spin * 0.01;
      m.position.y += Math.sin(t + m.userData.bob) * 0.0016;
    });
    lens.rotation.x = t * 0.15; lens.rotation.y = t * 0.2;
    lens.position.z = camera.position.z - 9;
    particles.rotation.z = t * 0.01;

    if (composer) composer.render(); else renderer.render(scene, camera);
  }

  let raf;
  function loop() { raf = requestAnimationFrame(loop); render(); }
  if (reduce) { render(); } else { loop(); }

  window.addEventListener("resize", () => {
    camera.aspect = W() / H(); camera.updateProjectionMatrix();
    renderer.setSize(W(), H());
    if (composer) composer.setSize(W(), H());
  });
  document.addEventListener("visibilitychange", () => {
    if (reduce) return;
    if (document.hidden) cancelAnimationFrame(raf);
    else loop();
  });
}

init().catch(() => { /* keep CSS / 2D fallback */ });
