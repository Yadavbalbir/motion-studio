import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  type MotionScene, type Move, type Pose, type XYZ, blurredDraw, canvasTexture, clamp, createCamera, createStudio,
  inOut, lerp, out, poseSpeed, poseTrack, seeded, shadowed, span, standard,
} from "./motion/core";
import { font, glow, mannequin, plate, rr, type Figure } from "./motion/kit";
import { livePlate, tag } from "./OutlookStoryScene";
import { type DockerCues, boxesAboard, dockerSet } from "./dockerStoryModel";

const INK = "#11181d", RED = "#e2483b", GREEN = "#1fae6a", BLUE = "#2496ed";
const GREEN_HEX = 0x1fae6a, RED_HEX = 0xff3b2f, DOCKER_HEX = 0x2496ed;
const BOX_COLORS = [0x2496ed, 0xe2483b, 0x1fae6a, 0xf0a23c, 0x7b6cf6, 0x26363c];

/** Laptop with a live screen texture. */
export function laptop(screen: THREE.Texture, scale = 1) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.5, .06, 1.0, 3, .02), standard(0xb8bec6, .3, .5)); base.position.y = .03; g.add(base);
  const lid = new THREE.Group(); lid.position.set(0, .06, -.48); lid.rotation.x = -.22; g.add(lid);
  lid.add(new THREE.Mesh(new RoundedBoxGeometry(1.5, .98, .04, 3, .02), standard(0x9aa1aa, .3, .5)).translateY(.49));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.38, .86), new THREE.MeshBasicMaterial({ map: screen, toneMapped: false })); scr.position.set(0, .49, .022); lid.add(scr);
  g.scale.setScalar(scale);
  return shadowed(g);
}
/** Server rack with a small front display and LED strips. */
export function serverRack(screen: THREE.Texture) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x26343e, roughness: .35, metalness: .35, emissive: 0x000000 });
  g.add(new THREE.Mesh(new RoundedBoxGeometry(1.1, 2.2, .9, 3, .05), mat).translateY(1.1));
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(.9, .56), new THREE.MeshBasicMaterial({ map: screen, toneMapped: false })); disp.position.set(0, 1.75, .456); g.add(disp);
  const ledMat = new THREE.MeshBasicMaterial({ color: GREEN_HEX });
  for (let k = 0; k < 5; k++) { const led = new THREE.Mesh(new THREE.BoxGeometry(.8, .05, .02), ledMat); led.position.set(0, .3 + k * .22, .456); g.add(led); }
  return { g: shadowed(g), mat, ledMat };
}
/** Screen drawings: app running, deploying, crash log, or a container running. */
function drawScreen(ctx: CanvasRenderingContext2D, w: number, h: number, mode: string, n: number) {
  ctx.fillStyle = mode === "crash" ? "#1a0d0d" : "#0e1720"; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = "left";
  if (mode === "app" || mode === "box") {
    ctx.fillStyle = "#1f2a33"; ctx.fillRect(0, 0, w, h * .14);
    ctx.fillStyle = "#ff5f57"; ctx.beginPath(); ctx.arc(w * .04, h * .07, h * .025, 0, 7); ctx.fill();
    ctx.fillStyle = "#febc2e"; ctx.beginPath(); ctx.arc(w * .08, h * .07, h * .025, 0, 7); ctx.fill();
    ctx.fillStyle = "#28c840"; ctx.beginPath(); ctx.arc(w * .12, h * .07, h * .025, 0, 7); ctx.fill();
    ctx.fillStyle = "#9fb3c8"; ctx.font = font(500, h * .06, "monospace"); ctx.fillText(mode === "box" ? "docker run my-app" : "python app.py", w * .05, h * .3);
    ctx.fillStyle = "#7fffb4"; ctx.fillText(mode === "box" ? "container started ✓" : "Running on :8000 ✓", w * .05, h * .42);
    ctx.fillStyle = GREEN; ctx.beginPath(); ctx.arc(w * .78, h * .68, h * .16, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = h * .04; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(w * .72, h * .68); ctx.lineTo(w * .77, h * .74); ctx.lineTo(w * .86, h * .6); ctx.stroke();
    return;
  }
  if (mode === "deploy") {
    ctx.fillStyle = "#9fb3c8"; ctx.font = font(600, h * .08, "monospace"); ctx.fillText("deploying…", w * .06, h * .3);
    ctx.fillStyle = "#26363c"; ctx.fillRect(w * .06, h * .45, w * .88, h * .1);
    ctx.fillStyle = BLUE; ctx.fillRect(w * .06, h * .45, w * .88 * n, h * .1);
    return;
  }
  // crash
  ctx.fillStyle = "#ff6b5c"; ctx.font = font(700, h * .075, "monospace");
  ["Traceback (most recent call):", "ModuleNotFoundError:", "No module named 'flask'", "Python 3.8 ≠ 3.12"].forEach((l, i) => ctx.fillText(l, w * .05, h * (.2 + i * .17)));
}

export function createDockerScene(output: HTMLCanvasElement, c: DockerCues): MotionScene {
  const studio = createStudio(output);
  const { scene, key, hemi, rim } = studio;
  scene.fog = new THREE.Fog(0xe9e1d2, 16, 48);
  const set = () => { const g = new THREE.Group(); scene.add(g); return g; };
  const screenTex = () => {
    const tx = canvasTexture(640, 400, () => undefined); let last = "";
    return { texture: tx.texture, set(mode: string, n = 0) { const k = `${mode}|${Math.round(n * 20)}`; if (k === last) return; last = k; drawScreen(tx.ctx, 640, 400, mode, n); tx.texture.needsUpdate = true; } };
  };
  const walk = (f: Figure, t: number, speed = 8) => {
    const s = Math.sin(t * speed); f.rl.upper.rotation.x = s * .5; f.ll.upper.rotation.x = -s * .5; f.rl.lower.rotation.x = Math.max(0, -s) * .6; f.ll.lower.rotation.x = Math.max(0, s) * .6;
  };
  const carry = (f: Figure) => { f.r.upper.rotation.set(-1.1, 0, .2); f.l.upper.rotation.set(-1.1, 0, -.2); f.r.fore.rotation.x = -.6; f.l.fore.rotation.x = -.6; };

  // =============== 0 · DESK: laptop ✓ vs server ✗ (and the loop: both ✓)
  const DESK = set();
  const deskTop = new THREE.Mesh(new RoundedBoxGeometry(3.4, .1, 1.6, 3, .03), standard(0xd9cdb6, .6)); deskTop.position.set(-1.2, .78, 0); DESK.add(deskTop);
  [-2.7, .3].forEach((x) => [-.6, .6].forEach((z) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.07, .78, .07), standard(0x3a4048, .4)); l.position.set(x, .39, z); DESK.add(l); }));
  const lapScreen = screenTex(), srvScreen = screenTex();
  const deskLap = laptop(lapScreen.texture); deskLap.position.set(-1.25, .83, .1); deskLap.rotation.y = .18; DESK.add(deskLap);
  const deskSrv = serverRack(srvScreen.texture); deskSrv.g.position.set(1.7, 0, -.2); deskSrv.g.rotation.y = -.2; DESK.add(deskSrv.g);
  const lapTag = livePlate(1.7, .36, (ctx, w, h, k) => { ctx.fillStyle = GREEN; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 54); ctx.textAlign = "center"; ctx.fillText(k, w / 2, h / 2 + 19); });
  lapTag.mesh.position.set(-.85, 2.05, .2); DESK.add(lapTag.mesh);
  const srvTag = livePlate(1.7, .36, (ctx, w, h, k) => { ctx.fillStyle = k.includes("✗") ? RED : GREEN; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 54); ctx.textAlign = "center"; ctx.fillText(k, w / 2, h / 2 + 19); });
  srvTag.mesh.position.set(1.7, 2.65, 0); DESK.add(srvTag.mesh);
  const packet = new THREE.Mesh(new RoundedBoxGeometry(.3, .2, .2, 2, .04), new THREE.MeshStandardMaterial({ color: 0x7fc0ff, emissive: 0x3d8bff, emissiveIntensity: .8 })); DESK.add(packet);
  const crashGlow = glow(3.2, RED_HEX); crashGlow.position.set(1.7, 1.3, .3); DESK.add(crashGlow);
  const loopBoxes = [0, 1].map((i) => { const b = new THREE.Mesh(new RoundedBoxGeometry(.5, .3, .3, 2, .03), new THREE.MeshStandardMaterial({ color: DOCKER_HEX, emissive: DOCKER_HEX, emissiveIntensity: .35 })); b.position.set(i ? 1.7 : -1.25, i ? 2.42 : 1.95, i ? -.2 : -.25); DESK.add(b); return b; });
  shadowed(DESK);

  // =============== 1 · DOCK: 1937 loose cargo carried by hand → 1956 the crane and the box
  const DOCK = set();
  const plankTex = canvasTexture(512, 256, (ctx) => {
    ctx.fillStyle = "#8a6a45"; ctx.fillRect(0, 0, 512, 256); const r = seeded(4);
    for (let y = 0; y < 256; y += 32) { ctx.fillStyle = `rgba(40,25,10,${.25 + r() * .2})`; ctx.fillRect(0, y, 512, 3); for (let x = r() * 120; x < 512; x += 140 + r() * 100) ctx.fillRect(x, y, 3, 32); }
  }).texture; plankTex.wrapS = plankTex.wrapT = THREE.RepeatWrapping; plankTex.repeat.set(4, 2);
  const pier = new THREE.Mesh(new THREE.BoxGeometry(16, .4, 5), new THREE.MeshStandardMaterial({ map: plankTex, roughness: .85 })); pier.position.set(0, .2, 1); DOCK.add(pier);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: 0x3f5f6e, roughness: .25, metalness: .2 })); water.rotation.x = -Math.PI / 2; water.position.set(0, .02, -12); DOCK.add(water);
  const shipG = new THREE.Group(); shipG.position.set(-.5, 0, -3.6); DOCK.add(shipG);
  const hullMat = standard(0x3a2a24, .5, .2);
  const hull = new THREE.Mesh(new RoundedBoxGeometry(13, 2.4, 3.2, 4, .3), hullMat); hull.position.y = .9; shipG.add(hull);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(12.4, .1, 2.9), standard(0x6b5b4a, .7)); deck.position.y = 2.12; shipG.add(deck);
  const bridge = new THREE.Mesh(new RoundedBoxGeometry(2, 1.6, 2.4, 3, .1), standard(0xe8e2d4, .5)); bridge.position.set(-5.2, 2.9, 0); shipG.add(bridge);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(.3, .35, 1.4, 16), standard(0x2b2b2b, .5)); stack.position.set(-5.6, 4.2, 0); shipG.add(stack);
  const shipName = livePlate(2.6, .5, (ctx, w, h, k) => { ctx.fillStyle = "#e8e2d4"; ctx.font = font(700, 96); ctx.textAlign = "center"; ctx.fillText(k, w / 2, h / 2 + 34); });
  shipName.mesh.position.set(1.5, 1.3, 1.62); shipG.add(shipName.mesh);
  const truck = new THREE.Group(); truck.position.set(4.6, .4, 1.6); DOCK.add(truck);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1.4, 1.5, 3, .12), standard(0x5d4632, .5)); cab.position.set(2.2, .95, 0); truck.add(cab);
  const cabWin = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .5), new THREE.MeshStandardMaterial({ color: 0x9fb6c6, roughness: .1, metalness: .3 })); cabWin.position.set(2.2, 1.3, .76); truck.add(cabWin);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(3.4, .18, 1.6), standard(0x4a3b2e, .6)); bed.position.set(0, .45, 0); truck.add(bed);
  [-1.2, 1.0, 2.2].forEach((x) => [-.8, .8].forEach((z) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .25, 18), standard(0x1b1b1b, .8)); w.rotation.x = Math.PI / 2; w.position.set(x, .32, z); truck.add(w); }));
  // loose cargo (1937): bales, barrels, crates, sacks
  const cargoMats = [standard(0xd8c7a0, .9), standard(0x7a4b2a, .6), standard(0xa07a4a, .7), standard(0xc9b48a, .95)];
  const makeCargo = (k: number) => {
    const kind = k % 4;
    const geo = kind === 0 ? new RoundedBoxGeometry(.55, .38, .38, 2, .06) : kind === 1 ? new THREE.CylinderGeometry(.2, .2, .48, 16) : kind === 2 ? new THREE.BoxGeometry(.42 + (k % 3) * .1, .34, .4) : new THREE.SphereGeometry(.24, 14, 10);
    const m = new THREE.Mesh(geo, cargoMats[kind]); if (kind === 3) m.scale.set(1.2, .8, .9); m.castShadow = true; return m;
  };
  const cargo = Array.from({ length: 14 }, (_, k) => { const m = makeCargo(k); m.userData.home = new THREE.Vector3(4.6 - 1.3 + (k % 5) * .55, .9 + Math.floor(k / 5) * .38, 1.6 - .45 + (k % 2) * .5); m.position.copy(m.userData.home); DOCK.add(m); return m; });
  const workers = [0x7c6a58, 0x5f6f7a, 0x8a5a44].map((col) => { const f = mannequin(col); f.root.position.set(2, .4, 0); DOCK.add(f.root); return f; });
  const carried = workers.map((_, i) => { const m = makeCargo(i + 1); DOCK.add(m); return m; });
  const mclean = mannequin(0x9a7b55); mclean.root.position.set(7.1, .4, 2.6); mclean.root.rotation.y = -.9; DOCK.add(mclean.root);
  mclean.r.upper.rotation.set(0, 0, .35); mclean.l.upper.rotation.set(-.3, 0, -.5); mclean.l.fore.rotation.x = -1.2;
  const mcTag = tag("MALCOM McLEAN · TRUCK DRIVER", "#5d4632", 3.2, .36, 46); mcTag.position.set(6.4, 2.35, 2.6); DOCK.add(mcTag);
  const clock = livePlate(.9, .9, (ctx, w, h, k) => {
    const a = Number(k); ctx.fillStyle = "#f3ead9"; ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - 6, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();
    for (let i = 0; i < 12; i++) { const q = i / 12 * Math.PI * 2; ctx.fillStyle = INK; ctx.fillRect(w / 2 + Math.sin(q) * w * .38 - 4, h / 2 - Math.cos(q) * h * .38 - 4, 8, 8); }
    const hand = (ang: number, len: number, wd: number, col: string) => { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.lineTo(w / 2 + Math.sin(ang) * len, h / 2 - Math.cos(ang) * len); ctx.stroke(); };
    hand(a / 12, w * .22, 12, INK); hand(a, w * .34, 7, RED);
  });
  clock.mesh.position.set(1.2, 2.5, 2.9); DOCK.add(clock.mesh);
  const clockPost = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.1, 8), standard(0x3a2a1a, .6)); clockPost.position.set(1.2, 1.35, 2.85); DOCK.add(clockPost);
  // 1956: crane, the box on the truck, 58 boxes aboard, price tag
  const crane = new THREE.Group(); crane.position.set(1.4, .4, 1.2); DOCK.add(crane);
  const craneMat = standard(0xd9a23c, .45, .3);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(.4, 5.2, .4), craneMat); tower.position.y = 2.6; crane.add(tower);
  const boom = new THREE.Group(); boom.position.y = 5.1; crane.add(boom);
  const boomMesh = new THREE.Mesh(new THREE.BoxGeometry(7.5, .3, .3), craneMat); boomMesh.position.x = -.3; boom.add(boomMesh);
  const trolley = new THREE.Group(); boom.add(trolley);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1, 6), standard(0x222222, .4)); trolley.add(cable);
  const liftBox = new THREE.Mesh(new RoundedBoxGeometry(1.3, .55, .6, 2, .03), standard(0x2496ed, .45)); DOCK.add(liftBox);
  const ribTex = canvasTexture(256, 128, (ctx) => { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, 256, 128); ctx.fillStyle = "#00000022"; for (let x = 0; x < 256; x += 16) ctx.fillRect(x, 0, 6, 128); }).texture;
  const deckBoxes = new THREE.InstancedMesh(new RoundedBoxGeometry(.95, .42, .55, 2, .03), new THREE.MeshStandardMaterial({ map: ribTex, roughness: .5 }), 64);
  const tmp = new THREE.Object3D(); const col = new THREE.Color();
  for (let i = 0; i < 64; i++) {
    const layer = Math.floor(i / 32), j = i % 32, x = (j % 8) - 3.6, z = Math.floor(j / 8);
    tmp.position.set(x * 1.0 - 1.2, 2.4 + layer * .44, (z - 1.5) * .62); tmp.scale.setScalar(.001); tmp.updateMatrix();
    deckBoxes.setMatrixAt(i, tmp.matrix); deckBoxes.setColorAt(i, col.setHex(BOX_COLORS[(i * 7) % BOX_COLORS.length]));
  }
  shipG.add(deckBoxes);
  const price = livePlate(2.4, 1.0, (ctx, w, h, k) => {
    const after = k === "after";
    ctx.fillStyle = after ? "#1fae6a" : "#c64b37"; rr(ctx, 0, 0, w, h, 40); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = font(700, 150); ctx.fillText(after ? "< $0.16" : "$5.83", w / 2, h * .62);
    ctx.font = font(600, 64); ctx.fillText(after ? "per ton · container" : "per ton · by hand", w / 2, h * .88);
  });
  DOCK.add(price.mesh);
  const shapesTag = tag("HAR SAAMAN ALAG SHAPE", "#5d4632", 2.8, .36, 48); shapesTag.position.set(4.6, 2.3, 2.0); DOCK.add(shapesTag);
  const dockSun = new THREE.DirectionalLight(0xffe2b0, 1.4); dockSun.position.set(-6, 8, 6); DOCK.add(dockSun);
  shadowed(DOCK);

  // =============== 2 · SOFTWARE: the same code, different machines
  const SOFT = set();
  const softLapScreen = screenTex(), softSrvScreen = screenTex();
  const softLap = laptop(softLapScreen.texture); softLap.position.set(-1.9, .02, .4); softLap.rotation.y = .25; SOFT.add(softLap);
  const softSrv = serverRack(softSrvScreen.texture); softSrv.g.position.set(2.0, 0, -.3); softSrv.g.rotation.y = -.25; SOFT.add(softSrv.g);
  const pyLap = tag("PYTHON 3.12", GREEN, 1.6, .34, 50); pyLap.position.set(-1.9, 1.45, .5); SOFT.add(pyLap);
  const pySrv = tag("PYTHON 3.8", RED, 1.6, .34, 50); pySrv.position.set(2.0, 2.65, -.1); SOFT.add(pySrv);
  const libLap = tag("flask 3.0 · .env ✓", "#3b6fc8", 2.0, .3, 42); libLap.position.set(-1.9, 1.05, .6); SOFT.add(libLap);
  const libSrv = tag("flask ✗ · settings ✗", RED, 2.1, .3, 42); libSrv.position.set(2.0, 2.25, -.1); SOFT.add(libSrv);
  const pieceMats = [new THREE.MeshStandardMaterial({ color: 0x3b6fc8, emissive: 0x3b6fc8, emissiveIntensity: .25 }), new THREE.MeshStandardMaterial({ color: 0xf0a23c, emissive: 0xf0a23c, emissiveIntensity: .25 }), new THREE.MeshStandardMaterial({ color: 0x7b6cf6, emissive: 0x7b6cf6, emissiveIntensity: .25 })];
  const pieces = [
    new THREE.Mesh(new RoundedBoxGeometry(.6, .4, .3, 3, .06), pieceMats[0]),
    new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .5, 18), pieceMats[1]),
    new THREE.Mesh(new THREE.TorusGeometry(.22, .09, 10, 24), pieceMats[2]),
  ];
  const pieceTags = ["app.py", "libraries", "settings"].map((s, i) => { const t = tag(s, ["#3b6fc8", "#c8841f", "#6a5ad6"][i], 1.1, .26, 40); SOFT.add(t); return t; });
  pieces.forEach((p) => SOFT.add(p));
  const misfit = tag("✗ FIT NAHI HUA", RED, 2.0, .38, 54); misfit.position.set(2.0, 3.1, .2); SOFT.add(misfit);
  const emptyBox = new THREE.Mesh(new RoundedBoxGeometry(1.3, .8, .8, 3, .05), new THREE.MeshStandardMaterial({ color: DOCKER_HEX, transparent: true, opacity: .25, emissive: DOCKER_HEX, emissiveIntensity: .6, depthWrite: false }));
  emptyBox.position.set(0, 1.4, .6); SOFT.add(emptyBox);
  const emptyEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.3, .8, .8)), new THREE.LineBasicMaterial({ color: 0x7fc0ff })); emptyEdges.position.copy(emptyBox.position); SOFT.add(emptyEdges);
  const softLight = new THREE.PointLight(0x9fc6ff, 26, 14, 1.3); softLight.position.set(0, 4, 4); SOFT.add(softLight);
  shadowed(SOFT);

  // =============== 3 · STAGE: PyCon 2013, a five-minute lightning talk
  const STAGE = set();
  const platform = new THREE.Mesh(new RoundedBoxGeometry(9, .5, 3.4, 3, .06), standard(0x2a2f38, .6)); platform.position.set(0, .25, -.6); STAGE.add(platform);
  const slide = livePlate(5.6, 3.15, (ctx, w, h, k) => {
    ctx.fillStyle = "#0f1a26"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#7fc0ff"; ctx.font = font(700, 48); ctx.textAlign = "left"; ctx.fillText("LIGHTNING TALK · PYCON 2013", 70, 110);
    ctx.fillStyle = "#ffffff"; ctx.font = font(700, 86); ctx.fillText("The future of", 70, 270); ctx.fillText("Linux containers", 70, 380);
    ctx.fillStyle = "#9fb3c8"; ctx.font = font(600, 46); ctx.fillText("Solomon Hykes · dotCloud", 70, 470);
    if (k === "docker") { ctx.fillStyle = "#2496ed"; rr(ctx, 70, 500, 440, 50, 25); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 38); ctx.fillText("until now: Docker", 96, 536); }
  }, 180);
  slide.mesh.position.set(0, 3.0, -2.2); STAGE.add(slide.mesh);
  const screenFrame = new THREE.Mesh(new RoundedBoxGeometry(5.9, 3.4, .1, 3, .04), standard(0x111111, .5)); screenFrame.position.set(0, 3.0, -2.28); STAGE.add(screenFrame);
  const podium = new THREE.Mesh(new RoundedBoxGeometry(.8, 1.1, .6, 3, .05), standard(0x1b2328, .5)); podium.position.set(2.2, 1.05, -.2); STAGE.add(podium);
  const speaker = mannequin(0x5f7a99); speaker.root.position.set(2.2, .5, -.75); STAGE.add(speaker.root);
  speaker.r.upper.rotation.set(-.6, 0, .3); speaker.r.fore.rotation.x = -.8;
  const timer = livePlate(1.6, .6, (ctx, w, h, k) => { ctx.fillStyle = "#11181dee"; rr(ctx, 0, 0, w, h, 30); ctx.fill(); ctx.fillStyle = k.startsWith("0:0") ? "#ff6b5c" : "#ffc46b"; ctx.font = font(700, 120); ctx.textAlign = "center"; ctx.fillText(k, w / 2, h / 2 + 42); });
  timer.mesh.position.set(-3.3, 1.55, -.1); STAGE.add(timer.mesh);
  const audience = new THREE.Group(); STAGE.add(audience);
  const headMat = standard(0x1a1f26, .7);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    const head = new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 10), headMat); head.position.set((i - 4) * .95 + (row % 2) * .45, .55 + row * .12, 2.4 + row * .8); audience.add(head);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(.22, .25, 4, 10), headMat); body.position.set(head.position.x, head.position.y - .38, head.position.z); audience.add(body);
  }
  const crate = new THREE.Group(); crate.position.set(-1.4, .5, .2); STAGE.add(crate);
  const crateBody = new THREE.Mesh(new RoundedBoxGeometry(1.3, .8, .9, 3, .04), standard(0x2496ed, .4)); crateBody.position.y = .4; crate.add(crateBody);
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, .8, -.45); crate.add(lidPivot);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(1.34, .08, .94, 2, .02), standard(0x1b6fb4, .4)); lid.position.set(0, .04, .45); lidPivot.add(lid);
  const beam = glow(3.2, 0x7fc0ff); beam.position.set(-1.4, 2.0, .2); STAGE.add(beam);
  const ossTag = tag("OPEN SOURCE · MARCH 2013", "#26363c", 2.8, .36, 46); ossTag.position.set(-1.4, 1.8, .7); STAGE.add(ossTag);
  const nameTag = plate(2.6, .8, (ctx, w, h) => { ctx.fillStyle = "#2496ed"; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 140); ctx.textAlign = "center"; ctx.fillText("Docker", w / 2, h / 2 + 50); }).mesh;
  STAGE.add(nameTag);
  const spot = new THREE.SpotLight(0xfff0d8, 80, 14, .45, .5, 1.2); spot.position.set(2.2, 6, 2); spot.target.position.set(2.2, 1, -.6); STAGE.add(spot, spot.target);
  const stageFill = new THREE.PointLight(0x7f9bc8, 14, 14, 1.3); stageFill.position.set(-2, 4, 3); STAGE.add(stageFill);
  shadowed(STAGE);

  // =============== 4 · PACK: code + libraries + settings → one image → the same container on laptop and server
  const PACK = set();
  const packLapScreen = screenTex(), packSrvScreen = screenTex();
  const packLap = laptop(packLapScreen.texture, .9); packLap.position.set(-2.3, .02, .9); packLap.rotation.y = .3; PACK.add(packLap);
  const packSrv = serverRack(packSrvScreen.texture); packSrv.g.position.set(2.4, 0, .2); packSrv.g.rotation.y = -.3; PACK.add(packSrv.g);
  const imageBox = new THREE.Group(); imageBox.position.set(0, 1.4, 0); PACK.add(imageBox);
  const imgMat = new THREE.MeshStandardMaterial({ color: DOCKER_HEX, transparent: true, opacity: .35, emissive: DOCKER_HEX, emissiveIntensity: .5, depthWrite: false });
  imageBox.add(new THREE.Mesh(new RoundedBoxGeometry(1.5, .95, .95, 3, .05), imgMat));
  imageBox.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.5, .95, .95)), new THREE.LineBasicMaterial({ color: 0xbfe0ff })));
  const imgTag = tag("IMAGE", BLUE, 1.2, .32, 56); imgTag.position.set(0, 2.2, .3); PACK.add(imgTag);
  const packPieces = [
    new THREE.Mesh(new RoundedBoxGeometry(.45, .3, .25, 3, .05), pieceMats[0]),
    new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .38, 18), pieceMats[1]),
    new THREE.Mesh(new THREE.TorusGeometry(.16, .07, 10, 24), pieceMats[2]),
  ];
  packPieces.forEach((p) => PACK.add(p));
  const copies = [0, 1].map(() => { const b = new THREE.Mesh(new RoundedBoxGeometry(.7, .45, .45, 3, .04), new THREE.MeshStandardMaterial({ color: DOCKER_HEX, emissive: DOCKER_HEX, emissiveIntensity: .5 })); PACK.add(b); return b; });
  const ctrTags = [0, 1].map(() => { const t = tag("CONTAINER ✓", GREEN, 1.6, .3, 48); PACK.add(t); return t; });
  const sameTag = tag("BILKUL SAME ✓", GREEN, 2.0, .36, 54); sameTag.position.set(0, 3.0, .3); PACK.add(sameTag);
  const packLight = new THREE.PointLight(0xbfe0ff, 24, 14, 1.3); packLight.position.set(0, 4, 4); PACK.add(packLight);
  shadowed(PACK);

  // =============== 5 · STACKS: virtual machines vs containers
  const STACKS = set();
  const slab = (w: number, label: string, color: string, hex: number) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new RoundedBoxGeometry(w, .38, 1.4, 3, .05), standard(hex, .5)));
    const t = plate(w * .95, .3, (ctx, ww, hh) => { ctx.fillStyle = "#fff"; ctx.font = font(700, 56); ctx.textAlign = "center"; ctx.fillText(label, ww / 2, hh / 2 + 20); }).mesh;
    t.position.set(0, 0, .71); g.add(t); void color; return g;
  };
  const vmG = new THREE.Group(); vmG.position.set(-2.1, 0, 0); STACKS.add(vmG);
  const ctG = new THREE.Group(); ctG.position.set(2.1, 0, 0); STACKS.add(ctG);
  const vmHw = slab(3.4, "HARDWARE", "", 0x26363c); vmHw.position.y = .2; vmG.add(vmHw);
  const vmHv = slab(3.4, "HYPERVISOR", "", 0x5d4a7a); vmHv.position.y = .6; vmG.add(vmHv);
  const vmTowers = [-1.1, 0, 1.1].map((x) => {
    const g = new THREE.Group(); g.position.set(x, .8, 0); vmG.add(g);
    const os = new THREE.Mesh(new RoundedBoxGeometry(.95, 1.5, 1.2, 3, .05), standard(0xb5543f, .5)); os.position.y = .75; g.add(os);
    const osT = plate(.9, .26, (ctx, w, h) => { ctx.fillStyle = "#fff"; ctx.font = font(700, 46); ctx.textAlign = "center"; ctx.fillText("FULL OS", w / 2, h / 2 + 16); }).mesh; osT.position.set(0, .75, .61); g.add(osT);
    const app = new THREE.Mesh(new RoundedBoxGeometry(.7, .35, .7, 3, .04), standard(0x2496ed, .45)); app.position.y = 1.7; g.add(app);
    return g;
  });
  const ctHw = slab(3.4, "HARDWARE", "", 0x26363c); ctHw.position.y = .2; ctG.add(ctHw);
  const ctOs = slab(3.4, "HOST OS · KERNEL", "", 0x2f6a5a); ctOs.position.y = .6; ctG.add(ctOs);
  const kernelGlow = new THREE.Mesh(new THREE.BoxGeometry(3.3, .06, 1.42), new THREE.MeshBasicMaterial({ color: 0x7fffb4, transparent: true, opacity: 0 })); kernelGlow.position.y = .8; ctG.add(kernelGlow);
  const ctBoxes = Array.from({ length: 6 }, (_, i) => { const b = new THREE.Mesh(new RoundedBoxGeometry(.5, .38, .55, 3, .04), new THREE.MeshStandardMaterial({ color: DOCKER_HEX, emissive: DOCKER_HEX, emissiveIntensity: .3 })); b.position.set(((i % 3) - 1) * .95, 1.0 + Math.floor(i / 3) * .0, (Math.floor(i / 3) - .5) * .65); ctG.add(b); return b; });
  const vmLabel = tag("VIRTUAL MACHINES", "#b5543f", 2.6, .38, 56); vmLabel.position.set(-2.1, 3.4, .3); STACKS.add(vmLabel);
  const ctLabel = tag("CONTAINERS", BLUE, 2.2, .38, 56); ctLabel.position.set(2.1, 3.4, .3); STACKS.add(ctLabel);
  const fastTag = tag("⚡ HALKA · SECONDS MEIN", GREEN, 2.8, .36, 50); fastTag.position.set(2.1, 2.0, .7); STACKS.add(fastTag);
  const shareTag = tag("1 KERNEL, SAB SHARE", "#2f6a5a", 2.6, .32, 46); shareTag.position.set(2.1, 1.45, .95); STACKS.add(shareTag);
  const stackLight = new THREE.PointLight(0xdfe8ff, 26, 16, 1.3); stackLight.position.set(0, 5, 5); STACKS.add(stackLight);
  shadowed(STACKS);

  // =============== 6 · SEA: the whale carrying containers
  const SEA = set();
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(80, 40, 60, 30), new THREE.MeshStandardMaterial({ color: 0x1f6fa8, roughness: .3, metalness: .15 })); sea.rotation.x = -Math.PI / 2; sea.position.y = .3; SEA.add(sea);
  const seaPos = sea.geometry.attributes.position as THREE.BufferAttribute; const seaBase = Float32Array.from(seaPos.array as Float32Array);
  const whale = new THREE.Group(); whale.scale.setScalar(1.35); SEA.add(whale);
  const whaleMat = standard(0x2496ed, .35, .05);
  const wbody = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), whaleMat); wbody.scale.set(2.6, 1.0, 1.15); whale.add(wbody);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), standard(0xdff0ff, .4)); belly.scale.set(2.3, .75, 1.0); belly.position.y = -.2; whale.add(belly);
  const tail = new THREE.Group(); tail.position.x = -2.5; whale.add(tail);
  const tailStem = new THREE.Mesh(new THREE.CylinderGeometry(.18, .45, 1.0, 16), whaleMat); tailStem.rotation.z = Math.PI / 2; tailStem.position.x = -.3; tail.add(tailStem);
  [-1, 1].forEach((s) => { const fluke = new THREE.Mesh(new RoundedBoxGeometry(.9, .08, .5, 2, .04), whaleMat); fluke.position.set(-.85, .25, s * .3); fluke.rotation.set(0, s * .5, .5); tail.add(fluke); });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), standard(0x111111, .2)); eye.position.set(1.9, .15, .78); whale.add(eye);
  const eye2 = eye.clone(); eye2.position.z = -.78; whale.add(eye2);
  const cargoTop = Array.from({ length: 7 }, (_, i) => {
    const row = i < 4 ? 0 : 1, k = row ? i - 4 : i;
    const b = new THREE.Mesh(new RoundedBoxGeometry(.6, .38, .5, 2, .03), new THREE.MeshStandardMaterial({ map: ribTex, color: BOX_COLORS[(i * 3) % BOX_COLORS.length], roughness: .5 }));
    b.position.set((k - (row ? 1 : 1.5)) * .62, .98 + row * .4, 0); whale.add(b); return b;
  });
  void cargoTop;
  const spray = glow(1.4, 0xdff6ff); SEA.add(spray);
  const renameTag = livePlate(3.2, .55, (ctx, w, h, k) => {
    ctx.fillStyle = "#11181dee"; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.font = font(700, 76); ctx.textAlign = "center";
    if (k === "old") { ctx.fillStyle = "#cfd8dc"; ctx.fillText("dotCloud", w / 2, h / 2 + 27); }
    else { ctx.fillStyle = "#9fb3c8"; ctx.fillText("dotCloud →", w * .3, h / 2 + 27); ctx.fillStyle = "#7fc0ff"; ctx.fillText("Docker", w * .74, h / 2 + 27); }
  });
  SEA.add(renameTag.mesh);
  const seaSun = new THREE.DirectionalLight(0xffffff, 1.6); seaSun.position.set(4, 8, 6); SEA.add(seaSun);
  shadowed(SEA);

  const sets = [DESK, DOCK, SOFT, STAGE, PACK, STACKS, SEA];
  const bgs = [0xe9e1d2, 0xcdb48e, 0x0e1621, 0x0b0f16, 0x0e1621, 0x101820, 0x9fd0ef];

  // =============== Camera
  const { camera, shot } = createCamera(40);
  const S = (target: XYZ, dir: XYZ, width: number): Pose => shot(target, dir, width);
  const cut = (at: number, pose: Pose): Move => [at, at, pose];
  const go = (from: number, to: number, pose: Pose, ease = inOut): Move => [from, to, pose, ease];
  const lin = (n: number) => clamp(n);
  const track = poseTrack([
    cut(0, S([.2, 1.2, 0], [0, .18, 1], 5.4)),
    go(0, c.deploy, S([.2, 1.2, 0], [.05, .16, 1], 5.0), lin),
    go(c.deploy + .5, c.line, S([1.7, 1.6, -.1], [-.2, .12, 1], 3.2)),
    go(c.line, c.truck, S([.2, 1.2, 0], [0, .18, 1], 5.4)),
    cut(c.truck, S([4.6, 1.2, 1.6], [.35, .18, 1], 6.4)),
    go(c.truck, c.port, S([3, 1.4, 1], [.25, .22, 1], 9.5), lin),
    go(c.d37, c.wait, S([5.8, 1.4, 2], [.5, .15, 1], 5.0)),
    go(c.wait, c.workers, S([1.6, 1.8, 2.4], [.1, .12, 1], 4.0)),
    go(c.workers, c.shapes, S([2.6, 1.0, 1.3], [.1, .3, 1], 6.2), lin),
    go(c.shapes, c.shapes + .6, S([4.6, 1.1, 1.6], [.15, .25, 1], 4.2)),
    go(c.idea, c.april, S([2, 2.6, .6], [.2, .3, 1], 10.5)),
    go(c.april, c.fifty, S([-1, 2.4, -2], [.1, .32, 1], 12.5), lin),
    go(c.fifty, c.cost, S([-1.5, 2.6, -3], [0, .55, 1], 11.0), lin),
    go(c.cost, c.cost + .6, S([2.6, 3.0, 1.6], [0, .12, 1], 5.6)),
    cut(c.soft, S([0, 1.3, 0], [0, .18, 1], 7.2)),
    go(c.lib, c.same, S([.3, 1.5, 0], [0, .15, 1], 7.0)),
    go(c.need, c.need + .7, S([0, 1.4, .6], [0, .12, 1], 3.6)),
    cut(c.march, S([0, 2.0, 0], [0, .12, 1], 9.2)),
    go(c.talk, c.title, S([1.5, 2.0, -.6], [.1, .1, 1], 6.6)),
    go(c.title, c.open, S([0, 3.0, -2.2], [0, .02, 1], 6.4)),
    go(c.open, c.name, S([-1.4, 1.3, .3], [.1, .2, 1], 4.0)),
    go(c.name, c.name + .6, S([-1.4, 1.8, .3], [0, .15, 1], 4.4)),
    cut(c.pack, S([0, 1.5, 0], [0, .15, 1], 4.0)),
    go(c.run, c.run + .7, S([0, 1.4, .3], [0, .2, 1], 7.6)),
    cut(c.vm, S([-2.1, 1.6, 0], [.15, .25, 1], 5.0)),
    go(c.kernel, c.kernel + .6, S([0, 1.6, 0], [0, .22, 1], 9.6)),
    go(c.fast, c.fast + .5, S([2.1, 1.3, 0], [-.1, .25, 1], 5.2)),
    cut(c.rename, S([0, 1.5, 0], [.2, .2, 1], 7.6)),
    go(c.whale, c.next, S([0, 1.3, 0], [.3, .18, 1], 6.5), lin),
    cut(c.next, S([.2, 1.3, 0], [0, .2, 1], 6.4)),
  ]);
  let lastPose = track(0);

  function apply(t: number) {
    const idx = dockerSet(c, t);
    sets.forEach((s, i) => { s.visible = i === idx; });
    const y56 = idx === 1 && t >= c.idea;
    const bg = new THREE.Color(idx === 1 && y56 ? 0x9fc3dd : bgs[idx]);
    (scene.background as THREE.Color).copy(bg); (scene.fog as THREE.Fog).color.copy(bg);
    const lightSet = idx === 0 || idx === 1 || idx === 6;
    studio.tableMaterial.color.setHex(idx === 0 ? 0xd8cfc0 : idx === 1 ? (y56 ? 0x8a9aa6 : 0x9a8462) : idx === 6 ? 0x1f6fa8 : 0x10161d);
    studio.wallMaterial.color.setHex(idx === 0 ? 0xe9e1d2 : idx === 1 ? (y56 ? 0xa9cbe3 : 0xcdb48e) : idx === 6 ? 0x9fd0ef : 0x0b0f16);
    key.intensity = lightSet ? 2.4 : .9; hemi.intensity = lightSet ? 1.3 : .4; rim.intensity = lightSet ? 1.0 : 1.4;
    key.color.setHex(idx === 1 && !y56 ? 0xffd9a0 : 0xfff0dc);
    scene.environmentIntensity = lightSet ? .6 : .25;

    // ---- 0 · desk
    if (idx === 0) {
      const loop = t >= c.next;
      lapScreen.set(loop ? "box" : "app");
      const dp = span(t, c.deploy + .1, .9);
      const crashed = !loop && t >= c.deploy + 1.0;
      srvScreen.set(loop ? "box" : crashed ? "crash" : t >= c.deploy ? "deploy" : "app", dp);
      lapTag.set(loop ? "LAPTOP ✓ SAME" : "MERA LAPTOP ✓");
      srvTag.set(loop ? "SERVER ✓ SAME" : crashed ? "SERVER ✗ CRASH" : "SERVER");
      srvTag.mesh.visible = t >= c.deploy || loop;
      deskSrv.ledMat.color.setHex(crashed ? RED_HEX : GREEN_HEX);
      deskSrv.mat.emissive.setHex(crashed ? RED_HEX : 0x000000); deskSrv.mat.emissiveIntensity = crashed ? .25 + Math.sin(t * 14) * .12 : 0;
      (crashGlow.material as THREE.SpriteMaterial).opacity = crashed ? .45 + Math.sin(t * 10) * .15 : 0;
      deskSrv.g.position.x = 1.7 + (crashed && t < c.deploy + 1.6 ? Math.sin(t * 70) * .02 : 0);
      packet.visible = !loop && t >= c.deploy && t < c.deploy + .9;
      const pk = inOut(span(t, c.deploy, .85));
      packet.position.set(lerp(-1.2, 1.6, pk), 1.4 + Math.sin(pk * Math.PI) * .9, lerp(.1, .2, pk));
      loopBoxes.forEach((b) => { b.visible = loop; b.rotation.y = t * .8; b.scale.setScalar(loop ? out(span(t, c.next + .2, .4)) || .01 : .01); });
    }

    // ---- 1 · dock (1937 → 1956)
    if (idx === 1) {
      shipName.set(y56 ? "IDEAL X" : "");
      shipName.mesh.visible = y56;
      // 1937: workers carry cargo one by one from the truck to the ship
      const loose = !y56;
      const taken = loose ? Math.min(cargo.length, Math.floor(Math.max(0, t - c.workers) * 2.2)) : cargo.length;
      cargo.forEach((m, k) => { m.visible = loose && k >= taken; });
      workers.forEach((f, i) => {
        f.root.visible = loose && t >= c.d37;
        const period = 2.6, u = ((t * (t >= c.workers ? 1 : .35) + i * period / 3) % period) / period;
        const from = new THREE.Vector3(3.2, .4, 1.6 - .3 * i), to = new THREE.Vector3(-1.2 + i * .6, .4, -1.15);
        const goOut = u < .5, k = goOut ? u * 2 : (u - .5) * 2;
        const p = goOut ? from.clone().lerp(to, inOut(k)) : to.clone().lerp(from, inOut(k));
        f.root.position.copy(p); f.root.rotation.y = goOut ? Math.atan2(to.x - from.x, to.z - from.z) : Math.atan2(from.x - to.x, from.z - to.z);
        walk(f, t + i, 9);
        if (goOut) carry(f); else { f.r.upper.rotation.set(0, 0, .12); f.l.upper.rotation.set(0, 0, -.12); f.r.fore.rotation.x = f.l.fore.rotation.x = 0; }
        const m = carried[i]; m.visible = f.root.visible && goOut;
        m.position.set(p.x + Math.sin(f.root.rotation.y) * .35, 1.55, p.z + Math.cos(f.root.rotation.y) * .35);
      });
      mclean.root.visible = loose; mcTag.visible = loose && t >= c.d37 && t < c.workers;
      clock.mesh.visible = clockPost.visible = loose && t >= c.wait - .2;
      const spin = t >= c.wait ? (t - c.wait) * 2.6 * Math.PI : 0;
      clock.set((Math.round(spin * 20) / 20).toFixed(2));
      shapesTag.visible = false;
      // 1956: crane lifts boxes from the truck to the deck; 58 boxes fill
      crane.visible = y56; liftBox.visible = y56 && t < c.cost + 1.2;
      const cycle = 1.8, u = y56 ? ((t - c.idea) % cycle) / cycle : 0;
      const pickX = 4.6 - 1.4, dropX = -1.5 + Math.sin(Math.floor((t - c.idea) / cycle) * 2.1) * 2.5;
      const lx = u < .3 ? pickX : u < .7 ? lerp(pickX, dropX, inOut((u - .3) / .4)) : dropX;
      const ly = u < .3 ? lerp(1.0, 4.0, inOut(u / .3)) : u < .7 ? 4.0 : lerp(4.0, 2.7, inOut((u - .7) / .3));
      const lz = u < .3 ? 1.6 : u < .7 ? lerp(1.6, -3.6, inOut((u - .3) / .4)) : -3.6;
      liftBox.position.set(lx, ly, lz);
      boom.rotation.y = Math.atan2(-(lz - 1.2), lx - 1.4) * .0 + (u < .3 ? -.25 : u < .7 ? lerp(-.25, 1.25, inOut((u - .3) / .4)) : 1.25) * 1;
      trolley.position.x = 0; cable.scale.y = Math.max(.2, 5.0 - ly); cable.position.y = -(5.0 - ly) / 2 - .15;
      trolley.visible = false;
      const aboard = y56 ? boxesAboard(c, t) : 0;
      for (let i = 0; i < 64; i++) {
        const layer = Math.floor(i / 32), j = i % 32, x = (j % 8) - 3.6, z = Math.floor(j / 8);
        tmp.position.set(x * 1.0 - 1.2, 2.4 + layer * .44, (z - 1.5) * .62);
        tmp.scale.setScalar(i < aboard ? 1 : .001); tmp.updateMatrix(); deckBoxes.setMatrixAt(i, tmp.matrix);
      }
      deckBoxes.instanceMatrix.needsUpdate = true;
      shipG.position.x = -.5 - (t >= c.fifty ? span(t, c.fifty + .3, 6) * 2.5 : 0);
      price.mesh.visible = y56 && t >= c.cost - .1;
      price.set(t >= c.cost + .9 ? "after" : "before");
      price.mesh.position.set(2.6, 3.6 + Math.sin(t * 2) * .03, 1.8);
      price.mesh.rotation.y = t >= c.cost + .7 && t < c.cost + 1.1 ? (t - c.cost - .7) / .4 * Math.PI * 2 : 0;
      truck.position.x = 4.6;
    }

    // ---- 2 · software mismatch
    if (idx === 2) {
      softLapScreen.set("app");
      const tried = t >= c.lib;
      softSrvScreen.set(tried ? "crash" : "deploy", tried ? 1 : span(t, c.soft + .5, 1.5));
      pyLap.visible = pySrv.visible = t >= c.soft + .4;
      libLap.visible = libSrv.visible = t >= c.lib;
      const fly = span(t, c.same, .9);
      pieces.forEach((p, i) => {
        const home = new THREE.Vector3(-1.9 + (i - 1) * .7, 1.75 + (i % 2) * .15, .6);
        const dest = new THREE.Vector3(2.0 + (i - 1) * .55, 2.4 + (i % 2) * .12, .2);
        const pos = home.clone().lerp(dest, inOut(fly));
        if (fly >= 1) pos.x += Math.sin(t * 40 + i) * .04;
        p.position.copy(pos); p.rotation.set(t * .7 + i, t * .9, 0);
        p.visible = t >= c.soft + .2 && t < c.need + .4;
        pieceTags[i].position.set(pos.x, pos.y + .38, pos.z + .1); pieceTags[i].visible = p.visible && fly < .2;
      });
      misfit.visible = t >= c.same + 1.0 && t < c.need + .4;
      const showBox = t >= c.need;
      emptyBox.visible = emptyEdges.visible = showBox;
      emptyBox.scale.setScalar(showBox ? out(span(t, c.need, .5)) || .01 : .01); emptyEdges.scale.copy(emptyBox.scale);
      emptyBox.rotation.y = emptyEdges.rotation.y = t * .5;
      softSrv.ledMat.color.setHex(tried ? RED_HEX : GREEN_HEX);
    }

    // ---- 3 · stage
    if (idx === 3) {
      slide.set(t >= c.name ? "docker" : "talk");
      const left = Math.max(0, 300 - Math.max(0, t - c.talk) * 70);
      timer.set(`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, "0")}`);
      timer.mesh.visible = t >= c.talk && t < c.open;
      speaker.r.upper.rotation.x = -.6 + Math.sin(t * 3) * .25; speaker.head.rotation.y = Math.sin(t * 1.3) * .3;
      const opened = t >= c.open;
      crate.visible = opened; lidPivot.rotation.x = -out(span(t, c.open + .3, .6)) * 1.9;
      (beam.material as THREE.SpriteMaterial).opacity = opened ? out(span(t, c.open + .5, .6)) * .8 : 0;
      ossTag.visible = opened && t < c.name;
      nameTag.visible = false; nameTag.position.set(-1.4, 1.2 + out(span(t, c.name, .7)) * 1.2, .4);
      spot.intensity = 80;
    }

    // ---- 4 · pack: pieces → image → containers on both machines
    if (idx === 4) {
      packLapScreen.set(t >= c.run + .8 ? "box" : "app"); packSrvScreen.set(t >= c.run + .8 ? "box" : "deploy", .3);
      packPieces.forEach((p, i) => {
        const at = c.pack + .4 + i * .3;
        const from = new THREE.Vector3((i - 1) * 1.6, 2.9, .5), to = new THREE.Vector3((i - 1) * .35, 1.4, 0);
        const k = inOut(span(t, at, .5)); p.position.copy(from.clone().lerp(to, k)); p.rotation.set(t, t * .8, 0);
        p.visible = t >= c.pack + .2 && t < c.run;
      });
      imgMat.opacity = t >= c.pack + 1.4 ? .85 : .35; imgMat.emissiveIntensity = t >= c.pack + 1.4 ? .3 : .5;
      imageBox.rotation.y = Math.sin(t * .8) * .25;
      imageBox.visible = imgTag.visible = true;
      const go2 = span(t, c.run + .1, .8);
      const targets = [new THREE.Vector3(-2.3, 1.2, .9), new THREE.Vector3(2.4, 2.55, .2)];
      copies.forEach((b, i) => {
        b.visible = t >= c.run; b.position.copy(new THREE.Vector3(0, 1.4, 0).lerp(targets[i], inOut(go2))); b.rotation.y = t * .6;
        ctrTags[i].visible = go2 >= 1; ctrTags[i].position.set(targets[i].x, targets[i].y + .55, targets[i].z + .2);
      });
      sameTag.visible = t >= c.run + 1.2;
      packSrv.ledMat.color.setHex(GREEN_HEX);
    }

    // ---- 5 · VM vs containers
    if (idx === 5) {
      vmTowers.forEach((g, i) => { const k = out(span(t, c.vm + .2 + i * .35, .6)); g.scale.set(1, Math.max(.01, k), 1); g.visible = k > 0; });
      const kOn = t >= c.kernel;
      (kernelGlow.material as THREE.MeshBasicMaterial).opacity = kOn ? .5 + Math.sin(t * 6) * .25 : 0;
      ctBoxes.forEach((b, i) => { const k = out(span(t, c.kernel + .2 + i * .08, .25)); b.scale.setScalar(Math.max(.01, k)); b.visible = k > 0; b.position.y = 1.0 + (i >= 3 ? .45 : 0); });
      shareTag.visible = kOn; fastTag.visible = t >= c.fast;
      vmLabel.visible = true; ctLabel.visible = t >= c.kernel - .2;
    }

    // ---- 6 · sea + whale
    if (idx === 6) {
      for (let i = 0; i < seaPos.count; i++) { const x = seaBase[i * 3], y = seaBase[i * 3 + 1]; seaPos.setZ(i, Math.sin(x * .5 + t * 1.6) * .08 + Math.cos(y * .6 + t * 1.2) * .06); }
      seaPos.needsUpdate = true; sea.geometry.computeVertexNormals();
      const k = span(t, c.rename - .2, Math.max(2, c.next - c.rename));
      whale.position.set(lerp(-3.5, 3.5, k), .55 + Math.sin(t * 1.4) * .12, 0); whale.rotation.z = Math.sin(t * 1.4 + 1) * .05;
      tail.rotation.z = Math.sin(t * 3) * .25;
      spray.position.set(whale.position.x + 1.2, 2.6 + Math.sin(t * 5) * .1, 0); (spray.material as THREE.SpriteMaterial).opacity = t >= c.whale ? .5 + Math.sin(t * 8) * .2 : 0;
      renameTag.set(t >= c.rename + .9 ? "new" : "old");
      renameTag.mesh.position.set(whale.position.x, 3.9, .5); renameTag.mesh.visible = t < c.whale + .4;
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
