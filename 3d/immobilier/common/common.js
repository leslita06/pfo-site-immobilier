// PFO Africa · modules 3D : briques communes (rendu, contrôles, bandeau d'intégration, film)
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const Q = new URLSearchParams(location.search);
export const FILM = Q.has("film");
export const isMobile = matchMedia("(max-width: 860px)").matches;
if (FILM) document.body.classList.add("film");

export function rng(seed = 1) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const nf = (n, d = 0) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }).format(n).replace(/\u202f|\u00a0/g, "\u00a0");
export const ease = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const $ = s => document.querySelector(s);

export function setup({ fov = 38, near = 1, far = 6000, bg = 0xdfe6ea, shadows = true } = {}) {
  const stage = $("#stage"), canvas = $("#c");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: FILM, powerPreference: "high-performance" });
  renderer.setPixelRatio(FILM ? 1 : Math.min(window.devicePixelRatio, isMobile ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(fov, 1, near, far);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.screenSpacePanning = false;
  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  new ResizeObserver(fit).observe(stage); fit();
  return { stage, canvas, renderer, scene, camera, controls, fit };
}

// clic (souris ou doigt) distinct d'un glissé
export function onPick(canvas, camera, getTargets, cb) {
  const ray = new THREE.Raycaster(), v = new THREE.Vector2(); let d = null;
  canvas.addEventListener("pointerdown", e => { d = [e.clientX, e.clientY, performance.now()]; });
  canvas.addEventListener("pointerup", e => {
    if (!d) return; const dx = e.clientX - d[0], dy = e.clientY - d[1];
    if (dx * dx + dy * dy > 64 || performance.now() - d[2] > 600) { d = null; return; }
    d = null; const r = canvas.getBoundingClientRect();
    v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v, camera);
    const hit = ray.intersectObjects(getTargets(), true)[0];
    cb(hit || null);
  });
}
export function onHover(canvas, camera, getTargets, cb) {
  if (matchMedia("(pointer: coarse)").matches) return;
  const ray = new THREE.Raycaster(), v = new THREE.Vector2(); let raf = 0, ev = null;
  canvas.addEventListener("pointermove", e => { ev = e; if (raf) return; raf = requestAnimationFrame(() => {
    raf = 0; const r = canvas.getBoundingClientRect();
    v.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v, camera); cb(ray.intersectObjects(getTargets(), true)[0] || null);
  }); });
  canvas.addEventListener("pointerleave", () => cb(null));
}

// déplacement de caméra animé
let _tw = 0;
export function fly(camera, controls, pos, target, dur = 1100, done) {
  const id = ++_tw, p0 = camera.position.clone(), t0 = controls.target.clone(), s = performance.now();
  const P = new THREE.Vector3(...pos), T = new THREE.Vector3(...target);
  (function step() {
    if (id !== _tw) return;
    const k = Math.min(1, (performance.now() - s) / dur), e = ease(k);
    camera.position.lerpVectors(p0, P, e); controls.target.lerpVectors(t0, T, e);
    if (k < 1) requestAnimationFrame(step); else done && done();
  })();
}
export const stopFly = () => { _tw++; };

// étiquettes HTML ancrées sur des points 3D
export function labels(camera, stage) {
  const box = document.createElement("div"); box.className = "lbls"; stage.appendChild(box);
  const items = []; const v = new THREE.Vector3();
  return {
    add(pos, html, { cls = "", onClick, minDist = 0, maxDist = Infinity } = {}) {
      const el = document.createElement("div"); el.className = "lbl " + cls; el.innerHTML = html; box.appendChild(el);
      if (onClick) el.addEventListener("click", onClick); else el.style.pointerEvents = "none";
      const it = { pos: new THREE.Vector3(...pos), el, minDist, maxDist, show: true }; items.push(it); return it;
    },
    update() {
      const w = stage.clientWidth, h = stage.clientHeight, cp = camera.position, placed = [];
      for (const it of items) {
        const dist = cp.distanceTo(it.pos);
        v.copy(it.pos).project(camera);
        let vis = it.show && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && dist >= it.minDist && dist <= it.maxDist;
        if (vis) {
          let x = (v.x * .5 + .5) * w; const y = (-v.y * .5 + .5) * h;
          if (!it.w) { it.el.style.display = ""; it.w = it.el.offsetWidth || 80; it.h = it.el.offsetHeight || 22; }
          x = Math.min(Math.max(x, it.w / 2 + 6), w - it.w / 2 - 6);
          const r = [x - it.w / 2 - 3, y - it.h - 3, x + it.w / 2 + 3, y + 3];
          if (placed.some(p => r[0] < p[2] && r[2] > p[0] && r[1] < p[3] && r[3] > p[1])) vis = false;
          else { placed.push(r); it.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }
        }
        it.el.style.display = vis ? "" : "none";
      }
    },
    items,
  };
}

// bandeau « à intégrer sur pfoafrica.com » + code d'intégration
export function banner(title) {
  const m = document.createElement("div"); m.className = "modal"; m.id = "m-embed";
  const url = location.origin + location.pathname;
  const code = `<iframe src="${url}" title="${title}" width="100%" height="720" style="border:0;border-radius:12px" loading="lazy" allow="fullscreen"></iframe>`;
  m.innerHTML = `<div class="mbox"><button class="x" aria-label="Fermer">×</button><h3>Intégrer ce module</h3>
  <p>Collez ce code dans une page de pfoafrica.com (bloc HTML). Le module s'adapte à la largeur de la page, du téléphone à l'ordinateur.</p>
  <textarea readonly>${code.replace(/</g, "&lt;")}</textarea><button class="btn" id="b-copy">Copier le code</button></div>`;
  document.body.appendChild(m);
  const close = () => m.classList.remove("on");
  m.addEventListener("click", e => { if (e.target === m) close(); });
  m.querySelector(".x").onclick = close;
  m.querySelector("#b-copy").onclick = async () => {
    const ta = m.querySelector("textarea"); ta.select();
    try { await navigator.clipboard.writeText(ta.value); } catch (e) { document.execCommand && document.execCommand("copy"); }
    m.querySelector("#b-copy").textContent = "Code copié";
  };
  const b = $("#b-embed"); if (b) b.onclick = () => m.classList.add("on");
}

export function ready(loadEl) {
  if (loadEl) { loadEl.style.opacity = 0; setTimeout(() => loadEl.remove(), 650); }
  window.__pret = true;
  window.__t_pret = Math.round(performance.now());
}

// ciel en dégradé (sphère inversée)
export function skyDome(r, top, bottom) {
  const g = new THREE.SphereGeometry(r, 32, 16);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float k = smoothstep(-0.05,0.55,vP.y); gl_FragColor = vec4(mix(bottom,top,k),1.);\n#include <colorspace_fragment>\n}" });
  const s = new THREE.Mesh(g, m); s.renderOrder = -1; return s;
}

// textures procédurales
export function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}
export function speckle(g, w, h, cols, n, s = 2) {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(Math.random() * w, Math.random() * h, s * (0.5 + Math.random()), s * (0.5 + Math.random())); }
}
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: 0, ...o });
