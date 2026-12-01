import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  type MotionScene, type Move, type XYZ, canvasTexture, clamp, createCamera, createStudio, blurredDraw,
  expoInOut, inOut, linear, mix, out, poseSpeed, poseTrack, shadowed, span, standard,
} from "./motion/core";
import type { DistributedCues } from "./distributedMotionModel";

const INK = "#1f2c31", TEAL = "#247b69", ORANGE = "#cd5137", CREAM = "#f6efe1", GOLD = "#d9a441";
const SERVER_X = [-4.4, -2.2, 0, 2.2, 4.4];
const HERO = 2;
const DB_X = [-3, 0, 3], DB_Z = -3.6;
const LB: XYZ = [0, 0, 3.1];
const SEAT: XYZ = [.6, 0, 4.7];
const SPLIT_X = 1.1;
const PHONE: XYZ = [2.2, 0, 2.5];
const STATE = { ok: 0x2fbf9a, hot: 0xff9a3d, down: 0xff3b2f, off: 0x4f5c58 };
const SHARD_COLORS = [TEAL, ORANGE, GOLD];
const SHARD_LABELS = ["12xxx", "13xxx", "14xxx"];
const rise = (n: number) => 1 + 2.4 * (n - 1) ** 3 + 1.4 * (n - 1) ** 2;
const frac = (n: number) => n - Math.floor(n);

function textPlate(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, px = 256) {
  const w = Math.round(width * px), h = Math.round(height * px);
  return canvasTexture(w, h, (ctx) => draw(ctx, w, h));
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}

function server(label: string) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1f2c31, roughness: .45, metalness: .2, emissive: 0xff3b2f, emissiveIntensity: 0 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.5, 2.6, 1.2, 4, .08), bodyMat);
  body.position.y = 1.3;
  const face = textPlate(1.3, 2.3, (ctx, w, h) => {
    ctx.fillStyle = "#26363c"; roundRect(ctx, 0, 0, w, h, 30); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const y = 30 + i * 78;
      ctx.fillStyle = "#33474e"; roundRect(ctx, 28, y, w - 56, 56, 12); ctx.fill();
      ctx.fillStyle = "#182327"; for (let k = 0; k < 6; k++) ctx.fillRect(52 + k * 34, y + 14, 18, 28);
    }
    ctx.fillStyle = "#c9d6d2"; ctx.font = "700 50px 'Space Grotesk', sans-serif"; ctx.textAlign = "center"; ctx.fillText(label, w / 2, h - 34);
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.3), new THREE.MeshStandardMaterial({ map: face.texture, roughness: .55 }));
  front.position.set(0, 1.3, .605);
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x0b0f10, emissive: STATE.ok, emissiveIntensity: 1.4, roughness: .3 });
  const led = new THREE.Mesh(new RoundedBoxGeometry(1.1, .09, .05, 2, .02), ledMat);
  led.position.set(0, 2.52, .62);
  group.add(body, front, led);
  return { group: shadowed(group), bodyMat, ledMat };
}

function database() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x2a3c42, roughness: .45, metalness: .15 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x0b0f10, emissive: STATE.ok, emissiveIntensity: 1.2 });
  for (let i = 0; i < 3; i++) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, .44, 48), mat);
    disc.position.y = .25 + i * .52;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.855, .035, 8, 64), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.y = .47 + i * .52;
    group.add(disc, ring);
  }
  const plate = canvasTexture(320, 120, () => undefined);
  const labelMat = new THREE.MeshBasicMaterial({ map: plate.texture, transparent: true });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .49), labelMat);
  label.position.set(0, .82, .9);
  group.add(label);
  let last = "";
  const setLabel = (text: string, color: string) => {
    const key = `${text}|${color}`;
    if (key === last) return;
    last = key;
    const { ctx, canvas, texture } = plate;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color; roundRect(ctx, 0, 0, canvas.width, canvas.height, 40); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "700 62px 'Space Grotesk', sans-serif";
    ctx.fillText(text, canvas.width / 2, 82);
    texture.needsUpdate = true;
  };
  return { group: shadowed(group), ringMat, setLabel };
}

function ticketFace(status: string, color: string) {
  return textPlate(.62, .34, (ctx, w, h) => {
    ctx.fillStyle = CREAM; roundRect(ctx, 0, 0, w, h, 16); ctx.fill();
    ctx.fillStyle = color; roundRect(ctx, 0, 0, 34, h, 16); ctx.fill(); ctx.fillRect(18, 0, 16, h);
    ctx.fillStyle = INK; ctx.font = "700 26px 'Space Grotesk', sans-serif"; ctx.fillText("NDLS → BCT", 46, 34);
    ctx.fillStyle = "#8a7a5c"; ctx.font = "600 17px Inter, sans-serif"; ctx.fillText("TATKAL · PNR ••••", 46, 58);
    ctx.fillStyle = color; ctx.font = "700 24px 'Space Grotesk', sans-serif"; ctx.fillText(status, 46, h - 8);
  }, 256).texture;
}

function phone() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.0, 2.0, .1, 6, .12), standard(0x1c2529, .35, .3));
  body.position.y = 1.15;
  const draw = (mode: "book" | "busy" | "booked") => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = CREAM; roundRect(ctx, 0, 0, w, h, 50); ctx.fill();
    ctx.fillStyle = "#2d4f8a"; roundRect(ctx, 0, 0, w, 130, 50); ctx.fill(); ctx.fillRect(0, 80, w, 50);
    ctx.fillStyle = "#fff"; ctx.font = "700 40px 'Space Grotesk', sans-serif"; ctx.fillText("demo rail app", 30, 88);
    ctx.fillStyle = INK; ctx.font = "700 46px 'Space Grotesk', sans-serif"; ctx.fillText("NDLS → BCT", 30, 210);
    ctx.fillStyle = "#8a7a5c"; ctx.font = "600 28px Inter, sans-serif"; ctx.fillText("Tatkal · 3A · 1 seat", 30, 256);
    if (mode === "busy") {
      ctx.fillStyle = "#fde3d8"; roundRect(ctx, 24, 300, w - 48, 300, 30); ctx.fill();
      ctx.fillStyle = "#c64a32"; ctx.font = "700 44px 'Space Grotesk', sans-serif"; ctx.fillText("Server busy", 52, 400);
      ctx.font = "600 30px Inter, sans-serif"; ctx.fillText("please try again…", 52, 452);
      ctx.fillStyle = "#c64a32"; ctx.beginPath(); ctx.arc(w - 90, 520, 34, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = mode === "booked" ? "#d2f0db" : "#ece3cf"; roundRect(ctx, 24, 300, w - 48, 300, 30); ctx.fill();
      ctx.fillStyle = mode === "booked" ? TEAL : INK; ctx.font = "700 72px 'Space Grotesk', sans-serif";
      ctx.fillText(mode === "booked" ? "CNF ✓" : "10:00", 52, 470);
      ctx.fillStyle = "#8a7a5c"; ctx.font = "600 28px Inter, sans-serif"; ctx.fillText(mode === "booked" ? "B2 · 42" : "Tatkal opens", 52, 540);
    }
    ctx.fillStyle = mode === "busy" ? "#b9a98a" : ORANGE; roundRect(ctx, 24, h - 140, w - 48, 96, 48); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "700 40px 'Space Grotesk', sans-serif"; ctx.textAlign = "center";
    ctx.fillText(mode === "booked" ? "Done" : "Book now", w / 2, h - 78);
    ctx.textAlign = "left"; ctx.fillStyle = "#9a8b6e"; ctx.font = "500 18px Inter, sans-serif"; ctx.fillText("ILLUSTRATIVE · NOT A REAL BOOKING", 34, h - 16);
  };
  const screens = { book: textPlate(.9, 1.86, draw("book"), 400), busy: textPlate(.9, 1.86, draw("busy"), 400), booked: textPlate(.9, 1.86, draw("booked"), 400) };
  const material = new THREE.MeshStandardMaterial({ map: screens.book.texture, roughness: .35, emissive: 0xffffff, emissiveMap: screens.book.texture, emissiveIntensity: .25 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.86), material);
  screen.position.set(0, 1.15, .055);
  group.add(body, screen);
  const setMode = (mode: keyof typeof screens) => {
    const map = screens[mode].texture;
    if (material.map !== map) { material.map = map; material.emissiveMap = map; material.needsUpdate = true; }
  };
  return { group: shadowed(group), setMode };
}

function coach() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(3.0, 1.15, 1.0, 4, .16), standard(0x2d4f8a, .5, .1));
  body.position.y = .78;
  const side = textPlate(2.9, 1.0, (ctx, w, h) => {
    ctx.fillStyle = "#2d4f8a"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#efe4c8"; ctx.fillRect(0, h * .62, w, 26);
    ctx.fillStyle = "#16263f"; for (let i = 0; i < 8; i++) { roundRect(ctx, 40 + i * 88, 50, 62, 70, 10); ctx.fill(); }
    ctx.fillStyle = "#efe4c8"; ctx.font = "700 30px 'Space Grotesk', sans-serif"; ctx.fillText("3A", w - 90, h - 26);
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.0), new THREE.MeshStandardMaterial({ map: side.texture, roughness: .55 }));
  face.position.set(0, .8, .505);
  group.add(body, face);
  return shadowed(group);
}

function seat() {
  const group = new THREE.Group();
  const cushion = standard(0x2d6b8a, .6);
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.7, .45, .95, 4, .12), cushion);
  base.position.y = .5;
  const back = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.15, .22, 4, .1), cushion);
  back.position.set(0, 1.18, -.38);
  const legs = new THREE.Mesh(new RoundedBoxGeometry(1.3, .3, .6, 2, .05), standard(0x1f2c31, .5, .3));
  legs.position.y = .15;
  const plate = textPlate(1.1, .34, (ctx, w, h) => {
    ctx.fillStyle = CREAM; roundRect(ctx, 0, 0, w, h, 20); ctx.fill();
    ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.font = "700 54px 'Space Grotesk', sans-serif"; ctx.fillText("B2 · 42", w / 2, h - 22);
  });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .34), new THREE.MeshStandardMaterial({ map: plate.texture, roughness: .6 }));
  label.position.set(0, .5, .485);
  group.add(base, back, legs, label);
  return shadowed(group);
}

function glowDisc(radius: number, color: number) {
  const tex = canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "#ffffffcc"); g.addColorStop(.6, "#ffffff44"); g.addColorStop(1, "#ffffff00");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: tex.texture, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = .02;
  return mesh;
}

function cable(a: XYZ, b: XYZ, lift: number, color: number, radius = .03) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const mid = va.clone().lerp(vb, .5); mid.y += lift;
  const curve = new THREE.QuadraticBezierCurve3(va, mid, vb);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, radius, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0 }));
  mesh.geometry.setDrawRange(0, 0);
  const count = mesh.geometry.index!.count;
  const set = (drawn: number, opacity: number) => {
    mesh.geometry.setDrawRange(0, Math.floor(clamp(drawn) * count));
    (mesh.material as THREE.MeshBasicMaterial).opacity = opacity;
    mesh.visible = opacity > .01 && drawn > 0;
  };
  return { mesh, curve, set };
}

export function createDistributedScene(output: HTMLCanvasElement, c: DistributedCues): MotionScene {
  const studio = createStudio(output);
  const { scene } = studio;

  // Servers: the hero stands alone until "Fix one".
  const servers = SERVER_X.map((x, i) => {
    const s = server(i === HERO ? "SERVER" : `S${i + 1}`);
    s.group.position.set(x, 0, 0);
    scene.add(s.group);
    return s;
  });
  const heroGlow = glowDisc(1.8, 0xff3b2f);
  scene.add(heroGlow);

  // Station clock board above the hero.
  const clockTex = canvasTexture(768, 256, () => undefined);
  const clock = new THREE.Group();
  const clockBody = new THREE.Mesh(new RoundedBoxGeometry(3.2, 1.1, .2, 4, .08), standard(0x182429, .5, .2));
  const clockFace = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.0), new THREE.MeshBasicMaterial({ map: clockTex.texture }));
  clockFace.position.z = .105;
  const posts = [-1.3, 1.3].map((x) => { const post = new THREE.Mesh(new RoundedBoxGeometry(.14, 4.2, .14, 2, .04), standard(0x182429, .5, .2)); post.position.set(x, -2.0, -.1); return post; });
  clock.add(clockBody, clockFace, ...posts);
  clock.position.set(0, 3.4, -1.5);
  clock.scale.setScalar(.8);
  scene.add(shadowed(clock));
  let lastClock = "";
  const drawClock = (text: string, alert: boolean) => {
    const key = `${text}${alert}`;
    if (key === lastClock) return;
    lastClock = key;
    const { ctx, canvas, texture } = clockTex;
    ctx.fillStyle = "#0e1a1d"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#8fa39d"; ctx.font = "600 34px Inter, sans-serif"; ctx.fillText("TATKAL · AC", 34, 52);
    ctx.fillStyle = alert ? "#ff6b4a" : "#ffc46b"; ctx.font = "700 150px 'Space Grotesk', monospace"; ctx.textAlign = "center";
    ctx.fillText(text, canvas.width / 2 + 40, 215); ctx.textAlign = "left";
    texture.needsUpdate = true;
  };

  // Train passing behind the stage.
  const train = new THREE.Group();
  for (let i = 0; i < 4; i++) { const car = coach(); car.position.x = i * 3.15; train.add(car); }
  train.position.set(-20, 0, -6.1);
  scene.add(train);
  const railMat = standard(0x6b6f6a, .4, .6);
  const rails = new THREE.Group();
  for (const z of [-6.45, -5.75]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(60, .05, .06), railMat); rail.position.set(0, .03, z); rails.add(rail); }
  scene.add(rails);

  // Load balancer gate.
  const lbMat = new THREE.MeshStandardMaterial({ color: 0x247b69, roughness: .4, emissive: 0x2fbf9a, emissiveIntensity: .2 });
  const lbTex = textPlate(1.8, 1.8, (ctx, w, h) => {
    ctx.fillStyle = "#247b69"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#e9fff6"; ctx.lineWidth = 16; ctx.lineCap = "round";
    for (const a of [-.9, -.45, 0, .45, .9]) { ctx.beginPath(); ctx.moveTo(w / 2, h * .7); ctx.lineTo(w / 2 + Math.sin(a) * 150, h * .7 - Math.cos(a) * 150); ctx.stroke(); }
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "700 64px 'Space Grotesk', sans-serif"; ctx.fillText("LB", w / 2, h * .9);
  });
  const lb = new THREE.Group();
  const lbBody = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.05, .5, 6), lbMat);
  lbBody.position.y = .25;
  const lbTop = new THREE.Mesh(new THREE.CircleGeometry(.92, 6), new THREE.MeshStandardMaterial({ map: lbTex.texture, roughness: .5 }));
  lbTop.rotation.x = -Math.PI / 2; lbTop.rotation.z = Math.PI / 6; lbTop.position.y = .505;
  lb.add(lbBody, lbTop);
  lb.position.set(...LB);
  scene.add(shadowed(lb));
  const lbCables = SERVER_X.map((x) => cable([LB[0], .55, LB[2] - .5], [x, .5, .65], .4, 0x5fd4b0));
  lbCables.forEach((k) => scene.add(k.mesh));

  // Databases: primary in the middle, replicas either side.
  const dbs = DB_X.map((x) => { const db = database(); db.group.position.set(x, 0, DB_Z); scene.add(db.group); return db; });
  const dbCables = SERVER_X.map((x) => cable([x, .6, -.6], [0, .6, DB_Z + .9], .5, 0x5fd4b0, .025));
  const syncCables = [0, 2].map((i) => cable([0, 1.2, DB_Z], [DB_X[i], 1.2, DB_Z], .55, 0xffc46b, .035));
  [...dbCables, ...syncCables].forEach((k) => scene.add(k.mesh));
  const dbGlows = DB_X.map((x) => { const g = glowDisc(1.6, 0x2fbf9a); g.position.set(x, .02, DB_Z); scene.add(g); return g; });

  // Data that outgrows one machine, then splits into shards.
  const dataTex = textPlate(1.6, 1.0, (ctx, w, h) => {
    ctx.fillStyle = "#e4d8bd"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#b8a782"; ctx.lineWidth = 4;
    for (let x = 0; x < w; x += 34) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.font = "700 92px 'Space Grotesk', sans-serif"; ctx.fillText("DATA", w / 2, h / 2 + 32);
  });
  const dataBlock = new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.0, 1.6, 3, .06), new THREE.MeshStandardMaterial({ map: dataTex.texture, roughness: .7, emissive: 0xff8a4d, emissiveIntensity: 0 }));
  scene.add(shadowed(dataBlock));
  const shards = SHARD_COLORS.map((color) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(.5, 1.0, 1.6, 3, .06), standard(new THREE.Color(color).getHex(), .5));
    scene.add(shadowed(mesh));
    return mesh;
  });

  // Shard range tags stay readable in wide shots.
  const shardTags = SHARD_LABELS.map((label, i) => {
    const tex = textPlate(1.5, .62, (ctx, w, h) => {
      ctx.fillStyle = SHARD_COLORS[i]; roundRect(ctx, 0, 0, w, h, 50); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "700 92px 'Space Grotesk', sans-serif"; ctx.fillText(label, w / 2, h / 2 + 32);
    });
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .62), new THREE.MeshBasicMaterial({ map: tex.texture, transparent: true }));
    scene.add(tag);
    return tag;
  });

  // Request tokens: illustrative Tatkal tickets.
  const faces = { wl: ticketFace("WL 12", ORANGE), cnf: ticketFace("CNF ✓", TEAL), hold: ticketFace("ON HOLD", "#c64a32"), train: ticketFace("TRAIN 12951", TEAL) };
  const faceMats = Object.fromEntries(Object.entries(faces).map(([k, tex]) => [k, new THREE.MeshStandardMaterial({ map: tex, roughness: .6 })])) as Record<keyof typeof faces, THREE.MeshStandardMaterial>;
  const cardGeo = new RoundedBoxGeometry(.62, .34, .025, 2, .01), faceGeo = new THREE.PlaneGeometry(.6, .32);
  const cardMat = standard(0xf6efe1, .7);
  const makeTicket = () => {
    const group = new THREE.Group();
    const face = new THREE.Mesh(faceGeo, faceMats.wl);
    face.position.z = .014;
    group.add(new THREE.Mesh(cardGeo, cardMat), face);
    scene.add(shadowed(group));
    return { group, face };
  };
  const routed = makeTicket();
  routed.face.material = faceMats.train;
  const TOKENS = 14;
  const tokens = Array.from({ length: TOKENS }, makeTicket);
  const spawn = (i: number): XYZ => [-4.2 + (i * 7.31) % 8.4, 1.1 + (i * .37) % 1.5, 8.6];
  const arc = (a: XYZ, b: XYZ, n: number, height: number): XYZ => { const p = mix(a, b, n); p[1] += Math.sin(Math.PI * n) * height; return p; };
  const heroIn: XYZ = [0, 1.7, .8];
  const flowPos = (i: number, u: number, viaLb: boolean): XYZ => {
    const s = spawn(i);
    if (!viaLb) return arc(s, [heroIn[0] + (i % 3 - 1) * .3, heroIn[1] + (i % 2) * .3, heroIn[2]], inOut(u), .5);
    const gate: XYZ = [LB[0], 1.05, LB[2]];
    const target: XYZ = [SERVER_X[i % 5], 1.7, .8];
    return u < .5 ? mix(s, gate, inOut(u / .5)) : arc(gate, target, inOut((u - .5) / .5), .8);
  };
  const tau = (t: number) => t < c.rush ? t / 1.9 : c.rush / 1.9 + (t - c.rush) / 1.05;

  // Phone in the foreground for the POV.
  const device = phone();
  device.group.position.set(...PHONE);
  device.group.rotation.y = -.42;
  scene.add(device.group);

  // Network: a message that never arrives, then the partition.
  const msgCable = cable([2.2, 1.2, -.6], [3, 1.2, DB_Z + .85], 1.4, 0xffc46b, .07);
  scene.add(msgCable.mesh);
  const packet = new THREE.Mesh(new THREE.SphereGeometry(.24, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd38a, transparent: true }));
  scene.add(packet);
  const qTex = textPlate(.9, .9, (ctx, w, h) => {
    ctx.fillStyle = "#ff6b4a"; ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "700 170px 'Space Grotesk', sans-serif"; ctx.fillText("?", w / 2, h / 2 + 60);
  });
  const question = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ map: qTex.texture, transparent: true }));
  scene.add(question);
  const crack = new THREE.Mesh(new THREE.BoxGeometry(.08, .03, 15), new THREE.MeshBasicMaterial({ color: 0xff4b3a, transparent: true, opacity: 0 }));
  crack.position.set(SPLIT_X, .03, -.4);
  const crackGlow = glowDisc(1, 0xff4b3a);
  crackGlow.scale.set(.5, 8, 1); crackGlow.position.set(SPLIT_X, .03, -.4);
  scene.add(crack, crackGlow);

  // The contested seat.
  const berth = seat();
  berth.position.set(...SEAT);
  scene.add(berth);
  const seatGlow = glowDisc(1.6, 0xff9a3d);
  seatGlow.position.set(SEAT[0], .03, SEAT[2]);
  scene.add(seatGlow);
  const claimants = [makeTicket(), makeTicket()];

  // "One app" boundary around the whole system.
  const borderMat = new THREE.MeshBasicMaterial({ color: 0x2fbf9a, transparent: true, opacity: 0 });
  const border = new THREE.Group();
  for (const [w, d, x, z] of [[11.8, .08, 0, 4.3], [11.8, .08, 0, -5.0], [.08, 9.3, -5.9, -.35], [.08, 9.3, 5.9, -.35]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, .03, d), borderMat); bar.position.set(x, .03, z); border.add(bar);
  }
  // Kept out of the scene: the boundary read as clutter in review.

  // Camera script.
  const { camera, shot } = createCamera();
  const full = (width: number, dir: XYZ = [0, .5, 1]) => shot([0, 1.3, -.6], dir, width);
  const dbRow = (width: number, dir: XYZ = [0, .95, 1]) => shot([0, 1.1, DB_Z], dir, width);
  const msgMid: XYZ = [2.6, 1.0, -1.8];
  const moves: Move[] = [
    [0, 0, shot([0, 1.6, 1.4], [-.1, .2, 1], 6.6)],
    [0, c.tag, shot([0, 1.6, 1.2], [-.04, .2, 1], 5.8), linear],
    [c.tag, c.tag + .4, shot([0, 1.6, .2], [.2, .16, 1], 4.4), expoInOut],
    [c.tag + .4, c.pov, shot([0, 1.6, .2], [.15, .16, 1], 4.1), linear],
    [c.pov, c.pov + .45, shot([1.1, 1.35, 1.3], [.3, .18, 1], 5.2), expoInOut],
    [c.pov + .45, c.rush, shot([1.1, 1.35, 1.3], [.25, .18, 1], 4.9), linear],
    [c.rush, c.rush + .5, shot([0, 2.6, .2], [0, .12, 1], 5.6), expoInOut],
    [c.rush + .5, c.crash, shot([0, 2.5, .3], [.04, .14, 1], 5.2), linear],
    [c.crash, c.crash + .3, shot([0, 1.5, .3], [-.12, .18, 1], 4.6), expoInOut],
    [c.crash + .3, c.lb, shot([0, 1.5, .3], [-.08, .18, 1], 4.3), linear],
    [c.lb, c.lb + .45, full(12.6, [0, .38, 1]), expoInOut],
    [c.lb + .45, c.pressure, full(11.6, [.04, .36, 1]), linear],
    [c.pressure, c.pressure + .6, dbRow(8.2), inOut],
    [c.pressure + .6, c.replicas, dbRow(7.8, [.03, .95, 1]), linear],
    [c.replicas, c.replicas + .45, dbRow(9.2, [-.1, .9, 1]), expoInOut],
    [c.replicas + .45, c.tooBig, dbRow(8.6, [-.05, .9, 1]), linear],
    [c.tooBig, c.tooBig + .6, shot([0, 2.0, DB_Z], [.1, .7, 1], 7.2), inOut],
    [c.tooBig + .6, c.shard, shot([0, 2.0, DB_Z], [.06, .7, 1], 6.8), linear],
    [c.shard, c.shard + .45, dbRow(9.4, [.08, .85, 1]), expoInOut],
    [c.shard + .45, c.congrats, dbRow(8.9, [.03, .85, 1]), linear],
    [c.congrats, c.congrats + .7, full(12.8, [0, .7, 1]), inOut],
    [c.congrats + .7, c.boss, full(12.2, [.03, .68, 1]), linear],
    [c.boss, c.boss + .45, shot(msgMid, [1, .85, .3], 6.4), expoInOut],
    [c.boss + .45, c.lost, shot(msgMid, [1, .8, .35], 6.0), linear],
    [c.lost, c.lost + .8, shot(msgMid, [1, .9, .2], 5.6), inOut],
    [c.lost + .8, c.partition, shot(msgMid, [1, .9, .15], 5.3), linear],
    [c.partition, c.partition + .4, full(14.6, [0, .7, 1]), expoInOut],
    [c.partition + .4, c.choice, full(13.8, [0, .68, 1]), linear],
    [c.choice, c.choice + .5, shot([SEAT[0], 1.0, SEAT[2]], [0, .32, 1], 5.4), expoInOut],
    [c.choice + .5, c.cap, shot([SEAT[0], 1.0, SEAT[2]], [.04, .32, 1], 5.0), linear],
    [c.cap, c.cap + .5, shot([SEAT[0], 1.1, 1.8], [0, .5, 1], 11), expoInOut],
    [c.cap + .5, c.rule, shot([SEAT[0], 1.1, 1.8], [.03, .5, 1], 10.4), linear],
    [c.rule, c.rule + .5, shot([0, 1.5, .2], [.18, .16, 1], 4.6), expoInOut],
    [c.rule + .5, c.loop, shot([0, 1.5, .2], [.12, .16, 1], 4.3), linear],
    [c.loop, c.loop + .6, full(13.6, [0, .42, 1]), inOut],
    [c.loop + .6, c.cta, full(13.0, [.03, .42, 1]), linear],
    [c.cta, c.cta + .5, full(12.4, [0, .5, 1]), inOut],
    [c.cta + .5, c.end, full(11.6, [.04, .5, 1]), linear],
  ];
  const pose = poseTrack(moves);

  const setLed = (mat: THREE.MeshStandardMaterial, color: number, intensity: number) => { mat.emissive.setHex(color); mat.emissiveIntensity = intensity; };

  function apply(t: number) {
    // Camera first: billboards below face this frame's camera, keeping every seek deterministic.
    const view = pose(t);
    const kick = (at: number, amount = .06) => t > at && t < at + .3 ? Math.exp(-(t - at) * 16) * amount : 0;
    const shake = kick(c.tag + .35, .04) + kick(c.crash, .09) + kick(c.partition, .07) + kick(c.cap, .04);
    camera.position.set(view.p[0] + Math.sin(t * 91) * shake, view.p[1] + Math.cos(t * 77) * shake, view.p[2]);
    camera.lookAt(...view.l);
    camera.fov = view.fov; camera.updateProjectionMatrix();

    const dark = inOut(span(t, c.boss - .3, .7)) * (1 - inOut(span(t, c.rule - .2, .6)));
    studio.mood(dark);
    const partN = t < c.rule ? out(span(t, c.partition, .6)) * (1 - inOut(span(t, c.rule, .5))) : 0;

    // Servers.
    servers.forEach((s, i) => {
      const order = [0, 1, -1, 2, 3][i];
      const up = i === HERO ? 1 : t < c.rule ? rise(clamp(out(span(t, c.lb + .45 + order * .16, .5))))
        : t < c.loop ? 1 - inOut(span(t, c.rule, .5)) : rise(clamp(out(span(t, c.loop + order * .08, .5))));
      s.group.visible = up > .01;
      const right = SERVER_X[i] > SPLIT_X ? partN * 1.6 : 0;
      s.group.position.set(SERVER_X[i] + right, (Math.min(up, 1) - 1) * 3 + (up > 1 ? (up - 1) * .4 : 0), 0);
      let color = STATE.ok, intensity = 1.4, heat = 0;
      if (i === HERO) {
        if (t >= c.rush && t < c.crash) { color = STATE.hot; intensity = 1.2 + Math.sin(t * 22) * .6; heat = span(t, c.rush, c.crash - c.rush) * .25; }
        else if (t >= c.crash && t < c.lb + .6) { color = STATE.down; intensity = 2.2; heat = .55 * (1 - span(t, c.lb + .1, .5)); }
      }
      setLed(s.ledMat, color, intensity * (1 + dark * .6));
      s.bodyMat.emissiveIntensity = heat;
      const down = i === HERO && t >= c.crash && t < c.lb + .6;
      const tilt = down ? out(span(t, c.crash, .25)) * (1 - inOut(span(t, c.lb + .1, .45))) : 0;
      s.group.rotation.z = i === HERO ? -.1 * tilt : 0;
      if (i === HERO) s.group.position.x += down && t < c.crash + .4 ? Math.sin(t * 80) * .05 * (1 - span(t, c.crash, .4)) : 0;
    });
    (heroGlow.material as THREE.MeshBasicMaterial).opacity = t >= c.rush && t < c.lb + .6
      ? (t < c.crash ? .3 + Math.sin(t * 22) * .1 : .8 * (1 - span(t, c.lb + .1, .5))) : 0;
    (heroGlow.material as THREE.MeshBasicMaterial).color.setHex(t < c.crash ? 0xff9a3d : 0xff3b2f);

    // Clock board.
    const clockUp = t < c.pov ? out(span(t, c.pov - .3, .5)) : 1 - inOut(span(t, c.lb, .5));
    clock.visible = clockUp > .01;
    clock.position.y = 3.4 + (1 - clockUp) * 3.5;
    if (t < c.rush) drawClock(`09:59:${String(Math.min(59, 50 + Math.floor(t / Math.max(c.rush, .1) * 10))).padStart(2, "0")}`, false);
    else if (t < c.crash) drawClock(`10:00:${String(Math.min(59, Math.floor((t - c.rush) * 4))).padStart(2, "0")}`, false);
    else drawClock("10:01", true);

    // Train passes during the hook and the callback.
    const trainOn = t < c.tag + .2 || (t > c.loop && t < c.cta);
    train.visible = trainOn; rails.visible = trainOn;
    train.position.x = -22 + frac((t - (t > c.loop ? c.loop : 0)) / 6.5) * 44 - 6;

    // Load balancer and its cables.
    const lbUp = t < c.partition ? out(span(t, c.lb + .2, .5)) : t < c.loop ? 1 - inOut(span(t, c.partition, .4)) : out(span(t, c.loop + .2, .5));
    lb.visible = lbUp > .01;
    lb.position.y = (lbUp - 1) * 1.2;
    lb.scale.setScalar(Math.max(.01, lbUp));
    lbMat.emissiveIntensity = .2 + (t > c.up && t < c.boss ? .25 + Math.sin(t * 5) * .1 : 0) + dark * .4;
    const serverUp = (i: number) => i === HERO ? 1 : t < c.rule ? out(span(t, c.lb + .45 + [0, 1, -1, 2, 3][i] * .16, .5)) : t < c.loop ? 0 : out(span(t, c.loop + .3, .5));
    lbCables.forEach((k, i) => {
      const drawn = t < c.loop ? span(t, c.lb + .6 + i * .07, .45) : span(t, c.loop + .5 + i * .07, .45);
      const shown = t < c.loop ? 1 - span(t, c.pressure + .2, .5) : 1;
      k.set(drawn, lbUp * serverUp(i) * .85 * shown);
    });

    // Databases.
    dbs.forEach((db, i) => {
      const primary = i === 1;
      const up = primary ? 1
        : t < c.rule ? out(span(t, c.replicas + .45 + (i === 0 ? 0 : .2), .5)) : t < c.loop ? 1 - inOut(span(t, c.rule, .5)) : out(span(t, c.loop + .3, .5));
      db.group.visible = up > .01;
      db.group.position.set(DB_X[i] + (DB_X[i] > SPLIT_X ? partN * 1.6 : 0), (Math.min(up, 1) - 1) * 2.4, DB_Z);
      let ring = STATE.ok, intensity = 1.1;
      let label = primary ? "DATABASE" : "REPLICA", color = INK;
      if (primary && t > c.pressure && t < c.replicas + .5) { ring = STATE.down; intensity = 1.4 + Math.sin(t * 18) * .7; color = "#c64a32"; }
      if (t >= c.failover && t < c.shard) {
        if (primary) { ring = STATE.off; intensity = .4; label = "DOWN"; color = "#7b7f79"; }
        if (i === 2) { label = "READY ✓"; color = TEAL; intensity = 1.6; }
      }
      if (t >= c.split + .3 + i * .22 && t < c.rule) { label = SHARD_LABELS[i]; color = SHARD_COLORS[i]; ring = new THREE.Color(SHARD_COLORS[i]).getHex(); intensity = 1.3; }
      if (t >= c.loop) { label = primary ? "DATABASE" : "REPLICA"; color = INK; }
      if (t >= c.lost + .5 && t < c.partition + .2 && i === 2) { ring = STATE.off; intensity = .3 + Math.abs(Math.sin(t * 9)) * .5; }
      setLed(db.ringMat, ring, intensity * (1 + dark * .5));
      db.setLabel(label, color);
      const glow = dbGlows[i].material as THREE.MeshBasicMaterial;
      glow.opacity = up > .5 ? (i === 2 && t >= c.failover && t < c.shard ? .7 : primary && t > c.pressure && t < c.replicas + .5 ? .55 : .15 + dark * .2) : 0;
      glow.color.setHex(primary && t > c.pressure && t < c.replicas + .5 ? 0xff3b2f : 0x2fbf9a);
      dbGlows[i].position.x = db.group.position.x;
    });
    dbCables.forEach((k, i) => {
      const drawn = span(t, c.pressure + i * .06, .4);
      const on = t > c.pressure && t < c.rule ? 1 - span(t, c.replicas + .3, .4) : 0;
      k.set(drawn, on * serverUp(i) * .7);
      (k.mesh.material as THREE.MeshBasicMaterial).color.setHex(t > c.pressure && t < c.replicas ? 0xff7a5c : 0x5fd4b0);
    });
    syncCables.forEach((k, j) => {
      const on = t > c.replicas + .7 && t < c.rule ? 1 - span(t, c.tooBig, .4) : 0;
      k.set(span(t, c.replicas + .8 + j * .15, .5), on * .9);
    });

    // Data outgrows one machine, then splits into shards.
    const grow = inOut(span(t, c.tooBig, 1.4));
    dataBlock.visible = t > c.tooBig && t < c.shard + .3;
    const ds = .45 + grow * 1.6;
    dataBlock.scale.set(ds, .5 + grow * 1.1, ds);
    dataBlock.position.set(0, 1.75 + (.5 + grow * 1.1) * .5 + Math.sin(t * 6) * .03 * grow, DB_Z);
    (dataBlock.material as THREE.MeshStandardMaterial).emissiveIntensity = grow * (.25 + Math.sin(t * 10) * .1);
    shardTags.forEach((tag, i) => {
      const n = out(span(t, c.split + .5 + i * .22, .4)) * (1 - inOut(span(t, c.boss, .3)));
      tag.visible = n > .01;
      tag.position.set(DB_X[i], 3.15 + Math.sin(t * 2 + i) * .05, DB_Z);
      tag.scale.setScalar(Math.max(.01, n));
      tag.quaternion.copy(camera.quaternion);
    });
    const route = span(t, c.split + 1.3, 1.0);
    routed.group.visible = route > 0 && route < 1 && t < c.congrats;
    if (routed.group.visible) {
      routed.group.position.set(...arc([0, 1.8, 1.6], [DB_X[0], 2.3, DB_Z + .2], inOut(route), 1.2));
      routed.group.scale.setScalar(1.8 * (1 - span(route, .85, .15)));
      routed.group.rotation.set(-.2, Math.sin(t * 2) * .2, 0);
    }
    shards.forEach((mesh, i) => {
      const born = t > c.shard + .3 && t < c.boss + .3;
      mesh.visible = born;
      if (!born) return;
      const fly = inOut(span(t, c.split + .3 + i * .22, .6));
      const start: XYZ = [(i - 1) * .9, 1.75 + 1.3, DB_Z];
      const land: XYZ = [DB_X[i], 1.75 + .35, DB_Z];
      mesh.position.set(...arc(start, land, fly, 1.0));
      const s = 1.6 - fly * .75;
      mesh.scale.set(s, .55 + (1 - fly) * .8, s * .55);
      mesh.rotation.y = (1 - fly) * .3 * (i - 1);
      mesh.scale.multiplyScalar(1 - inOut(span(t, c.boss, .3)));
    });

    // Tickets.
    tokens.forEach((tok, i) => {
      let p: XYZ | null = null, scale = 1, face: keyof typeof faces = "wl", spin = 0;
      if (t < c.tag || (t > c.rush && t < c.crash)) {
        // Bursts only: the hook flood and the 10 AM rush.
        const u = frac(tau(t) + i / TOKENS);
        p = flowPos(i, u, false); scale = u > .9 ? 1 - (u - .9) / .1 : Math.min(1, u * 8);
        scale *= t < c.tag ? 1 - span(t, c.tag - .3, .3) : span(t, c.rush, .3);
      } else if (t >= c.crash && t < c.lb + .6) {
        // The rush tickets drop when the server dies.
        const u = frac(tau(c.crash) + i / TOKENS);
        const from = flowPos(i, u, false), dt = t - c.crash;
        p = [from[0], Math.max(.2, from[1] - 4.9 * dt * dt), from[2] + dt * .4]; spin = dt * 6;
        scale = (u > .9 ? 1 - (u - .9) / .1 : 1) * (1 - span(t, c.lb + .1, .4));
      } else if ((t > c.lb + .8 && t < Math.min(c.pressure, c.lb + 3.8)) || (t > c.loop + .4 && t < c.cta)) {
        // One short fan-out through the load balancer, and the callback; nothing in between.
        const start = t > c.loop ? c.loop + .4 : c.lb + .8;
        const stop = t > c.loop ? c.cta : Math.min(c.pressure, c.lb + 3.8);
        const u = frac((t - start) / 1.5 + i / TOKENS);
        p = flowPos(i, u, true); face = u > .5 ? "cnf" : "wl";
        scale = Math.min(1, (t - start) * 3) * (u > .92 ? 1 - (u - .92) / .08 : 1) * (1 - span(t, stop - .4, .4));
      }
      tok.group.visible = !!p && scale > .02;
      if (!p) return;
      tok.group.position.set(...p);
      tok.group.scale.setScalar(Math.max(.01, scale * (t < c.crash ? 1.3 : 1)));
      tok.group.rotation.set(-.15 + spin, Math.sin(t * 1.4 + i) * .3, Math.sin(t * 2 + i) * .1 + spin * .5);
      tok.face.material = faceMats[face];
    });

    // Phone for the POV.
    const phoneOn = t > c.pov - .1 && t < c.pressure;
    device.group.visible = phoneOn;
    device.group.position.y = phoneOn ? (out(span(t, c.pov, .45)) - 1) * 2 * (1 - inOut(span(t, c.pressure - .4, .4))) : 0;
    device.setMode(t < c.crash ? "book" : t < c.up ? "busy" : "booked");

    // Network boss: the message that never arrives.
    const msgOn = t > c.boss && t < c.partition + .1;
    msgCable.set(span(t, c.boss + .2, .6), msgOn ? .95 * (t > c.lost + .7 ? .45 + Math.abs(Math.sin(t * 13)) * .4 : 1) : 0);
    const travel = span(t, c.lost, 1.2);
    const packetOn = t > c.boss + .5 && t < c.lost + 1.3;
    packet.visible = packetOn;
    if (packetOn) {
      const u = t < c.lost ? frac((t - c.boss) / 1.1) : travel * .6;
      packet.position.copy(msgCable.curve.getPoint(Math.min(u, 1)));
      const fade = t < c.lost ? 1 : 1 - span(travel, .75, .25);
      (packet.material as THREE.MeshBasicMaterial).opacity = fade;
      packet.scale.setScalar(1 + (t > c.lost ? span(travel, .75, .25) * 1.5 : 0));
    }
    const qOn = t > c.lost + .5 && t < c.partition + .3;
    question.visible = qOn;
    question.position.set(3 + partN * 1.6, 2.35 + Math.sin(t * 3) * .08, DB_Z + .2);
    question.scale.setScalar(Math.max(.01, out(span(t, c.lost + .5, .4)) * (1 - inOut(span(t, c.partition, .3)))));
    question.lookAt(camera.position);

    // Partition.
    const crackOn = t > c.partition && t < c.rule + .2;
    (crack.material as THREE.MeshBasicMaterial).opacity = crackOn ? out(span(t, c.partition, .3)) * (1 - span(t, c.rule, .3)) : 0;
    crack.position.x = SPLIT_X + partN * .8; crackGlow.position.x = crack.position.x;
    (crackGlow.material as THREE.MeshBasicMaterial).opacity = crackOn ? (.6 + Math.sin(t * 7) * .15) * (1 - span(t, c.rule, .3)) : 0;

    // The contested seat and two claimants.
    const seatN = t < c.rule ? out(span(t, c.choice - .4, .5)) * (1 - inOut(span(t, c.rule, .4))) : 0;
    berth.visible = seatN > .01;
    berth.scale.setScalar(Math.max(.01, seatN));
    const conflict = t > c.allow + .5 && t < c.cap;
    (seatGlow.material as THREE.MeshBasicMaterial).opacity = seatN * (conflict ? .8 + Math.sin(t * 16) * .2 : t > c.choice + .7 ? .35 : 0);
    (seatGlow.material as THREE.MeshBasicMaterial).color.setHex(conflict ? 0xff7a3d : 0x2fbf9a);
    const seatTop: XYZ = [SEAT[0], 1.25, SEAT[2] + .1];
    claimants.forEach((tok, k) => {
      const from: XYZ = k === 0 ? [-2.6, 2.3, 5.6] : [3.8, 2.3, 5.6];
      let p: XYZ = from, face: keyof typeof faces = "wl";
      const go = out(span(t, c.choice + .1 + k * .3, .6));
      if (k === 0) { p = arc(from, seatTop, go, .5); face = go > .95 ? "cnf" : "wl"; }
      else if (t < c.allow) { p = mix(from, [2.1, 1.8, 5.1], go); face = go > .9 ? "hold" : "wl"; }
      else { const lnd = out(span(t, c.allow + .1, .6)); p = arc([2.1, 1.8, 5.1], [seatTop[0] + .3, seatTop[1] + .12, seatTop[2] + .05], lnd, .4); face = lnd > .95 ? "cnf" : "hold"; }
      if (t > c.cap) p = [p[0] + (k ? .5 : -.5) * out(span(t, c.cap, .5)), p[1] + .5 * out(span(t, c.cap, .5)), p[2]];
      tok.group.visible = seatN > .05;
      tok.group.position.set(...p);
      tok.group.scale.setScalar(Math.max(.01, 2.3 * seatN));
      tok.group.rotation.set(-.2, Math.sin(t * 1.5 + k) * .2, (k ? -1 : 1) * .06);
      tok.face.material = faceMats[face];
    });

    // One-system boundary.
    borderMat.opacity = (t > c.congrats && t < c.boss ? out(span(t, c.congrats + .2, .5)) * (1 - span(t, c.boss - .3, .3)) : 0)
      + (t > c.cta ? out(span(t, c.cta + .2, .6)) * .8 : 0);
    border.scale.setScalar(1 + (t > c.congrats && t < c.boss ? (1 - out(span(t, c.congrats + .2, .6))) * .08 : 0));
  }

  function speed(t: number): number {
    return poseSpeed(pose(t), pose(t + 1 / 30));
  }

  return {
    draw: (t) => blurredDraw(studio, camera, t, speed(t), apply),
    dispose: studio.dispose,
  };
}
