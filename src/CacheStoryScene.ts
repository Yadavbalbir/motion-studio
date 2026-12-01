import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  type MotionScene, type Move, type Pose, type XYZ, blurredDraw, canvasTexture, clamp, createCamera, createStudio,
  inOut, lerp, out, poseSpeed, poseTrack, shadowed, span, standard,
} from "./motion/core";
import { font, glow, mannequin, plate, rr } from "./motion/kit";
import { livePlate, tag } from "./OutlookStoryScene";
import { serverRack } from "./DockerStoryScene";
import { type CacheCues, cacheSet } from "./cacheStoryModel";

const INK = "#11181d", RED = "#e2483b", GREEN = "#1fae6a", AMBER = "#f0a23c", TEAL = "#2bb3a3";
const GREEN_HEX = 0x1fae6a, RED_HEX = 0xff3b2f, AMBER_HEX = 0xf0a23c, TEAL_HEX = 0x2bb3a3;

/** Generic game-store account page (no real brand): your page, or someone else's with their details. */
function drawStore(ctx: CanvasRenderingContext2D, w: number, h: number, mode: string) {
  ctx.fillStyle = "#16202a"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#1f2d3a"; ctx.fillRect(0, 0, w, h * .13);
  ctx.fillStyle = "#cfe3f5"; ctx.font = font(700, h * .065); ctx.textAlign = "left"; ctx.fillText("🎮 GAME STORE", w * .04, h * .09);
  ctx.textAlign = "right"; ctx.fillStyle = "#9fb3c8"; ctx.font = font(600, h * .05, "Inter, sans-serif"); ctx.fillText("ACCOUNT", w * .96, h * .088);
  ctx.textAlign = "left";
  if (mode === "loading") { ctx.fillStyle = "#9fb3c8"; ctx.font = font(600, h * .06, "Inter, sans-serif"); ctx.fillText("Loading your account…", w * .06, h * .4); return; }
  const other = mode === "other";
  ctx.fillStyle = other ? "#ffb3a8" : "#ffffff"; ctx.font = font(700, h * .085, "Inter, sans-serif");
  ctx.fillText(other ? "Hi, arjun_k92" : "Hi, you!", w * .06, h * .26);
  const rows = other
    ? [["Email", "arj•••@mail.com"], ["Address", "221 •••• Road, ••••"], ["Phone", "•••• •• 4417"], ["Card", "•••• 92"]]
    : [["Email", "you@mail.com"], ["Wishlist", "3 games"]];
  rows.forEach(([k, v], i) => {
    const y = h * (.36 + i * .1);
    ctx.fillStyle = "#7f93a6"; ctx.font = font(600, h * .045, "Inter, sans-serif"); ctx.fillText(k, w * .06, y);
    ctx.fillStyle = other ? "#ffd2ca" : "#e6eef5"; ctx.fillText(v, w * .3, y);
  });
  if (other) {
    ctx.fillStyle = "#7f93a6"; ctx.font = font(700, h * .045, "Inter, sans-serif"); ctx.fillText("PURCHASE HISTORY", w * .06, h * .8);
    ["Space Racer", "Farm Life 2", "Dungeon Run"].forEach((g, i) => { ctx.fillStyle = "#2a3b4b"; rr(ctx, w * (.06 + i * .31), h * .84, w * .28, h * .1, 10); ctx.fill(); ctx.fillStyle = "#e6eef5"; ctx.font = font(600, h * .04, "Inter, sans-serif"); ctx.fillText(g, w * (.08 + i * .31), h * .905); });
    ctx.strokeStyle = RED; ctx.lineWidth = h * .015; ctx.strokeRect(w * .01, h * .15, w * .98, h * .84);
  }
}

/** A small "page" card: a header strip with the owner and a few lines. */
function pageCard(owner: string, color: string) {
  return plate(.9, .62, (ctx, w, h) => {
    ctx.fillStyle = "#f4f7fb"; rr(ctx, 0, 0, w, h, 18); ctx.fill();
    ctx.fillStyle = color; rr(ctx, 0, 0, w, h * .3, 18); ctx.fill(); ctx.fillRect(0, h * .15, w, h * .15);
    ctx.fillStyle = "#fff"; ctx.font = font(700, 44); ctx.textAlign = "center"; ctx.fillText(owner, w / 2, h * .22);
    ctx.fillStyle = "#c9d3dd"; for (let i = 0; i < 3; i++) ctx.fillRect(w * .1, h * (.45 + i * .16), w * (.8 - i * .15), h * .07);
  }).mesh;
}

export function createCacheScene(output: HTMLCanvasElement, c: CacheCues): MotionScene {
  const studio = createStudio(output);
  const { scene, key, hemi, rim } = studio;
  scene.fog = new THREE.Fog(0xf3e6d0, 16, 48);
  const set = () => { const g = new THREE.Group(); scene.add(g); return g; };

  // =============== 0 · ROOM: Christmas morning, someone else's account on screen
  const ROOM = set();
  const desk = new THREE.Mesh(new RoundedBoxGeometry(2.8, .1, 1.3, 3, .03), standard(0x8a6a45, .6)); desk.position.set(0, .78, 0); ROOM.add(desk);
  [-1.25, 1.25].forEach((x) => [-.5, .5].forEach((z) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.07, .78, .07), standard(0x3a2a1a, .6)); l.position.set(x, .39, z); ROOM.add(l); }));
  const storeTex = canvasTexture(960, 560, () => undefined); let storeKey = "";
  const setStore = (m: string) => { if (m === storeKey) return; storeKey = m; drawStore(storeTex.ctx, 960, 560, m); storeTex.texture.needsUpdate = true; };
  const mon = new THREE.Group(); mon.position.set(0, 1.42, -.35); ROOM.add(mon);
  mon.add(new THREE.Mesh(new RoundedBoxGeometry(1.75, 1.05, .06, 3, .03), standard(0x15191c, .4)));
  const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.65, .96), new THREE.MeshBasicMaterial({ map: storeTex.texture, toneMapped: false })); monScreen.position.z = .032; mon.add(monScreen);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(.04, .06, .4, 10), standard(0x2b2b2b, .4)); stand.position.set(0, 1.0, -.38); ROOM.add(stand);
  const gamer = mannequin(0x4f86e8); gamer.root.position.set(-.95, 0, .8); gamer.root.rotation.y = Math.PI + .35; ROOM.add(gamer.root);
  gamer.hips.position.y = .55; gamer.rl.upper.rotation.x = gamer.ll.upper.rotation.x = -1.5; gamer.rl.lower.rotation.x = gamer.ll.lower.rotation.x = 1.5;
  gamer.r.upper.rotation.x = gamer.l.upper.rotation.x = -.8; gamer.r.fore.rotation.x = gamer.l.fore.rotation.x = -.7;
  const chair = new THREE.Mesh(new RoundedBoxGeometry(.55, .07, .55, 2, .02), standard(0x2b3540, .5)); chair.position.set(-.95, .5, .85); ROOM.add(chair);
  const tree = new THREE.Group(); tree.position.set(2.6, 0, -1.2); ROOM.add(tree);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.1, .12, .4, 10), standard(0x5a3a22, .7)); trunk.position.y = .2; tree.add(trunk);
  [[.95, 1.0, .75], [.75, .9, 1.4], [.5, .8, 2.0]].forEach(([r, h, y]) => { const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 22), standard(0x1f6b3a, .7)); cone.position.y = y; tree.add(cone); });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(.13), new THREE.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffc23a, emissiveIntensity: 1 })); star.position.y = 2.5; tree.add(star);
  const bulbs = Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, y = .5 + (i / 16) * 1.8, r = .9 - (i / 16) * .7; const s = glow(.28, [0xff5a5a, 0xffd36b, 0x6bc8ff, 0x7fffb4][i % 4]); s.position.set(Math.cos(a) * r, y, Math.sin(a) * r); tree.add(s); return s; });
  [[2.0, -.6, 0xe2483b], [2.9, -.3, 0x2bb3a3], [3.2, -1.0, 0xf0a23c]].forEach(([x, z, col]) => { const g = new THREE.Mesh(new RoundedBoxGeometry(.4, .3, .4, 2, .03), standard(col as number, .5)); g.position.set(x as number, .15, z as number); ROOM.add(g); const rib = new THREE.Mesh(new THREE.BoxGeometry(.08, .32, .42), standard(0xffffff, .5)); rib.position.copy(g.position); ROOM.add(rib); });
  const hackTag = plate(1.8, .44, (ctx, w, h) => { ctx.fillStyle = "#1b2730"; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#cfd8dc"; ctx.font = font(700, 68); ctx.textAlign = "center"; ctx.fillText("HACKER?", w / 2, h / 2 + 24); ctx.strokeStyle = RED; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(40, h / 2); ctx.lineTo(w - 40, h / 2); ctx.stroke(); }).mesh;
  hackTag.position.set(0, 2.25, -.2); ROOM.add(hackTag);
  const cacheHint = tag("CACHING ⚠", AMBER, 1.6, .38, 54); cacheHint.position.set(0, 2.25, -.15); ROOM.add(cacheHint);
  const warm = new THREE.PointLight(0xffc98a, 18, 10, 1.4); warm.position.set(2.2, 2.2, .6); ROOM.add(warm);
  const screenGlow = new THREE.PointLight(0x8fb8ff, 8, 4, 1.4); screenGlow.position.set(0, 1.4, .4); ROOM.add(screenGlow);
  shadowed(ROOM);

  // =============== 1 · ROAD: server ↔ slow database; a cache right next to the server; hit / miss
  const ROAD = set();
  const srvTex = canvasTexture(320, 200, (ctx) => { ctx.fillStyle = "#0e1720"; ctx.fillRect(0, 0, 320, 200); ctx.fillStyle = "#7fffb4"; ctx.font = font(700, 40, "monospace"); ctx.fillText("API ✓", 30, 115); });
  const roadSrv = serverRack(srvTex.texture); roadSrv.g.position.set(-3.6, 0, 0); ROAD.add(roadSrv.g);
  const srvLabel = tag("SERVER", "#26363c", 1.2, .3, 48); srvLabel.position.set(-3.6, 2.6, .2); ROAD.add(srvLabel);
  const dbG = new THREE.Group(); dbG.position.set(4.4, 0, -.4); ROAD.add(dbG);
  for (let i = 0; i < 3; i++) { const cyl = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, .6, 32), standard(0x3b4f63, .4, .2)); cyl.position.y = .35 + i * .66; dbG.add(cyl); const ring = new THREE.Mesh(new THREE.TorusGeometry(.75, .03, 8, 40), new THREE.MeshBasicMaterial({ color: 0x7fc0ff })); ring.rotation.x = Math.PI / 2; ring.position.y = .66 + i * .66; dbG.add(ring); }
  const dbLabel = tag("DATABASE", "#3b4f63", 1.5, .32, 48); dbLabel.position.set(4.4, 2.45, 0); ROAD.add(dbLabel);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(7.4, .7), new THREE.MeshStandardMaterial({ color: 0x1b2632, roughness: .8 })); road.rotation.x = -Math.PI / 2; road.position.set(.4, .02, .6); ROAD.add(road);
  const dashes = Array.from({ length: 12 }, (_, i) => { const d = new THREE.Mesh(new THREE.PlaneGeometry(.3, .05), new THREE.MeshBasicMaterial({ color: 0x5f7a99 })); d.rotation.x = -Math.PI / 2; d.position.set(-3 + i * .62, .03, .6); ROAD.add(d); return d; });
  void dashes;
  const cacheBox = new THREE.Group(); cacheBox.position.set(-2.1, 0, .6); ROAD.add(cacheBox);
  const cacheMat = new THREE.MeshStandardMaterial({ color: TEAL_HEX, transparent: true, opacity: .45, emissive: TEAL_HEX, emissiveIntensity: .6, depthWrite: false });
  cacheBox.add(new THREE.Mesh(new RoundedBoxGeometry(1.0, .8, .8, 3, .05), cacheMat).translateY(.42));
  cacheBox.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.0, .8, .8)), new THREE.LineBasicMaterial({ color: 0xbff7ee })).translateY(.42));
  const cacheLabel = tag("CACHE · MEMORY", TEAL, 1.7, .3, 46); cacheLabel.position.set(-2.1, 1.2, .9); ROAD.add(cacheLabel);
  const copies = Array.from({ length: 4 }, (_, i) => { const b = new THREE.Mesh(new RoundedBoxGeometry(.2, .2, .2, 2, .03), standard([0x7fc0ff, 0xf0a23c, 0x7b6cf6, 0x1fae6a][i], .4)); b.position.set(-2.4 + (i % 2) * .3, .3 + Math.floor(i / 2) * .25, .6); ROAD.add(b); return b; });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.14, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x7fc0ff, emissiveIntensity: 1 })); ROAD.add(ball);
  const ballGlow = glow(.9, 0x7fc0ff); ROAD.add(ballGlow);
  const carry = new THREE.Mesh(new RoundedBoxGeometry(.2, .2, .2, 2, .03), standard(0xe2483b, .4)); ROAD.add(carry);
  const flash = glow(2.2, GREEN_HEX); flash.position.set(-2.1, .5, .7); ROAD.add(flash);
  const hitTag = tag("CACHE HIT ✓", GREEN, 1.7, .36, 52); hitTag.position.set(-2.1, 1.65, .9); ROAD.add(hitTag);
  const missTag = tag("CACHE MISS ✗", AMBER, 1.8, .36, 52); missTag.position.set(-2.1, 1.65, .9); ROAD.add(missTag);
  const timer = livePlate(1.4, .5, (ctx, w, h, k) => { ctx.fillStyle = "#11181dee"; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = k.includes("ms") && Number(k.split(" ")[1]) < 10 ? "#7fffb4" : "#ffc46b"; ctx.font = font(700, 70); ctx.textAlign = "center"; ctx.fillText(k, w / 2, h / 2 + 25); });
  timer.mesh.position.set(.4, 1.5, .8); ROAD.add(timer.mesh);
  const userLap = new THREE.Mesh(new RoundedBoxGeometry(.6, .4, .05, 2, .02), standard(0x9aa1aa, .3, .5)); userLap.position.set(-5.6, .9, .6); ROAD.add(userLap);
  const userScr = new THREE.Mesh(new THREE.PlaneGeometry(.52, .32), new THREE.MeshBasicMaterial({ color: 0x3d8bff })); userScr.position.set(-5.6, .9, .63); ROAD.add(userScr);
  const roadLight = new THREE.PointLight(0x9fc6ff, 30, 16, 1.3); roadLight.position.set(0, 4, 4); ROAD.add(roadLight);
  shadowed(ROAD);

  // =============== 2 · WALL: a wall of cache absorbing billions of requests; without it the DB drowns
  const WALL = set();
  const cells = new THREE.InstancedMesh(new RoundedBoxGeometry(.7, .5, .5, 2, .05), new THREE.MeshStandardMaterial({ color: TEAL_HEX, emissive: TEAL_HEX, emissiveIntensity: .5, roughness: .3 }), 40);
  const tmp = new THREE.Object3D();
  for (let i = 0; i < 40; i++) { tmp.position.set((i % 8 - 3.5) * .82, .5 + Math.floor(i / 8) * .62, 0); tmp.updateMatrix(); cells.setMatrixAt(i, tmp.matrix); }
  WALL.add(cells);
  const wallTag = tag("MEMCACHE · CACHE LAYER", TEAL, 2.8, .36, 50); wallTag.position.set(0, 3.8, .3); WALL.add(wallTag);
  const wdb = new THREE.Group(); wdb.position.set(0, 0, -3.2); WALL.add(wdb);
  for (let i = 0; i < 3; i++) { const cyl = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .5, 32), new THREE.MeshStandardMaterial({ color: 0x3b4f63, roughness: .4, emissive: 0x000000 })); cyl.position.y = .3 + i * .55; wdb.add(cyl); }
  const wdbMats = wdb.children.map((m) => (m as THREE.Mesh).material as THREE.MeshStandardMaterial);
  const wdbTag = tag("DATABASE", "#3b4f63", 1.4, .3, 46); wdbTag.position.set(0, 2.0, -2.9); WALL.add(wdbTag);
  const storm = Array.from({ length: 140 }, (_, i) => { const s = glow(.22, 0x9fd0ff); s.userData.seed = (i * .618) % 1; s.userData.x = ((i * 37) % 100) / 100 * 6 - 3; s.userData.y = .4 + ((i * 53) % 100) / 100 * 2.6; WALL.add(s); return s; });
  const wallRed = new THREE.PointLight(RED_HEX, 0, 10, 1.3); wallRed.position.set(0, 2, -2); WALL.add(wallRed);
  const wallLight = new THREE.PointLight(0x9fc6ff, 34, 18, 1.2); wallLight.position.set(0, 4, 5); WALL.add(wallLight);
  shadowed(WALL);

  // =============== 3 · STORE: users ↔ shared edge cache ↔ store servers
  const STORE = set();
  const storeSrv = serverRack(srvTex.texture); storeSrv.g.position.set(3.0, 0, -.4); storeSrv.g.scale.set(1.2, 1.2, 1.2); STORE.add(storeSrv.g);
  const storeLabel = tag("STORE SERVERS", "#26363c", 1.9, .32, 46); storeLabel.position.set(3.0, 3.0, 0); STORE.add(storeLabel);
  const shelf = new THREE.Group(); shelf.position.set(.4, 0, 0); STORE.add(shelf);
  const shelfMat = new THREE.MeshStandardMaterial({ color: TEAL_HEX, transparent: true, opacity: .3, emissive: TEAL_HEX, emissiveIntensity: .5, depthWrite: false });
  shelf.add(new THREE.Mesh(new RoundedBoxGeometry(2.2, 2.4, .8, 3, .06), shelfMat).translateY(1.25));
  [0.55, 1.25, 1.95].forEach((y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(2.1, .04, .75), standard(0x2bb3a3, .4)); b.position.y = y; shelf.add(b); });
  const shelfTag = livePlate(2.4, .36, (ctx, w, h, k) => { ctx.fillStyle = k === "split" ? GREEN : TEAL; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 48); ctx.textAlign = "center"; ctx.fillText(k === "split" ? "CACHE · KEY = PAGE + USER" : "SHARED CACHE (EDGE)", w / 2, h / 2 + 17); });
  shelfTag.mesh.position.set(.4, 2.85, .3); STORE.add(shelfTag.mesh);
  const rulesTag = tag("NEW CACHING RULES", AMBER, 2.2, .32, 46); rulesTag.position.set(.4, 3.3, .3); STORE.add(rulesTag);
  const homeCard = pageCard("HOME · public", "#3b6fc8"); homeCard.scale.setScalar(1.25); homeCard.position.set(-.1, 1.6, .45); STORE.add(homeCard);
  const aCard = pageCard("ACCOUNT · A", "#c64b37"); aCard.scale.setScalar(1.35); STORE.add(aCard);
  const bCard = pageCard("ACCOUNT · B", "#7b6cf6"); bCard.scale.setScalar(1.35); STORE.add(bCard);
  const userA = mannequin(0x4f86e8); userA.root.position.set(-2.5, 0, 1.2); userA.root.rotation.y = Math.PI / 2 - .2; STORE.add(userA.root);
  const userB = mannequin(0xf0a23c); userB.root.position.set(-2.5, 0, -.6); userB.root.rotation.y = Math.PI / 2 + .2; STORE.add(userB.root);
  const aTag = tag("USER A", "#3b6fc8", 1.0, .28, 46); aTag.position.set(-2.5, 2.15, 1.3); STORE.add(aTag);
  const bTag = tag("USER B", "#c8841f", 1.0, .28, 46); bTag.position.set(-2.5, 2.15, -.5); STORE.add(bTag);
  const bAlert = tag("A KA ACCOUNT?! 😳", RED, 2.0, .34, 50); bAlert.position.set(-2.3, 2.6, -.4); STORE.add(bAlert);
  const flood = Array.from({ length: 120 }, (_, i) => { const s = glow(.2, 0xff8a7a); s.userData.seed = (i * .618) % 1; s.userData.y = .4 + ((i * 41) % 100) / 100 * 2; s.userData.z = -1 + ((i * 67) % 100) / 100 * 2.6; STORE.add(s); return s; });
  const slotA = tag("account + userA ✓", GREEN, 1.6, .26, 40), slotB = tag("account + userB ✓", GREEN, 1.6, .26, 40), slotX = tag("✗ shared personal page", RED, 1.9, .26, 40);
  [slotA, slotB, slotX].forEach((s) => STORE.add(s));
  const storeRed = new THREE.PointLight(RED_HEX, 0, 10, 1.3); storeRed.position.set(-2, 2.5, 1); STORE.add(storeRed);
  const storeLight = new THREE.PointLight(0x9fc6ff, 34, 18, 1.2); storeLight.position.set(0, 4.5, 5); STORE.add(storeLight);
  shadowed(STORE);

  const sets = [ROOM, ROAD, WALL, STORE];
  const bgs = [0xf3e6d0, 0x0e1621, 0x0b1016, 0x0d1a1c];

  // =============== Camera
  const { camera, shot } = createCamera(40);
  const S = (target: XYZ, dir: XYZ, width: number): Pose => shot(target, dir, width);
  const cut = (at: number, pose: Pose): Move => [at, at, pose];
  const go = (from: number, to: number, pose: Pose, ease = inOut): Move => [from, to, pose, ease];
  const lin = (n: number) => clamp(n);
  const track = poseTrack([
    cut(0, S([.6, 1.4, -.4], [.35, .22, 1], 5.6)),
    go(0, c.other, S([.3, 1.4, -.4], [.3, .18, 1], 4.6), lin),
    go(c.other, c.other + .7, S([0, 1.42, -.35], [.32, .08, 1], 2.4)),
    go(c.details, c.hack, S([0, 1.42, -.35], [.12, .04, 1], 2.0), lin),
    go(c.hack, c.hack + .5, S([0, 1.7, -.3], [.2, .12, 1], 3.4)),
    cut(c.what, S([.3, 1.0, .3], [0, .25, 1], 9.6)),
    go(c.slow, c.copy, S([.4, 1.0, .3], [0, .3, 1], 9.0), lin),
    go(c.copy, c.copy + .6, S([-2.5, 1.0, .4], [.15, .25, 1], 5.0)),
    go(c.req, c.hit, S([-3, 1.0, .4], [.1, .22, 1], 6.0)),
    go(c.miss, c.db + .6, S([.4, 1.0, .3], [0, .3, 1], 9.4)),
    go(c.again, c.again + .5, S([-3, 1.0, .4], [.1, .22, 1], 6.0)),
    cut(c.fb, S([0, 1.8, 0], [0, .15, 1], 8.6)),
    go(c.billions, c.without, S([0, 1.8, 0], [.15, .18, 1], 9.6), lin),
    go(c.without, c.without + .7, S([0, 1.2, -1.6], [.3, .35, 1], 7.2)),
    cut(c.back, S([.3, 1.5, 0], [0, .22, 1], 8.6)),
    go(c.rules, c.wrong, S([.9, 1.6, 0], [.1, .2, 1], 6.0)),
    go(c.page, c.userB, S([.6, 1.5, .2], [0, .15, 1], 4.4)),
    go(c.userB, c.count, S([-.8, 1.5, .2], [-.15, .2, 1], 6.4)),
    go(c.count, c.rule, S([.2, 1.5, 0], [0, .22, 1], 8.4), lin),
    go(c.rule, c.rule + .6, S([.1, 1.5, .2], [0, .18, 1], 7.4)),
  ]);
  let lastPose = track(0);

  const toward = (from: THREE.Vector3, to: THREE.Vector3, k: number, lift = .5) => from.clone().lerp(to, k).setY(lerp(from.y, to.y, k) + Math.sin(k * Math.PI) * lift);

  function apply(t: number) {
    const idx = cacheSet(c, t);
    sets.forEach((s, i) => { s.visible = i === idx; });
    const bg = new THREE.Color(bgs[idx]); (scene.background as THREE.Color).copy(bg); (scene.fog as THREE.Fog).color.copy(bg);
    const lightSet = idx === 0;
    studio.tableMaterial.color.setHex(idx === 0 ? 0xc9b89a : 0x10161d);
    studio.wallMaterial.color.setHex(idx === 0 ? 0xf3e6d0 : bgs[idx]);
    key.intensity = lightSet ? 2.2 : .9; hemi.intensity = lightSet ? 1.2 : .4; rim.intensity = lightSet ? 1.0 : 1.4;
    scene.environmentIntensity = lightSet ? .55 : .25;

    if (idx === 0) {
      setStore(t < c.other ? "loading" : "other");
      bulbs.forEach((b, i) => { (b.material as THREE.SpriteMaterial).opacity = .55 + Math.sin(t * 3 + i) * .35; });
      star.rotation.y = t;
      hackTag.visible = t >= c.hack && t < c.hack + 1.1;
      cacheHint.visible = t >= c.hack + 1.1;
      gamer.head.rotation.x = .25 + (t > c.other ? .12 : 0); gamer.head.rotation.y = t > c.other ? Math.sin(t * 2) * .15 : 0;
    }

    if (idx === 1) {
      const showCache = t >= c.copy;
      cacheBox.visible = cacheLabel.visible = showCache;
      cacheBox.scale.setScalar(showCache ? out(span(t, c.copy, .5)) || .01 : .01);
      copies.forEach((b, i) => { const k = out(span(t, c.copy + .4 + i * .18, .35)); b.visible = showCache && k > 0; b.position.y = lerp(1.6, .3 + Math.floor(i / 2) * .25, k); });
      const userP = new THREE.Vector3(-5.4, .95, .6), srvP = new THREE.Vector3(-3.1, 1.0, .6), cacheP = new THREE.Vector3(-2.1, .7, .7), dbP = new THREE.Vector3(3.8, 1.0, .6);
      let p = srvP.clone(), col = 0x7fc0ff, show = true, carrying = false;
      if (t < c.copy) { // slow trip: server → DB → server, looping
        const u = ((t - c.slow) / 2.6) % 1; const k = t < c.slow ? 0 : u;
        p = k < .5 ? toward(srvP, dbP, k * 2, .3) : toward(dbP, srvP, (k - .5) * 2, .3); show = t >= c.slow;
        timer.set(`⏱ ${Math.round(80 + (t - c.slow) * 30 % 60)} ms`);
      } else if (t < c.req) { show = false; timer.set("⚡ 1 ms"); }
      else if (t < c.miss) { // hit
        const k = span(t, c.req + .1, .5), back = span(t, c.hit + .1, .4);
        p = back > 0 ? toward(cacheP, userP, back) : toward(userP, cacheP, k); col = back > 0 ? GREEN_HEX : 0x7fc0ff;
        timer.set("⚡ 1 ms");
      } else if (t < c.again) { // miss: → cache (amber) → DB → back with a copy
        const k1 = span(t, c.miss, .35), k2 = span(t, c.db, .9), k3 = span(t, c.db + .9, .9);
        p = k2 <= 0 ? toward(userP, cacheP, k1) : k3 <= 0 ? toward(cacheP, dbP, k2, .3) : toward(dbP, cacheP, k3, .3);
        col = AMBER_HEX; carrying = k3 > 0 && k3 < 1;
        timer.set(k2 > 0 ? "⏱ 80 ms" : "⚡ 1 ms");
      } else { // again: instant hit
        const k = span(t, c.again + .1, .45), back = span(t, c.again + .6, .4);
        p = back > 0 ? toward(cacheP, userP, back) : toward(userP, cacheP, k); col = GREEN_HEX; timer.set("⚡ 1 ms");
      }
      ball.visible = ballGlow.visible = show; ball.position.copy(p); ballGlow.position.copy(p);
      (ball.material as THREE.MeshStandardMaterial).emissive.setHex(col); (ballGlow.material as THREE.SpriteMaterial).color.setHex(col);
      carry.visible = carrying; carry.position.set(p.x, p.y + .25, p.z);
      timer.mesh.visible = t >= c.slow;
      const hitOn = (t >= c.hit && t < c.miss) || t >= c.again + .4, missOn = t >= c.miss && t < c.again;
      hitTag.visible = hitOn; missTag.visible = missOn;
      (flash.material as THREE.SpriteMaterial).color.setHex(missOn ? AMBER_HEX : GREEN_HEX);
      (flash.material as THREE.SpriteMaterial).opacity = (hitOn || missOn) ? .5 + Math.sin(t * 10) * .2 : 0;
      cacheMat.emissiveIntensity = hitOn ? 1 : .6;
    }

    if (idx === 2) {
      const noCache = t >= c.without + .4;
      cells.visible = wallTag.visible = !noCache;
      storm.forEach((s) => {
        const u = (t * .9 + (s.userData.seed as number)) % 1;
        const passes = noCache || (s.userData.seed as number) < .06;
        const z = passes ? lerp(4, -3, u) : lerp(4, .35, Math.min(1, u * 1.4));
        s.position.set(s.userData.x as number, passes ? lerp(s.userData.y as number, 1, u) : s.userData.y as number, z);
        (s.material as THREE.SpriteMaterial).opacity = passes ? .9 : (u < .7 ? .9 : 0);
      });
      const hot = noCache ? .7 + Math.sin(t * 16) * .3 : 0;
      wdbMats.forEach((m) => { m.emissive.setHex(RED_HEX); m.emissiveIntensity = hot; });
      wdb.position.x = noCache ? Math.sin(t * 50) * .03 : 0;
      wallRed.intensity = noCache ? 24 : 0;
    }

    if (idx === 3) {
      const attacking = t >= c.attack && t < c.page;
      flood.forEach((s) => { const u = (t * 1.1 + (s.userData.seed as number)) % 1; s.visible = attacking; s.position.set(lerp(-5, 3.4, u), s.userData.y as number, s.userData.z as number); });
      rulesTag.visible = t >= c.rules && t < c.rule;
      storeSrv.ledMat.color.setHex(attacking ? AMBER_HEX : GREEN_HEX);
      // A's account page: generated by the store, wrongly stored in the shared cache, then served to B
      const srvP = new THREE.Vector3(2.6, 1.6, .5), shelfA = new THREE.Vector3(.9, 1.6, .45), userBP = new THREE.Vector3(-2.2, 1.5, -.4), userAP = new THREE.Vector3(-2.2, 1.5, 1.3);
      const split = t >= c.rule;
      if (!split) {
        const kIn = span(t, c.wrong + .3, .8), kOut = span(t, c.gotYour + .1, .8);
        aCard.visible = t >= c.wrong + .3;
        aCard.position.copy(kOut > 0 ? toward(shelfA, userBP, kOut, .6) : toward(srvP, shelfA, kIn, .4));
        bCard.visible = false;
      } else {
        const k = span(t, c.key + .2, .8);
        aCard.visible = bCard.visible = true;
        aCard.position.copy(toward(new THREE.Vector3(.9, 1.0, .45), userAP, k, .4));
        bCard.position.copy(toward(new THREE.Vector3(.9, .35, .45), userBP, k, .4));
      }
      [aCard, bCard, homeCard].forEach((m) => m.lookAt(camera.position));
      (aCard.material as THREE.MeshBasicMaterial).opacity = 1;
      bAlert.visible = !split && t >= c.gotYour + .8;
      storeRed.intensity = !split && t >= c.gotYour + .6 ? 22 + Math.sin(t * 9) * 6 : 0;
      shelfTag.set(split && t >= c.key ? "split" : "shared");
      slotA.visible = slotB.visible = split && t >= c.key;
      slotX.visible = split;
      slotA.position.set(1.2, 1.35, .7); slotB.position.set(1.2, .7, .7); slotX.position.set(.4, 2.35, .7);
      shelfMat.color.setHex(!split && t >= c.page ? RED_HEX : TEAL_HEX); shelfMat.emissive.setHex(!split && t >= c.page ? RED_HEX : TEAL_HEX);
      userB.r.upper.rotation.x = !split && t >= c.userB ? -1.0 : 0;
      userA.r.upper.rotation.x = !split && t >= c.wrong && t < c.page ? -1.0 : 0;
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
  void INK; void RED; void GREEN; void AMBER; void TEAL;
  return { draw, dispose: studio.dispose };
}
