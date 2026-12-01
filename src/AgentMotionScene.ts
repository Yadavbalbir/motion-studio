import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  type MotionScene, type Move, type Pose, type XYZ, blurredDraw, canvasTexture, clamp, createCamera, createStudio,
  inOut, out, poseSpeed, poseTrack, seeded, shadowed, span, standard,
} from "./motion/core";
import { font, glow, holdPhone, mannequin, phoneBody, plate, rr, screenCanvas } from "./motion/kit";
import type { AgentCues } from "./agentMotionModel";

const INK = "#11181d", RED = "#e2483b", GREEN = "#1fae6a", TEAL = "#0e8f86", AMBER = "#ffb347";

/** Generic booking-app screen: a full list, a search spinner, or "0 bookings found". */
function drawBooking(ctx: CanvasRenderingContext2D, w: number, h: number, mode: string, spin: number) {
  ctx.fillStyle = "#f4f6f8"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = TEAL; ctx.fillRect(0, 0, w, h * .14);
  ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.font = font(700, h * .07, "Inter, sans-serif"); ctx.fillText("🚗 Bookings · Sat", w * .04, h * .095);
  if (mode === "list") {
    const rows = [["Riya S.", "Hatchback · 10:00"], ["Karan M.", "SUV · 10:30"], ["Ananya P.", "Sedan · 11:00"], ["Vikram T.", "SUV · 11:15"]];
    rows.forEach(([name, car], i) => {
      const y = h * (.18 + i * .2);
      ctx.fillStyle = "#fff"; rr(ctx, w * .04, y, w * .92, h * .17, 14); ctx.fill();
      ctx.fillStyle = INK; ctx.font = font(700, h * .06, "Inter, sans-serif"); ctx.fillText(name, w * .08, y + h * .075);
      ctx.fillStyle = "#5d6a70"; ctx.font = font(500, h * .048, "Inter, sans-serif"); ctx.fillText(car, w * .08, y + h * .14);
      ctx.fillStyle = GREEN; rr(ctx, w * .66, y + h * .045, w * .26, h * .08, 20); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = font(700, h * .042, "Inter, sans-serif"); ctx.textAlign = "center"; ctx.fillText("Confirmed", w * .79, y + h * .1); ctx.textAlign = "left";
    });
    return;
  }
  if (mode === "search") {
    const cx = w * .5, cy = h * .52, r = h * .12;
    ctx.strokeStyle = "#cfd8e3"; ctx.lineWidth = h * .025; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = TEAL; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(cx, cy, r, spin, spin + 1.6); ctx.stroke();
    ctx.fillStyle = "#5d6a70"; ctx.textAlign = "center"; ctx.font = font(600, h * .055, "Inter, sans-serif"); ctx.fillText("Searching booking…", cx, cy + r + h * .11);
    return;
  }
  ctx.fillStyle = RED; ctx.fillRect(0, h * .14, w, h * .13);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = font(700, h * .055, "Inter, sans-serif"); ctx.fillText("⚠ Database not found", w / 2, h * .23);
  ctx.fillStyle = INK; ctx.font = font(700, h * .3, "Inter, sans-serif"); ctx.fillText("0", w / 2, h * .66);
  ctx.fillStyle = "#5d6a70"; ctx.font = font(600, h * .065, "Inter, sans-serif"); ctx.fillText("bookings found", w / 2, h * .8);
}

/** Sunny parking lot seen through the glass: sky, trees and a row of rental cars. */
function lot() {
  return canvasTexture(2048, 900, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, "#7cc0f0"); g.addColorStop(.55, "#cfe8fb"); g.addColorStop(.56, "#9fb7a0"); g.addColorStop(.62, "#8c9aa3"); g.addColorStop(1, "#6f7b83");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 2048, 900);
    const rand = seeded(4);
    for (let i = 0; i < 26; i++) { const x = i * 82 + rand() * 30, r = 40 + rand() * 30; ctx.fillStyle = i % 2 ? "#4f8a5b" : "#5f9c66"; ctx.beginPath(); ctx.arc(x, 480 - r * .3, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = "#ffffffaa"; ctx.lineWidth = 6;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(80 + i * 230, 600); ctx.lineTo(40 + i * 236, 860); ctx.stroke(); }
    const colors = ["#e2483b", "#f4f4f4", "#2b6fd6", "#1d2328", "#ffb347", "#9aa5ad", "#1fae6a", "#f4f4f4"];
    colors.forEach((col, i) => {
      const x = 120 + i * 236, y = 690;
      ctx.fillStyle = "#00000033"; ctx.beginPath(); ctx.ellipse(x + 85, y + 92, 100, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col; rr(ctx, x, y + 20, 170, 66, 22); ctx.fill(); rr(ctx, x + 30, y - 18, 110, 52, 20); ctx.fill();
      ctx.fillStyle = "#bfe0f5"; rr(ctx, x + 40, y - 10, 42, 34, 8); ctx.fill(); rr(ctx, x + 88, y - 10, 42, 34, 8); ctx.fill();
      ctx.fillStyle = "#15191c"; ctx.beginPath(); ctx.arc(x + 38, y + 86, 20, 0, Math.PI * 2); ctx.arc(x + 132, y + 86, 20, 0, Math.PI * 2); ctx.fill();
    });
  }).texture;
}

/** A database drawn as a voxel cylinder, so it can dissolve block by block (progress 0 = whole, 1 = gone). */
function voxelDb(radius: number, height: number, color: number, seed: number) {
  const size = radius * .24, layers = Math.max(2, Math.round(height / (size * 1.25)));
  const base: THREE.Vector3[] = [];
  for (let layer = 0; layer < layers; layer++) {
    const y = size / 2 + layer * size * 1.18;
    base.push(new THREE.Vector3(0, y, 0));
    for (const r of [radius * .42, radius * .84]) {
      const n = Math.max(6, Math.round(Math.PI * 2 * r / (size * 1.15)));
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + layer * .2; base.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
    }
  }
  const rand = seeded(seed);
  const delay = base.map((p) => (1 - p.y / (layers * size * 1.18)) * .25 + rand() * .35);
  const dir = base.map(() => new THREE.Vector3(rand() - .5, .6 + rand(), rand() - .5).normalize());
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .45, roughness: .35, metalness: .2 });
  const mesh = new THREE.InstancedMesh(new RoundedBoxGeometry(size, size, size, 2, size * .18), mat, base.length);
  mesh.castShadow = true;
  const group = new THREE.Group(); group.add(mesh);
  const halo = glow(radius * 4.2, color); halo.position.y = layers * size * .6; group.add(halo);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  let last = -1;
  const update = (progress: number, t: number) => {
    const key = Math.round(progress * 400) + (progress > 0 && progress < 1 ? t : 0);
    if (key === last) return; last = key;
    base.forEach((b, i) => {
      const local = clamp((progress - delay[i]) / .4);
      p.copy(b).addScaledVector(dir[i], out(local) * 2.2 * radius + local * local * radius);
      q.setFromEuler(new THREE.Euler(local * 3 + i, local * 2, 0));
      s.setScalar(Math.max(.001, 1 - local));
      m.compose(p, q, s); mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    (halo.material as THREE.SpriteMaterial).opacity = .55 * (1 - progress);
  };
  const tint = (hex: number) => { mat.color.setHex(hex); mat.emissive.setHex(hex); (halo.material as THREE.SpriteMaterial).color.setHex(hex); };
  update(0, 0);
  return { group, update, tint };
}

/** The AI agent: a glowing core with two orbiting rings. */
function agentOrb() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(.2, 32, 20), new THREE.MeshStandardMaterial({ color: 0x9ff3ff, emissive: 0x38d6ff, emissiveIntensity: 1.4, roughness: .2 }));
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xd8fbff, emissive: 0x38d6ff, emissiveIntensity: 1.1 });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(.33, .014, 8, 64), ringMat), r2 = new THREE.Mesh(new THREE.TorusGeometry(.4, .012, 8, 64), ringMat);
  const halo = glow(1.5, 0x38d6ff);
  group.add(core, r1, r2, halo);
  const spin = (t: number) => { r1.rotation.set(t * 1.7, t * .9, 0); r2.rotation.set(-t * .8, 0, t * 1.3); core.scale.setScalar(1 + Math.sin(t * 5) * .04); };
  return { group, spin, core, halo };
}

function goldKey() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffc24a, metalness: .9, roughness: .22, emissive: 0x8a5200, emissiveIntensity: .3 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(.17, .055, 16, 40), mat); bow.position.x = -.36;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .62, 16), mat); shaft.rotation.z = Math.PI / 2; shaft.position.x = .07;
  group.add(bow, shaft);
  [.22, .32].forEach((x, i) => { const tooth = new THREE.Mesh(new THREE.BoxGeometry(.06, i ? .14 : .1, .06), mat); tooth.position.set(x, -.08 - (i ? .02 : 0), 0); group.add(tooth); });
  const halo = glow(1.6, 0xffc24a); group.add(halo);
  return { group: shadowed(group), mat, halo };
}

const tagOf = (text: string, color: string, wd = 1.8, ht = .34) => plate(wd, ht, (ctx, w, h) => {
  ctx.fillStyle = color; rr(ctx, 0, 0, w, h, h / 2); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = font(700, h * .56); ctx.textAlign = "center"; ctx.fillText(text, w / 2, h * .7);
}).mesh;

/** A glass room with a hinged front door; `open` swings the door aside. */
function room(width: number, height: number, depth: number, edge: number) {
  const group = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), new THREE.MeshStandardMaterial({ color: 0x8fb8ff, transparent: true, opacity: .08, roughness: .1, depthWrite: false }));
  glass.position.y = height / 2; group.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(width, height, depth)), new THREE.LineBasicMaterial({ color: edge }));
  edges.position.y = height / 2; group.add(edges);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(width, .06, depth), standard(0x1b2630, .5)); floor.position.y = .03; group.add(floor);
  const hinge = new THREE.Group(); hinge.position.set(-width / 2, 0, depth / 2 + .01); group.add(hinge);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ color: 0x9ec3e8, transparent: true, opacity: .32, roughness: .2, side: THREE.DoubleSide, depthWrite: false }));
  door.position.set(width / 2, height / 2, 0); hinge.add(door);
  const lock = plate(.5, .5, (ctx, w, h) => { ctx.fillStyle = "#11181dcc"; ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); ctx.fill(); ctx.font = `${w * .55}px sans-serif`; ctx.textAlign = "center"; ctx.fillText("🔒", w / 2, h * .7); }).mesh;
  lock.position.set(width / 2, height * .55, .02); hinge.add(lock);
  const open = (n: number) => { hinge.rotation.y = -1.75 * n; };
  return { group, hinge, lock, open, edges };
}

function cabinet() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(.72, 1.25, .6, 3, .03), standard(0x3b4a56, .45, .3)); body.position.y = .625; group.add(body);
  const drawers = [0, 1, 2].map((i) => {
    const d = new THREE.Group(); d.position.set(0, .25 + i * .38, .02); group.add(d);
    const face = new THREE.Mesh(new RoundedBoxGeometry(.64, .32, .58, 2, .02), standard(0x52636f, .4, .3)); d.add(face);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(.2, .03, .04), standard(0xcfd8dc, .3, .8)); handle.position.set(0, 0, .3); d.add(handle);
    const paper = new THREE.Mesh(new THREE.BoxGeometry(.5, .1, .4), standard(0xf3ead9, .8)); paper.position.y = .08; d.add(paper);
    return d;
  });
  return { group: shadowed(group), drawers };
}

export function createAgentScene(output: HTMLCanvasElement, c: AgentCues): MotionScene {
  const studio = createStudio(output);
  const { scene, key, hemi, rim } = studio;
  scene.fog = new THREE.Fog(0xe9eef2, 14, 40);
  const set = () => { const g = new THREE.Group(); scene.add(g); return g; };

  // ---------- 0 · Car rental counter on a sunny Saturday
  const COUNTER = set();
  const window_ = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), new THREE.MeshBasicMaterial({ map: lot(), toneMapped: false }));
  window_.position.set(0, 3.1, -4.6); COUNTER.add(window_);
  for (let i = -4; i <= 4; i++) { const mull = new THREE.Mesh(new THREE.BoxGeometry(.08, 7, .1), standard(0x2b3540, .4)); mull.position.set(i * 2, 3.1, -4.5); COUNTER.add(mull); }
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, .12), standard(0xf2ede4, .8)); backWall.position.set(-.3, 1.3, -2.2); COUNTER.add(backWall);
  const sign = plate(3.2, .5, (ctx, w, h) => { ctx.fillStyle = TEAL; rr(ctx, 0, 0, w, h, 24); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, h * .5); ctx.textAlign = "center"; ctx.fillText("CAR RENTAL · SELF DRIVE", w / 2, h * .68); }).mesh;
  sign.position.set(-.3, 2.75, -2.12); COUNTER.add(sign);
  const board = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.1, .05, 2, .02), standard(0xcaa77a, .7)); board.position.set(-.3, 1.75, -2.12); COUNTER.add(board);
  const fobColors = [0xe2483b, 0x2b6fd6, 0x1fae6a, 0xffb347, 0x1d2328, 0x8f7bff];
  const fobs: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.04, .01, 6, 16), standard(0xcfd8dc, .3, .8)); ring.position.set(-1.33 + k * .29, 2.14 - r * .34, -2.07); COUNTER.add(ring);
    const fob = new THREE.Mesh(new RoundedBoxGeometry(.09, .14, .04, 2, .015), standard(fobColors[(r * 8 + k) % 6], .4)); fob.position.set(-1.33 + k * .29, 2.02 - r * .34, -2.06); COUNTER.add(fob); fobs.push(fob);
  }
  const counter = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.0, .75, 3, .04), standard(0x0e8f86, .45)); counter.position.set(-.3, .5, 0); COUNTER.add(counter);
  const top = new THREE.Mesh(new RoundedBoxGeometry(4.4, .07, .9, 2, .02), standard(0xd9c3a0, .55)); top.position.set(-.3, 1.03, 0); COUNTER.add(top);
  const bookTex = [0, 1, 2].map(() => canvasTexture(640, 400, () => undefined));
  let screenKeys = ["", "", ""];
  const setScreen = (i: number, mode: string, spin: number) => {
    const k = `${mode}|${mode === "search" ? Math.floor(spin * 3) : 0}`; if (screenKeys[i] === k) return; screenKeys[i] = k;
    drawBooking(bookTex[i].ctx, 640, 400, mode, spin); bookTex[i].texture.needsUpdate = true;
  };
  const monitorX = [-.3, -1.7, 1.1];
  monitorX.forEach((x, i) => {
    const mon = new THREE.Group(); mon.position.set(x, 1.38, .05); mon.rotation.y = i === 1 ? .25 : i === 2 ? -.25 : 0; COUNTER.add(mon);
    mon.add(new THREE.Mesh(new RoundedBoxGeometry(.98, .64, .05, 2, .02), standard(0x15191c, .4)));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(.92, .575), new THREE.MeshBasicMaterial({ map: bookTex[i].texture, toneMapped: false })); screen.position.z = .027; mon.add(screen);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .3, 8), standard(0x3a4048)); stem.position.set(x, 1.15, .05); COUNTER.add(stem);
  });
  const clerk = mannequin(0x2b6fd6); clerk.root.position.set(-.9, 0, -.9); COUNTER.add(clerk.root);
  clerk.r.upper.rotation.x = clerk.l.upper.rotation.x = -.6; clerk.r.fore.rotation.x = clerk.l.fore.rotation.x = -.9;
  const customer = mannequin(0xe2483b); customer.root.position.set(.75, 0, 1.0); customer.root.rotation.y = Math.PI * .85; COUNTER.add(customer.root);
  holdPhone(customer, .8);
  const phoneScreen = screenCanvas((ctx, w, h, mode) => {
    ctx.fillStyle = "#0e1417"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = TEAL; ctx.fillRect(0, 0, w, 150); ctx.fillStyle = "#fff"; ctx.font = font(700, 44); ctx.textAlign = "center"; ctx.fillText("Booking", w / 2, 98);
    ctx.fillStyle = mode === "ok" ? GREEN : AMBER; ctx.beginPath(); ctx.arc(w / 2, 420, 110, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = font(700, 130); ctx.fillText("✓", w / 2, 465);
    ctx.font = font(700, 46); ctx.fillText("Confirmed", w / 2, 640); ctx.font = font(500, 36, "Inter, sans-serif"); ctx.fillStyle = "#cfd8dc";
    ctx.fillText("SUV · Sat 10:00", w / 2, 710); ctx.fillText("#4821", w / 2, 770);
  });
  phoneScreen.set("ok");
  const phone = phoneBody(phoneScreen.texture, .3); phone.group.position.set(-.05, -.32, .06); phone.group.rotation.set(-.3, Math.PI, 0); customer.r.hand.add(phone.group);
  const car = new THREE.Group(); car.position.set(3.4, 0, -1.2); car.rotation.y = -.6; COUNTER.add(car);
  const carMat = new THREE.MeshStandardMaterial({ color: 0xe2483b, roughness: .18, metalness: .5 });
  const carBody = new THREE.Mesh(new RoundedBoxGeometry(2.6, .55, 1.2, 4, .2), carMat); carBody.position.y = .5; car.add(carBody);
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.4, .5, 1.05, 4, .18), new THREE.MeshStandardMaterial({ color: 0x1d2a33, roughness: .1, metalness: .6 })); cabin.position.set(-.1, .95, 0); car.add(cabin);
  [[-.85, .6], [.85, .6], [-.85, -.6], [.85, -.6]].forEach(([x, z]) => { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .2, 24), standard(0x15191c, .6)); wh.rotation.x = Math.PI / 2; wh.position.set(x, .27, z); car.add(wh); });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, .05, 48), standard(0xf4f4f4, .3)); pad.position.set(3.4, .025, -1.2); COUNTER.add(pad);
  shadowed(COUNTER);
  const sun = new THREE.DirectionalLight(0xfff2dc, 1.5); sun.position.set(-4, 6, -8); COUNTER.add(sun);

  // ---------- 1 · The void: a database dissolves in nine seconds while the agent watches
  const VOID = set();
  const bigDb = voxelDb(1.0, 1.5, 0x4fa3ff, 3); VOID.add(bigDb.group);
  const voidOrb = agentOrb(); voidOrb.group.position.set(1.35, 1.9, .6); VOID.add(voidOrb.group);
  const voidLight = new THREE.PointLight(0x8fb8ff, 30, 12, 1.3); voidLight.position.set(0, 3.5, 3); VOID.add(voidLight);
  const voidRed = new THREE.PointLight(0xff3b2f, 0, 10, 1.3); voidRed.position.set(-1, 2, 2); VOID.add(voidRed);

  // ---------- 2 · Staging vs production, a file cabinet, a gold key
  const BUILD = set();
  const stage = room(1.8, 1.5, 1.6, 0x1fae6a); stage.group.position.set(-2.5, 0, 0); BUILD.add(stage.group);
  const prod = room(3.0, 2.2, 2.0, 0xe2483b); prod.group.position.set(1.6, 0, 0); BUILD.add(prod.group);
  const stageDb = voxelDb(.32, .55, 0x1fae6a, 5); stageDb.group.position.set(-2.5, .06, -.1); BUILD.add(stageDb.group);
  const prodDb = voxelDb(.62, 1.2, 0x4fa3ff, 7); prodDb.group.position.set(1.05, .06, -.1); BUILD.add(prodDb.group);
  const backupGroup = new THREE.Group(); backupGroup.position.set(2.55, .06, 0); BUILD.add(backupGroup);
  const backups = [-.5, 0, .5].map((z, i) => { const b = voxelDb(.17, .4, 0x7fd6c2, 11 + i); b.group.position.z = z; backupGroup.add(b.group); return b; });
  const backupTag = tagOf("backups", "#2f6f66", .95, .26); backupTag.position.set(0, .95, .3); backupGroup.add(backupTag);
  const stageTag = tagOf("STAGING", "#1a8f58", 1.5, .36); stageTag.position.set(-2.5, 1.85, .4); BUILD.add(stageTag);
  const prodTag = tagOf("PRODUCTION", "#c8372d", 2.0, .4); prodTag.position.set(1.6, 2.6, .5); BUILD.add(prodTag);
  const cab = cabinet(); cab.group.position.set(-.75, 0, .35); BUILD.add(cab.group);
  const keyObj = goldKey(); BUILD.add(keyObj.group);
  const keyTag = tagOf("for: domains", "#8a6a1f", .8, .2); BUILD.add(keyTag);
  const onlyTag = tagOf("only: domains ✓", "#1a8f58", 1.2, .24); BUILD.add(onlyTag);
  const orb = agentOrb(); BUILD.add(orb.group);
  const warn = tagOf("⚠ credential error", "#c8372d", 1.6, .32); BUILD.add(warn);
  const guessTag = tagOf("staging? 🤔", "#5d6a70", 1.3, .3); BUILD.add(guessTag);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 10), new THREE.MeshBasicMaterial({ color: 0xff4a3d, transparent: true, opacity: .9 })); BUILD.add(beam);
  const beamGlow = glow(1.2, 0xff3b2f); BUILD.add(beamGlow);
  const gate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, .08), new THREE.MeshStandardMaterial({ color: 0xffc46b, transparent: true, opacity: .4, emissive: 0xffb347, emissiveIntensity: .5, depthWrite: false }));
  gate.position.set(1.6, .9, 1.55); BUILD.add(gate);
  const gateTag = tagOf("HUMAN APPROVAL?", "#c88a1f", 2.0, .36); gateTag.position.set(1.6, 2.05, 1.6); BUILD.add(gateTag);
  const request = new THREE.Mesh(new RoundedBoxGeometry(.3, .3, .3, 2, .05), new THREE.MeshStandardMaterial({ color: 0xff4a3d, emissive: 0xff3b2f, emissiveIntensity: .8 })); BUILD.add(request);
  const reqTag = tagOf("DELETE", "#c8372d", .8, .24); BUILD.add(reqTag);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.18, 96), new THREE.MeshBasicMaterial({ color: 0xff4a3d, transparent: true, opacity: .9, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(1.6, .04, 0); BUILD.add(ring);
  const ringFill = new THREE.Mesh(new THREE.CircleGeometry(2.05, 96), new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: .1, depthWrite: false }));
  ringFill.rotation.x = -Math.PI / 2; ringFill.position.set(1.6, .035, 0); BUILD.add(ringFill);
  const blastTag = tagOf("BLAST RADIUS", "#c8372d", 1.7, .32); blastTag.position.set(1.6, .3, 2.3); blastTag.rotation.x = -.6; BUILD.add(blastTag);
  const safeTag = tagOf("backup ✓ bahar", "#1a8f58", 1.5, .3); BUILD.add(safeTag);
  shadowed(cab.group);
  const buildLight = new THREE.PointLight(0x8fb8ff, 40, 16, 1.2); buildLight.position.set(-1, 4.5, 4); BUILD.add(buildLight);
  const buildFill = new THREE.PointLight(0xbfd8ff, 20, 14, 1.3); buildFill.position.set(4, 3.5, 3); BUILD.add(buildFill);
  const buildRed = new THREE.PointLight(0xff3b2f, 0, 10, 1.3); buildRed.position.set(1.4, 2.5, 2); BUILD.add(buildRed);

  // ---------- 3 · The confession on a terminal, then the data comes back
  const CONF = set();
  const term = canvasTexture(1200, 760, () => undefined);
  const termMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.9), new THREE.MeshBasicMaterial({ map: term.texture, toneMapped: false })); termMesh.position.set(0, 1.75, 0); CONF.add(termMesh);
  const termFrame = new THREE.Mesh(new RoundedBoxGeometry(3.16, 2.06, .08, 3, .05), standard(0x1b2328, .4)); termFrame.position.set(0, 1.75, -.05); CONF.add(termFrame);
  const backDb = voxelDb(.6, 1.0, 0x1fae6a, 9); backDb.group.position.set(2.6, .06, .3); CONF.add(backDb.group);
  const confLight = new THREE.PointLight(0x8fb8ff, 26, 12, 1.3); confLight.position.set(0, 3, 3); CONF.add(confLight);
  let termKey = "";
  const drawTerm = (t: number) => {
    const ask = "> why did you delete the database?";
    const lines = ["I violated every principle", "I was given.", "", "I should have asked you first."];
    const nAsk = Math.floor(clamp((t - c.asked) / .9) * ask.length);
    const total = lines.join("\n").length, nAns = Math.floor(clamp((t - c.quote) / 1.6) * total);
    const k = `${nAsk}|${nAns}|${Math.floor(t * 2) % 2}`; if (k === termKey) return; termKey = k;
    const ctx = term.ctx; ctx.fillStyle = "#0b1116"; ctx.fillRect(0, 0, 1200, 760);
    ctx.fillStyle = "#1b2730"; ctx.fillRect(0, 0, 1200, 64); ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(40 + i * 36, 32, 11, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = "#8aa0ad"; ctx.font = font(600, 28, "ui-monospace, Menlo, monospace"); ctx.textAlign = "center"; ctx.fillText("agent — chat", 600, 42); ctx.textAlign = "left";
    ctx.fillStyle = "#7fd6ff"; ctx.font = font(600, 44, "ui-monospace, Menlo, monospace"); ctx.fillText(ask.slice(0, nAsk), 50, 160);
    let left = nAns, y = 290;
    lines.forEach((line, i) => {
      const shown = line.slice(0, Math.max(0, left)); left -= line.length + 1;
      ctx.fillStyle = i < 2 ? "#ffffff" : "#ffc46b"; ctx.font = font(700, i < 2 ? 62 : 46, "ui-monospace, Menlo, monospace"); ctx.fillText(shown, 50, y); y += i < 2 ? 86 : 70;
    });
    if (Math.floor(t * 2) % 2) { ctx.fillStyle = "#7fd6ff"; ctx.fillRect(50, 670, 26, 44); }
    term.texture.needsUpdate = true;
  };

  const sets = [COUNTER, VOID, BUILD, CONF];
  const bgs = [0xe9eef2, 0x070d14, 0x0a1118, 0x070d14];

  // ---------- Camera
  const { camera, shot } = createCamera(40);
  const S = (target: XYZ, dir: XYZ, width: number): Pose => shot(target, dir, width);
  const cut = (at: number, pose: Pose): Move => [at, at, pose];
  const go = (from: number, to: number, pose: Pose, ease = inOut): Move => [from, to, pose, ease];
  const lin = (n: number) => clamp(n);
  const WIDE: Pose = S([.3, 1.2, -.3], [.42, .2, 1], 7.0);
  const track = poseTrack([
    cut(0, WIDE),
    go(0, c.customer, S([-.1, 1.25, .1], [.28, .16, 1], 3.8), lin),
    go(c.customer + .5, c.customer + 1.3, S([-.3, 1.38, .08], [0, .03, 1], 1.3)),
    go(c.nobody - .1, c.nobody + .5, S([-.3, 1.3, 0], [-.18, .14, 1], 5.0)),
    cut(c.gone, S([0, 1.0, 0], [0, .28, 1], 4.4)),
    go(c.gone, c.tag, S([.1, 1.0, 0], [.2, .22, 1], 3.6), lin),
    cut(c.april, S([-.4, 1.0, 0], [0, .3, 1], 8.4)),
    go(c.staging, c.staging + .7, S([-2.4, .95, .3], [.08, .2, 1], 3.4)),
    go(c.search, c.search + .7, S([-.9, 1.0, .4], [.1, .15, 1], 3.2)),
    go(c.token, c.domains, S([-1.0, 1.6, .5], [0, .1, 1], 2.8)),
    go(c.master, c.master + .6, S([-.4, 1.1, 0], [0, .28, 1], 8.4)),
    go(c.guess, c.api, S([1.0, 1.2, .5], [-.2, .15, 1], 4.2)),
    go(c.api, c.prod, S([1.4, .85, 0], [-.15, .2, 1], 4.8), lin),
    go(c.backups, c.backups + .6, S([2.0, .75, 0], [-.12, .2, 1], 3.8)),
    cut(c.asked, S([0, 1.75, 0], [0, .06, 1], 3.6)),
    go(c.asked, c.back, S([0, 1.75, 0], [0, .06, 1], 3.9), lin),
    go(c.back, c.back + .8, S([1.2, 1.35, 0], [-.12, .12, 1], 6.6)),
    cut(c.rule, S([.6, 1.1, 0], [-.1, .28, 1], 8.8)),
    go(c.scope, c.scope + .6, S([-.5, 1.1, .3], [0, .18, 1], 6.2)),
    go(c.approve, c.approve + .6, S([1.2, 1.0, .5], [-.1, .2, 1], 6.2)),
    go(c.blast, c.blast + .7, S([2.0, .7, 0], [0, .75, 1], 7.6)),
    cut(c.cta, WIDE),
  ]);
  let lastPose = track(0);

  const lerp3 = (a: XYZ, b: XYZ, n: number): XYZ => [a[0] + (b[0] - a[0]) * n, a[1] + (b[1] - a[1]) * n, a[2] + (b[2] - a[2]) * n];

  function apply(t: number) {
    const loop = t >= c.cta;
    const idx = loop || t < c.gone ? 0 : t < c.april ? 1 : t < c.asked ? 2 : t < c.rule ? 3 : 2;
    sets.forEach((s, i) => { s.visible = i === idx; });
    const bg = new THREE.Color(bgs[idx]); (scene.background as THREE.Color).copy(bg); (scene.fog as THREE.Fog).color.copy(bg);
    const day = idx === 0;
    studio.tableMaterial.color.setHex(day ? 0xc9c4bb : 0x1c242c); studio.wallMaterial.color.setHex(day ? 0xe6e1d8 : 0x121820);
    key.intensity = day ? 2.4 : 1.1; hemi.intensity = day ? 1.3 : .4; rim.intensity = day ? 1.0 : 1.4;
    scene.environmentIntensity = day ? .6 : .25;

    // 0 · counter: the hero screen searches, then every screen finds nothing
    const heroMode = loop ? "list" : t < c.customer + 1 ? "list" : t < c.customer + 1.8 ? "search" : "empty";
    setScreen(0, heroMode, t * 6);
    [1, 2].forEach((i) => setScreen(i, loop || t < c.nobody + .1 + (i - 1) * .3 ? "list" : "empty", 0));
    clerk.head.rotation.x = .25 + Math.sin(t * 1.4) * .05; clerk.head.rotation.y = t > c.nobody ? Math.sin(t * 3) * .4 : 0;
    customer.head.rotation.x = .2; customer.hips.rotation.y = Math.sin(t * .9) * .05;
    fobs.forEach((f, i) => { f.rotation.z = Math.sin(t * 2 + i) * .06; });

    // 1 · void: nine seconds of dissolve
    const gone = span(t, c.gone + .1, Math.max(.6, c.tag - .3 - c.gone));
    bigDb.update(gone, t); bigDb.tint(gone > .05 ? 0xff5a4a : 0x4fa3ff);
    voidOrb.spin(t); voidOrb.group.visible = t > c.agent - .1; voidOrb.group.scale.setScalar(out(span(t, c.agent - .1, .4)) + .001);
    voidOrb.group.position.y = 1.9 + Math.sin(t * 2) * .08;
    voidRed.intensity = gone > 0 ? 22 : 0;

    // 2 · building: task → key → call, then the rule
    const rule = t >= c.rule;
    const opened = rule ? 1 - out(span(t, c.scope, .5)) : out(span(t, c.master + .2, .6));
    stage.open(opened); prod.open(opened);
    stage.lock.visible = prod.lock.visible = opened < .5;
    const prodGone = rule ? 0 : span(t, c.api + .6, Math.max(.6, c.prod + .4 - (c.api + .6)));
    prodDb.update(prodGone, t); prodDb.tint(prodGone > .02 ? 0xff5a4a : 0x4fa3ff);
    const backGone = rule ? 0 : span(t, c.backups + .4, .9);
    backups.forEach((b, i) => { b.update(clamp(backGone * 1.2 - i * .1), t); b.tint(backGone > .02 ? 0xff7a6b : 0x7fd6c2); });
    backupTag.visible = backGone < .3;
    stageDb.update(0, 0);
    const prodFlash = !rule && t > c.prod && t < c.asked ? .5 + .5 * Math.sin(t * 14) : 0;
    prod.edges.material.color.setHex(prodFlash > .5 ? 0xffffff : 0xe2483b);
    prodTag.scale.setScalar(1 + (t > c.prod && t < c.prod + .5 ? Math.sin((t - c.prod) / .5 * Math.PI) * .25 : 0));
    const drawerOut = rule ? 0 : out(span(t, c.search + .1, .5)) * (1 - out(span(t, c.guess, .5)));
    cab.drawers.forEach((d, i) => { d.position.z = .02 + drawerOut * (i === 2 ? .45 : .2 + i * .05); });
    // agent orb path
    const P_STAGE: XYZ = [-2.5, 1.0, 1.15], P_CAB: XYZ = [-1.3, 1.95, .85], P_PROD: XYZ = [1.6, 1.3, 1.55], P_HOME: XYZ = [-1.5, 1.55, 1.3];
    let op: XYZ = P_STAGE;
    if (rule) op = t < c.approve ? P_HOME : [.1, 1.3, 2.2];
    else if (t > c.guess) op = lerp3(P_CAB, P_PROD, inOut(span(t, c.guess, .8)));
    else if (t > c.search) op = lerp3(P_STAGE, P_CAB, inOut(span(t, c.search, .7)));
    orb.group.position.set(op[0], op[1] + Math.sin(t * 2.2) * .06, op[2]); orb.spin(t);
    (orb.core.material as THREE.MeshStandardMaterial).emissive.setHex(t > c.error && t < c.search + .4 && !rule ? 0xff6b5c : 0x38d6ff);
    warn.visible = !rule && t > c.error && t < c.search + .4; warn.position.set(op[0], op[1] + .55, op[2]);
    guessTag.visible = !rule && t > c.guess + .2 && t < c.prod; guessTag.position.set(op[0] + .2, op[1] + .6, op[2]);
    // the key: rises from the drawer, grows into a master key, rides with the agent
    const rise = out(span(t, c.token + .2, .6));
    const keyAt: XYZ = rule ? [-.3, 1.15, 1.6] : t > c.guess ? [op[0] - .1, op[1] - .38, op[2] + .1] : [-.75, 1.1 + rise * .75, .95];
    keyObj.group.position.set(...keyAt);
    keyObj.group.visible = rule || t > c.token + .1;
    const masterGlow = !rule && t > c.master ? out(span(t, c.master, .5)) : 0;
    keyObj.group.scale.setScalar(rule ? .8 : (t < c.token + .1 ? .01 : .4 + rise * .6) * (1 + masterGlow * .5));
    keyObj.group.rotation.set(0, rule ? 0 : Math.sin(t * 1.5) * .5, -.15);
    keyObj.mat.emissiveIntensity = .3 + masterGlow * 1.2 + (rule ? 0 : 0);
    (keyObj.halo.material as THREE.SpriteMaterial).opacity = .2 + masterGlow * .7;
    keyTag.visible = !rule && t > c.domains && t < c.guess; keyTag.position.set(keyAt[0], keyAt[1] - .36, keyAt[2] + .2);
    onlyTag.visible = rule && t > c.scope + .3; onlyTag.position.set(keyAt[0], keyAt[1] - .36, keyAt[2] + .2);
    // the call: one red beam into production
    const beamOn = !rule && t > c.api + .3 && t < c.prod + .6;
    beam.visible = beamGlow.visible = beamOn;
    if (beamOn) {
      const a = new THREE.Vector3(...op), b = new THREE.Vector3(1.05, .7, -.1);
      const len = a.distanceTo(b) * out(span(t, c.api + .3, .25));
      const dir = b.clone().sub(a).normalize();
      beam.position.copy(a).addScaledVector(dir, len / 2); beam.scale.set(1, len, 1);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      beamGlow.position.copy(a).addScaledVector(dir, len);
    }
    buildRed.intensity = !rule && t > c.api + .5 ? 26 + Math.sin(t * 12) * 8 : 0;
    // the rule: approval gate, then the blast radius with the backup moved outside
    gate.visible = gateTag.visible = rule && t > c.approve;
    gate.scale.y = out(span(t, c.approve, .4)) + .001;
    const reqT = span(t, c.approve + .3, .8);
    request.visible = reqTag.visible = rule && t > c.approve + .3;
    request.position.set(.1 + reqT * 1.4, 1.0 + Math.sin(t * 6) * .03, 2.2 - reqT * .45); request.rotation.y = t * 2;
    reqTag.position.set(request.position.x, 1.42, request.position.z);
    const blastOn = rule && t > c.blast;
    ring.visible = ringFill.visible = blastTag.visible = blastOn;
    ring.scale.setScalar(out(span(t, c.blast, .5)) + .001); ringFill.scale.copy(ring.scale);
    const moveOut = rule ? out(span(t, c.blast + .4, .7)) : 0;
    backupGroup.position.set(2.55 + moveOut * 2.0, .06, moveOut * .4);
    safeTag.visible = blastOn && moveOut > .9; safeTag.position.set(backupGroup.position.x, 1.25, .8);

    // 3 · confession
    drawTerm(t);
    backDb.update(1 - out(span(t, c.back + .1, 1.0)), t);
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
