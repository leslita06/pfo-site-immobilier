// PFO Immobilier · éco quartier en 3D (maquette interactive d'un programme résidentiel)
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { setup, onPick, onHover, fly, stopFly, labels, banner, ready, skyDome, canvasTex, speckle, std, rng, nf, $, FILM, isMobile } from "./common/common.js";

/* ------------------------------------------------------------------ données
   Chiffres du programme : pfo-immobilier.com (fiche « Éco quartier ») :
   80 000 m² de foncier, 41 villas, 84 appartements, 2 380 m² de commerces,
   6 000 m² dédiés à une école, un canal de 80 m, une marina.
   Implantation, typologies, surfaces et disponibilités : illustration. */
const R = rng(20261207);
const ST = { dispo: { t: "Disponible", c: "#2F8F5B", cls: "ok" }, res: { t: "Réservé", c: "#D9922B", cls: "res" }, vendu: { t: "Vendu", c: "#9AA1B2", cls: "vendu" } };
const pickStatus = () => { const r = R(); return r < .58 ? "dispo" : r < .8 ? "res" : "vendu"; };
const FLOOR_H = 3.3, LEVELS = 7, BL = 36, BD = 17;
const etage = i => (i === 0 ? "Rez-de-jardin" : i === 1 ? "1er étage" : i + "e étage");
// 4 lots par niveau : 2 côté jardin, 2 côté canal ; noyau décalé => un T4 et un T3 de chaque côté
const UNITS = [
  { u: 1, x0: -BL / 2, x1: -BL / 2 + 16.5, side: -1, type: "T4", hab: 118, balc: 15 },
  { u: 2, x0: -BL / 2 + 22.5, x1: BL / 2, side: -1, type: "T3", hab: 94, balc: 12 },
  { u: 3, x0: -BL / 2, x1: -BL / 2 + 16.5, side: 1, type: "T4", hab: 118, balc: 15 },
  { u: 4, x0: -BL / 2 + 22.5, x1: BL / 2, side: 1, type: "T3", hab: 94, balc: 12 },
];
const BUILDINGS = [
  { id: "A", x: -52, z: 30, rot: Math.PI / 2, vue: ["jardins", "canal"] },
  { id: "B", x: 52, z: 30, rot: -Math.PI / 2, vue: ["jardins", "canal"] },
  { id: "C", x: 0, z: -30, rot: 0, vue: ["boulevard", "canal et lagune"] },
];
for (const b of BUILDINGS) {
  b.floors = [];
  for (let f = 0; f < LEVELS; f++) b.floors.push(UNITS.map(u => {
    const top = f === LEVELS - 1;
    return { ...u, b: b.id, f, ref: `${b.id}-${f}0${u.u}`, status: pickStatus(), hab: u.hab + (top ? 6 : 0), balc: top ? u.balc + 22 : u.balc, top,
      vue: u.side < 0 ? b.vue[0] : b.vue[1] };
  }));
}
// 41 villas
const VILLAS = [];
{
  const add = (x, z, rot) => VILLAS.push({ x, z, rot });
  for (const z of [-78, -54, -30, -6, 18, 42, 66, 90]) { add(-139, z, Math.PI / 2); add(-101, z, -Math.PI / 2); }
  for (const z of [-32, -8, 16, 40, 64, 88]) { add(101, z, Math.PI / 2); add(139, z, -Math.PI / 2); }
  for (const x of [-70, -46]) add(x, 94, Math.PI);
  for (const x of [46, 70]) add(x, 94, Math.PI);
  for (const x of [-150, -126, -102, -78, -54, -30, 30, 54, 78]) add(x, -117, 0);
  VILLAS.forEach((v, i) => {
    v.n = i + 1; v.ref = "V-" + String(i + 1).padStart(2, "0"); v.status = pickStatus();
    v.type = i % 3 === 0 ? "Villa 6 pièces" : "Villa 5 pièces"; v.hab = i % 3 === 0 ? 285 : 240; v.parc = 600 + Math.round(R() * 4) * 20;
    v.water = Math.abs(v.z - 94) < 1;
  });
}

/* ------------------------------------------------------------------ scène */
const S = setup({ fov: 34, near: 1, far: 5000, bg: 0xdfe8ee });
const { scene, camera, controls, renderer, stage, canvas } = S;
scene.fog = new THREE.Fog(0xdfe8ee, 520, 1500);
scene.add(skyDome(2200, 0x7fa9d1, 0xe6eef2));
camera.position.set(270, 230, 330);
controls.target.set(0, 0, 10);
controls.minDistance = 40; controls.maxDistance = 900; controls.maxPolarAngle = Math.PI * 0.46;
controls.autoRotate = !FILM; controls.autoRotateSpeed = 0.35;

scene.add(new THREE.HemisphereLight(0xdbe9ff, 0x6f7f55, 1.1));
const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
sun.position.set(-180, 260, 140); sun.castShadow = true;
const sm = isMobile ? 2048 : 4096;
sun.shadow.mapSize.set(sm, sm);
Object.assign(sun.shadow.camera, { left: -210, right: 210, top: 210, bottom: -210, near: 50, far: 800 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
scene.add(sun);

// textures
const grassT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#7d9a55"; g.fillRect(0, 0, w, h); speckle(g, w, h, ["#728f4c", "#86a35d", "#6d8746", "#90aa66"], 9000, 3); }, { repeat: [90, 90] });
const lawnT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#86a65c"; g.fillRect(0, 0, w, h); speckle(g, w, h, ["#7c9b53", "#91b067", "#80a057"], 3000, 2); }, { repeat: [4, 4] });
const asphT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#4d5359"; g.fillRect(0, 0, w, h); speckle(g, w, h, ["#454a50", "#575d63", "#5e646a"], 5000, 2); }, { repeat: [1, 30] });
const paveT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#d9d2c3"; g.fillRect(0, 0, w, h); g.strokeStyle = "#cbc3b2"; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); g.beginPath(); g.moveTo(i * 32 + (i % 2) * 16, 0); g.lineTo(i * 32 + (i % 2) * 16, h); g.stroke(); } }, { repeat: [10, 10] });
const facadeT = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = "#efe9de"; g.fillRect(0, 0, w, h);
  // 2 travées de 4 m : mur 1,2 m + baie 2,8 m
  for (let i = 0; i < 2; i++) {
    const x = i * 256 + 77, ww = 170;
    const gr = g.createLinearGradient(0, 30, 0, 250); gr.addColorStop(0, "#5d7d97"); gr.addColorStop(1, "#2e4256");
    g.fillStyle = gr; g.fillRect(x, 26, ww, 230);
    g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(x + 8, 34, ww * 0.35, 210);
    g.fillStyle = "#d9d1c2"; g.fillRect(x + ww / 2 - 2, 26, 4, 230);
  }
}, { repeat: [1, 1] });

const M = {
  grass: std(0xffffff, { map: grassT }), lawn: std(0xffffff, { map: lawnT }), asph: std(0xffffff, { map: asphT, roughness: .95 }),
  pave: std(0xffffff, { map: paveT, roughness: .9 }), white: std(0xf4f1ea, { roughness: .7 }), cream: std(0xe9e1d2, { roughness: .8 }),
  wood: std(0xa8814f, { roughness: .65 }), dark: std(0x3a3f45, { roughness: .6 }), stone: std(0xcfc6b6),
  glass: new THREE.MeshStandardMaterial({ color: 0x9fc3d6, roughness: .08, metalness: .1, transparent: true, opacity: .38, depthWrite: false }),
  win: std(0x35506a, { roughness: .12, metalness: .35 }),
  water: new THREE.MeshStandardMaterial({ color: 0x2f7186, roughness: .32, metalness: 0, envMapIntensity: .5 }),
  pool: new THREE.MeshStandardMaterial({ color: 0x47b7c9, roughness: .08, metalness: .1 }),
  line: std(0xf2f2f2, { roughness: .8 }), gold: std(0xb08d57, { roughness: .5, metalness: .2 }),
};
const box = (w, h, d, mat, x, y, z, parent = scene, sh = true) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z);
  m.castShadow = sh; m.receiveShadow = true; parent.add(m); return m;
};
const flat = (w, d, mat, x, y, z, parent = scene) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m;
};

// sol, lagune, routes
const ground = flat(3000, 1500, M.grass, 0, 0, 120 - 750);
grassT.repeat.set(220, 110);
const lagoon = flat(3000, 1400, M.water, 0, -0.6, 120 + 700);
box(3000, 1.2, 3, M.stone, 0, -0.1, 121.5, scene, false); // quai
flat(340, 10, M.pave, 0, 0.06, 114); // promenade de bord de lagune
const roadMat = M.asph;
const road = (x, z, w, d) => { flat(w, d, roadMat, x, 0.05, z); };
road(0, -95, 3000, 10);           // boulevard
road(0, -118, 10, 36);            // entrée
road(-120, 8, 8, 196);            // voie ouest
road(120, 36, 8, 152);            // voie est
road(70, -67, 8, 46);             // liaison est
road(95, -40, 58, 8);
// marquage au sol du boulevard
{
  const g = []; for (let x = -1400; x < 1400; x += 12) { const b = new THREE.PlaneGeometry(5, .25); b.rotateX(-Math.PI / 2); b.translate(x, .07, -95); g.push(b); }
  const m = new THREE.Mesh(mergeGeometries(g), M.line); scene.add(m);
}
// trottoirs du boulevard
flat(3000, 2.5, M.pave, 0, .055, -101.2); flat(3000, 2.5, M.pave, 0, .055, -88.8);

// cœur paysager : esplanade du canal, canal 80 m, marina
flat(64, 118, M.lawn, 0, .03, 52);
lawnT.repeat.set(8, 14);
flat(28, 96, M.pave, 0, .045, 50);
const basin = new THREE.Group(); scene.add(basin);
flat(12, 80, M.water, 0, .09, 40, basin);         // canal (z 0 → 80)
box(1, .5, 80, M.stone, -6.5, .25, 40, basin, false); box(1, .5, 80, M.stone, 6.5, .25, 40, basin, false);
flat(60, 40, M.water, 0, .09, 100, basin);        // marina
box(1, .5, 40, M.stone, -30.5, .25, 100, basin, false); box(1, .5, 40, M.stone, 30.5, .25, 100, basin, false);
box(25, .5, 1, M.stone, -18.5, .25, 80.5, basin, false); box(25, .5, 1, M.stone, 18.5, .25, 80.5, basin, false);
// pontons et bateaux
for (const z of [90, 104]) box(22, .4, 2.2, M.wood, -14, .25, z, basin);
for (const z of [90, 104]) box(22, .4, 2.2, M.wood, 14, .25, z, basin);
const boatGeo = (() => { const h = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); h.scale(1.6, .9, 5); return h; })();
for (const [x, z, r] of [[-12, 94.5, 0], [-18, 94.5, 0], [11, 99.5, Math.PI], [17, 94.5, 0], [-6, 108.5, Math.PI / 2]]) {
  const g = new THREE.Group(); g.position.set(x, .35, z); g.rotation.y = r + Math.PI / 2; scene.add(g);
  const hull = new THREE.Mesh(boatGeo, M.white); hull.rotation.x = Math.PI; hull.position.y = .55; hull.castShadow = true; g.add(hull);
  box(1.8, .9, 2.4, M.white, 0, 1.1, -.6, g); box(1.6, .5, 1.6, M.win, 0, 1.6, -.6, g);
  g.rotation.y = r;
}
// passerelles sur le canal
for (const z of [22, 58]) { box(16, .5, 3.2, M.wood, 0, .55, z); box(16, .9, .12, M.glass, 0, 1.25, z - 1.55, scene, false); box(16, .9, .12, M.glass, 0, 1.25, z + 1.55, scene, false); }

/* ------------------------------------------------------------------ immeubles */
const floorTargets = [], unitOverlays = [];
const hiMat = new THREE.MeshBasicMaterial({ color: 0xc9a45c, transparent: true, opacity: .45, depthWrite: false });
const pickMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
const hiFloor = new THREE.Group(); hiFloor.visible = false;
{ const gm = new THREE.MeshStandardMaterial({ color: 0xc9a45c, roughness: .4, metalness: .3, emissive: 0x6b5220, emissiveIntensity: .35 });
  for (const y of [-FLOOR_H / 2 + .05, FLOOR_H / 2 - .1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(BL + 2.9, .42, BD + 2.9), gm); s.position.y = y; hiFloor.add(s); } }
const ovMats = Object.fromEntries(Object.entries(ST).map(([k, v]) => [k, new THREE.MeshBasicMaterial({ color: v.c, transparent: true, opacity: .72, depthWrite: false })]));
const selUnitMat = new THREE.MeshBasicMaterial({ color: 0xc9a45c, transparent: true, opacity: .85, depthWrite: false });

function building(b) {
  const g = new THREE.Group(); g.position.set(b.x, 0, b.z); g.rotation.y = b.rot; scene.add(g); b.g = g;
  // socle et parvis
  flat(BL + 16, BD + 16, M.pave, 0, .04, 0, g);
  const H = FLOOR_H * LEVELS;
  const fT = facadeT.clone(); fT.needsUpdate = true; fT.repeat.set(BL / 8, LEVELS);
  const fT2 = facadeT.clone(); fT2.needsUpdate = true; fT2.repeat.set(BD / 8, LEVELS);
  const fm = std(0xffffff, { map: fT, roughness: .55 }), fm2 = std(0xffffff, { map: fT2, roughness: .55 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(BL, H, BD), [fm2, fm2, M.white, M.white, fm, fm]);
  body.position.y = H / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  // dalles débordantes (balcons), garde-corps vitrés, brise-soleil bois
  const slabs = [], rails = [], fins = [];
  for (let f = 1; f <= LEVELS; f++) {
    const y = f * FLOOR_H;
    const s = new THREE.BoxGeometry(BL + 2.6, .32, BD + 2.6); s.translate(0, y - .16, 0); slabs.push(s);
    if (f < LEVELS) for (const sd of [-1, 1]) { const r = new THREE.BoxGeometry(BL + 2.4, 1.05, .08); r.translate(0, y + .52, sd * (BD / 2 + 1.25)); rails.push(r); }
  }
  for (let i = 0; i <= 9; i++) for (const sd of [-1, 1]) { const fn = new THREE.BoxGeometry(.35, H - .6, .7); fn.translate(-BL / 2 + i * 4, (H - .6) / 2 + .3, sd * (BD / 2 + 1.0)); fins.push(fn); }
  const sl = new THREE.Mesh(mergeGeometries(slabs), M.white); sl.castShadow = sl.receiveShadow = true; g.add(sl);
  const rl = new THREE.Mesh(mergeGeometries(rails), M.glass); g.add(rl);
  const fi = new THREE.Mesh(mergeGeometries(fins), M.wood); fi.castShadow = true; g.add(fi);
  // toiture : acrotère, pergola, édicule, panneaux
  box(BL + 2.6, 1.1, .3, M.white, 0, H + .55, -(BD / 2 + 1.15), g); box(BL + 2.6, 1.1, .3, M.white, 0, H + .55, BD / 2 + 1.15, g);
  box(.3, 1.1, BD + 2.6, M.white, -(BL / 2 + 1.15), H + .55, 0, g); box(.3, 1.1, BD + 2.6, M.white, BL / 2 + 1.15, H + .55, 0, g);
  box(6, 3, 7, M.cream, 1.5, H + 1.5, 0, g);
  const perg = []; for (let i = 0; i < 9; i++) { const p = new THREE.BoxGeometry(.25, .3, 9); p.translate(-14 + i * 1.3, H + 3.2, 0); perg.push(p); }
  g.add(Object.assign(new THREE.Mesh(mergeGeometries(perg), M.wood), { castShadow: true }));
  box(.3, 3, .3, M.wood, -14, H + 1.6, -4.3, g); box(.3, 3, .3, M.wood, -14, H + 1.6, 4.3, g); box(.3, 3, .3, M.wood, -3.6, H + 1.6, -4.3, g); box(.3, 3, .3, M.wood, -3.6, H + 1.6, 4.3, g);
  const pv = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const p = new THREE.BoxGeometry(2.2, .1, 3.6); p.rotateX(-.25); p.translate(8 + i * 2.5, H + .5, -3 + j * 5); pv.push(p); }
  g.add(new THREE.Mesh(mergeGeometries(pv), M.win));
  // hall vitré au rez-de-jardin
  box(6, 3, .3, M.win, -1.5, 1.5, BD / 2 + .2, g, false);
  // cibles d'étage + calques de disponibilité
  b.ov = [];
  for (let f = 0; f < LEVELS; f++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(BL + 2.6, FLOOR_H, BD + 2.6), pickMat);
    t.position.y = f * FLOOR_H + FLOOR_H / 2; t.userData = { kind: "floor", b, f }; g.add(t); floorTargets.push(t);
    b.ov[f] = b.floors[f].map(u => {
      const w = u.x1 - u.x0, m = new THREE.Mesh(new THREE.BoxGeometry(w - .3, FLOOR_H - .5, .2), ovMats[u.status]);
      m.position.set((u.x0 + u.x1) / 2, f * FLOOR_H + FLOOR_H / 2 + .05, u.side * (BD / 2 + .06)); m.visible = false; m.renderOrder = 2; g.add(m);
      m.userData.unit = u; unitOverlays.push(m); return m;
    });
  }
}
BUILDINGS.forEach(building);

/* ------------------------------------------------------------------ villas (instanciées) */
const vGroup = new THREE.Group(); scene.add(vGroup);
const VN = VILLAS.length, dummy = new THREE.Object3D();
const vParts = [
  { geo: (() => { const g = new THREE.BoxGeometry(14, 3.4, 10); g.translate(0, 1.7, 1); return g; })(), mat: M.white },
  { geo: (() => { const g = new THREE.BoxGeometry(9.5, 3.1, 9); g.translate(-2.2, 3.4 + 1.55, -.5); return g; })(), mat: M.cream },
  { geo: (() => { const g = new THREE.BoxGeometry(15, .3, 11.4); g.translate(0, 3.55, 1); return g; })(), mat: M.white },
  { geo: (() => { const g = new THREE.BoxGeometry(11, .3, 10.6); g.translate(-2.2, 6.65, -.5); return g; })(), mat: M.dark },
  { geo: (() => { const g = new THREE.BoxGeometry(3.6, 6.4, .35); g.translate(4.8, 3.2, -4.2); return g; })(), mat: M.wood },
  { geo: (() => { const a = new THREE.BoxGeometry(5.5, 2.5, .2); a.translate(-1, 1.45, 6.05); const b2 = new THREE.BoxGeometry(5, 2.2, .2); b2.translate(-3, 4.9, 4.05); return mergeGeometries([a, b2]); })(), mat: M.win },
  { geo: (() => { const g = new THREE.BoxGeometry(8, .12, 3.4); g.translate(1.5, .08, -10.5); return g; })(), mat: M.pool, noShadow: true },
  { geo: (() => { const g = new THREE.BoxGeometry(10, .1, 4.6); g.translate(1.5, .05, -10.5); return g; })(), mat: M.stone, noShadow: true },
];
const vMeshes = vParts.map(p => {
  const m = new THREE.InstancedMesh(p.geo, p.mat, VN); m.castShadow = !p.noShadow; m.receiveShadow = true; vGroup.add(m); return m;
});
// parcelles (couleur = statut en mode disponibilités), haies
const lotGeo = new THREE.PlaneGeometry(21, 29); lotGeo.rotateX(-Math.PI / 2); lotGeo.translate(0, .06, 0);
const lotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: lawnT, roughness: .9 });
const lots = new THREE.InstancedMesh(lotGeo, lotMat, VN); lots.receiveShadow = true; vGroup.add(lots);
const hedgeGeo = (() => { const a = []; for (const [w, d, x, z] of [[21, .8, 0, -14.1], [.8, 29, -10.1, 0], [.8, 29, 10.1, 0], [7, .8, -6.5, 14.1], [7, .8, 6.5, 14.1]]) { const g = new THREE.BoxGeometry(w, 1.3, d); g.translate(x, .65, z); a.push(g); } return mergeGeometries(a); })();
const hedges = new THREE.InstancedMesh(hedgeGeo, std(0x4f6e35), VN); hedges.castShadow = true; vGroup.add(hedges);
const drive = new THREE.InstancedMesh((() => { const g = new THREE.PlaneGeometry(5, 8); g.rotateX(-Math.PI / 2); g.translate(4.5, .07, 11.3); return g; })(), M.pave, VN); vGroup.add(drive);
const vPick = new THREE.InstancedMesh(new THREE.BoxGeometry(21, 8, 29).translate(0, 4, 0), pickMat, VN); vGroup.add(vPick);
VILLAS.forEach((v, i) => {
  dummy.position.set(v.x, 0, v.z); dummy.rotation.set(0, v.rot, 0); dummy.updateMatrix();
  // la façade avant (z+) donne sur la voie
  for (const m of [...vMeshes, lots, hedges, drive, vPick]) m.setMatrixAt(i, dummy.matrix);
  v.matrix = dummy.matrix.clone();
});
const LOT_BASE = new THREE.Color(0xffffff);
function paintLots(on) {
  VILLAS.forEach((v, i) => lots.setColorAt(i, on ? new THREE.Color(ST[v.status].c).lerp(LOT_BASE, .25) : LOT_BASE));
  lots.instanceColor.needsUpdate = true;
}
paintLots(false);
const vSel = new THREE.Mesh(new THREE.BoxGeometry(21.6, .5, 29.6), hiMat); vSel.visible = false; vSel.renderOrder = 3; scene.add(vSel);

/* ------------------------------------------------------------------ commerces, école */
{
  const g = new THREE.Group(); g.position.set(0, 0, -70); scene.add(g);
  flat(110, 26, M.pave, 0, .04, 0, g);
  box(90, 4.2, 14, M.win, 0, 2.1, 0, g); box(92, .5, 17, M.white, 0, 4.45, 1, g); box(86, 3.6, 12, M.cream, 0, 6.5, -1, g);
  box(88, .5, 13, M.white, 0, 8.55, -1, g);
  for (let i = 0; i < 12; i++) box(.4, 4.2, .6, M.wood, -42 + i * 7.6, 2.1, 7.6, g);
  box(90, .25, 3.5, M.wood, 0, 3.9, 8.8, g);
}
{
  const g = new THREE.Group(); g.position.set(127, 0, -85); scene.add(g);
  flat(75, 80, M.pave, 0, .035, 0, g);
  box(60, 7, 12, M.cream, 0, 3.5, -30, g); box(12, 7, 40, M.cream, -24, 3.5, -4, g); box(12, 7, 40, M.cream, 24, 3.5, -4, g);
  box(61, .4, 13, M.white, 0, 7.2, -30, g); box(13, .4, 41, M.white, -24, 7.2, -4, g); box(13, .4, 41, M.white, 24, 7.2, -4, g);
  for (const [w, d, x, z] of [[58.4, .2, 0, -23.9], [.2, 38, -17.9, -4], [.2, 38, 17.9, -4]]) box(w, 4.2, d, M.win, x, 3.2, z, g, false);
  const court = flat(26, 16, std(0x2f7d6a), 0, .06, 26, g);
  flat(22, .25, M.line, 0, .07, 26, g); flat(.25, 12, M.line, 0, .07, 26, g);
  flat(30, 14, std(0xc98c5a), 0, .05, 6, g);
}

/* ------------------------------------------------------------------ végétation */
const zones = [ // emprises interdites (x0, x1, z0, z1)
  [-170, 170, -101, -89], [-5, 5, -140, -95], [-124, -116, -95, 112], [116, 124, -40, 112], [66, 74, -90, -40], [66, 124, -44, -36],
  [-32, 32, -8, 122], [-75, -29, 2, 58], [29, 75, 2, 58], [-30, 30, -50, -10], [-56, 56, -84, -56], [89, 166, -126, -44], [-180, 180, 109, 130],
];
VILLAS.forEach(v => zones.push([v.x - 15, v.x + 15, v.z - 15, v.z + 15]));
const free = (x, z, m = 2) => !zones.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
const trees = [], palms = [];
for (let i = 0; i < 900 && trees.length < 260; i++) {
  const x = -175 + R() * 350, z = -135 + R() * 245;
  if (free(x, z, 3)) trees.push([x, z, .8 + R() * .6]);
}
for (let x = -165; x <= 165; x += 15) { if (Math.abs(x) > 9) { trees.push([x, -103.5, 1]); trees.push([x, -86.5, 1]); } }
for (let z = 4; z <= 78; z += 9) { palms.push([-11, z, 1]); palms.push([11, z, 1]); }
for (let x = -160; x <= 160; x += 16) if (Math.abs(x) > 34) palms.push([x, 117, 1.05]);
VILLAS.forEach(v => { const a = v.rot; const c = Math.cos(a), s = Math.sin(a); const lx = -7.5, lz = -9; trees.push([v.x + lx * c + lz * s, v.z - lx * s + lz * c, .7]); });
{
  const crown = new THREE.IcosahedronGeometry(3.4, 1); crown.translate(0, 6.2, 0);
  const trunk = new THREE.CylinderGeometry(.28, .4, 4, 6); trunk.translate(0, 2, 0);
  const cm = new THREE.InstancedMesh(crown, std(0xffffff, { flatShading: true, roughness: .9 }), trees.length);
  const tm = new THREE.InstancedMesh(trunk, std(0x6b5440), trees.length);
  const col = new THREE.Color();
  trees.forEach(([x, z, s], i) => {
    dummy.position.set(x, 0, z); dummy.rotation.set(0, R() * 6.28, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
    cm.setMatrixAt(i, dummy.matrix); tm.setMatrixAt(i, dummy.matrix);
    cm.setColorAt(i, col.setHSL(.24 + R() * .06, .38 + R() * .12, .26 + R() * .08));
  });
  cm.castShadow = tm.castShadow = true; scene.add(cm, tm);
  // palmiers
  const leaves = []; for (let k = 0; k < 8; k++) { const l = new THREE.PlaneGeometry(1.1, 5.2, 1, 4); const p = l.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j) + 2.6; p.setZ(j, -0.05 * y * y); p.setY(j, y); } l.rotateX(-Math.PI / 2 + .55); l.rotateY(k * Math.PI / 4); l.translate(0, 9, 0); leaves.push(l); }
  const lg = mergeGeometries(leaves);
  const pt = new THREE.CylinderGeometry(.22, .35, 9, 6); pt.translate(0, 4.5, 0);
  const lm = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ color: 0x5d8a3c, side: THREE.DoubleSide, roughness: .85 }), palms.length);
  const ptm = new THREE.InstancedMesh(pt, std(0x8a7358), palms.length);
  palms.forEach(([x, z, s], i) => { dummy.position.set(x, 0, z); dummy.rotation.set(0, R() * 6.28, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); lm.setMatrixAt(i, dummy.matrix); ptm.setMatrixAt(i, dummy.matrix); });
  lm.castShadow = ptm.castShadow = true; scene.add(lm, ptm);
}

/* ------------------------------------------------------------------ étiquettes */
const L = labels(camera, stage);
const H = FLOOR_H * LEVELS;
BUILDINGS.forEach(b => { b.lbl = L.add([b.x, H + 7, b.z], "Bâtiment " + b.id, { cls: "k", onClick: () => openBuilding(b) }); });
L.add([0, 10, -70], "Commerces · 2 380 m²", { maxDist: 700 });
L.add([127, 9, -110], "École · 6 000 m²", { maxDist: 700 });
L.add([0, 3, 100], "Marina", { maxDist: 600 });
L.add([0, 3, 40], "Canal · 80 m", { maxDist: 420 });
L.add([-120, 9, -40], "Villas", { onClick: () => openVillas(), maxDist: 800 });
L.add([120, 9, 30], "Villas", { onClick: () => openVillas(), maxDist: 800 });

/* ------------------------------------------------------------------ plans SVG (illustration) */
function floorPlanSVG(b, f, selU) {
  const sc = 9, W = BL * sc, D = BD * sc, pad = 14;
  let s = `<svg viewBox="0 0 ${W + pad * 2} ${D + pad * 2 + 28}" role="img" aria-label="Plan d'étage">`;
  s += `<rect x="${pad - 10}" y="${pad - 10}" width="${W + 20}" height="${D + 20}" rx="4" fill="#fff" stroke="#E3DED3"/>`;
  for (const u of b.floors[f]) {
    const x = pad + (u.x0 + BL / 2) * sc, w = (u.x1 - u.x0) * sc, y = u.side < 0 ? pad : pad + D / 2 + 1 * sc, h = D / 2 - 1 * sc;
    const st = ST[u.status], on = selU === u.u;
    s += `<g class="pu" data-u="${u.u}" style="cursor:pointer"><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" fill="${st.c}" fill-opacity="${on ? .9 : .22}" stroke="${on ? "#14213F" : st.c}" stroke-width="${on ? 2.5 : 1.2}"/>`;
    s += `<text x="${x + w / 2}" y="${y + h / 2 - 4}" text-anchor="middle" font-family="Montserrat" font-size="13" font-weight="700" fill="${on ? "#fff" : "#14213F"}">${u.ref}</text>`;
    s += `<text x="${x + w / 2}" y="${y + h / 2 + 13}" text-anchor="middle" font-family="Montserrat" font-size="11" fill="${on ? "#fff" : "#5D6681"}">${u.type} · ${u.hab} m²</text></g>`;
  }
  s += `<rect x="${pad + 16.5 * sc + 2}" y="${pad}" width="${6 * sc - 4}" height="${D}" fill="#ECE8DF"/>`;
  s += `<text x="${pad + 19.5 * sc}" y="${pad + D / 2 + 4}" text-anchor="middle" font-family="Montserrat" font-size="10" fill="#5D6681">Hall</text>`;
  s += `<rect x="${pad}" y="${pad + D / 2 - 1 * sc}" width="${W}" height="${2 * sc}" fill="#F3F0EA"/>`;
  s += `<text x="${pad}" y="${D + pad + 24}" font-family="Montserrat" font-size="11" fill="#5D6681">Côté ${b.vue[0]}</text><text x="${pad + W}" y="${D + pad + 24}" text-anchor="end" font-family="Montserrat" font-size="11" fill="#5D6681">Côté ${b.vue[1]} ↓</text>`;
  return s + "</svg>";
}
function aptPlanSVG(u) {
  const t4 = u.type === "T4", Wm = t4 ? 16.5 : 13.5, Dm = 7.5, sc = 22, W = Wm * sc, D = Dm * sc, pad = 10, bal = 1.8 * sc;
  const rooms = t4
    ? [["Séjour · cuisine", 0, 0, 7, 5.3], ["Ch. 1", 7, 0, 3.4, 5.3], ["Ch. 2", 10.4, 0, 3, 5.3], ["Suite", 13.4, 0, 3.1, 5.3], ["Entrée", 0, 5.3, 3.4, 2.2], ["Cuisine", 3.4, 5.3, 3.6, 2.2], ["SdB", 7, 5.3, 3.4, 2.2], ["Dressing, SdE", 10.4, 5.3, 6.1, 2.2]]
    : [["Séjour · cuisine", 0, 0, 6.6, 5.3], ["Ch. 1", 6.6, 0, 3.4, 5.3], ["Suite", 10, 0, 3.5, 5.3], ["Entrée", 0, 5.3, 3.2, 2.2], ["Cuisine", 3.2, 5.3, 3.4, 2.2], ["SdB", 6.6, 5.3, 3.4, 2.2], ["SdE", 10, 5.3, 3.5, 2.2]];
  let s = `<svg viewBox="0 0 ${W + pad * 2} ${D + bal + pad * 2}" role="img" aria-label="Plan de l'appartement">`;
  s += `<rect x="${pad}" y="${pad}" width="${W}" height="${bal}" fill="#EFE7D8" stroke="#B08D57" stroke-dasharray="4 3"/>`;
  s += `<text x="${pad + W / 2}" y="${pad + bal / 2 + 4}" text-anchor="middle" font-family="Montserrat" font-size="13" fill="#7a5f37">${u.top ? "Terrasse" : "Balcon"} · ${u.balc} m²</text>`;
  for (const [n, x, y, w, h] of rooms) {
    const X = pad + x * sc, Y = pad + bal + y * sc;
    s += `<rect x="${X}" y="${Y}" width="${w * sc}" height="${h * sc}" fill="#fff" stroke="#14213F" stroke-width="2"/>`;
    const a = Math.round(w * h * (u.hab / (Wm * Dm)));
    s += `<text x="${X + w * sc / 2}" y="${Y + h * sc / 2 - 2}" text-anchor="middle" font-family="Montserrat" font-size="${w < 3.5 ? 12 : 14}" font-weight="600" fill="#14213F">${n}</text>`;
    if (h > 3) s += `<text x="${X + w * sc / 2}" y="${Y + h * sc / 2 + 17}" text-anchor="middle" font-family="Montserrat" font-size="12.5" fill="#5D6681">${a} m²</text>`;
  }
  return s + "</svg>";
}
function villaPlanSVG(v) {
  const sc = 11, pad = 10, W = 21 * sc, D = 29 * sc, X = x => pad + (x + 10.5) * sc, Y = z => pad + (z + 14.5) * sc;
  let s = `<svg viewBox="0 0 ${W + pad * 2} ${D + pad * 2 + 16}" role="img" aria-label="Plan de masse de la villa">`;
  s += `<rect x="${pad}" y="${pad}" width="${W}" height="${D}" fill="#DCE8CB" stroke="#4f6e35"/>`;
  s += `<rect x="${X(-3.5)}" y="${Y(-12.8)}" width="${10 * sc}" height="${4.6 * sc}" fill="#d9d2c3"/>`;
  s += `<rect x="${X(-2.5)}" y="${Y(-12.2)}" width="${8 * sc}" height="${3.4 * sc}" fill="#47b7c9"/>`;
  s += `<text x="${X(1.5)}" y="${Y(-10.1)}" text-anchor="middle" font-family="Montserrat" font-size="10" fill="#fff">Piscine</text>`;
  s += `<rect x="${X(-7)}" y="${Y(-4)}" width="${14 * sc}" height="${10 * sc}" fill="#fff" stroke="#14213F" stroke-width="2"/>`;
  s += `<rect x="${X(-6.95)}" y="${Y(-5)}" width="${9.5 * sc}" height="${9 * sc}" fill="none" stroke="#B08D57" stroke-dasharray="4 3"/>`;
  s += `<text x="${X(0)}" y="${Y(1)}" text-anchor="middle" font-family="Montserrat" font-size="12" font-weight="600" fill="#14213F">Villa R+1</text>`;
  s += `<text x="${X(0)}" y="${Y(1) + 16}" text-anchor="middle" font-family="Montserrat" font-size="10" fill="#5D6681">${v.hab} m² habitables</text>`;
  s += `<rect x="${X(2)}" y="${Y(7.3)}" width="${5 * sc}" height="${7.2 * sc}" fill="#d9d2c3"/>`;
  s += `<text x="${X(-5.5)}" y="${Y(10.5)}" text-anchor="middle" font-family="Montserrat" font-size="10" fill="#4f6e35">Jardin</text>`;
  s += `<text x="${pad + W / 2}" y="${D + pad + 14}" text-anchor="middle" font-family="Montserrat" font-size="10" fill="#5D6681">Accès depuis la voie</text>`;
  return s + "</svg>";
}

/* ------------------------------------------------------------------ panneau */
const P = $("#panel");
const counts = list => list.reduce((a, x) => (a[x.status]++, a), { dispo: 0, res: 0, vendu: 0 });
const allApts = BUILDINGS.flatMap(b => b.floors.flat());
const legend = c => `<div class="chips">${Object.entries(ST).map(([k, v]) => `<span class="chip"><i style="background:${v.c}"></i>${v.t}${c ? " · " + c[k] : ""}</span>`).join("")}</div>`;
const NOTE = `<p class="note">Programme en cours d'étude. Superficie, nombre de villas et d'appartements, commerces, école, canal et marina : fiche « Éco quartier » publiée par PFO Immobilier. Implantation, plans, surfaces des lots et disponibilités présentés à titre d'illustration.</p>`;
let state = { view: "home" };

function home() {
  state = { view: "home" }; clearSel();
  const c = counts(allApts), cv = counts(VILLAS);
  P.innerHTML = `<div class="kick">PFO Immobilier · Abidjan</div><h1 class="h1">L'éco quartier</h1>
  <p class="lead">Un écrin de nature au cœur d'Abidjan : villas et appartements de standing, commerces et école, autour d'un canal et d'une marina. Le quartier vise une certification environnementale.</p>
  <div class="stats"><div class="stat"><b>80 000 m²</b><span>de foncier</span></div><div class="stat"><b>41</b><span>villas</span></div>
  <div class="stat"><b>84</b><span>appartements</span></div><div class="stat"><b>2 380 m²</b><span>de commerces</span></div>
  <div class="stat"><b>6 000 m²</b><span>dédiés à une école</span></div><div class="stat"><b>80 m</b><span>de canal et une marina</span></div></div>
  <div class="h2">Choisir un bâtiment ou une villa</div>
  <div class="chips">${BUILDINGS.map(b => `<button class="chip" data-b="${b.id}">Bâtiment ${b.id} · ${counts(b.floors.flat()).dispo} dispo.</button>`).join("")}<button class="chip" data-v="1">Les 41 villas · ${cv.dispo} dispo.</button></div>
  <div class="h2">Disponibilités</div>${legend()}
  <p class="lead" style="font-size:12.5px">Appartements : ${c.dispo} disponibles, ${c.res} réservés, ${c.vendu} vendus. Villas : ${cv.dispo} disponibles, ${cv.res} réservées, ${cv.vendu} vendues.</p>
  <button class="btn" data-call="">Être rappelé</button>${NOTE}`;
  bindPanel();
}
function openBuilding(b, noFly) {
  state = { view: "b", b }; clearSel(); showOverlays(b);
  const c = counts(b.floors.flat());
  P.innerHTML = `<button class="back" data-home>← Vue d'ensemble</button><div class="kick">Bâtiment ${b.id}</div><h1 class="h1">7 niveaux, 28 appartements</h1>
  <p class="lead">Du rez-de-jardin au 6e étage, quatre appartements par niveau, T3 et T4, avec balcon filant. Choisissez un étage, ici ou sur la maquette.</p>
  ${legend(c)}<div class="h2">Étages</div>
  ${[...b.floors].map((fl, f) => ({ fl, f })).reverse().map(({ fl, f }) => { const k = counts(fl); return `<button class="row" style="width:100%" data-f="${f}"><span>${etage(f)}</span><b>${k.dispo ? `<span class="badge ok">${k.dispo} disponible${k.dispo > 1 ? "s" : ""}</span>` : `<span class="badge vendu">Complet</span>`}</b></button>`; }).join("")}
  <button class="btn" data-call="Bâtiment ${b.id}">Être rappelé</button>${NOTE}`;
  bindPanel();
  if (!noFly) flyTo(b, 3.2 * FLOOR_H, 120, null, .45);
}
function openFloor(b, f, selU, noFly) {
  state = { view: "f", b, f }; showOverlays(b, f);
  hiFloor.visible = true; b.g.add(hiFloor); hiFloor.position.set(0, f * FLOOR_H + FLOOR_H / 2, 0);
  const fl = b.floors[f];
  P.innerHTML = `<button class="back" data-b="${b.id}">← Bâtiment ${b.id}</button><div class="kick">Bâtiment ${b.id} · ${etage(f)}</div><h1 class="h1">${counts(fl).dispo} lot${counts(fl).dispo > 1 ? "s" : ""} disponible${counts(fl).dispo > 1 ? "s" : ""} sur 4</h1>
  <div class="plan">${floorPlanSVG(b, f, selU)}<small>Touchez un lot pour voir son plan.</small></div>
  ${fl.map(u => `<button class="row" style="width:100%" data-u="${u.u}"><span>${u.ref} · ${u.type}</span><b>${u.hab} m² <span class="badge ${ST[u.status].cls}">${ST[u.status].t}</span></b></button>`).join("")}
  ${NOTE}`;
  bindPanel();
  P.querySelectorAll(".pu").forEach(el => el.addEventListener("click", () => openUnit(b, f, +el.dataset.u)));
  if (!noFly) flyTo(b, f * FLOOR_H + 2, 95);
}
function openUnit(b, f, uN) {
  const u = b.floors[f][uN - 1]; state = { view: "u", b, f, u };
  showOverlays(b, f, u);
  hiFloor.visible = true; b.g.add(hiFloor); hiFloor.position.set(0, f * FLOOR_H + FLOOR_H / 2, 0);
  const st = ST[u.status];
  P.innerHTML = `<button class="back" data-f="${f}" data-bb="${b.id}">← ${etage(f)}, bâtiment ${b.id}</button>
  <div class="kick">Appartement ${u.ref}</div><h1 class="h1">${u.type === "T4" ? "4 pièces, 3 chambres" : "3 pièces, 2 chambres"}</h1>
  <span class="badge ${st.cls}">${st.t}</span>
  <div class="plan">${aptPlanSVG(u)}<small>Plan indicatif, non contractuel.</small></div>
  <div class="row"><span>Surface habitable</span><b>${u.hab} m²</b></div>
  <div class="row"><span>${u.top ? "Terrasse" : "Balcon"}</span><b>${u.balc} m²</b></div>
  <div class="row"><span>Niveau</span><b>${etage(f)}</b></div>
  <div class="row"><span>Vue</span><b>${u.vue[0].toUpperCase() + u.vue.slice(1)}</b></div>
  <button class="btn" data-call="Appartement ${u.ref} (${u.type}, ${u.hab} m², ${etage(f)}, bâtiment ${b.id})">${u.status === "vendu" ? "Être rappelé pour un lot similaire" : "Être rappelé pour ce lot"}</button>${NOTE}`;
  bindPanel();
  flyTo(b, f * FLOOR_H + 2, 78, u);
}
function openVillas() {
  state = { view: "vs" }; clearSel(); paintLots(true);
  const c = counts(VILLAS);
  P.innerHTML = `<button class="back" data-home>← Vue d'ensemble</button><div class="kick">Villas</div><h1 class="h1">41 villas avec jardin</h1>
  <p class="lead">Des villas R+1 de 5 et 6 pièces sur parcelle, dont quatre en front de lagune. Touchez une villa sur la maquette pour voir sa fiche.</p>
  ${legend(c)}<div class="h2">En front de lagune</div>
  ${VILLAS.filter(v => v.water).map(v => `<button class="row" style="width:100%" data-villa="${v.n}"><span>${v.ref} · ${v.type}</span><b><span class="badge ${ST[v.status].cls}">${ST[v.status].t}</span></b></button>`).join("")}
  <button class="btn" data-call="Villas">Être rappelé</button>${NOTE}`;
  bindPanel();
  fly(camera, controls, [0, 330, 260], [0, 0, 0], 1300);
}
function openVilla(v) {
  state = { view: "v", v }; clearSel(); paintLots(true);
  vSel.visible = true; vSel.position.set(v.x, .3, v.z); vSel.rotation.y = v.rot;
  const st = ST[v.status];
  P.innerHTML = `<button class="back" data-villas>← Les villas</button><div class="kick">Villa ${v.ref}${v.water ? " · front de lagune" : ""}</div><h1 class="h1">${v.type}</h1>
  <span class="badge ${st.cls}">${st.t}</span>
  <div class="plan">${villaPlanSVG(v)}<small>Plan de masse indicatif, non contractuel.</small></div>
  <div class="row"><span>Surface habitable</span><b>${v.hab} m²</b></div><div class="row"><span>Parcelle</span><b>${nf(v.parc)} m²</b></div>
  <div class="row"><span>Niveaux</span><b>R+1, toit-terrasse</b></div><div class="row"><span>Extérieurs</span><b>Jardin, piscine, stationnement</b></div>
  <button class="btn" data-call="Villa ${v.ref} (${v.type})">${v.status === "vendu" ? "Être rappelé pour une villa similaire" : "Être rappelé pour cette villa"}</button>${NOTE}`;
  bindPanel();
  const off = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), v.rot);
  fly(camera, controls, [v.x + off.x * 55 + 25, 42, v.z + off.z * 55 + 10], [v.x, 3, v.z], 1200);
}
function bindPanel() {
  P.querySelectorAll("[data-home]").forEach(e => e.onclick = () => { home(); flyHome(); });
  P.querySelectorAll("[data-b]").forEach(e => e.onclick = () => openBuilding(BUILDINGS.find(b => b.id === e.dataset.b)));
  P.querySelectorAll("[data-v]").forEach(e => e.onclick = openVillas);
  P.querySelectorAll("[data-villas]").forEach(e => e.onclick = openVillas);
  P.querySelectorAll("[data-villa]").forEach(e => e.onclick = () => openVilla(VILLAS[+e.dataset.villa - 1]));
  P.querySelectorAll("[data-f]").forEach(e => e.onclick = () => openFloor(e.dataset.bb ? BUILDINGS.find(b => b.id === e.dataset.bb) : state.b, +e.dataset.f));
  P.querySelectorAll("button.row[data-u]").forEach(e => e.onclick = () => openUnit(state.b, state.f, +e.dataset.u));
  P.querySelectorAll("[data-call]").forEach(e => e.onclick = () => openCall(e.dataset.call));
  P.querySelectorAll('.h1').forEach(h => h.innerHTML = h.innerHTML.replace(/(\d[\d\u00a0 ]*\d|\d)/g, '<span class="n">$1</span>'));
  if (state.view !== 'home') $('#hint').style.opacity = 0;
  P.parentElement.scrollTop = 0;
  if (isMobile && state.view !== "home") P.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ------------------------------------------------------------------ sélection 3D */
let dispoOn = false;
function showOverlays(b, f, u) {
  for (const B of BUILDINGS) B.ov.forEach((fl, F) => fl.forEach(m => {
    const on = dispoOn || (b === B && (f === undefined || f === F));
    m.visible = on; m.material = u && m.userData.unit === u ? selUnitMat : ovMats[m.userData.unit.status];
  }));
}
function clearSel() {
  hiFloor.visible = false; vSel.visible = false; showOverlays(null); paintLots(dispoOn);
}
function flyTo(b, y, dist, u, hk = .22) {
  const side = u ? u.side : 1;
  const n = new THREE.Vector3(0, 0, side).applyAxisAngle(new THREE.Vector3(0, 1, 0), b.rot);
  const t = new THREE.Vector3(...(u ? [(u.x0 + u.x1) / 2, 0, 0] : [0, 0, 0])).applyAxisAngle(new THREE.Vector3(0, 1, 0), b.rot);
  const tx = b.x + t.x, tz = b.z + t.z;
  const sideV = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), b.rot);
  fly(camera, controls, [tx + n.x * dist + sideV.x * dist * .45, y + dist * hk, tz + n.z * dist + sideV.z * dist * .45], [tx, y, tz], 1200);
}
const HOME = [[270, 230, 330], [0, 0, 10]];
const flyHome = () => fly(camera, controls, HOME[0], HOME[1], 1300);

const targets = () => [...floorTargets, vPick];
onPick(canvas, camera, targets, hit => {
  stopAuto();
  if (!hit) return;
  if (hit.object === vPick) return openVilla(VILLAS[hit.instanceId]);
  const { b, f } = hit.object.userData;
  // lot sous le doigt
  const lp = b.g.worldToLocal(hit.point.clone());
  const uN = (lp.z < 0 ? 0 : 2) + (lp.x < -BL / 2 + 19.5 ? 1 : 2);
  if (state.view === "f" && state.b === b && state.f === f) openUnit(b, f, uN);
  else if (state.view === "u" && state.b === b && state.f === f) openUnit(b, f, uN);
  else openFloor(b, f, uN);
});
const hov = new THREE.Mesh(new THREE.BoxGeometry(BL + 2.7, FLOOR_H, BD + 2.7), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .28, depthWrite: false })); hov.visible = false; hov.renderOrder = 3;
onHover(canvas, camera, targets, hit => {
  canvas.style.cursor = hit ? "pointer" : "";
  if (hit && hit.object.userData.kind === "floor") { const { b, f } = hit.object.userData; b.g.add(hov); hov.position.set(0, f * FLOOR_H + FLOOR_H / 2, 0); hov.visible = true; }
  else hov.visible = false;
});

/* ------------------------------------------------------------------ appel (« Être rappelé ») */
const mc = $("#m-call"); let callRef = "";
function openCall(ref) {
  callRef = ref || ""; $("#call-ref").textContent = ref ? `Un conseiller PFO Immobilier vous rappelle au sujet de : ${ref}.` : "Un conseiller PFO Immobilier vous rappelle pour vous présenter l'éco quartier.";
  $("#call-ok").style.display = "none"; mc.classList.add("on");
}
mc.addEventListener("click", e => { if (e.target === mc) mc.classList.remove("on"); });
mc.querySelector(".x").onclick = () => mc.classList.remove("on");
$("#call-form").addEventListener("submit", e => {
  e.preventDefault();
  const body = `Bonjour,\n\nJe souhaite être rappelé(e) au sujet de l'éco quartier${callRef ? " : " + callRef : ""}.\n\nNom : ${$("#c-nom").value}\nTéléphone : ${$("#c-tel").value}\nCréneau : ${$("#c-cr").value}\n`;
  location.href = `mailto:secretariat@pfo-immobilier.com?subject=${encodeURIComponent("Demande de rappel · Éco quartier" + (callRef ? " · " + callRef.split(" (")[0] : ""))}&body=${encodeURIComponent(body)}`;
  $("#call-ok").style.display = "block";
});

/* ------------------------------------------------------------------ boutons de scène */
const fD = $("#f-dispo"), fT = $("#f-turn");
fD.classList.toggle("on", dispoOn);
fD.onclick = () => { dispoOn = !dispoOn; fD.classList.toggle("on", dispoOn); paintLots(dispoOn || state.view === "vs" || state.view === "v"); showOverlays(state.b || null, state.f, state.u); };
const stopAuto = () => { controls.autoRotate = false; fT.classList.remove("on"); };
fT.classList.toggle("on", controls.autoRotate);
fT.onclick = () => { controls.autoRotate = !controls.autoRotate; fT.classList.toggle("on", controls.autoRotate); };
$("#f-home").onclick = () => { home(); flyHome(); };
canvas.addEventListener("pointerdown", () => { stopAuto(); stopFly(); $("#hint").style.opacity = 0; }, { capture: true });

banner("PFO Immobilier · L'éco quartier en 3D");
home();

/* ------------------------------------------------------------------ boucle + film */
const clock = new THREE.Clock();
function frame() {
  controls.update(clock.getDelta());
  L.update();
  renderer.render(scene, camera);
}
if (FILM) {
  // tour de scène : t ∈ [0, 1]
  dispoOn = false;
  window.__film = t => {
    const a = 0.75 + t * 1.9, r = 360 - 120 * t, h = 230 - 120 * t;
    const tx = 0, tz = 10 + 20 * t;
    camera.position.set(tx + Math.sin(a) * r, h, tz + Math.cos(a) * r); controls.target.set(tx, 8 * t, tz); camera.lookAt(controls.target);
    const show = t > .55;
    if (show !== dispoOn) { dispoOn = show; showOverlays(null); paintLots(show); }
    L.update(); renderer.render(scene, camera);
  };
  window.__film(0);
} else renderer.setAnimationLoop(frame);
renderer.compile(scene, camera);
frame();
requestAnimationFrame(() => ready($("#load")));
