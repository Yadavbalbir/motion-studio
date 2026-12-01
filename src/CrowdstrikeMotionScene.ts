import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  type MotionScene, type Move, type Pose, type XYZ, blurredDraw, canvasTexture, clamp, createCamera, createStudio,
  inOut, out, poseSpeed, poseTrack, seeded, shadowed, span, standard,
} from "./motion/core";
import { font, glossy, glow, mannequin, plate, pulse, rr } from "./motion/kit";
import type { CrowdstrikeCues } from "./crowdstrikeMotionModel";

const BSOD = "#0a6fd6", INK = "#11181d", RED = "#e2483b", GREEN = "#1fae6a", GOLD = "#ffc46b";
const HAND = "'Bradley Hand', 'Noteworthy', 'Marker Felt', cursive";

/** Monitor screen states drawn on a canvas: the Windows stop screen, a normal check-in screen, or plain colours. */
function drawScreen(ctx: CanvasRenderingContext2D, w: number, h: number, mode: string) {
  if (mode === "bsod") {
    ctx.fillStyle = BSOD; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fff"; ctx.textAlign = "left";
    ctx.font = font(300, h * .32, "'Segoe UI', Inter, sans-serif"); ctx.fillText(":(", w * .08, h * .38);
    ctx.font = font(400, h * .065, "'Segoe UI', Inter, sans-serif");
    ctx.fillText("Your device ran into a problem and", w * .08, h * .56);
    ctx.fillText("needs to restart.", w * .08, h * .64);
    ctx.font = font(400, h * .05, "'Segoe UI', Inter, sans-serif");
    ctx.fillText("What failed: csagent.sys", w * .08, h * .86);
  } else if (mode === "ok") {
    ctx.fillStyle = "#0f2a22"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = GREEN; ctx.fillRect(0, 0, w, h * .2);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = font(700, h * .1); ctx.fillText("CHECK-IN OPEN", w / 2, h * .14);
    ctx.fillStyle = "#cfe3da"; ctx.font = font(600, h * .08, "Inter, sans-serif");
    ["DEL → BOM   ON TIME", "DEL → BLR   ON TIME", "DEL → CCU   BOARDING"].forEach((line, i) => ctx.fillText(line, w / 2, h * (.42 + i * .17)));
  } else {
    ctx.fillStyle = mode; ctx.fillRect(0, 0, w, h);
  }
}

function monitor(width: number, height: number, mode = "bsod") {
  const g = new THREE.Group();
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(width + .08, height + .08, .06, 3, .02), standard(0x15191c, .4));
  const tex = canvasTexture(Math.round(width * 320), Math.round(height * 320), () => undefined);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: tex.texture, toneMapped: false }));
  screen.position.z = .032;
  g.add(bezel, screen);
  let last = "";
  const set = (m: string) => { if (m === last) return; last = m; drawScreen(tex.ctx, tex.canvas.width, tex.canvas.height, m); tex.texture.needsUpdate = true; };
  set(mode);
  return { g: shadowed(g), set, screen };
}

/** A small yellow canary made of spheres. */
function canaryBird() {
  const g = new THREE.Group();
  const yellow = glossy(0xffd23f, .35);
  const body = new THREE.Mesh(new THREE.SphereGeometry(.16, 20, 14), yellow); body.scale.set(1, .85, 1.25);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.1, 18, 12), yellow); head.position.set(0, .13, .14);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(.035, .09, 10), standard(0xff8a1f, .4)); beak.rotation.x = Math.PI / 2; beak.position.set(0, .12, .27);
  const eyeMat = standard(0x111111, .2);
  [-1, 1].forEach((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), eyeMat); e.position.set(s * .06, .16, .22); g.add(e); });
  const wing = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10), glossy(0xf2b705, .4)); wing.scale.set(.3, .6, 1); wing.position.set(.14, .01, -.02);
  const wing2 = wing.clone(); wing2.position.x = -.14;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.07, .2, 8), yellow); tail.rotation.x = -Math.PI / 2 - .4; tail.position.set(0, .03, -.26);
  g.add(body, head, beak, wing, wing2, tail);
  return shadowed(g);
}

function jet() {
  const g = new THREE.Group();
  const white = glossy(0xeef1f4, .35);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.42, 4.2, 10, 24), white); body.rotation.x = Math.PI / 2;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.42, 20, 16), white); nose.position.z = 2.4; nose.scale.z = 1.3;
  const wing = new THREE.Mesh(new RoundedBoxGeometry(5.6, .08, 1.1, 2, .03), white); wing.position.set(0, -.1, .1);
  const tailFin = new THREE.Mesh(new RoundedBoxGeometry(.08, 1.1, .8, 2, .03), glossy(0x2b4a7a, .4)); tailFin.position.set(0, .7, -2.2);
  const tailWing = new THREE.Mesh(new RoundedBoxGeometry(2, .06, .6, 2, .02), white); tailWing.position.set(0, .15, -2.2);
  const eng = new THREE.MeshStandardMaterial({ color: 0x9aa4ad, roughness: .3, metalness: .6 });
  [-1.4, 1.4].forEach((x) => { const e = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .7, 18), eng); e.rotation.x = Math.PI / 2; e.position.set(x, -.38, .5); g.add(e); });
  const windows = plate(.05, .2, (ctx, w, h) => { ctx.fillStyle = "#1b2a3a"; ctx.fillRect(0, 0, w, h); }, false);
  for (let i = 0; i < 14; i++) { const win = windows.mesh.clone(); win.position.set(.425, .12, 1.6 - i * .26); win.rotation.y = Math.PI / 2; g.add(win); }
  g.add(body, nose, wing, tailFin, tailWing);
  return shadowed(g);
}

function dotGlobe(radius: number) {
  const tex = canvasTexture(1024, 512, (ctx) => {
    ctx.fillStyle = "#0b1a2e"; ctx.fillRect(0, 0, 1024, 512);
    const rand = seeded(12);
    // Rough continents as blobs, then a dot grid masked by them.
    const blobs: [number, number, number][] = [[250, 190, 90], [300, 300, 70], [520, 170, 80], [560, 260, 60], [700, 180, 120], [760, 300, 60], [860, 360, 50], [480, 330, 55]];
    for (let y = 6; y < 512; y += 12) for (let x = 6; x < 1024; x += 12) {
      const land = blobs.some(([bx, by, r]) => (x - bx) ** 2 + ((y - by) * 1.3) ** 2 < r * r * (0.8 + rand() * .4));
      if (land) { ctx.fillStyle = "#3c6ea8"; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); }
    }
  });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 40), new THREE.MeshStandardMaterial({ map: tex.texture, roughness: .7, emissive: 0x0b1a2e, emissiveIntensity: .4 }));
  return globe;
}

export function createCrowdstrikeScene(output: HTMLCanvasElement, c: CrowdstrikeCues): MotionScene {
  const studio = createStudio(output);
  const { scene, key, hemi, rim } = studio;
  studio.mood(1);
  scene.fog = new THREE.Fog(0x0b1016, 12, 42);
  const set = () => { const g = new THREE.Group(); scene.add(g); return g; };

  // ---------- 0 · Airport check-in: blue screens, a boarding pass written by hand (and the normal version for the loop)
  const AIR = set();
  const counter = new THREE.Mesh(new RoundedBoxGeometry(4.6, 1.05, .9, 3, .04), standard(0x2b3540, .5)); counter.position.set(0, .52, 0);
  const counterTop = new THREE.Mesh(new RoundedBoxGeometry(4.7, .06, 1.0, 3, .02), standard(0x7d858d, .35)); counterTop.position.set(0, 1.07, 0);
  AIR.add(counter, counterTop);
  const deskMonitors = [-1.6, 1.6].map((x) => { const m = monitor(.9, .58); m.g.position.set(x, 1.48, -.1); m.g.rotation.y = x > 0 ? -.25 : .25; AIR.add(m.g); return m; });
  const stems = [-1.6, 1.6].map((x) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .32, 10), standard(0x222222)); s.position.set(x, 1.22, -.1); AIR.add(s); return s; });
  void stems;
  const board = monitor(5.2, 1.5); board.g.position.set(0, 3.5, -2.4); AIR.add(board.g);
  const wallScreens = [-5.6, -3.4, 3.4, 5.6].map((x, i) => { const m = monitor(1.7, 1.0); m.g.position.set(x, 2.7 + (i % 2) * .4, -3.2); AIR.add(m.g); return m; });
  const staff = mannequin(0x4f86e8); staff.root.position.set(.35, 0, -.75); AIR.add(staff.root);
  staff.r.upper.rotation.set(-.9, 0, .25); staff.r.fore.rotation.set(-.9, 0, 0); staff.head.rotation.x = .45;
  staff.l.upper.rotation.set(-.6, 0, -.2); staff.l.fore.rotation.set(-1.1, 0, 0);
  const passTex = canvasTexture(900, 380, () => undefined);
  const pass = new THREE.Mesh(new THREE.PlaneGeometry(.95, .4), new THREE.MeshBasicMaterial({ map: passTex.texture, color: 0xd8d4cc }));
  pass.rotation.x = -Math.PI / 2; pass.position.set(0, 1.105, .12); pass.rotation.z = .08; AIR.add(pass);
  let passKey = "";
  const drawPass = (progress: number, printed: boolean) => {
    const key2 = `${printed}|${Math.round(progress * 40)}`; if (key2 === passKey) return; passKey = key2;
    const ctx = passTex.ctx, w = 900, h = 380;
    ctx.fillStyle = "#fbf8f1"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2b4a7a"; ctx.fillRect(0, 0, w, 64);
    ctx.fillStyle = "#fff"; ctx.font = font(700, 36); ctx.textAlign = "left"; ctx.fillText("BOARDING PASS", 30, 44);
    ctx.strokeStyle = "#c9c2b2"; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(660, 70); ctx.lineTo(660, h); ctx.stroke(); ctx.setLineDash([]);
    const labels = ["FROM / TO", "FLIGHT", "SEAT", "GATE"];
    const values = ["DEL → BOM", "Flight 2134", "14C", "Gate 7"];
    labels.forEach((l, i) => { ctx.fillStyle = "#8a8170"; ctx.font = font(600, 20, "Inter, sans-serif"); ctx.fillText(l, 30 + (i % 2) * 320, 110 + Math.floor(i / 2) * 140); });
    values.forEach((v, i) => {
      const x = 30 + (i % 2) * 320, y = 165 + Math.floor(i / 2) * 140;
      ctx.save();
      if (!printed) { const share = clamp(progress * 4 - i); ctx.beginPath(); ctx.rect(x - 5, y - 60, 300 * share, 90); ctx.clip(); }
      ctx.fillStyle = printed ? INK : "#1d3f8f"; ctx.font = printed ? font(700, 58) : `700 70px ${HAND}`;
      ctx.fillText(v, x, y); ctx.restore();
    });
    passTex.texture.needsUpdate = true;
  };
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(.018, .012, .32, 12), standard(0x1d3f8f, .3)); pen.castShadow = true; AIR.add(pen);
  const hallLight = new THREE.PointLight(0x7fb6ff, 30, 12, 1.4); hallLight.position.set(0, 3.5, 1.5); AIR.add(hallLight);
  const warm = new THREE.PointLight(0xffc28a, 18, 8, 1.6); warm.position.set(-2, 2.2, 2.5); AIR.add(warm);
  const blueGlow = glow(9, 0x2f7bff); blueGlow.position.set(0, 3, -3.4); AIR.add(blueGlow);

  // ---------- 1 · Kernel: OS layers with a security shield at the core
  const CORE = set();
  const layer = (size: number, color: number, opacity: number) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(size, size, size, 4, size * .08), new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: .2, metalness: .1, depthWrite: false }));
    m.position.y = 1.6; CORE.add(m); return m;
  };
  const appsBox = layer(3.0, 0x4f86e8, .1), osBox = layer(2.0, 0x8fb8ff, .16);
  const coreBall = new THREE.Mesh(new THREE.SphereGeometry(.55, 40, 28), new THREE.MeshStandardMaterial({ color: 0xff8a3c, emissive: 0xff6a1f, emissiveIntensity: 1.2, roughness: .3 }));
  coreBall.position.y = 1.6; CORE.add(coreBall);
  const coreGlow = glow(3.4, 0xff7a2c); coreGlow.position.set(0, 1.6, 0); CORE.add(coreGlow);
  const tagOf = (text: string, color: string, wpx = 1.5) => plate(wpx, .3, (ctx, w, h) => { ctx.fillStyle = color; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 44); ctx.textAlign = "center"; ctx.fillText(text, w / 2, h / 2 + 15); }).mesh;
  const appsTag = tagOf("Apps", "#2f5fae"); appsTag.position.set(-1.1, 3.3, 1.5); CORE.add(appsTag);
  const osTag = tagOf("Windows", "#3b6fc8"); osTag.position.set(1.0, 2.8, 1.1); CORE.add(osTag);
  const kTag = tagOf("Kernel", "#c8541f"); kTag.position.set(0, .7, .9); CORE.add(kTag);
  const shieldShape = new THREE.Shape(); shieldShape.moveTo(0, .5); shieldShape.quadraticCurveTo(.35, .48, .42, .38); shieldShape.lineTo(.4, -.05); shieldShape.quadraticCurveTo(.3, -.38, 0, -.55); shieldShape.quadraticCurveTo(-.3, -.38, -.4, -.05); shieldShape.lineTo(-.42, .38); shieldShape.quadraticCurveTo(-.35, .48, 0, .5);
  const shield = new THREE.Mesh(new THREE.ExtrudeGeometry(shieldShape, { depth: .12, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3 }), glossy(0xe2483b, .25));
  CORE.add(shield);
  const csTag = tagOf("CrowdStrike", "#e2483b", 1.9); CORE.add(csTag);
  const firms = ["🏦", "✈️", "🏥", "📺", "🏪", "🏭"].map((e, i) => {
    const p = plate(.6, .6, (ctx, w, h) => { ctx.fillStyle = "#1b2730"; rr(ctx, 0, 0, w, h, 30); ctx.fill(); ctx.font = `${h * .55}px sans-serif`; ctx.textAlign = "center"; ctx.fillText(e, w / 2, h * .7); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(w - 26, 26, 16, 0, Math.PI * 2); ctx.fill(); }).mesh;
    const a = i / 6 * Math.PI * 2; p.position.set(Math.cos(a) * 3.2, 1.6 + Math.sin(a) * 1.9, .6); CORE.add(p); return p;
  });
  const coreLight = new THREE.PointLight(0xff8a3c, 22, 9, 1.4); coreLight.position.set(0, 1.6, 1.5); CORE.add(coreLight);

  // ---------- 2 · The update leaves a server and flies to the world (and 4 · spreads everywhere at once)
  const WORLD = set();
  const globe = dotGlobe(2.1); globe.position.set(.8, 1.9, -.6); WORLD.add(globe);
  const atmo = glow(6.5, 0x2f7bff); atmo.position.copy(globe.position); WORLD.add(atmo);
  const server = new THREE.Mesh(new RoundedBoxGeometry(.9, 1.7, .8, 4, .06), new THREE.MeshStandardMaterial({ color: 0x2a1418, roughness: .4, metalness: .3, emissive: 0xe2483b, emissiveIntensity: .25 }));
  server.position.set(-2.5, .85, .6); server.castShadow = true; WORLD.add(server);
  const serverTag = tagOf("CrowdStrike cloud", "#e2483b", 2.2); serverTag.position.set(-2.5, 2.0, .7); WORLD.add(serverTag);
  const fileCard = plate(1.15, .5, (ctx, w, h) => {
    ctx.fillStyle = "#f4efe4"; rr(ctx, 0, 0, w, h, 24); ctx.fill();
    ctx.fillStyle = RED; ctx.font = font(700, 30); ctx.textAlign = "left"; ctx.fillText("CHANNEL FILE 291", 28, 46);
    ctx.fillStyle = INK; ctx.font = font(600, 34, "'JetBrains Mono', ui-monospace, monospace"); ctx.fillText("C-00000291*.sys", 28, 96);
  }).mesh;
  WORLD.add(fileCard);
  const fileArc = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-2.5, 1.9, .9), new THREE.Vector3(-1.2, 3.8, 1.2), new THREE.Vector3(.2, 2.6, 1.3));
  const rand = seeded(91);
  const cities = Array.from({ length: 46 }, () => {
    const lat = (rand() - .4) * 1.6, lon = (rand() - .5) * 2.4 + .4;
    const dir = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
    const m = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc46b }));
    m.position.copy(globe.position).addScaledVector(dir, 2.13); WORLD.add(m);
    const halo = glow(.5, 0xffc46b); halo.position.copy(m.position); WORLD.add(halo);
    return { m, halo, order: rand() };
  });
  const copies = cities.slice(0, 18).map(() => { const cp = fileCard.clone(); cp.scale.setScalar(.35); WORLD.add(cp); return cp; });
  const iconCards = ["✈️ Airports", "🏦 Banks", "🏥 Hospitals"].map((text, i) => {
    const p = plate(1.5, .42, (ctx, w, h) => { ctx.fillStyle = "#1b2730"; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 50); ctx.textAlign = "center"; ctx.fillText(text, w / 2, h / 2 + 17); });
    p.mesh.position.set(3.7, 3.6 - i * .62, 1.4); WORLD.add(p.mesh);
    const blue = plate(1.5, .42, (ctx, w, h) => { ctx.fillStyle = BSOD; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 50); ctx.textAlign = "center"; ctx.fillText(`${text.split(" ")[0]} :(`, w / 2, h / 2 + 17); });
    blue.mesh.position.copy(p.mesh.position); blue.mesh.position.z += .01; WORLD.add(blue.mesh);
    return { normal: p.mesh, blue: blue.mesh };
  });
  const worldLight = new THREE.PointLight(0x8fb8ff, 22, 12, 1.4); worldLight.position.set(-1, 4, 4); WORLD.add(worldLight);

  // ---------- 3 · The bug: 21 slots, 20 inputs, a read past the end
  const BUG = set();
  const slotW = .27;
  const slots = Array.from({ length: 21 }, (_, i) => {
    const x = (i - 10) * slotW;
    const top = plate(.24, .24, (ctx, w, h) => { ctx.strokeStyle = i === 20 ? RED : "#8fb8ff"; ctx.lineWidth = 8; rr(ctx, 4, 4, w - 8, h - 8, 14); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.font = font(700, 30); ctx.textAlign = "center"; ctx.fillText(String(i + 1), w / 2, h / 2 + 11); });
    top.mesh.position.set(x, 2.55, 0); BUG.add(top.mesh);
    const box = i < 20 ? new THREE.Mesh(new RoundedBoxGeometry(.22, .22, .22, 3, .04), glossy(0x3b6fc8, .35)) : null;
    if (box) { box.position.set(x, 1.75, 0); box.castShadow = true; BUG.add(box); }
    return { top: top.mesh, box };
  });
  const fileRow = tagOf("File: 21 fields", "#e2483b", 2.4); fileRow.position.set(-1.6, 3.0, 0); BUG.add(fileRow);
  const codeRow = tagOf("Code: 20 inputs", "#3b6fc8", 2.4); codeRow.position.set(-1.6, 1.3, 0); BUG.add(codeRow);
  const scanner = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.2, .06), new THREE.MeshBasicMaterial({ color: 0x7fffc4 })); BUG.add(scanner);
  const scanGlow = glow(1.2, 0x7fffc4); BUG.add(scanGlow);
  const voidGlow = glow(1.6, 0xff3b2f); voidGlow.position.set(10 * slotW, 1.75, 0); BUG.add(voidGlow);
  const voidX = plate(.4, .4, (ctx, w, h) => { ctx.fillStyle = RED; ctx.font = font(700, 90); ctx.textAlign = "center"; ctx.fillText("?", w / 2, h / 2 + 32); }).mesh;
  voidX.position.set(10 * slotW, 1.75, .05); BUG.add(voidX);
  const bigMon = monitor(3.4, 2.0, "#0b1016"); bigMon.g.position.set(0, 1.9, -1.2); BUG.add(bigMon.g);
  const bugLight = new THREE.PointLight(0x8fb8ff, 16, 10, 1.4); bugLight.position.set(0, 3.5, 3); BUG.add(bugLight);

  // ---------- 5 · Canary: 100 machines, 1% → 10% → all, rollback
  const CAN = set();
  const machines = Array.from({ length: 100 }, (_, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: 0x2a3540 });
    const m = new THREE.Mesh(new RoundedBoxGeometry(.32, .22, .05, 2, .02), mat);
    m.position.set((i % 10 - 4.5) * .42, 3.55 - Math.floor(i / 10) * .32, 0); CAN.add(m);
    return { m, mat };
  });
  const bird = canaryBird(); CAN.add(bird);
  const birdGlow = glow(1.1, 0xffd23f); CAN.add(birdGlow);
  const rollTag = tagOf("↩ ROLLBACK", "#e2483b", 2.0); rollTag.position.set(0, 4.15, .4); CAN.add(rollTag);
  const canLight = new THREE.PointLight(0xffe08a, 14, 10, 1.4); canLight.position.set(0, 3, 3); CAN.add(canLight);
  const ORDER = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => ((a * 37) % 100) - ((b * 37) % 100));
  const tenSet = new Set([0, 23, 47, 58, 71, 86, 12, 39, 64, 95]);

  // ---------- 6 · Grounded plane on a night tarmac
  const PLANE = set();
  const plane = jet(); plane.position.set(0, .65, 0); plane.rotation.y = -.6; PLANE.add(plane);
  const tarmacLines = new THREE.Group(); PLANE.add(tarmacLines);
  for (let i = 0; i < 12; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.15, 1.2), new THREE.MeshBasicMaterial({ color: 0xffc46b })); l.rotation.x = -Math.PI / 2; l.position.set(-1.5 + i * .0, .01, 4 - i * 2.2); tarmacLines.add(l); }
  const beacon = glow(1.2, 0xff3b2f); beacon.position.set(0, 1.3, -2.2); PLANE.add(beacon);
  const planeLight = new THREE.PointLight(0x6aa9ff, 20, 14, 1.3); planeLight.position.set(3, 4, 3); PLANE.add(planeLight);

  const sets = [AIR, CORE, WORLD, BUG, CAN, PLANE];
  const bgs = [0x0a1220, 0x120c0a, 0x070d18, 0x0b1016, 0x0e0f0a, 0x070b12];

  // ---------- Camera
  const { camera, shot } = createCamera(40);
  const S = (target: XYZ, dir: XYZ, width: number): Pose => shot(target, dir, width);
  const cut = (at: number, pose: Pose): Move => [at, at, pose];
  const go = (from: number, to: number, pose: Pose, ease = inOut): Move => [from, to, pose, ease];
  const lin = (n: number) => clamp(n);
  const track = poseTrack([
    cut(0, S([0, 1.55, -.3], [.18, .32, 1], 3.6)),
    go(0, c.wajah - .2, S([.05, 1.2, .1], [.05, 1.1, 1], 1.5)),
    go(c.wajah + .4, c.lakh, S([0, 2.1, -.8], [0, .18, 1], 5.6)),
    go(c.lakh, c.tag, S([0, 2.2, -1], [.1, .14, 1], 6.6), lin),
    cut(c.cs, S([0, 1.8, 0], [.25, .15, 1], 6.2)),
    go(c.cs, c.kernel, S([0, 1.7, 0], [.1, .12, 1], 7.6), lin),
    go(c.kernel, c.update, S([0, 1.6, 0], [0, .05, 1], 3.0)),
    cut(c.update, S([-.5, 1.9, 0], [.12, .1, 1], 7.6)),
    go(c.update, c.config, S([-.3, 2.1, .4], [.05, .08, 1], 6.0), lin),
    go(c.config, c.says21, S([.2, 2.6, 1.3], [0, .05, 1], 2.0)),
    cut(c.says21, S([-.3, 2.15, 0], [0, .1, 1], 6.6)),
    go(c.says21, c.search, S([1.3, 2.1, 0], [-.1, .1, 1], 3.4), lin),
    go(c.search, c.blue, S([2.6, 1.95, 0], [-.05, .05, 1], 1.8)),
    go(c.blue, c.blue + .5, S([0, 1.9, -1.2], [0, .02, 1], 3.9)),
    cut(c.real, S([.5, 2.1, -.4], [.08, .12, 1], 9.0)),
    go(c.real, c.never, S([.7, 2.1, -.6], [.04, .1, 1], 8.0), lin),
    cut(c.never, S([0, 2.1, 0], [0, .05, 1], 4.8)),
    go(c.never, c.one, S([0, 2.1, 0], [0, .05, 1], 4.6), lin),
    go(c.one, c.ten - .2, S([-1.9, 3.55, 0], [.08, .05, 1], 1.6)),
    go(c.ten - .2, c.ten + .4, S([0, 2.1, 0], [0, .05, 1], 4.6)),
    go(c.hundred, c.pir, S([0, 2.1, 0], [.1, .05, 1], 4.9), lin),
    cut(c.pir, S([0, 1.2, 0], [.6, .25, 1], 8.0)),
    go(c.pir, c.rule, S([0, 1.1, 0], [.35, .2, 1], 7.0), lin),
    cut(c.rule, S([0, 1.55, -.3], [-.15, .32, 1], 3.6)),
    go(c.rule, c.next, S([0, 1.9, -.6], [.05, .2, 1], 5.2)),
  ]);

  const tmp = new THREE.Vector3();
  let lastPose = track(0);

  function apply(t: number) {
    const idx = t >= c.rule ? 0 : t < c.cs ? 0 : t < c.update ? 1 : t < c.says21 ? 2 : t < c.real ? 3 : t < c.never ? 2 : t < c.pir ? 4 : 5;
    sets.forEach((s, i) => { s.visible = i === idx; });
    const bg = new THREE.Color(bgs[idx]); (scene.background as THREE.Color).copy(bg); (scene.fog as THREE.Fog).color.copy(bg);
    studio.tableMaterial.color.setHex(idx === 5 ? 0x1a1d22 : 0x202830); studio.wallMaterial.color.setHex(0x121820);
    key.intensity = 1.1; hemi.intensity = .4; rim.intensity = 1.4;

    // 0 · airport
    const loop = t >= c.rule;
    deskMonitors.forEach((m) => m.set(loop ? "ok" : "bsod")); board.set(loop ? "ok" : "bsod"); wallScreens.forEach((m) => m.set(loop ? "ok" : "bsod"));
    const write = clamp(t / Math.max(1, c.wajah - .2));
    drawPass(write, loop);
    const seg = Math.min(3, Math.floor(write * 4)), local = write * 4 - seg;
    tmp.set(-.4 + (seg % 2) * .36 + local * .3, 1.16, .12 - .1 + Math.floor(seg / 2) * .15 - .05);
    pen.position.set(tmp.x, 1.2 + Math.abs(Math.sin(t * 14)) * .02, tmp.z); pen.rotation.set(.5, 0, -.5); pen.visible = !loop && write < 1;
    staff.r.fore.rotation.x = -.9 + Math.sin(t * 14) * .04 * (loop ? 0 : 1);
    staff.root.visible = !(t > .9 && t < c.wajah + .35) && !loop;
    board.g.visible = !loop;
    (blueGlow.material as THREE.SpriteMaterial).color.setHex(loop ? 0x1fae6a : 0x2f7bff); (blueGlow.material as THREE.SpriteMaterial).opacity = .5;
    hallLight.color.setHex(loop ? 0xbff5d8 : 0x7fb6ff);

    // 1 · kernel
    const sh = out(span(t, c.kernel + .2, .9));
    shield.position.set(-.05 + (1 - sh) * 2.2, 1.6 + (1 - sh) * 1.4 - .05, .55 * sh + (1 - sh) * 1.6);
    shield.rotation.y = (1 - sh) * 1.2 + Math.sin(t * 1.5) * .15; shield.scale.setScalar(.8 + .2 * sh);
    csTag.position.set(shield.position.x, shield.position.y + .85, shield.position.z + .2);
    appsBox.rotation.y = osBox.rotation.y = t * .25; coreBall.scale.setScalar(1 + Math.sin(t * 3) * .03);
    firms.forEach((f, i) => { const on = span(t, c.hands + i * .12, .3); f.scale.setScalar(.01 + .99 * out(on)); f.visible = t < c.kernel + .3; });
    [appsTag, osTag, kTag].forEach((m, i) => { m.visible = t > c.kernel + .1 + i * .15; });

    // 2/4 · world
    globe.rotation.y = .3 + t * .04;
    const fly = span(t, c.sends + .2, 1.3);
    fileCard.position.copy(fileArc.getPoint(inOut(fly))); fileCard.quaternion.copy(camera.quaternion);
    fileCard.visible = idx === 2 && t < c.says21 && fly > 0; fileCard.scale.setScalar(t > c.file && t < c.file + .5 ? 1 + pulse(t, c.file, .5) * .25 : 1);
    serverTag.quaternion.copy(camera.quaternion);
    const spread = span(t, c.all + .2, 2.4);
    cities.forEach((cy) => {
      const hit = t >= c.real && cy.order < spread;
      (cy.m.material as THREE.MeshBasicMaterial).color.setHex(hit ? 0x2f8bff : 0xffc46b);
      (cy.halo.material as THREE.SpriteMaterial).color.setHex(hit ? 0x2f8bff : 0xffc46b);
      (cy.halo.material as THREE.SpriteMaterial).opacity = hit ? .9 : .5;
    });
    copies.forEach((cp, i) => {
      const target = cities[i].m.position;
      const p = span(t, c.all + .1 + i * .02, .9);
      cp.visible = t >= c.real && p > 0 && p < 1;
      cp.position.lerpVectors(server.position.clone().add(new THREE.Vector3(0, 1.1, .4)), target, inOut(p)); cp.quaternion.copy(camera.quaternion);
    });
    iconCards.forEach((ic, i) => {
      const on = t >= c.real; ic.normal.visible = on; ic.blue.visible = on && t > c.all + .8 + i * .35;
      ic.normal.quaternion.copy(camera.quaternion); ic.blue.quaternion.copy(camera.quaternion);
    });
    server.visible = serverTag.visible = true;
    (atmo.material as THREE.SpriteMaterial).color.setHex(t >= c.real && spread > .5 ? 0x2f8bff : 0x4a7cff);

    // 3 · bug: the scanner walks the 21 slots; past the 20th it reads nothing, then the screen turns blue.
    const scanP = span(t, c.only20 + .1, (c.search + .6) - (c.only20 + .1));
    const slot = Math.min(20, Math.floor(scanP * 21));
    scanner.position.set((slot - 10) * slotW, 2.15, .2); scanGlow.position.copy(scanner.position);
    scanner.visible = t > c.only20 && t < c.blue; (scanGlow.material as THREE.SpriteMaterial).opacity = scanner.visible ? .8 : 0;
    slots.forEach((s, i) => { s.top.scale.setScalar(i === slot && scanner.visible ? 1.25 : 1); if (s.box) s.box.position.y = 1.75 + (i === slot && scanner.visible ? .12 : 0); });
    const reached = t > c.search + .5;
    (voidGlow.material as THREE.SpriteMaterial).opacity = reached ? .6 + Math.sin(t * 20) * .3 : 0; voidX.visible = reached;
    bigMon.set(t > c.blue ? "bsod" : "#0b1016");
    bigMon.g.visible = t > c.blue - .1;
    slots.forEach((s) => { s.top.visible = t < c.blue + .3; if (s.box) s.box.visible = t < c.blue + .3; });
    fileRow.visible = t < c.blue + .3; codeRow.visible = t > c.only20 && t < c.blue + .3;

    // 5 · canary
    const lit = (i: number) => {
      if (t >= c.broke) return i === 0 ? (t < c.broke + .9 ? "red" : "green") : "idle";
      if (t >= c.hundred) return ORDER.indexOf(i) < 100 * out(span(t, c.hundred, .7)) ? "green" : "idle";
      if (t >= c.ten) return tenSet.has(i) ? "green" : "idle";
      if (t >= c.one) return i === 0 ? "green" : "idle";
      return "idle";
    };
    machines.forEach((mm, i) => { const s = lit(i); mm.mat.color.setHex(s === "green" ? 0x1fae6a : s === "red" ? 0xe2483b : 0x2a3540); });
    bird.visible = t >= c.one - .1; birdGlow.visible = bird.visible;
    const hop = Math.abs(Math.sin(t * 5)) * .06;
    bird.position.set(machines[0].m.position.x, machines[0].m.position.y + .25 + hop, .1); bird.rotation.y = Math.sin(t * 1.2) * .5 + .3;
    birdGlow.position.copy(bird.position);
    rollTag.visible = t > c.broke + .2;

    // 6 · plane
    (beacon.material as THREE.SpriteMaterial).opacity = Math.sin(t * 6) > 0 ? .9 : .1;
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
