import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  type MotionScene, type Move, type Pose, type XYZ, blurredDraw, canvasTexture, clamp, createCamera, createStudio,
  inOut, lerp, out, poseSpeed, poseTrack, seeded, shadowed, span, standard,
} from "./motion/core";
import { font, glow, mannequin, plate, rr } from "./motion/kit";
import { drawMail, skyline } from "./OutlookMotionScene";
import { DC_PER, DC_UNITS, type OutlookStoryCues, failTimes, storySet } from "./outlookStoryModel";

const BLUE = "#0f6cbd", INK = "#11181d", RED = "#e2483b", GREEN = "#1fae6a", PURPLE = "#7b6cf6", AMBER = "#f0a23c";
const GREEN_HEX = 0x1fae6a, RED_HEX = 0xff3b2f, AMBER_HEX = 0xf0a23c, OFF_HEX = 0x2a3036;

/** Pill label on a plate (always lit). */
export function tag(text: string, color: string, width = 1.8, height = .34, size = 50) {
  return plate(width, height, (ctx, w, h) => {
    ctx.fillStyle = color; rr(ctx, 0, 0, w, h, h / 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = font(700, size); ctx.textAlign = "center"; ctx.fillText(text, w / 2, h / 2 + size * .35);
  }).mesh;
}

/** A plate whose canvas is redrawn only when its key changes. */
export function livePlate(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number, key: string) => void, px = 256) {
  const p = plate(width, height, () => undefined, true, px);
  let last = "";
  return {
    mesh: p.mesh,
    set(key: string) {
      if (key === last) return; last = key;
      p.ctx.clearRect(0, 0, p.canvas.width, p.canvas.height);
      draw(p.ctx, p.canvas.width, p.canvas.height, key); p.texture.needsUpdate = true;
    },
  };
}

/** Equirectangular dotted world map (coarse continents) on a dark ocean, with a faint graticule. */
const LAND: [number, number][][] = [
  [[-168, 65], [-140, 70], [-95, 72], [-70, 62], [-55, 50], [-66, 44], [-75, 35], [-81, 25], [-97, 26], [-105, 20], [-90, 15], [-83, 9], [-100, 17], [-110, 23], [-118, 33], [-124, 40], [-125, 48], [-135, 58], [-150, 60], [-165, 60]],
  [[-50, 60], [-20, 70], [-30, 83], [-60, 80], [-70, 77]],
  [[-80, 10], [-60, 10], [-50, 0], [-35, -7], [-40, -22], [-55, -35], [-68, -55], [-75, -45], [-72, -20], [-81, -5]],
  [[-10, 36], [-9, 44], [-2, 48], [-5, 58], [10, 64], [25, 71], [40, 68], [40, 45], [28, 41], [15, 38], [3, 43]],
  [[-6, 50], [2, 52], [-2, 58], [-6, 57]],
  [[-17, 15], [-10, 30], [10, 37], [32, 31], [44, 12], [51, 11], [40, -5], [35, -25], [20, -35], [12, -17], [9, 4], [-8, 5]],
  [[40, 45], [40, 68], [70, 73], [110, 76], [140, 72], [170, 66], [160, 58], [140, 50], [130, 40], [122, 30], [110, 20], [105, 10], [100, 2], [95, 15], [88, 22], [80, 8], [72, 20], [62, 25], [50, 30], [45, 40]],
  [[95, 5], [120, -2], [140, -5], [130, -9], [105, -7]],
  [[130, 31], [142, 36], [142, 44], [136, 36]],
  [[113, -22], [122, -18], [132, -12], [142, -11], [153, -27], [148, -38], [138, -35], [116, -35]],
];
function worldTexture() {
  return canvasTexture(2048, 1024, (ctx) => {
    const W = 2048, H = 1024;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0d2236"); g.addColorStop(.5, "#10304a"); g.addColorStop(1, "#0d2236");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#ffffff14"; ctx.lineWidth = 2;
    for (let lon = -180; lon <= 180; lon += 30) { const x = (lon + 180) / 360 * W; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let lat = -60; lat <= 60; lat += 30) { const y = (90 - lat) / 180 * H; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const path = new Path2D();
    for (const poly of LAND) {
      poly.forEach(([lon, lat], i) => { const x = (lon + 180) / 360 * W, y = (90 - lat) / 180 * H; if (i) path.lineTo(x, y); else path.moveTo(x, y); });
      path.closePath();
    }
    ctx.fillStyle = "#8fd3ff";
    for (let y = 6; y < H; y += 13) for (let x = 6; x < W; x += 13) if (ctx.isPointInPath(path, x, y)) { ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill(); }
  }).texture;
}
const R_GLOBE = 2;
function lonLat(lon: number, lat: number, r = R_GLOBE): THREE.Vector3 {
  const phi = (lon + 180) / 360 * Math.PI * 2, theta = (90 - lat) / 180 * Math.PI;
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(theta) * r, Math.cos(theta) * r, Math.sin(phi) * Math.sin(theta) * r);
}
/** Y rotation that brings longitude `lon` to face the camera (+z). */
function faceLon(lon: number) { const p = lonLat(lon, 0); return -Math.atan2(p.x, p.z); }

/** Envelope icon sprite (mail request). */
function envelopeTexture() {
  return canvasTexture(128, 96, (ctx) => {
    ctx.fillStyle = "#ffffff"; rr(ctx, 6, 10, 116, 76, 10); ctx.fill();
    ctx.strokeStyle = "#9fb3c8"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(12, 16); ctx.lineTo(64, 56); ctx.lineTo(116, 16); ctx.stroke();
  }).texture;
}

/** Hero monitor screen: spinner, refresh with cursor, calendar spinner, or a loaded inbox. */
function drawHero(ctx: CanvasRenderingContext2D, w: number, h: number, mode: string, spin: number, click: number) {
  if (mode === "ok" || mode === "load") { drawMail(ctx, w, h, mode, spin); }
  else {
    drawMail(ctx, w, h, "load", spin);
    if (mode === "calendar") {
      ctx.fillStyle = "#f3f5f8"; ctx.fillRect(w * .23, h * .12, w * .77, h * .88);
      ctx.strokeStyle = "#d5dce5"; ctx.lineWidth = 3;
      for (let i = 0; i <= 5; i++) { const x = w * (.25 + i * .148); ctx.beginPath(); ctx.moveTo(x, h * .2); ctx.lineTo(x, h * .96); ctx.stroke(); }
      for (let j = 0; j <= 4; j++) { const y = h * (.2 + j * .19); ctx.beginPath(); ctx.moveTo(w * .25, y); ctx.lineTo(w * .99, y); ctx.stroke(); }
      ctx.fillStyle = "#f3f5f8cc"; ctx.fillRect(w * .23, h * .12, w * .77, h * .88);
      const cx = w * .61, cy = h * .55, r = h * .1;
      ctx.strokeStyle = "#cfd8e3"; ctx.lineWidth = h * .022; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = BLUE; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(cx, cy, r, spin, spin + 1.6); ctx.stroke();
      ctx.fillStyle = "#5d6a70"; ctx.textAlign = "center"; ctx.font = font(600, h * .05, "Inter, sans-serif"); ctx.fillText("Calendar loading…", cx, cy + r + h * .1);
      ctx.fillStyle = BLUE; ctx.fillRect(0, 0, w, h * .12); ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.font = font(700, h * .065, "Inter, sans-serif"); ctx.fillText("📅 Calendar", w * .04, h * .085);
    }
    if (mode === "refresh") {
      // refresh button top-right, pressed on clicks
      const bx = w * .9, by = h * .06;
      ctx.fillStyle = click > 0 ? "#ffffff" : "#ffffff55"; ctx.beginPath(); ctx.arc(bx, by, h * .045, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = BLUE; ctx.lineWidth = h * .012; ctx.beginPath(); ctx.arc(bx, by, h * .025, .4 + spin, .4 + spin + 4.8); ctx.stroke();
      // mouse cursor
      const mx = bx + w * .02, my = by + h * .03;
      ctx.fillStyle = "#111"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my + h * .11); ctx.lineTo(mx + h * .03, my + h * .08); ctx.lineTo(mx + h * .065, my + h * .1); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
}

export function createOutlookStoryScene(output: HTMLCanvasElement, c: OutlookStoryCues): MotionScene {
  const studio = createStudio(output);
  const { scene, key, hemi, rim } = studio;
  scene.fog = new THREE.Fog(0xdfeaf5, 14, 46);
  const set = () => { const g = new THREE.Group(); scene.add(g); return g; };
  const envTex = envelopeTexture();

  // =============== 0 · OFFICE (New York, 11:20 AM): every screen spins
  const OFFICE = set();
  const glassWall = new THREE.Mesh(new THREE.PlaneGeometry(26, 9.75), new THREE.MeshBasicMaterial({ map: skyline(), toneMapped: false }));
  glassWall.position.set(0, 4.2, -6.5); OFFICE.add(glassWall);
  for (let i = -6; i <= 6; i++) { const mull = new THREE.Mesh(new THREE.BoxGeometry(.08, 9, .1), standard(0x2b3540, .4)); mull.position.set(i * 2, 4.2, -6.4); OFFICE.add(mull); }
  const mailTex = [0, 1, 2].map(() => canvasTexture(640, 400, () => undefined));
  let mailKey = "";
  const setMail = (mode: string, spin: number) => {
    const k = `${mode}|${Math.floor(spin * 2)}`; if (k === mailKey) return; mailKey = k;
    mailTex.forEach((tx, i) => { drawMail(tx.ctx, 640, 400, mode, spin + i * 1.3); tx.texture.needsUpdate = true; });
  };
  const heroTex = canvasTexture(960, 600, () => undefined);
  let heroKey = "";
  const setHero = (mode: string, spin: number, click: number) => {
    const k = `${mode}|${Math.floor(spin * 3)}|${click > 0}`; if (k === heroKey) return; heroKey = k;
    drawHero(heroTex.ctx, 960, 600, mode, spin, click); heroTex.texture.needsUpdate = true;
  };
  const deskMat = standard(0xe9e4da, .5), legMat = standard(0x3a4048, .4);
  const workers: ReturnType<typeof mannequin>[] = [];
  const colors = [0x4f86e8, 0xe2483b, 0x1fae6a, 0xffb347, 0x8f7bff, 0x4f86e8];
  let wi = 0;
  const HERO_DESK = { row: 0, col: 1 };
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
    const x = (col - 1.5) * 2.3, z = 1.4 - row * 2.4;
    const top = new THREE.Mesh(new RoundedBoxGeometry(1.7, .06, .8, 2, .02), deskMat); top.position.set(x, .76, z); OFFICE.add(top);
    [-.78, .78].forEach((lx) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.05, .76, .7), legMat); l.position.set(x + lx, .38, z); OFFICE.add(l); });
    const mon = new THREE.Group(); mon.position.set(x, 1.12, z - .22); OFFICE.add(mon);
    mon.add(new THREE.Mesh(new RoundedBoxGeometry(.86, .56, .04, 2, .02), standard(0x15191c, .4)));
    const hero = row === HERO_DESK.row && col === HERO_DESK.col;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(.8, .5), new THREE.MeshBasicMaterial({ map: hero ? heroTex.texture : mailTex[(row + col) % 3].texture, toneMapped: false }));
    screen.position.z = .022; mon.add(screen);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .3, 8), legMat); stem.position.set(x, .9, z - .27); OFFICE.add(stem);
    if ((row + col) % 2 === 0 && !hero) {
      const m = mannequin(colors[wi++ % colors.length]);
      m.root.position.set(x, 0, z + .55); m.root.rotation.y = Math.PI;
      m.hips.position.y = .55; m.rl.upper.rotation.x = m.ll.upper.rotation.x = -1.5; m.rl.lower.rotation.x = m.ll.lower.rotation.x = 1.5;
      m.r.upper.rotation.x = m.l.upper.rotation.x = -.8; m.r.fore.rotation.x = m.l.fore.rotation.x = -.7;
      OFFICE.add(m.root); workers.push(m);
      const chair = new THREE.Mesh(new RoundedBoxGeometry(.5, .06, .5, 2, .02), standard(0x2b3540, .5)); chair.position.set(x, .5, z + .6); OFFICE.add(chair);
    }
  }
  shadowed(OFFICE);
  const HERO: XYZ = [(HERO_DESK.col - 1.5) * 2.3, 1.12, 1.4 - HERO_DESK.row * 2.4 - .2];
  const sun = new THREE.DirectionalLight(0xfff2dc, 1.6); sun.position.set(-4, 6, -8); OFFICE.add(sun);

  // =============== 1 · GLOBE: red pins spread, regions overflow, recovery follows the business day
  const GLOBE = set();
  const tiltG = new THREE.Group(); tiltG.rotation.x = .38; tiltG.position.set(0, 1.9, 0); GLOBE.add(tiltG);
  const spinG = new THREE.Group(); tiltG.add(spinG);
  spinG.add(new THREE.Mesh(new THREE.SphereGeometry(R_GLOBE, 96, 64), new THREE.MeshStandardMaterial({ map: worldTexture(), roughness: .7, metalness: .1, emissive: 0x0b2a44, emissiveIntensity: .45 })));
  const atmo = glow(6.2, 0x3f8cff); (atmo.material as THREE.SpriteMaterial).opacity = .35; tiltG.add(atmo);
  const REGIONS = { na: [-77, 39], eu: [6, 50], ap: [104, 1.3] } as const;
  const cities: { lon: number; lat: number; region: keyof typeof REGIONS; order: number }[] = [
    { lon: -74, lat: 40.7, region: "na", order: 0 }, { lon: -87.6, lat: 41.9, region: "na", order: .1 }, { lon: -122.4, lat: 37.8, region: "na", order: .25 },
    { lon: -79.4, lat: 43.7, region: "na", order: .15 }, { lon: -99, lat: 19.4, region: "na", order: .35 }, { lon: -46.6, lat: -23.5, region: "na", order: .5 },
    { lon: -0.1, lat: 51.5, region: "eu", order: .4 }, { lon: 8.7, lat: 50.1, region: "eu", order: .45 }, { lon: 2.35, lat: 48.9, region: "eu", order: .5 },
    { lon: 4.9, lat: 52.4, region: "eu", order: .55 }, { lon: 18, lat: 59.3, region: "eu", order: .6 }, { lon: 55.3, lat: 25.2, region: "eu", order: .7 },
    { lon: 72.9, lat: 19.1, region: "ap", order: .6 }, { lon: 77.6, lat: 12.97, region: "ap", order: .65 }, { lon: 103.8, lat: 1.35, region: "ap", order: .7 },
    { lon: 139.7, lat: 35.7, region: "ap", order: .8 }, { lon: 151.2, lat: -33.9, region: "ap", order: .9 }, { lon: 121.5, lat: 31.2, region: "ap", order: .75 },
  ];
  const pins = cities.map((p) => {
    const g = new THREE.Group(); g.position.copy(lonLat(p.lon, p.lat, R_GLOBE + .02)); spinG.add(g);
    const dotMat = new THREE.MeshBasicMaterial({ color: GREEN_HEX });
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 10), dotMat); g.add(dot);
    const halo = glow(.55, GREEN_HEX); g.add(halo);
    return { ...p, g, dotMat, halo };
  });
  const regionHub = Object.fromEntries(Object.entries(REGIONS).map(([k, [lon, lat]]) => [k, lonLat(lon, lat, R_GLOBE + .03)])) as Record<keyof typeof REGIONS, THREE.Vector3>;
  const arc = (a: THREE.Vector3, b: THREE.Vector3, lift = 1.0) => {
    const mid = a.clone().add(b).multiplyScalar(.5); mid.setLength(R_GLOBE + lift);
    return new THREE.QuadraticBezierCurve3(a, mid, b);
  };
  const arcs = [arc(regionHub.na, regionHub.eu, 1.1), arc(regionHub.na, regionHub.ap, 1.6), arc(regionHub.eu, regionHub.ap, 1.0)].map((curve) => {
    const geo = new THREE.TubeGeometry(curve, 64, .018, 6, false);
    const mat = new THREE.MeshBasicMaterial({ color: RED_HEX, transparent: true, opacity: .9 });
    const mesh = new THREE.Mesh(geo, mat); spinG.add(mesh);
    const dots = Array.from({ length: 6 }, () => { const s = glow(.28, RED_HEX); spinG.add(s); return s; });
    return { curve, mesh, mat, dots, geo };
  });
  const localLoop = (() => {
    const a = lonLat(-90, 30, R_GLOBE + .03), b = lonLat(-70, 46, R_GLOBE + .03);
    const curve = arc(a, b, .45); const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, .02, 6, false), new THREE.MeshBasicMaterial({ color: 0x7b6cf6 }));
    spinG.add(mesh); const dots = Array.from({ length: 4 }, () => { const s = glow(.3, 0x9d8cff); spinG.add(s); return s; });
    return { curve, mesh, dots };
  })();
  const blockX = plate(.5, .5, (ctx, w, h) => { ctx.strokeStyle = RED; ctx.lineWidth = 30; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(30, 30); ctx.lineTo(w - 30, h - 30); ctx.moveTo(w - 30, 30); ctx.lineTo(30, h - 30); ctx.stroke(); }).mesh;
  GLOBE.add(blockX);
  // 24-hour ring (a torus that fills)
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
  let ringMesh: THREE.Mesh | null = null, ringLast = -1;
  const setRing = (p: number) => {
    const q = Math.round(p * 60) / 60; if (q === ringLast) return; ringLast = q;
    if (ringMesh) { GLOBE.remove(ringMesh); ringMesh.geometry.dispose(); ringMesh = null; }
    if (q <= 0) return;
    ringMesh = new THREE.Mesh(new THREE.TorusGeometry(2.75, .045, 8, 120, Math.PI * 2 * q), ringMat);
    ringMesh.position.set(0, 1.9, 0); ringMesh.rotation.z = Math.PI / 2; ringMesh.scale.x = -1; GLOBE.add(ringMesh);
  };
  const ringBase = new THREE.Mesh(new THREE.TorusGeometry(2.75, .02, 6, 120), new THREE.MeshBasicMaterial({ color: 0x33465a })); ringBase.position.set(0, 1.9, 0); GLOBE.add(ringBase);
  const sunSprite = glow(1.8, 0xffd27a); GLOBE.add(sunSprite);
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 900 }, (_, i) => {
    const rnd = seeded(31 + i); const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1), r = 22 + rnd() * 8; return [r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)];
  }).flat(), 3)), new THREE.PointsMaterial({ color: 0xbfd8ff, size: .06, transparent: true, opacity: .8 }));
  GLOBE.add(stars);
  const globeKey = new THREE.DirectionalLight(0xffffff, 2.2); globeKey.position.set(4, 5, 6); GLOBE.add(globeKey);

  // =============== 2 · GATE CAMPUS: devices → the gateway (14 racks behind an arch) → Exchange mailboxes
  const GATE = set();
  const NG = 14, gx = (i: number) => (i - (NG - 1) / 2) * .62;
  const gateRacks = Array.from({ length: NG }, (_, i) => {
    const mat = new THREE.MeshStandardMaterial({ color: 0x33414c, roughness: .35, metalness: .35, emissive: 0x000000 });
    const box = new THREE.Mesh(new RoundedBoxGeometry(.5, 1.9, .7, 3, .04), mat); box.position.set(gx(i), .95, -1); GATE.add(box);
    const ledMat = new THREE.MeshBasicMaterial({ color: GREEN_HEX });
    for (let k = 0; k < 6; k++) { const led = new THREE.Mesh(new THREE.BoxGeometry(.36, .04, .02), ledMat); led.position.set(gx(i), .3 + k * .26, -.64); GATE.add(led); }
    return { mat, ledMat, box };
  });
  const MAINT = new Set([4, 10]);
  const wrenches = [...MAINT].map((i) => { const w = tag("🔧", "#5d6a70", .4, .4, 120); w.position.set(gx(i), 2.15, -.6); GATE.add(w); return w; });
  const pillarMat = standard(0xd9cdb6, .6);
  [-4.9, 4.9].forEach((x) => { const p = new THREE.Mesh(new RoundedBoxGeometry(.7, 3.4, .9, 3, .06), pillarMat); p.position.set(x, 1.7, .3); GATE.add(p); });
  const lintel = new THREE.Mesh(new RoundedBoxGeometry(10.5, .7, .95, 3, .06), pillarMat); lintel.position.set(0, 3.55, .3); GATE.add(lintel);
  const sign = plate(5.2, .52, (ctx, w, h) => { ctx.fillStyle = INK; rr(ctx, 0, 0, w, h, 26); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 86); ctx.textAlign = "center"; ctx.fillText("NETWORK GATEWAY", w / 2, h / 2 + 30); }).mesh;
  sign.position.set(0, 3.56, .79); GATE.add(sign);
  const gauge = livePlate(1.3, .75, (ctx, w, h, k) => {
    const v = Number(k);
    ctx.fillStyle = "#11181dee"; rr(ctx, 0, 0, w, h, 30); ctx.fill();
    const cx = w / 2, cy = h * .86, r = h * .62;
    ["#1fae6a", "#f0a23c", "#e2483b"].forEach((col, i) => { ctx.strokeStyle = col; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI + i * Math.PI / 3, Math.PI + (i + 1) * Math.PI / 3); ctx.stroke(); });
    const a = Math.PI + v * Math.PI; ctx.strokeStyle = "#fff"; ctx.lineWidth = 12; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r * .9, cy + Math.sin(a) * r * .9); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = font(700, 44); ctx.textAlign = "center"; ctx.fillText("LOAD", cx, h * .42);
  });
  gauge.mesh.position.set(3.5, 3.56, .8); GATE.add(gauge.mesh);
  const vault = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.6, 1.4, 4, .1), standard(0x24527f, .4, .2)); vault.position.set(0, .8, -3.6); GATE.add(vault);
  const vaultTag = tag("✉ EXCHANGE ONLINE · MAILBOXES", BLUE, 3.6, .42, 52); vaultTag.position.set(0, 1.95, -3.2); GATE.add(vaultTag);
  const laptops: THREE.Group[] = [];
  const laptop = (x: number, z: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const base = new THREE.Mesh(new RoundedBoxGeometry(.5, .03, .34, 2, .01), standard(0xb8bec6, .3, .5)); base.position.y = .6; g.add(base);
    const lid = new THREE.Mesh(new RoundedBoxGeometry(.5, .32, .02, 2, .01), standard(0x9aa1aa, .3, .5)); lid.position.set(0, .77, -.16); lid.rotation.x = -.25; g.add(lid);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(.44, .27), new THREE.MeshBasicMaterial({ color: 0x3d8bff })); scr.position.set(0, .77, -.148); scr.rotation.x = -.25; g.add(scr);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, .6, 8), standard(0x5d6a70, .5)); stand.position.y = .3; g.add(stand);
    GATE.add(g); laptops.push(g); return g;
  };
  const rndL = seeded(77);
  for (let i = 0; i < 26; i++) laptop((rndL() - .5) * 9.5, 3.2 + rndL() * 3.2);
  const altGate = new THREE.Group(); altGate.position.set(-7.6, 0, -.8); GATE.add(altGate);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new RoundedBoxGeometry(.45, 1.4, .6, 3, .04), new THREE.MeshStandardMaterial({ color: 0x2e2a4a, emissive: 0x7b6cf6, emissiveIntensity: .25 })); b.position.set((i - 1) * .55, .7, 0); altGate.add(b); }
  const altTag = tag("TEAMS · ALT GATEWAY", PURPLE, 2.2, .36, 48); altTag.position.set(0, 1.8, .3); altGate.add(altTag);
  const altWarn = tag("⚠ ROUTING ISSUE · US EAST", RED, 2.7, .38, 48); altWarn.position.set(0, 2.3, .3); altGate.add(altWarn);
  const okTag = tag("✓ NORMAL FAILOVER", GREEN, 2.2, .36, 48); okTag.position.set(-3.6, 2.6, .9); GATE.add(okTag);
  const hackTag = plate(1.6, .42, (ctx, w, h) => { ctx.fillStyle = "#1b2730"; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#cfd8dc"; ctx.font = font(700, 70); ctx.textAlign = "center"; ctx.fillText("HACK?", w / 2, h / 2 + 24); ctx.strokeStyle = RED; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(40, h / 2); ctx.lineTo(w - 40, h / 2); ctx.stroke(); }).mesh;
  hackTag.position.set(0, 2.45, 1.0); GATE.add(hackTag);
  const maintTag = tag("ROUTINE MAINTENANCE", "#5d6a70", 2.4, .36, 48); maintTag.position.set(gx(4) + 1.2, 2.55, -.6); GATE.add(maintTag);
  const bugMat = new THREE.MeshStandardMaterial({ color: 0xe2483b, emissive: 0xe2483b, emissiveIntensity: .9, roughness: .3 });
  const makeBug = () => {
    const bug = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(.13, 18, 12), bugMat); body.scale.set(1, .7, 1.4); bug.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 10), bugMat); head.position.z = .2; bug.add(head);
    for (let i = 0; i < 6; i++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .2, 5), standard(0x3a0f0c)); const s = i < 3 ? 1 : -1; leg.position.set(s * .14, -.02, -.1 + (i % 3) * .1); leg.rotation.z = s * 1.0; bug.add(leg); }
    return bug;
  };
  const gateBug = makeBug(); gateBug.position.set(gx(7), 1.2, -.5); gateBug.rotation.x = -1.2; GATE.add(gateBug);
  const gateBugGlow = glow(1.6, RED_HEX); gateBugGlow.position.set(gx(7), 1.2, -.45); GATE.add(gateBugGlow);
  const moon = glow(1.6, 0xdfe8ff); moon.position.set(5.5, 6.2, -6); GATE.add(moon);
  const sunrise = glow(5, 0xffb070); sunrise.position.set(-6, 2.2, -8); GATE.add(sunrise);
  const gateLight = new THREE.PointLight(0xbfd8ff, 30, 18, 1.2); gateLight.position.set(0, 4.5, 3.5); GATE.add(gateLight);
  const redLight = new THREE.PointLight(RED_HEX, 0, 8, 1.4); redLight.position.set(gx(7), 1.6, .8); GATE.add(redLight);
  // request particles (envelopes) and Teams particles (purple)
  const envMat = (color: number) => new THREE.SpriteMaterial({ map: envTex, color, transparent: true, depthWrite: false });
  const mailParts = Array.from({ length: 90 }, (_, i) => { const s = new THREE.Sprite(envMat(0xffffff)); s.scale.set(.24, .18, 1); s.userData.seed = (i * .6180339) % 1; GATE.add(s); return s; });
  const teamsParts = Array.from({ length: 36 }, (_, i) => { const s = glow(.26, 0x9d8cff); s.userData.seed = (i * .3819) % 1; GATE.add(s); return s; });
  const teamsCurve = new THREE.CubicBezierCurve3(new THREE.Vector3(-7.6, 1.2, -.2), new THREE.Vector3(-6.4, 3.6, 1.6), new THREE.Vector3(-3.2, 3.2, 1.6), new THREE.Vector3(-1.5, 1.2, -.6));
  shadowed(GATE);

  // =============== 3 · CHIP + LAB: lock contention inside a process; old vs new hardware; the revert
  const CHIP = set();
  const dieTex = (cols: number, rows: number) => {
    const tex = canvasTexture(640, 640, () => undefined); let last = "";
    const draw = (state: string, heat: number) => {
      const k = `${state}|${Math.round(heat * 20)}`; if (k === last) return; last = k;
      const ctx = tex.ctx; ctx.fillStyle = "#0c1318"; ctx.fillRect(0, 0, 640, 640);
      ctx.strokeStyle = "#2f5a52"; ctx.lineWidth = 6; rr(ctx, 10, 10, 620, 620, 28); ctx.stroke();
      const cw = 560 / cols, ch = 560 / rows;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const idx = j * cols + i, hot = (idx * 37 % 100) / 100 < heat;
        ctx.fillStyle = state === "ok" ? "#1fae6a" : hot ? (state === "jam" ? "#e2483b" : "#f0a23c") : "#1fae6a";
        rr(ctx, 40 + i * cw + 4, 40 + j * ch + 4, cw - 8, ch - 8, Math.min(cw, ch) * .18); ctx.fill();
      }
      tex.texture.needsUpdate = true;
    };
    return { tex, draw };
  };
  const bigDie = dieTex(8, 8);
  const board = new THREE.Mesh(new RoundedBoxGeometry(3.6, 3.6, .2, 4, .08), standard(0x14301f, .5, .2)); board.position.set(0, 1.9, -.3); CHIP.add(board);
  const die = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), new THREE.MeshBasicMaterial({ map: bigDie.tex.texture, toneMapped: false })); die.position.set(0, 1.9, -.19); CHIP.add(die);
  const lockG = new THREE.Group(); lockG.position.set(0, 1.75, .45); CHIP.add(lockG);
  const lockMat = new THREE.MeshStandardMaterial({ color: 0xffc46b, metalness: .6, roughness: .3, emissive: 0x000000 });
  const lockBody = new THREE.Mesh(new RoundedBoxGeometry(.62, .5, .24, 3, .06), lockMat); lockG.add(lockBody);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(.2, .05, 10, 24, Math.PI), lockMat); shackle.position.y = .25; lockG.add(shackle);
  const lockGlow = glow(2.2, RED_HEX); lockGlow.position.copy(lockG.position); CHIP.add(lockGlow);
  const procTag = livePlate(2.6, .38, (ctx, w, h, k) => { ctx.fillStyle = k === "conn" ? "#c8541f" : "#26363c"; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 50); ctx.textAlign = "center"; ctx.fillText(k === "conn" ? "CONNECTION PROCESS" : "INTERNAL PROCESS · 1 LOCK", w / 2, h / 2 + 18); });
  procTag.mesh.position.set(0, 3.95, .1); CHIP.add(procTag.mesh);
  const threads = Array.from({ length: 48 }, (_, i) => {
    const s = glow(.24, 0x7fe0ff); const col = i % 8, row = Math.floor(i / 8) % 8;
    s.userData.home = new THREE.Vector3(-1.36 + col * .39, 3.2 - row * .39, -.1);
    s.userData.seed = (i * .73) % 1; CHIP.add(s); return s;
  });
  const meter = (label: string, x: number) => {
    const frame = new THREE.Mesh(new RoundedBoxGeometry(.5, 2.6, .12, 3, .05), standard(0x1b2328, .4)); frame.position.set(x, 1.6, .1); CHIP.add(frame);
    const fillMat = new THREE.MeshBasicMaterial({ color: GREEN_HEX });
    const fill = new THREE.Mesh(new THREE.BoxGeometry(.36, 2.4, .05), fillMat); fill.position.set(x, .4, .2); CHIP.add(fill);
    const lab = tag(label, "#26363c", .95, .28, 38); lab.position.set(x, 3.15, .2); CHIP.add(lab);
    return { frame, fill, fillMat, lab, x };
  };
  const cpuM = meter("CPU", 2.35), memM = meter("MEMORY", 3.45);
  const calPlate = livePlate(1.6, 1.2, (ctx, w, h, k) => {
    const [m, state] = k.split("|");
    ctx.fillStyle = "#fbf8f1"; rr(ctx, 0, 0, w, h, 30); ctx.fill();
    ctx.fillStyle = state === "red" ? RED : state === "green" ? GREEN : "#2b4a7a"; rr(ctx, 0, 0, w, h * .26, 30); ctx.fill(); ctx.fillRect(0, h * .13, w, h * .13);
    ctx.fillStyle = "#fff"; ctx.font = font(700, 62); ctx.textAlign = "center"; ctx.fillText("2026", w / 2, h * .2);
    ctx.fillStyle = INK; ctx.font = font(700, 170); ctx.fillText(m, w / 2, h * .76);
    if (state === "green") { ctx.fillStyle = GREEN; ctx.font = font(700, 50); ctx.fillText("✓ pre-July code", w / 2, h * .95); }
  });
  calPlate.mesh.position.set(-2.9, 2.6, .2); CHIP.add(calPlate.mesh);
  const updateBox = new THREE.Mesh(new RoundedBoxGeometry(.7, .5, .5, 3, .05), new THREE.MeshStandardMaterial({ color: 0x3b6fc8, emissive: 0x3b6fc8, emissiveIntensity: .35 })); CHIP.add(updateBox);
  const updateTag = tag("JULY UPDATE", "#3b6fc8", 1.4, .3, 46); CHIP.add(updateTag);
  const lever = new THREE.Group(); lever.position.set(-2.9, .9, .4); CHIP.add(lever);
  const leverBase = new THREE.Mesh(new RoundedBoxGeometry(.9, .3, .5, 3, .05), standard(0x26363c, .4)); lever.add(leverBase);
  const leverArm = new THREE.Group(); leverArm.position.y = .15; lever.add(leverArm);
  const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .8, 10), standard(0xcfd8dc, .3, .6)); armMesh.position.y = .4; leverArm.add(armMesh);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), new THREE.MeshStandardMaterial({ color: RED_HEX, emissive: RED_HEX, emissiveIntensity: .4 })); knob.position.y = .82; leverArm.add(knob);
  const leverTag = tag("REVERT", "#26363c", 1.0, .28, 44); leverTag.position.set(-2.9, .45, .7); CHIP.add(leverTag);
  // lab: old (few cores) vs new (many cores) machines
  const smallDie = dieTex(4, 2);
  const oldBox = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1.2, .9, 3, .06), standard(0x3a4048, .45)); oldBox.position.set(-2.2, .6, 3.2); CHIP.add(oldBox);
  const oldScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .55), new THREE.MeshBasicMaterial({ map: smallDie.tex.texture, toneMapped: false })); oldScreen.position.set(-2.2, .65, 3.66); CHIP.add(oldScreen);
  const newDie = dieTex(8, 8);
  const newBox = new THREE.Mesh(new RoundedBoxGeometry(2.0, 2.4, 1.0, 3, .06), standard(0x1b2328, .4)); newBox.position.set(1.5, 1.2, 3.0); CHIP.add(newBox);
  const newScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: newDie.tex.texture, toneMapped: false })); newScreen.position.set(1.5, 1.3, 3.51); CHIP.add(newScreen);
  const oldTag = tag("PURANI · KAM CORES", "#3b6fc8", 2.0, .32, 46); oldTag.position.set(-2.2, 1.5, 3.4); CHIP.add(oldTag);
  const newTag = tag("NAYI · ZYADA CORES", "#c8541f", 2.0, .32, 46); newTag.position.set(1.5, 2.75, 3.3); CHIP.add(newTag);
  const passTag = tag("TEST ✓", GREEN, 1.0, .32, 50); passTag.position.set(-2.2, 1.95, 3.4); CHIP.add(passTag);
  const bugTag = tag("BUG 💥", RED, 1.0, .32, 50); bugTag.position.set(1.5, 3.2, 3.3); CHIP.add(bugTag);
  const benchTag = tag("LOAD TEST · NEWEST HARDWARE ✓", GREEN, 3.4, .34, 46); benchTag.position.set(1.5, 3.2, 3.3); CHIP.add(benchTag);
  const newHeat = glow(4, RED_HEX); newHeat.position.set(1.5, 1.3, 2.6); CHIP.add(newHeat);
  const magnifier = new THREE.Group(); CHIP.add(magnifier);
  const lens = new THREE.Mesh(new THREE.TorusGeometry(.55, .06, 12, 40), standard(0xcfd8dc, .2, .8)); magnifier.add(lens);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .8, 10), standard(0x3a2a1a, .5)); handle.position.set(.55, -.55, 0); handle.rotation.z = .78; magnifier.add(handle);
  const glassL = new THREE.Mesh(new THREE.CircleGeometry(.52, 32), new THREE.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: .18, roughness: .05 })); magnifier.add(glassL);
  const chipLight = new THREE.PointLight(0xbfd8ff, 26, 14, 1.3); chipLight.position.set(0, 4, 5); CHIP.add(chipLight);
  const chipRed = new THREE.PointLight(RED_HEX, 0, 8, 1.4); chipRed.position.set(0, 2, 2); CHIP.add(chipRed);
  shadowed(CHIP);

  // =============== 4 · DATA CENTRE: a load balancer spreading traffic over 4 capacity units × 6 servers
  const DC = set();
  const NS = DC_UNITS * DC_PER;
  const sx = (i: number) => (i % DC_PER - (DC_PER - 1) / 2) * 1.15, sz = (i: number) => -Math.floor(i / DC_PER) * 1.7;
  const LB = new THREE.Vector3(0, 1.0, 4.2);
  const lbBody = new THREE.Mesh(new THREE.CylinderGeometry(.75, .85, .5, 6), new THREE.MeshStandardMaterial({ color: 0x24527f, emissive: 0x3d8bff, emissiveIntensity: .35, roughness: .35 })); lbBody.position.copy(LB); DC.add(lbBody);
  const lbTag = tag("LOAD BALANCER", BLUE, 2.0, .34, 50); lbTag.position.set(LB.x, LB.y + .65, LB.z + .1); DC.add(lbTag);
  const lbQueue = glow(1.2, 0x7fc0ff); lbQueue.position.set(LB.x, LB.y + .2, LB.z + .9); DC.add(lbQueue);
  const servers = Array.from({ length: NS }, (_, i) => {
    const g = new THREE.Group(); g.position.set(sx(i), 0, sz(i)); DC.add(g);
    const mat = new THREE.MeshStandardMaterial({ color: 0x2d3a44, roughness: .35, metalness: .35, emissive: 0x000000 });
    const box = new THREE.Mesh(new RoundedBoxGeometry(.72, 1.5, .7, 3, .04), mat); box.position.y = .75; g.add(box);
    const ledMat = new THREE.MeshBasicMaterial({ color: GREEN_HEX });
    for (let k = 0; k < 5; k++) { const led = new THREE.Mesh(new THREE.BoxGeometry(.5, .04, .02), ledMat); led.position.set(0, .3 + k * .25, .36); g.add(led); }
    const barMat = new THREE.MeshBasicMaterial({ color: GREEN_HEX });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(.6, .07, .07), barMat); bar.position.set(0, 1.62, .2); g.add(bar);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.18, .035, 8, 32, Math.PI * 1.6), new THREE.MeshBasicMaterial({ color: 0x7fe0ff })); ring.position.set(0, .95, .45); g.add(ring);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x3d8bff, transparent: true, opacity: .6 });
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([LB.clone(), new THREE.Vector3(sx(i), 1.2, sz(i) + .4)]), lineMat); DC.add(line);
    return { g, mat, ledMat, barMat, bar, ring, lineMat, line, target: new THREE.Vector3(sx(i), 1.2, sz(i) + .4) };
  });
  const extra = Array.from({ length: DC_PER }, (_, j) => {
    const g = new THREE.Group(); g.position.set((j - (DC_PER - 1) / 2) * 1.15, 0, -DC_UNITS * 1.7); DC.add(g);
    const mat = new THREE.MeshStandardMaterial({ color: 0x35304a, roughness: .35, metalness: .3, emissive: 0x000000 });
    const box = new THREE.Mesh(new RoundedBoxGeometry(.72, 1.5, .7, 3, .04), mat); box.position.y = .75; g.add(box);
    const ledMat = new THREE.MeshBasicMaterial({ color: GREEN_HEX });
    for (let k = 0; k < 5; k++) { const led = new THREE.Mesh(new THREE.BoxGeometry(.5, .04, .02), ledMat); led.position.set(0, .3 + k * .25, .36); g.add(led); }
    return { g, mat, ledMat };
  });
  const extraTag = tag("+ CAPACITY", PURPLE, 1.6, .32, 48); extraTag.position.set(0, 2.1, -DC_UNITS * 1.7 + .4); DC.add(extraTag);
  const unitTags = Array.from({ length: DC_UNITS }, (_, u) => { const t = tag(`UNIT ${u + 1}`, "#26363c", 1.0, .26, 40); t.position.set(-4.0, 1.6, -u * 1.7 + .2); DC.add(t); return t; });
  const checklist = livePlate(1.9, 1.3, (ctx, w, h, k) => {
    const n = Number(k);
    ctx.fillStyle = "#0f2a3aee"; rr(ctx, 0, 0, w, h, 26); ctx.fill(); ctx.strokeStyle = "#7fe0ff"; ctx.lineWidth = 5; rr(ctx, 4, 4, w - 8, h - 8, 24); ctx.stroke();
    ctx.fillStyle = "#7fe0ff"; ctx.font = font(700, 50); ctx.textAlign = "left"; ctx.fillText("HEALTH CHECK v2", 30, 66);
    ["new check", "auto-restart", "more capacity"].forEach((s, i) => { ctx.fillStyle = i < n ? "#7fffb4" : "#ffffff66"; ctx.font = font(600, 44); ctx.fillText(`${i < n ? "✓" : "○"} ${s}`, 40, 140 + i * 66); });
  });
  checklist.mesh.position.set(3.4, 2.5, 1.2); DC.add(checklist.mesh);
  const rollbackBtn = livePlate(2.0, .6, (ctx, w, h, k) => {
    ctx.fillStyle = k === "x" ? "#5a1e18" : "#26363c"; rr(ctx, 0, 0, w, h, h / 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = font(700, 64); ctx.textAlign = "center"; ctx.fillText(k === "x" ? "⟲ ROLLBACK ✗" : "⟲ ROLLBACK", w / 2, h / 2 + 22);
  });
  rollbackBtn.mesh.position.set(0, 2.7, 2.6); DC.add(rollbackBtn.mesh);
  const stepPlate = livePlate(2.6, .46, (ctx, w, h, k) => {
    ctx.fillStyle = "#1fae6a"; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 58); ctx.textAlign = "center"; ctx.fillText(k, w / 2, h / 2 + 20);
  });
  DC.add(stepPlate.mesh);
  const patch = new THREE.Mesh(new RoundedBoxGeometry(.4, .26, .12, 3, .03), new THREE.MeshStandardMaterial({ color: GREEN_HEX, emissive: GREEN_HEX, emissiveIntensity: .8 })); DC.add(patch);
  const valve = livePlate(1.5, .9, (ctx, w, h, k) => {
    const v = Number(k);
    ctx.fillStyle = "#11181dee"; rr(ctx, 0, 0, w, h, 30); ctx.fill();
    ctx.fillStyle = "#ffffff99"; ctx.font = font(700, 40); ctx.textAlign = "center"; ctx.fillText("ADMISSION CONTROL", w / 2, 56);
    ctx.fillStyle = "#26363c"; rr(ctx, 40, 90, w - 80, 60, 30); ctx.fill();
    ctx.fillStyle = "#1fae6a"; rr(ctx, 40, 90, (w - 80) * Math.max(.06, v), 60, 30); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = font(700, 46); ctx.fillText(`${Math.round(v * 100)}% traffic`, w / 2, 205);
  });
  DC.add(valve.mesh);
  const dcParts = Array.from({ length: 150 }, (_, i) => { const s = glow(.2, 0x7fc0ff); s.userData.seed = (i * .6180339) % 1; s.userData.pick = (i * 7919) % 997 / 997; DC.add(s); return s; });
  const waveParts = Array.from({ length: 90 }, (_, i) => { const s = glow(.32, 0xff9a7a); s.userData.seed = (i * .37) % 1; DC.add(s); return s; });
  const dcLight = new THREE.PointLight(0x8fb8ff, 40, 20, 1.2); dcLight.position.set(0, 5, 5); DC.add(dcLight);
  const dcRed = new THREE.PointLight(RED_HEX, 0, 16, 1.3); dcRed.position.set(0, 3.5, -1); DC.add(dcRed);
  shadowed(DC);
  const FT = failTimes(c);

  const sets = [OFFICE, GLOBE, GATE, CHIP, DC];
  const bgs = [0xdfeaf5, 0x040810, 0x7f9bb8, 0x0b1016, 0x070d14];

  // =============== Camera
  const { camera, shot } = createCamera(40);
  const S = (target: XYZ, dir: XYZ, width: number): Pose => shot(target, dir, width);
  const cut = (at: number, pose: Pose): Move => [at, at, pose];
  const go = (from: number, to: number, pose: Pose, ease = inOut): Move => [from, to, pose, ease];
  const lin = (n: number) => clamp(n);
  const HERO_SHOT = S([HERO[0], HERO[1] + .02, HERO[2]], [0, .03, 1], .95);
  const G_WIDE = S([0, 1.9, 0], [0, .05, 1], 7.2);
  const HERO_SRV = 2;
  const track = poseTrack([
    cut(0, S([0, 1.6, -1.2], [.05, .22, 1], 7.4)),
    go(0, c.nothing, S([HERO[0], 1.25, .6], [.03, .14, 1], 3.0), lin),
    go(c.nothing, c.nothing + .7, S([HERO[0], HERO[1], HERO[2]], [0, .05, 1], 1.3)),
    go(c.refresh - .2, c.refresh + .3, HERO_SHOT),
    go(c.calendar, c.calendar + .4, S([HERO[0], HERO[1], HERO[2]], [.08, .05, 1], 1.15)),
    cut(c.world, S([0, 1.9, 0], [0, .05, 1], 9.0)),
    go(c.world, c.day, G_WIDE, lin),
    go(c.day, c.hack, S([0, 1.9, 0], [0, .05, 1], 8.2), lin),
    cut(c.hack, S([0, 1.6, -.5], [0, .2, 1], 9.5)),
    go(c.look, c.requests, S([0, 1.4, .8], [.2, .28, 1], 10)),
    go(c.requests, c.gate, S([0, 1.3, 2.0], [-.1, .22, 1], 9), lin),
    go(c.gate, c.maint, S([0, 2.1, 0], [0, .12, 1], 10.5)),
    go(c.maint, c.off + .6, S([gx(4), 1.2, -.6], [.15, .06, 1], 5.5)),
    cut(c.night, S([-5.0, 1.6, -.4], [.1, .2, 1], 8.5)),
    go(c.teams, c.normal, S([-3.6, 1.8, .2], [0, .22, 1], 9.5), lin),
    go(c.morning, c.peak, S([0, 1.6, 1], [0, .25, 1], 11)),
    go(c.peak, c.wake, S([1.5, 2.4, .4], [-.1, .12, 1], 7), lin),
    go(c.wake, c.wake + .9, S([gx(7), 1.3, -.6], [0, .3, 1], 3.8)),
    cut(c.july, S([-1.5, 2.0, 0], [.08, .1, 1], 6.4)),
    go(c.hidden, c.load, S([0, 2.0, 0], [0, .05, 1], 4.4)),
    go(c.load, c.cpu, S([0, 1.9, .3], [0, .04, 1], 3.6), lin),
    go(c.cpu, c.cpu + .6, S([1.6, 1.8, .2], [-.05, .04, 1], 5.8)),
    cut(c.why, S([-.3, 1.4, 3.2], [0, .2, 1], 7.2)),
    go(c.old, c.old + .6, S([-2.2, 1.1, 3.3], [.05, .12, 1], 3.4)),
    go(c.newer, c.newer + .7, S([1.5, 1.6, 3.2], [-.05, .1, 1], 3.8)),
    cut(c.asli, S([0, 1.2, -1.5], [0, .55, 1], 10.5)),
    go(c.asli, c.stop, S([0, 1.2, -1.2], [0, .62, 1], 9.6), lin),
    go(c.stop, c.region, S([0, 1.0, -1.4], [.15, .68, 1], 8.8), lin),
    cut(c.region, S([0, 1.9, 0], [0, .05, 1], 7.6)),
    go(c.region, c.world2, S([0, 1.9, 0], [0, .05, 1], 7.0), lin),
    go(c.world2, c.name, S([0, 1.9, 0], [0, .05, 1], 8.0), lin),
    cut(c.name, S([0, 1.0, -1.4], [-.2, .62, 1], 9.4)),
    go(c.restart, c.on, S([-.6, 1.0, -.6], [-.45, .6, 1], 6.4)),
    go(c.flood, c.flood + .5, S([0, 1.0, .6], [-.2, .5, 1], 8.6)),
    go(c.health, c.health + .7, S([1.5, 1.3, -1.5], [.2, .4, 1], 9.0)),
    go(c.tik, c.rollback, S([0, 1.2, -1.2], [0, .5, 1], 9.6), lin),
    go(c.rollback, c.rollback + .6, S([0, 2.0, 0], [0, .45, 1], 7.6)),
    cut(c.found, S([0, 1.85, .4], [0, .05, 1], 2.6)),
    go(c.found, c.revert, S([0, 1.85, .4], [0, .05, 1], 2.2), lin),
    go(c.revert, c.revert + .7, S([-1.4, 2.0, 0], [.08, .08, 1], 5.6)),
    cut(c.five, S([sx(HERO_SRV), 1.1, .6], [-.6, .5, 1], 5.2)),
    go(c.s1, c.s5 + .8, S([sx(HERO_SRV), 1.2, .9], [-.6, .45, 1], 4.6), lin),
    go(c.groups, c.groups + .8, S([0, 1.0, -1.6], [-.2, .7, 1], 9.6)),
    cut(c.offices, S([0, 1.9, 0], [0, .05, 1], 7.2)),
    cut(c.plan, S([sx(HERO_SRV), 1.4, .6], [-.6, .5, 1], 6.0)),
    go(c.ramp, c.local, S([sx(HERO_SRV), 1.4, .6], [-.55, .5, 1], 5.4), lin),
    cut(c.local, S([0, 1.9, 0], [0, .05, 1], 6.6)),
    cut(c.testing, S([1.5, 1.7, 3.2], [-.1, .12, 1], 4.6)),
    cut(c.cta, S([0, 1.6, -1.2], [.05, .22, 1], 7.4)),
  ]);
  let lastPose = track(0);

  // ---- per-set state
  const globeYaw = (t: number) => {
    if (t < c.hack) return lerp(faceLon(-60), faceLon(60), span(t, c.world, c.hack - c.world));
    if (t < c.name) return lerp(faceLon(-80), faceLon(30), span(t, c.region, c.name - c.region));
    if (t < c.plan) { const k = span(t, c.offices, c.plan - c.offices); return lerp(faceLon(110), faceLon(-70), k); }
    return faceLon(-80);
  };
  const alive = (i: number, t: number) => t < FT[i];

  function apply(t: number) {
    const idx = storySet(c, t);
    sets.forEach((s, i) => { s.visible = i === idx; });
    const night = idx === 2 && t >= c.night && t < c.morning;
    const dawn = idx === 2 ? span(t, c.morning, .8) : 0;
    let bg = new THREE.Color(bgs[idx]);
    if (idx === 2) bg = new THREE.Color(night ? 0x0d1626 : 0x7f9bb8).lerp(new THREE.Color(0xc0835a), t >= c.morning ? dawn : 0);
    (scene.fog as THREE.Fog).near = idx === 2 ? 22 : 14; (scene.fog as THREE.Fog).far = idx === 2 ? 64 : 46;
    (scene.background as THREE.Color).copy(bg); (scene.fog as THREE.Fog).color.copy(bg);
    const lightSet = idx === 0 || (idx === 2 && !night);
    studio.tableMaterial.color.setHex(idx === 0 ? 0xb9bcc0 : idx === 2 ? (night ? 0x1d2636 : 0x9c958a) : 0x0f151b);
    studio.wallMaterial.color.setHex(idx === 0 ? 0xdfe6ee : idx === 2 ? (night ? 0x101a2a : t >= c.morning ? 0xb98a66 : 0x86a0bb) : 0x0b1016);
    key.intensity = lightSet ? 2.4 : night ? .5 : .9; hemi.intensity = lightSet ? 1.3 : night ? .35 : .4; rim.intensity = lightSet ? 1.0 : 1.4;
    scene.environmentIntensity = lightSet ? .6 : .25;

    // ---- 0 · office
    if (idx === 0) {
      const loop = t >= c.cta;
      setMail(loop ? "ok" : "load", t * 6);
      const heroMode = loop ? "ok" : t >= c.calendar ? "calendar" : t >= c.refresh ? "refresh" : "load";
      const click = t >= c.refresh ? ((t - c.refresh) % .55 < .12 ? 1 : 0) : 0;
      setHero(heroMode, t * 6, click);
      workers.forEach((w, i) => { w.head.rotation.x = .3 + Math.sin(t * 1.5 + i) * .06; w.r.fore.rotation.x = -.7 + (loop ? Math.sin(t * 16 + i) * .05 : Math.sin(t * 9 + i) * (t > c.refresh && t < c.world ? .12 : 0)); });
    }

    // ---- 1 · globe
    if (idx === 1) {
      spinG.rotation.y = globeYaw(t);
      const pinState = (p: (typeof pins)[number]): number => { // 0 green, 1 red
        if (t < c.hack) return t > c.world + .2 + p.order * (c.day - c.world) ? 1 : 0;
        if (t < c.name) {
          if (p.region === "na") return 1;
          const at = p.region === "eu" ? c.same - .2 : c.same + .2;
          return t > at + p.order * .4 ? 1 : 0;
        }
        if (t < c.plan) {
          const order = { ap: 0, eu: .38, na: .72 }[p.region];
          return t > c.offices + .3 + order * Math.max(.8, c.plan - c.offices - .4) ? 0 : 1;
        }
        return 0;
      };
      pins.forEach((p) => {
        const red = pinState(p);
        p.dotMat.color.setHex(red ? RED_HEX : GREEN_HEX); (p.halo.material as THREE.SpriteMaterial).color.setHex(red ? RED_HEX : GREEN_HEX);
        p.halo.scale.setScalar(red ? .55 + Math.sin(t * 9 + p.lon) * .12 : .45);
      });
      const showArcs = t >= c.region && t < c.name;
      arcs.forEach((a, i) => {
        const grow = span(t, (i === 2 ? c.same : c.region + .15) + i * .1, .7);
        a.mesh.visible = showArcs && grow > 0; a.geo.setDrawRange(0, Math.floor(grow * a.geo.index!.count / 6) * 6);
        a.dots.forEach((d, k) => { const u = (t * .7 + k / a.dots.length) % 1; d.visible = showArcs && grow > .98; d.position.copy(a.curve.getPoint(u)); });
      });
      const showLocal = t >= c.local && t < c.testing;
      localLoop.mesh.visible = showLocal; localLoop.dots.forEach((d, k) => { d.visible = showLocal; d.position.copy(localLoop.curve.getPoint((t * .8 + k / 4) % 1)); });
      blockX.visible = showLocal; if (showLocal) { const p = lonLat(-30, 45, R_GLOBE + .6).applyEuler(new THREE.Euler(.38, spinG.rotation.y, 0, "YXZ")); blockX.position.set(p.x, p.y + 1.9, p.z); blockX.lookAt(camera.position); }
      setRing(t < c.hack ? span(t, c.day, Math.max(.6, c.hack - c.day - .2)) : 0);
      ringBase.visible = t < c.hack;
      const showSun = t >= c.offices && t < c.plan;
      sunSprite.visible = showSun;
      if (showSun) sunSprite.position.set(3.6, 3.2, 1.5);
      stars.rotation.y = t * .01;
    }

    // ---- 2 · gate campus
    if (idx === 2) {
      const peak = t >= c.morning ? span(t, c.morning, Math.max(.6, c.wake - c.morning)) : 0;
      const load = t < c.night ? .38 : t < c.morning ? .3 + span(t, c.teams, .8) * .12 : .42 + peak * .55;
      gauge.set((Math.round(load * 40) / 40).toFixed(3));
      const waking = t >= c.wake;
      gateRacks.forEach((r, i) => {
        const maint = MAINT.has(i) && t >= c.maint;
        const sick = waking && (i === 7 || (t > c.wake + .7 && (i === 6 || i === 8)));
        r.ledMat.color.setHex(maint ? OFF_HEX : sick ? RED_HEX : night ? 0x2fd28a : GREEN_HEX);
        r.mat.emissive.setHex(sick ? RED_HEX : 0x000000); r.mat.emissiveIntensity = sick ? .4 + Math.sin(t * 18) * .25 : 0;
        r.mat.color.setHex(maint ? 0x22282e : 0x33414c);
      });
      wrenches.forEach((w) => { w.visible = t >= c.maint; w.position.y = 2.15 + Math.sin(t * 3) * .03; });
      maintTag.visible = t >= c.maint && t < c.night;
      hackTag.visible = t >= c.hack && t < c.date;
      vaultTag.visible = t >= c.requests - .2 && t < c.maint;
      const close = t >= c.wake;
      lintel.visible = sign.visible = !close; gauge.mesh.visible = t >= c.teams && !close;
      const showAlt = t >= c.night;
      altGate.visible = showAlt; altWarn.visible = showAlt && t < c.morning;
      okTag.visible = t >= c.normal && t < c.morning;
      moon.visible = night; sunrise.visible = t >= c.morning; (sunrise.material as THREE.SpriteMaterial).opacity = .4 + dawn * .5;
      gateBug.visible = waking; gateBug.scale.setScalar(waking ? out(span(t, c.wake, .35)) : .01); gateBug.rotation.z = Math.sin(t * 6) * .4;
      (gateBugGlow.material as THREE.SpriteMaterial).opacity = waking ? .6 + Math.sin(t * 8) * .2 : 0;
      redLight.intensity = waking ? 18 + Math.sin(t * 12) * 6 : 0;
      gateLight.intensity = night ? 12 : 30; gateLight.color.setHex(night ? 0x8fa8ff : t >= c.morning ? 0xffd8b0 : 0xbfd8ff);
      const extraDevices = t >= c.morning ? Math.floor(span(t, c.morning, .9) * laptops.length) : Math.floor(laptops.length * (night ? .35 : .7));
      laptops.forEach((l, i) => { l.visible = t < c.morning ? i < extraDevices : true; l.scale.setScalar(i >= laptops.length * .7 && t >= c.morning ? out(span(t, c.morning + (i % 8) * .06, .3)) || .01 : 1); });
      // envelopes: device → rack gap → vault
      const flowing = t >= c.requests - .3;
      const rate = t >= c.morning ? 1 + peak * 1.6 : night ? .6 : 1;
      mailParts.forEach((p, i) => {
        const lane = i % NG; const rack = MAINT.has(lane) && t >= c.maint ? (lane + 1) % NG : lane;
        const u = (t * .42 * rate + (p.userData.seed as number)) % 1;
        const from = laptops[i % laptops.length].position, rx = gx(rack);
        let x: number, y: number, z: number;
        if (u < .55) { const k = u / .55; x = lerp(from.x, rx, k); z = lerp(from.z, -.6, k); y = .9 + Math.sin(k * Math.PI) * .7; }
        else { const k = (u - .55) / .45; x = lerp(rx, (rx * .3), k); z = lerp(-1.3, -3.0, k); y = lerp(1.0, 1.2, k); }
        const stuck = waking && t > c.wake + .4 && (rack === 7 || rack === 6 || rack === 8) && u > .5;
        p.visible = flowing && !stuck && (i < mailParts.length * Math.min(1, .45 + (rate - 1) * .4) || t >= c.morning);
        p.position.set(x, y, z);
      });
      teamsParts.forEach((p) => { const u = (t * .45 + (p.userData.seed as number)) % 1; p.visible = t >= c.teams; p.position.copy(teamsCurve.getPoint(u)); });
    }

    // ---- 3 · chip + lab
    if (idx === 3) {
      const fixing = t >= c.found;
      const reverted = t >= c.revert + .5;
      const testing = t >= c.testing;
      const contention = fixing ? (reverted ? 0 : 1) : t < c.load ? 0 : span(t, c.load, Math.max(.5, c.fight - c.load)) * .6 + span(t, c.fight, .8) * .4;
      bigDie.draw(contention > .7 ? "jam" : contention > 0 ? "warm" : "ok", contention);
      procTag.set(fixing ? "conn" : "lock"); procTag.mesh.visible = (t >= c.hidden && t < c.cpu) || (fixing && t >= c.revert && !testing);
      lockMat.emissive.setHex(contention > .2 ? RED_HEX : reverted ? GREEN_HEX : 0x000000); lockMat.emissiveIntensity = contention > .2 ? .4 + Math.sin(t * 14) * .25 : reverted ? .4 : 0;
      shackle.position.y = .25 + (reverted ? out(span(t, c.revert + .5, .4)) * .22 : 0);
      (lockGlow.material as THREE.SpriteMaterial).opacity = contention * .7;
      chipRed.intensity = contention * 16;
      threads.forEach((s, i) => {
        const home = s.userData.home as THREE.Vector3, seed = s.userData.seed as number;
        const pull = reverted ? 0 : contention;
        const ang = seed * Math.PI * 2 + t * (1.5 + contention * 6);
        const ringR = .35 + (i % 6) * .09;
        const target = new THREE.Vector3(lockG.position.x + Math.cos(ang) * ringR, lockG.position.y + Math.sin(ang) * ringR * .8, .45 + (i % 3) * .05);
        const flowU = (t * .6 + seed) % 1;
        const free = reverted ? new THREE.Vector3(lerp(home.x, 0, flowU), lerp(home.y, 1.75, flowU), .4) : home.clone();
        s.position.copy(free.lerp(target, pull));
        (s.material as THREE.SpriteMaterial).color.setHex(pull > .6 ? 0xff7a5c : reverted ? 0x7fffb4 : 0x7fe0ff);
        s.visible = t >= c.hidden && t < c.why || (fixing && !testing);
      });
      const meters = t >= c.cpu && t < c.why;
      [cpuM, memM].forEach((m, k) => {
        const v = meters ? out(span(t, c.cpu + k * .15, .9)) : .25;
        m.fill.scale.y = Math.max(.02, v); m.fill.position.y = .4 + 2.4 * m.fill.scale.y / 2 - .0; m.fill.position.y = .3 + 2.4 * v / 2;
        m.fillMat.color.setHex(v > .85 ? RED_HEX : v > .5 ? AMBER_HEX : GREEN_HEX);
        m.frame.visible = m.fill.visible = m.lab.visible = meters;
      });
      // calendar + update box (july) and revert lever (fix)
      const showCal = (t >= c.july && t < c.hidden + .6) || (fixing && t >= c.revert - .1 && !testing);
      calPlate.mesh.visible = showCal;
      calPlate.set(fixing ? (reverted ? "JUL|green" : "NOV|red") : "JUL|blue");
      const fly = span(t, c.july + .2, 1.0);
      updateBox.visible = updateTag.visible = t >= c.july && t < c.hidden + .3;
      updateBox.position.set(lerp(-2.9, -.2, inOut(fly)), lerp(1.4, 1.9, inOut(fly)), lerp(.4, .2, fly)); updateBox.rotation.y = fly * 3;
      updateTag.position.set(updateBox.position.x, updateBox.position.y + .45, updateBox.position.z + .2);
      lever.visible = leverTag.visible = fixing && t >= c.revert - .1 && !testing;
      leverArm.rotation.z = lerp(.6, -.6, inOut(span(t, c.revert + .15, .4)));
      (knob.material as THREE.MeshStandardMaterial).color.setHex(reverted ? GREEN_HEX : RED_HEX); (knob.material as THREE.MeshStandardMaterial).emissive.setHex(reverted ? GREEN_HEX : RED_HEX);
      magnifier.visible = fixing && t < c.revert && !testing;
      magnifier.position.set(lerp(1.4, .15, out(span(t, c.found, .7))), 1.85 + Math.sin(t * 2) * .05, 1.0);
      // lab
      const lab = (t >= c.why && t < c.asli) || testing;
      [oldBox, oldScreen, oldTag].forEach((m) => { m.visible = lab && !testing; });
      [newBox, newScreen, newTag].forEach((m) => { m.visible = lab; });
      passTag.visible = lab && !testing && t >= c.old + .2;
      bugTag.visible = lab && !testing && t >= c.newer + .3;
      benchTag.visible = testing;
      smallDie.draw("ok", 0);
      const jam = !testing && t >= c.newer ? span(t, c.newer + .1, .8) : 0;
      newDie.draw(testing ? "ok" : jam > .5 ? "jam" : jam > 0 ? "warm" : "ok", jam);
      (newHeat.material as THREE.SpriteMaterial).opacity = jam * .7; newHeat.visible = lab;
      newBox.position.x = 1.5 + (jam > .6 ? Math.sin(t * 60) * .012 : 0);
      [board, die, lockG, lockGlow].forEach((m) => { m.visible = !(lab && !fixing) && !testing; });
    }

    // ---- 4 · data centre
    if (idx === 4) {
      const phase = t < c.region ? "cascade" : t < c.found ? "attempts" : t < c.plan ? "fix" : "plan";
      const heroOut = phase === "fix" && t >= c.s1 && t < c.s5 + .45;
      const groupOf = (i: number) => Math.floor(i / DC_PER);
      const state = (i: number): "ok" | "hot" | "down" | "off" | "boot" => {
        if (phase === "cascade") {
          if (!alive(i, t)) return "down";
          const up = servers.filter((_, k) => alive(k, t)).length;
          return t > c.stop + .25 && up < NS * .7 ? "hot" : "ok";
        }
        if (phase === "attempts") {
          if (FT[i] === Infinity && t < c.restart) return "hot";
          if (t >= c.restart && t < c.flood + .3) { const on = c.restart + .3 + (i % 8) * .08; return t >= on ? (t > c.on + .1 && i % 3 === 0 ? "ok" : "ok") : "boot"; }
          if (t >= c.health && t < c.tik) return (i + Math.floor(t * 6)) % 4 === 0 ? "ok" : "down";
          return FT[i] === Infinity && t < c.flood + .3 ? "hot" : "down";
        }
        if (phase === "fix") {
          if (t < c.groups) {
            if (i === HERO_SRV) {
              if (t < c.s2) return "off"; if (t < c.s3) return "boot"; if (t < c.s4) return "off"; if (t < c.s5) return "boot"; return "ok";
            }
            return "down";
          }
          const g = groupOf(i), start = c.groups + .2, slot = Math.max(.25, (c.offices - start) / DC_UNITS);
          const outAt = start, backAt = start + .25 + g * slot;
          if (i === HERO_SRV) return "ok";
          if (t < outAt + .15) return "down";
          return t < backAt ? "off" : "ok";
        }
        return "ok";
      };
      const states = servers.map((_, i) => state(i));
      const upCount = states.filter((s) => s === "ok" || s === "hot").length || 1;
      servers.forEach((s, i) => {
        const st = states[i];
        const col = st === "ok" ? GREEN_HEX : st === "hot" ? AMBER_HEX : st === "down" ? RED_HEX : st === "boot" ? 0x7fe0ff : OFF_HEX;
        s.ledMat.color.setHex(st === "down" ? 0x6a1a14 : col);
        s.mat.emissive.setHex(st === "down" ? RED_HEX : 0x000000); s.mat.emissiveIntensity = st === "down" ? .18 + Math.sin(t * 7 + i) * .08 : 0;
        const share = st === "ok" || st === "hot" ? NS / upCount : 0;
        const lv = clamp(share / 4);
        s.bar.scale.x = Math.max(.05, lv); s.barMat.color.setHex(lv > .7 ? RED_HEX : lv > .4 ? AMBER_HEX : GREEN_HEX);
        s.bar.visible = phase === "cascade" || phase === "plan";
        s.lineMat.color.setHex(st === "down" ? RED_HEX : 0x3d8bff); s.lineMat.opacity = st === "off" ? 0 : st === "down" ? .18 : .35 + lv * .6;
        s.ring.visible = st === "boot"; s.ring.rotation.z = -t * 8;
        // hero server: five steps (slide out, restart, patch, restart, back)
        let dz = 0;
        if (i === HERO_SRV && phase === "fix") {
          dz = t < c.s1 ? 0 : t < c.s5 ? out(span(t, c.s1, .4)) * 1.1 : (1 - out(span(t, c.s5, .45))) * 1.1;
          if (t >= c.groups) dz = 0;
        }
        s.g.position.z = sz(i) + dz; s.g.position.x = sx(i) + (i === HERO_SRV && heroOut ? out(span(t, c.s1, .4)) * .0 : 0);
      });
      unitTags.forEach((u) => { u.visible = phase !== "cascade" || t < c.split; });
      // traffic particles: LB → live servers, weighted to the survivors
      const live = servers.map((s, i) => ({ s, i })).filter(({ i }) => states[i] === "ok" || states[i] === "hot");
      const rampV = phase === "plan" ? span(t, c.ramp + .2, Math.max(.8, c.local - c.ramp - .3)) : 1;
      dcParts.forEach((p, k) => {
        const u = (t * .7 + (p.userData.seed as number)) % 1;
        if (!live.length || phase === "attempts" && t >= c.flood && t < c.health) { p.visible = false; return; }
        const pick = live[Math.floor((p.userData.pick as number) * live.length) % live.length];
        let vis = true;
        if (phase === "plan" && pick.i === HERO_SRV) vis = (k % 10) / 10 < rampV;
        p.visible = vis; p.position.lerpVectors(LB, servers[pick.i].target.clone().setZ(servers[pick.i].g.position.z + .4), u);
        (p.material as THREE.SpriteMaterial).color.setHex(states[pick.i] === "hot" ? 0xffb36b : 0x7fc0ff);
      });
      // the queued wave after restarts
      const waveOn = phase === "attempts" && t >= c.flood - .1 && t < c.health;
      const w = span(t, c.flood, .7);
      waveParts.forEach((p, k) => {
        const tgt = servers[(k * 5) % NS];
        p.visible = waveOn && w > 0 && w < 1;
        p.position.lerpVectors(LB, tgt.target.clone().add(new THREE.Vector3(((k * 13) % 7 - 3) * .05, ((k * 7) % 5 - 2) * .08, 0)), w);
      });
      (lbQueue.material as THREE.SpriteMaterial).opacity = phase === "attempts" && t >= c.restart && t < c.flood + .3 ? .55 + span(t, c.restart, 1.2) * .45 : .15;
      lbQueue.scale.setScalar(phase === "attempts" && t >= c.restart && t < c.flood ? 1.2 + span(t, c.restart, 1.5) * 2.2 : 1.2);
      const extraOn = phase === "attempts" && t >= c.health + (c.tik - c.health) * .45;
      extra.forEach((e, j) => {
        e.g.visible = extraOn; e.g.scale.y = extraOn ? out(span(t, c.health + (c.tik - c.health) * .45 + j * .05, .4)) || .01 : .01;
        const flick = t >= c.tik ? 0 : (j + Math.floor(t * 5)) % 3;
        e.ledMat.color.setHex(t >= c.tik ? 0x6a1a14 : flick ? GREEN_HEX : RED_HEX);
      });
      extraTag.visible = extraOn;
      checklist.mesh.visible = phase === "attempts" && t >= c.health && t < c.rollback;
      checklist.set(String(Math.min(3, Math.floor(span(t, c.health, Math.max(.6, c.tik - c.health)) * 3.2))));
      rollbackBtn.mesh.visible = phase === "attempts" && t >= c.rollback;
      rollbackBtn.set(t >= c.rollback + .5 ? "x" : "btn");
      const steps = ["① TRAFFIC SE BAHAR", "② RESTART", "③ PATCH", "④ PHIR RESTART", "⑤ WAPAS"];
      const si = [c.s1, c.s2, c.s3, c.s4, c.s5].filter((at) => t >= at).length - 1;
      stepPlate.mesh.visible = phase === "fix" && t >= c.s1 && t < c.groups;
      if (si >= 0) stepPlate.set(steps[si]);
      stepPlate.mesh.position.set(sx(HERO_SRV), 2.35, sz(HERO_SRV) + 1.3);
      patch.visible = phase === "fix" && t >= c.s3 - .05 && t < c.s4 + .2;
      const pk = out(span(t, c.s3, .5));
      patch.position.set(sx(HERO_SRV) + lerp(1.4, 0, pk), lerp(2.2, 1.0, pk), sz(HERO_SRV) + 1.1 + .37);
      valve.mesh.visible = phase === "plan";
      valve.set((Math.round(rampV * 20) / 20).toFixed(2));
      valve.mesh.position.set(sx(HERO_SRV), 2.4, sz(HERO_SRV) + .9);
      dcRed.intensity = (phase === "cascade" && t > c.split) || (phase === "attempts" && t >= c.flood && t < c.found) || (phase === "fix" && t < c.groups) ? 22 + Math.sin(t * 9) * 6 : 0;
      lbBody.rotation.y = t * .6;
    }
  }

  function draw(t: number) {
    const pose = track(t);
    const jump = poseSpeed(pose, lastPose);
    lastPose = pose;
    blurredDraw(studio, camera, t, jump > 1.2 ? 0 : jump, (u) => {
      const p = track(u);
      camera.position.set(...p.p); camera.fov = p.fov; camera.updateProjectionMatrix();
      camera.lookAt(new THREE.Vector3(...p.l));
      apply(u);
    });
  }
  return { draw, dispose: studio.dispose };
}
