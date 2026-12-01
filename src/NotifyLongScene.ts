import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  type MotionScene, type Move, type Pose, type XYZ, blurredDraw, canvasTexture, clamp, createCamera, createStudio,
  inOut, lerp, out, poseSpeed, poseTrack, seeded, span, standard,
} from "./motion/core";
import { font, glow, mannequin, plate, rr } from "./motion/kit";
import { livePlate } from "./OutlookStoryScene";
import { type NotifyCues, notifySet } from "./notifyLongModel";

const W = 1920, H = 1080;
const C = {
  bg: 0x0b1220, grid: "#1d2b44", ink: "#0f1626", text: "#e8eef7", muted: "#8aa0bd",
  blue: 0x3d8bff, teal: 0x2bb3a3, amber: 0xf0a23c, red: 0xff4d3d, green: 0x22c07a, purple: 0x8f7bff, pink: 0xff6fa8, slate: 0x2a3a55,
};
const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

/** A labelled system component: rounded block, glowing top strip, label plate on the front. */
function node(label: string, sub: string, color: number, w = 2.2, h = 1.0, d = 1.4) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x1a2740, roughness: .35, metalness: .25, emissive: color, emissiveIntensity: .08 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, .12), mat); body.position.y = h / 2; g.add(body);
  const stripMat = new THREE.MeshBasicMaterial({ color });
  const strip = new THREE.Mesh(new THREE.BoxGeometry(w * .86, .06, d * .86), stripMat); strip.position.y = h + .02; g.add(strip);
  const lab = plate(w * 1.05, .62, (ctx, cw, ch) => {
    ctx.fillStyle = "#0f1626ee"; rr(ctx, 0, 0, cw, ch, 26); ctx.fill();
    ctx.strokeStyle = hex(color); ctx.lineWidth = 6; rr(ctx, 3, 3, cw - 6, ch - 6, 24); ctx.stroke();
    ctx.fillStyle = "#e8eef7"; ctx.textAlign = "center"; ctx.font = font(700, sub ? 54 : 62); ctx.fillText(label, cw / 2, sub ? ch * .47 : ch * .62);
    if (sub) { ctx.fillStyle = "#8aa0bd"; ctx.font = font(600, 36, "Inter, sans-serif"); ctx.fillText(sub, cw / 2, ch * .83); }
  }).mesh;
  lab.position.set(0, h / 2 + .05, d / 2 + .02); g.add(lab);
  const halo = glow(Math.max(w, d) * 1.8, color); halo.position.y = h / 2; (halo.material as THREE.SpriteMaterial).opacity = 0; g.add(halo);
  body.castShadow = true;
  return { g, mat, strip, stripMat, halo, setState(state: "idle" | "on" | "warn" | "bad" | "dim", t = 0) {
    const col = state === "warn" ? C.amber : state === "bad" ? C.red : color;
    stripMat.color.setHex(state === "dim" ? 0x33415a : col);
    mat.emissive.setHex(col); mat.emissiveIntensity = state === "on" ? .3 : state === "bad" ? .35 + Math.sin(t * 9) * .15 : state === "warn" ? .25 : .06;
    (halo.material as THREE.SpriteMaterial).color.setHex(col);
    (halo.material as THREE.SpriteMaterial).opacity = state === "on" ? .35 : state === "bad" || state === "warn" ? .45 + Math.sin(t * 8) * .12 : 0;
  } };
}
type Node = ReturnType<typeof node>;

/** A pipe between two points with flowing dots. */
function link(scene: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, color: number, lift = .35, dots = 6) {
  const mid = a.clone().add(b).multiplyScalar(.5); mid.y += lift;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .55 });
  const geo = new THREE.TubeGeometry(curve, 40, .035, 6, false);
  const mesh = new THREE.Mesh(geo, mat); scene.add(mesh);
  const sprites = Array.from({ length: dots }, () => { const s = glow(.34, color); scene.add(s); return s; });
  return { curve, mesh, mat, sprites, geo, show(on: boolean, t: number, speed = .6, col?: number, flowing = true, reverse = false) {
    mesh.visible = on; mat.color.setHex(col ?? color);
    sprites.forEach((s, i) => {
      s.visible = on && flowing;
      let u = (t * speed + i / sprites.length) % 1; if (reverse) u = 1 - u;
      s.position.copy(curve.getPoint(u)); (s.material as THREE.SpriteMaterial).color.setHex(col ?? color);
    });
  } };
}
type Link = ReturnType<typeof link>;

/** A message queue: a glass tube with message blocks inside. */
function queueBox(label: string, color: number, len = 3.4) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new RoundedBoxGeometry(len, .8, .9, 3, .2), new THREE.MeshStandardMaterial({ color, transparent: true, opacity: .16, roughness: .1, emissive: color, emissiveIntensity: .2, depthWrite: false }));
  glass.position.y = .45; g.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(len, .8, .9)), new THREE.LineBasicMaterial({ color })); edges.position.y = .45; g.add(edges);
  const msgs = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(new RoundedBoxGeometry(.2, .42, .5, 2, .04), new THREE.MeshStandardMaterial({ color: 0xe8eef7, emissive: color, emissiveIntensity: .25 })); m.position.set(len / 2 - .2 - i * .27, .45, 0); g.add(m); return m; });
  const lab = plate(len * .9, .5, (ctx, cw, ch) => { ctx.fillStyle = hex(color); rr(ctx, 0, 0, cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = "#06101f"; ctx.font = font(700, 64); ctx.textAlign = "center"; ctx.fillText(label, cw / 2, ch / 2 + 23); }).mesh;
  lab.position.set(0, 1.25, .2); g.add(lab);
  return { g, msgs, glass, set(count: number, t: number, flow = true) {
    msgs.forEach((m, i) => { m.visible = i < count; m.position.x = len / 2 - .2 - i * .27 + (flow ? ((t * 1.3) % .27) : 0) - (flow ? .27 : 0); });
  } };
}

/** Device icons: phone or laptop with a small notification card on the screen. */
function phone(color: number, labelText: string) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(.7, 1.3, .08, 4, .08), standard(0x10151c, .3, .5)).translateY(.75));
  const scr = livePlate(.62, 1.18, (ctx, cw, ch, k) => {
    ctx.fillStyle = "#1b2638"; ctx.fillRect(0, 0, cw, ch);
    if (k !== "off") {
      ctx.fillStyle = "#f4f7fb"; rr(ctx, 12, ch * .18, cw - 24, ch * .22, 16); ctx.fill();
      ctx.fillStyle = hex(color); rr(ctx, 22, ch * .2, 34, 34, 8); ctx.fill();
      ctx.fillStyle = "#1b2638"; ctx.font = font(700, 26, "Inter, sans-serif"); ctx.textAlign = "left"; ctx.fillText(k === "dup" ? "Your OTP 4417" : "New notification", 64, ch * .26);
      ctx.fillStyle = "#5a6b80"; ctx.font = font(600, 22, "Inter, sans-serif"); ctx.fillText(k === "dup" ? "Your OTP 4417" : "Tap to open", 64, ch * .34);
      if (k === "dup") { ctx.fillStyle = "#f4f7fb"; rr(ctx, 12, ch * .44, cw - 24, ch * .22, 16); ctx.fill(); ctx.fillStyle = "#1b2638"; ctx.font = font(700, 26, "Inter, sans-serif"); ctx.fillText("Your OTP 4417", 64, ch * .52); }
    }
  }, 220);
  scr.mesh.position.set(0, .75, .045); g.add(scr.mesh);
  const tagM = plate(1.3, .3, (ctx, cw, ch) => { ctx.fillStyle = "#8aa0bd"; ctx.font = font(700, 54); ctx.textAlign = "center"; ctx.fillText(labelText, cw / 2, ch / 2 + 19); }).mesh;
  tagM.position.set(0, -.05, .1); g.add(tagM);
  return { g, scr };
}

function gridTexture() {
  const t = canvasTexture(1024, 1024, (ctx) => {
    ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, 1024, 1024);
    ctx.strokeStyle = "#16233a"; ctx.lineWidth = 2;
    for (let i = 0; i <= 1024; i += 64) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke(); }
    ctx.strokeStyle = "#1f3150"; ctx.lineWidth = 3;
    for (let i = 0; i <= 1024; i += 256) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke(); }
  }).texture;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10);
  return t;
}

export function createNotifyScene(output: HTMLCanvasElement, c: NotifyCues): MotionScene {
  const studio = createStudio(output, W, H);
  const { scene, key, hemi, rim } = studio;
  scene.fog = new THREE.Fog(C.bg, 30, 80);
  studio.tableMaterial.map = gridTexture(); studio.tableMaterial.color.setHex(0xffffff); studio.tableMaterial.needsUpdate = true;
  studio.wallMaterial.color.setHex(C.bg); studio.wallMaterial.visible = false;
  const set = () => { const g = new THREE.Group(); scene.add(g); return g; };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  // ============ 0 · INBOX (cold open)
  const INBOX = set();
  const inboxTex = canvasTexture(1600, 1000, () => undefined); let inboxKey = "";
  const drawInbox = (mode: string) => {
    if (mode === inboxKey) return; inboxKey = mode; const ctx = inboxTex.ctx, w = 1600, h = 1000;
    ctx.fillStyle = "#f6f8fb"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#e6ebf2"; ctx.fillRect(0, 0, 300, h); ctx.fillStyle = "#3d5a80"; ctx.font = font(700, 44, "Inter, sans-serif"); ctx.textAlign = "left"; ctx.fillText("✉ Mail", 40, 80);
    ["Inbox", "Starred", "Sent", "Spam"].forEach((s, i) => { ctx.fillStyle = i ? "#6b7d93" : "#1f3b63"; ctx.font = font(i ? 600 : 700, 34, "Inter, sans-serif"); ctx.fillText(s, 40, 170 + i * 70); });
    if (mode === "open") {
      ctx.fillStyle = "#1b2638"; ctx.font = font(700, 54, "Inter, sans-serif"); ctx.fillText("Integration Test Email #1", 360, 140);
      ctx.fillStyle = "#6b7d93"; ctx.font = font(600, 30, "Inter, sans-serif"); ctx.fillText("from: streaming service  ·  Thu, 17 June 2021", 360, 200);
      ctx.fillStyle = "#1b2638"; ctx.font = font(500, 40, "Inter, sans-serif"); ctx.fillText("This template is used by integration tests only.", 360, 330);
      ctx.strokeStyle = "#e2483b"; ctx.lineWidth = 8; ctx.strokeRect(340, 270, 1060, 90);
      return;
    }
    const rows = [["Bank", "Your monthly statement is ready"], ["Streaming service", "Integration Test Email #1"], ["Food app", "Your order is on the way"], ["Airline", "Check-in is now open"], ["Friends", "Weekend plans?"], ["Store", "Your package shipped"]];
    rows.forEach(([from, sub], i) => {
      const y = 60 + i * 150, hot = i === 1;
      ctx.fillStyle = hot ? "#fff4d6" : "#ffffff"; ctx.fillRect(320, y, 1250, 130);
      ctx.fillStyle = "#1b2638"; ctx.font = font(700, 38, "Inter, sans-serif"); ctx.fillText(from, 360, y + 55);
      ctx.fillStyle = hot ? "#b5541c" : "#5a6b80"; ctx.font = font(hot ? 700 : 500, 34, "Inter, sans-serif"); ctx.fillText(sub, 360, y + 105);
    });
    inboxTex.texture.needsUpdate = true;
  };
  const mon = new THREE.Group(); mon.position.set(0, 2.6, 0); INBOX.add(mon);
  mon.add(new THREE.Mesh(new RoundedBoxGeometry(8.4, 5.4, .2, 4, .12), standard(0x10151c, .3, .4)));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 5.0), new THREE.MeshBasicMaterial({ map: inboxTex.texture, toneMapped: false })); screen.position.z = .11; mon.add(screen);
  const envTex = canvasTexture(128, 96, (ctx) => { ctx.fillStyle = "#fff"; rr(ctx, 6, 10, 116, 76, 10); ctx.fill(); ctx.strokeStyle = "#9fb3c8"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(12, 16); ctx.lineTo(64, 56); ctx.lineTo(116, 16); ctx.stroke(); }).texture;
  const envs = Array.from({ length: 160 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: envTex, transparent: true, depthWrite: false })); s.scale.set(.42, .32, 1); const r = seeded(i + 3); s.userData = { a: r() * Math.PI * 2, r: 2 + r() * 9, y: .4 + r() * 6, d: r() }; INBOX.add(s); return s; });
  const inboxLight = new THREE.PointLight(0xbfd8ff, 40, 30, 1.2); inboxLight.position.set(0, 5, 8); INBOX.add(inboxLight);

  // ============ 1 · CHANNELS STUDIO (requirements)
  const REQ = set();
  const pedestal = (x: number, col: number) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, .5, 40), new THREE.MeshStandardMaterial({ color: 0x1a2740, emissive: col, emissiveIntensity: .12, roughness: .4 })); p.position.set(x, .25, 0); REQ.add(p); return p; };
  const pushIcon = phone(C.blue, "PUSH"); pushIcon.g.position.set(-4, .5, 0); pushIcon.g.scale.setScalar(1.5); REQ.add(pushIcon.g); pedestal(-4, C.blue);
  const smsBubble = new THREE.Group(); smsBubble.position.set(0, 1.6, 0); REQ.add(smsBubble); pedestal(0, C.green);
  smsBubble.add(new THREE.Mesh(new RoundedBoxGeometry(1.8, 1.1, .3, 4, .25), standard(0x22c07a, .35)));
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.22, .5, 3), standard(0x22c07a, .35)); tail.rotation.z = Math.PI * .8; tail.position.set(-.55, -.65, 0); smsBubble.add(tail);
  const smsDots = [-.45, 0, .45].map((x) => { const d = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), standard(0xffffff, .3)); d.position.set(x, 0, .17); smsBubble.add(d); return d; });
  const envelope = new THREE.Group(); envelope.position.set(4, 1.6, 0); REQ.add(envelope); pedestal(4, C.amber);
  envelope.add(new THREE.Mesh(new RoundedBoxGeometry(2.0, 1.3, .2, 3, .06), standard(0xf3ead9, .5)));
  const flapGeo = new THREE.BufferGeometry().setFromPoints([V(-1, .65, .11), V(1, .65, .11), V(0, -.05, .11)]); flapGeo.setIndex([0, 1, 2]); flapGeo.computeVertexNormals();
  envelope.add(new THREE.Mesh(flapGeo, new THREE.MeshStandardMaterial({ color: 0xe2c98f, side: THREE.DoubleSide })));
  const chanLabels = [["PUSH", -4, C.blue], ["SMS", 0, C.green], ["EMAIL", 4, C.amber]].map(([s, x, col]) => { const m = plate(1.6, .42, (ctx, cw, ch) => { ctx.fillStyle = hex(col as number); rr(ctx, 0, 0, cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = "#06101f"; ctx.font = font(700, 66); ctx.textAlign = "center"; ctx.fillText(s as string, cw / 2, ch / 2 + 24); }).mesh; m.position.set(x as number, 3.35, .2); REQ.add(m); return m; });
  void chanLabels;
  const teamCols = [0x3d8bff, 0xff6fa8, 0xf0a23c];
  const teams = ["PAYMENTS", "SECURITY", "MARKETING"].map((s, i) => {
    const f = mannequin(teamCols[i]); f.root.position.set(-6.5 + i * 2.2, 0, 4.6); f.root.rotation.y = Math.PI; REQ.add(f.root);
    const lab = plate(1.9, .36, (ctx, cw, ch) => { ctx.fillStyle = hex(teamCols[i]); rr(ctx, 0, 0, cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = "#06101f"; ctx.font = font(700, 54); ctx.textAlign = "center"; ctx.fillText(s, cw / 2, ch / 2 + 19); }).mesh;
    lab.position.set(-6.5 + i * 2.2, 2.2, 4.6); REQ.add(lab);
    const item = plate(1.4, .5, (ctx, cw, ch) => { ctx.fillStyle = "#f4f7fb"; rr(ctx, 0, 0, cw, ch, 18); ctx.fill(); ctx.fillStyle = "#1b2638"; ctx.font = font(700, 56); ctx.textAlign = "center"; ctx.fillText(["🧾 Receipt", "🔐 OTP 4417", "🏷️ 20% off"][i], cw / 2, ch / 2 + 20); }).mesh;
    REQ.add(item); return { f, lab, item };
  });
  const clockP = livePlate(1.1, 1.1, (ctx, cw, ch, k) => { const a = Number(k); ctx.fillStyle = "#f4f7fb"; ctx.beginPath(); ctx.arc(cw / 2, ch / 2, cw / 2 - 6, 0, 7); ctx.fill(); ctx.strokeStyle = "#1b2638"; ctx.lineWidth = 10; ctx.stroke(); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(cw / 2, ch / 2); ctx.lineTo(cw / 2 + Math.sin(a) * cw * .32, ch / 2 - Math.cos(a) * cw * .32); ctx.stroke(); ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(cw / 2, ch / 2); ctx.lineTo(cw / 2 + Math.sin(a / 12) * cw * .22, ch / 2 - Math.cos(a / 12) * cw * .22); ctx.stroke(); });
  clockP.mesh.position.set(.6, 2.2, 4.6); REQ.add(clockP.mesh);
  const settings = livePlate(3.6, 2.8, (ctx, cw, ch, k) => {
    ctx.fillStyle = "#f4f7fb"; rr(ctx, 0, 0, cw, ch, 40); ctx.fill();
    ctx.fillStyle = "#1b2638"; ctx.font = font(700, 70, "Inter, sans-serif"); ctx.textAlign = "left"; ctx.fillText("Notification settings", 50, 110);
    [["Push · Offers", k !== "off"], ["SMS · Security codes", true], ["Email · Receipts", true], ["Email · Offers", k !== "off"]].forEach(([s, on], i) => {
      const y = 200 + i * 120; ctx.fillStyle = "#3a4b60"; ctx.font = font(600, 54, "Inter, sans-serif"); ctx.fillText(s as string, 50, y + 20);
      ctx.fillStyle = on ? "#22c07a" : "#c4ccd6"; rr(ctx, cw - 220, y - 30, 150, 74, 37); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(on ? cw - 107 : cw - 183, y + 7, 30, 0, 7); ctx.fill();
    });
  });
  settings.mesh.position.set(6.6, 2.4, 3.4); settings.mesh.rotation.y = -.35; REQ.add(settings.mesh);
  const reqLight = new THREE.PointLight(0xbfd8ff, 50, 30, 1.2); reqLight.position.set(0, 6, 8); REQ.add(reqLight);

  // ============ 2 · ARCHITECTURE WORLD
  const ARCH = set();
  const add = (n: Node, x: number, z: number) => { n.g.position.set(x, 0, z); ARCH.add(n.g); return n; };
  const teamN = ["Payments", "Security", "Marketing"].map((s, i) => add(node(s, "team", teamCols[i], 2.0, .8, 1.2), -16, -2.6 + i * 2.6));
  const svc = add(node("Notification", "service", C.blue, 2.6, 1.4, 1.8), -10.5, 0);
  const gate = plate(1.9, .46, (ctx, cw, ch) => { ctx.fillStyle = "#ffcf5c"; rr(ctx, 0, 0, cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = "#06101f"; ctx.font = font(700, 50); ctx.textAlign = "center"; ctx.fillText("AUTH · RATE LIMIT", cw / 2, ch / 2 + 18); }).mesh; gate.position.set(-10.5, 2.05, .9); ARCH.add(gate);
  const cacheN = add(node("Cache", "preferences · contacts", C.teal, 2.4, .8, 1.2), -10.5, -4.6);
  const dbN = add(node("User DB", "", C.slate, 2.2, 1.0, 1.2), -10.5, -7.4);
  const rulesN = add(node("Rules + Templates", "opt-out · quiet hours", C.purple, 2.9, 1.0, 1.4), -5.6, 0);
  const qPush = queueBox("PUSH QUEUE", C.blue), qSms = queueBox("SMS QUEUE", C.green), qMail = queueBox("EMAIL QUEUE", C.amber);
  [[qPush, -3.2], [qSms, 0], [qMail, 3.2]].forEach(([q, z]) => { (q as ReturnType<typeof queueBox>).g.position.set(-.8, 0, z as number); ARCH.add((q as ReturnType<typeof queueBox>).g); });
  const qPushHi = queueBox("HIGH", C.red, 3.4); qPushHi.g.position.set(-.8, 0, -4.4); qPushHi.g.scale.set(1, .7, .7); ARCH.add(qPushHi.g);
  const workerPods = [-3.2, 0, 3.2].map((z, j) => Array.from({ length: 4 }, (_, i) => { const n = node("", "", [C.blue, C.green, C.amber][j], .55, .6, .55); n.g.children.forEach((ch) => { if ((ch as THREE.Mesh).geometry instanceof THREE.PlaneGeometry) ch.visible = false; }); n.g.position.set(3.0 + (i % 2) * .75, 0, z - .35 + Math.floor(i / 2) * .7); ARCH.add(n.g); return n; }));
  const workerLab = [-3.2, 0, 3.2].map((z, j) => { const m = plate(1.6, .34, (ctx, cw, ch) => { ctx.fillStyle = "#8aa0bd"; ctx.font = font(700, 50); ctx.textAlign = "center"; ctx.fillText(["PUSH WORKERS", "SMS WORKERS", "EMAIL WORKERS"][j], cw / 2, ch / 2 + 17); }).mesh; m.position.set(3.4, 1.25, z + .9); ARCH.add(m); return m; });
  const apns = add(node("APNs", "Apple", 0xd7dde5, 2.0, .9, 1.1), 8.2, -4.2), fcm = add(node("FCM", "Google", 0xffc23a, 2.0, .9, 1.1), 8.2, -2.0);
  const smsGw = add(node("SMS gateway", "carriers", C.green, 2.3, .9, 1.1), 8.2, .5), mailSvc = add(node("Email service", "inboxes", C.amber, 2.3, .9, 1.1), 8.2, 3.0);
  const iphone = phone(0xd7dde5, "iPhone"), android = phone(0x22c07a, "Android"), smsPhone = phone(C.green, "SMS"), laptopD = phone(C.amber, "Email");
  [[iphone, -4.2], [android, -2.0], [smsPhone, .5], [laptopD, 3.0]].forEach(([d, z]) => { (d as ReturnType<typeof phone>).g.position.set(12.6, 0, z as number); ARCH.add((d as ReturnType<typeof phone>).g); });
  const backend = add(node("Our backend", "+ token DB", C.blue, 2.4, 1.2, 1.4), 2.2, -1);
  const naiveSrv = add(node("Notification", "server", C.blue, 2.6, 1.4, 1.6), -4.5, 0);
  const logN = add(node("Notification log", "queued · sent · delivered · failed", C.slate, 3.6, .8, 1.2), 1.0, 6.6);
  const dlqN = add(node("Dead letter queue", "inspect · replay", C.red, 3.0, .8, 1.2), 4.4, 6.6);
  const dedupN = add(node("Dedup store", "request IDs", C.pink, 2.6, .8, 1.2), 3.4, -7.0);
  const payload = new THREE.Group(); ARCH.add(payload);
  const payloadBox = new THREE.Mesh(new RoundedBoxGeometry(1.2, .8, .8, 3, .08), new THREE.MeshStandardMaterial({ color: 0x3d8bff, emissive: 0x3d8bff, emissiveIntensity: .3 })); payloadBox.position.y = .4; payload.add(payloadBox);
  const payloadLab = plate(1.5, .4, (ctx, cw, ch) => { ctx.fillStyle = "#ffcf5c"; rr(ctx, 0, 0, cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = "#06101f"; ctx.font = font(700, 60); ctx.textAlign = "center"; ctx.fillText("≤ 4 KB", cw / 2, ch / 2 + 22); }).mesh; payloadLab.position.set(0, 1.15, .3); payload.add(payloadLab);
  const prio = livePlate(2.6, 1.0, (ctx, cw, ch, k) => {
    ctx.fillStyle = "#0f1626ee"; rr(ctx, 0, 0, cw, ch, 40); ctx.fill();
    ["HIGH · now", "NORMAL · may wait"].forEach((s, i) => { const on = (k === "high") === (i === 0); ctx.fillStyle = on ? (i ? "#8aa0bd" : "#ff6b5c") : "#2a3a55"; rr(ctx, 30 + i * (cw / 2 - 20), 40, cw / 2 - 50, ch - 80, 30); ctx.fill(); ctx.fillStyle = on ? "#06101f" : "#8aa0bd"; ctx.font = font(700, 50); ctx.textAlign = "center"; ctx.fillText(s, 30 + i * (cw / 2 - 20) + (cw / 2 - 50) / 2, ch / 2 + 18); });
  });
  ARCH.add(prio.mesh);
  const tokens = Array.from({ length: 5 }, (_, i) => { const p = livePlate(1.3, .5, (ctx, cw, ch, k) => { ctx.fillStyle = k === "fresh" ? "#22c07a" : k === "stale" ? "#8aa0bd" : k === "expired" ? "#ff6b5c" : "#2a3a55"; rr(ctx, 0, 0, cw, ch, 18); ctx.fill(); ctx.fillStyle = "#06101f"; ctx.font = font(700, 46, "monospace"); ctx.textAlign = "center"; ctx.fillText(k === "gone" ? "deleted" : `tok_${(i * 7919).toString(16).slice(0, 4)}`, cw / 2, ch / 2 + 16); }); ARCH.add(p.mesh); return p; });
  const tokenAge = livePlate(2.6, .5, (ctx, cw, ch, k) => { ctx.fillStyle = "#0f1626ee"; rr(ctx, 0, 0, cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = "#e8eef7"; ctx.font = font(700, 52); ctx.textAlign = "center"; ctx.fillText(k, cw / 2, ch / 2 + 18); }); ARCH.add(tokenAge.mesh);
  // requests (message cubes) that travel along paths
  const reqCubes = Array.from({ length: 40 }, (_, i) => { const m = new THREE.Mesh(new RoundedBoxGeometry(.3, .22, .22, 2, .04), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: [C.blue, C.pink, C.amber][i % 3], emissiveIntensity: .6 })); ARCH.add(m); return m; });
  const P = (n: Node, dy = .6, dz = 0) => n.g.position.clone().add(V(0, dy, dz));
  const L = {
    team: teamN.map((n) => link(ARCH, P(n, .4, 0).add(V(1, 0, 0)), P(svc, .6).add(V(-1.3, 0, 0)), teamCols[teamN.indexOf(n)])),
    cache: link(ARCH, P(svc, .6, -.9), P(cacheN, .4, .6), C.teal, .2, 4), db: link(ARCH, P(cacheN, .4, -.6), P(dbN, .5, .6), C.slate, .1, 3),
    rules: link(ARCH, P(svc, .7).add(V(1.3, 0, 0)), P(rulesN, .5).add(V(-1.45, 0, 0)), C.purple),
    q: [qPush, qSms, qMail].map((q, j) => link(ARCH, P(rulesN, .5).add(V(1.45, 0, 0)), q.g.position.clone().add(V(-1.7, .45, 0)), [C.blue, C.green, C.amber][j])),
    qHi: link(ARCH, P(rulesN, .5).add(V(1.45, 0, 0)), qPushHi.g.position.clone().add(V(-1.7, .3, 0)), C.red),
    w: [qPush, qSms, qMail].map((q, j) => link(ARCH, q.g.position.clone().add(V(1.7, .45, 0)), V(2.7, .35, q.g.position.z), [C.blue, C.green, C.amber][j], .1, 3)),
    prov: [[0, apns], [0, fcm], [1, smsGw], [2, mailSvc]].map(([j, p]) => link(ARCH, V(4.2, .35, [-3.2, 0, 3.2][j as number]), P(p as Node, .45).add(V(-1.1, 0, 0)), [C.blue, C.blue, C.green, C.amber][[apns, fcm, smsGw, mailSvc].indexOf(p as Node)])),
    dev: [[apns, iphone], [fcm, android], [smsGw, smsPhone], [mailSvc, laptopD]].map(([p, d]) => link(ARCH, P(p as Node, .45).add(V(1.1, 0, 0)), (d as ReturnType<typeof phone>).g.position.clone().add(V(-.4, .75, 0)), C.teal, .3, 4)),
    backendP: [apns, fcm, smsGw, mailSvc].map((p) => link(ARCH, P(backend, .6).add(V(1.2, 0, 0)), P(p, .45).add(V(-1.1, 0, 0)), C.blue, .3, 4)),
    tokenUp: link(ARCH, V(12.6, 1.4, -3.1), P(backend, 1.0, -.3), C.green, 1.4, 4),
    naiveIn: teamN.map((n) => link(ARCH, P(n, .4).add(V(1, 0, 0)), P(naiveSrv, .7).add(V(-1.3, 0, 0)), C.blue, .2, 3)),
    naiveOut: [apns, fcm, smsGw, mailSvc].map((p) => link(ARCH, P(naiveSrv, .7).add(V(1.3, 0, 0)), P(p, .45).add(V(-1.1, 0, 0)), C.blue, .4, 4)),
    log: link(ARCH, V(3.4, .3, 3.6), P(logN, .4, -.6), C.slate, .3, 4),
    dlq: link(ARCH, V(4.2, .3, 3.6), P(dlqN, .4, -.6), C.red, .3, 3),
    dedup: link(ARCH, V(3.4, .3, -3.9), P(dedupN, .4, .6), C.pink, .3, 3),
    feedback: [apns, fcm, smsGw, mailSvc].map((p) => link(ARCH, P(p, .45, .6), P(logN, .4).add(V(1.8, 0, 0)), C.green, 1.2, 4)),
  };
  const archLight = new THREE.PointLight(0xbfd8ff, 90, 60, 1.1); archLight.position.set(0, 12, 14); ARCH.add(archLight);
  const archFill = new THREE.PointLight(0x7f9bd0, 40, 50, 1.2); archFill.position.set(-12, 8, 8); ARCH.add(archFill);

  // ============ 3 · CONTROL TOWER (respect the user)
  const TOWER = set();
  const towerG = new THREE.Group(); TOWER.add(towerG);
  towerG.add(new THREE.Mesh(new THREE.CylinderGeometry(.55, .8, 4.2, 24), standard(0x2a3a55, .4)).translateY(2.1));
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.0, 1.0, 24), new THREE.MeshStandardMaterial({ color: 0x7fc0ff, transparent: true, opacity: .55, emissive: 0x3d8bff, emissiveIntensity: .5 })); cab.position.y = 4.7; towerG.add(cab);
  towerG.add(new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, .15, 24), standard(0x1a2740, .4)).translateY(5.3));
  const beacon = glow(2.4, C.amber); beacon.position.y = 5.6; towerG.add(beacon);
  const atcLab = plate(3.4, .5, (ctx, cw, ch) => { ctx.fillStyle = "#3d8bff"; rr(ctx, 0, 0, cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 58); ctx.textAlign = "center"; ctx.fillText("AIR TRAFFIC CONTROLLER", cw / 2, ch / 2 + 21); }).mesh; atcLab.position.set(0, 6.3, .5); TOWER.add(atcLab);
  const planes = Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(); const bodyM = new THREE.Mesh(new THREE.CapsuleGeometry(.14, .8, 4, 10), standard([C.blue, C.green, C.amber, C.pink, C.purple, C.teal][i], .35)); bodyM.rotation.z = Math.PI / 2; g.add(bodyM); const wing = new THREE.Mesh(new THREE.BoxGeometry(.25, .04, 1.1), standard(0xe8eef7, .4)); g.add(wing); TOWER.add(g); return g; });
  const capMeter = livePlate(3.2, 1.6, (ctx, cw, ch, k) => { const n = Number(k); ctx.fillStyle = "#0f1626ee"; rr(ctx, 0, 0, cw, ch, 40); ctx.fill(); ctx.fillStyle = "#e8eef7"; ctx.font = font(700, 54); ctx.textAlign = "left"; ctx.fillText("Per-user cap · today", 40, 80); for (let i = 0; i < 6; i++) { ctx.fillStyle = i < n ? (i >= 4 ? "#ff6b5c" : "#22c07a") : "#2a3a55"; rr(ctx, 40 + i * 120, 120, 100, 160, 18); ctx.fill(); } ctx.fillStyle = "#ffcf5c"; ctx.fillRect(40 + 4 * 120 - 12, 110, 6, 180); });
  capMeter.mesh.position.set(5.6, 2.6, 1.0); capMeter.mesh.rotation.y = -.3; TOWER.add(capMeter.mesh);
  const digestEnvs = Array.from({ length: 5 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: envTex, transparent: true, depthWrite: false })); s.scale.set(.7, .52, 1); TOWER.add(s); return s; });
  const digest = plate(1.9, .5, (ctx, cw, ch) => { ctx.fillStyle = "#f0a23c"; rr(ctx, 0, 0, cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = "#06101f"; ctx.font = font(700, 56); ctx.textAlign = "center"; ctx.fillText("1 DIGEST", cw / 2, ch / 2 + 20); }).mesh; TOWER.add(digest);
  const fences = [["TEST AUDIENCE", C.amber, -4.4], ["REAL USERS", C.green, 0.4]].map(([s, col, x]) => {
    const g = new THREE.Group(); g.position.set(x as number + 9, 0, 0); TOWER.add(g);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .8, 8), standard(col as number, .4)); post.position.set(Math.cos(a) * 1.9, .4, Math.sin(a) * 1.4); g.add(post); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, .03, 6, 50), new THREE.MeshBasicMaterial({ color: col as number })); ring.scale.set(1.9, 1.4, 1); ring.rotation.x = Math.PI / 2; ring.position.y = .65; g.add(ring);
    for (let i = 0; i < 6; i++) { const f = mannequin(col as number); f.root.scale.setScalar(.45); f.root.position.set((i % 3 - 1) * .8, 0, (Math.floor(i / 3) - .5) * .8); g.add(f.root); }
    const lab = plate(2.4, .4, (ctx, cw, ch) => { ctx.fillStyle = hex(col as number); rr(ctx, 0, 0, cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = "#06101f"; ctx.font = font(700, 56); ctx.textAlign = "center"; ctx.fillText(s as string, cw / 2, ch / 2 + 20); }).mesh; lab.position.set(0, 1.4, .8); g.add(lab);
    return g;
  });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(.18, 1.6, 3.4), new THREE.MeshStandardMaterial({ color: 0xff4d3d, emissive: 0xff4d3d, emissiveIntensity: .5, transparent: true, opacity: .8 })); wall.position.set(7.4, .8, 0); TOWER.add(wall);
  const keyLab = plate(2.4, .4, (ctx, cw, ch) => { ctx.fillStyle = "#ffcf5c"; rr(ctx, 0, 0, cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = "#06101f"; ctx.font = font(700, 52); ctx.textAlign = "center"; ctx.fillText("🔑 2nd APPROVAL", cw / 2, ch / 2 + 18); }).mesh; keyLab.position.set(9.4, 2.4, .8); TOWER.add(keyLab);
  const towerLight = new THREE.PointLight(0xbfd8ff, 70, 40, 1.1); towerLight.position.set(2, 9, 10); TOWER.add(towerLight);

  // ============ 4 · PARTITIONS + DATA CENTRES
  const PART = set();
  const procs = [0, 1, 2, 3].map((k) => { const n = node(`Processor ${k + 1}`, "local state", [C.blue, C.green, C.amber, C.pink][k], 2.0, 1.0, 1.2); n.g.position.set(-4.5 + k * 3, 0, -1); PART.add(n.g); const st = new THREE.Mesh(new RoundedBoxGeometry(.8, .5, .8, 2, .06), new THREE.MeshStandardMaterial({ color: 0x1a2740, emissive: [C.blue, C.green, C.amber, C.pink][k], emissiveIntensity: .5 })); st.position.set(-4.5 + k * 3, 1.4, -1); PART.add(st); return n; });
  const users = Array.from({ length: 48 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.13, 14, 10), new THREE.MeshStandardMaterial({ color: 0xe8eef7, emissive: 0x8aa0bd, emissiveIntensity: .3 })); m.userData.home = V(-6 + (i % 16) * .8, .3, 3.2 + Math.floor(i / 16) * .6); m.userData.k = (i * 7) % 4; PART.add(m); return m; });
  const remote = node("Remote service", "10–100 ms", C.slate, 2.4, .9, 1.2); remote.g.position.set(8.2, 0, -1); PART.add(remote.g);
  const localTag = livePlate(2.2, .5, (ctx, cw, ch, k) => { ctx.fillStyle = k === "local" ? "#22c07a" : "#8aa0bd"; rr(ctx, 0, 0, cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = "#06101f"; ctx.font = font(700, 56); ctx.textAlign = "center"; ctx.fillText(k === "local" ? "LOCAL · ~2 ms" : "REMOTE · 10–100 ms", cw / 2, ch / 2 + 20); }); PART.add(localTag.mesh);
  const dcs = ["DATA CENTER A", "DATA CENTER B"].map((s, k) => {
    const g = new THREE.Group(); g.position.set(-4 + k * 8, 0, -12); PART.add(g);
    const base = new THREE.Mesh(new RoundedBoxGeometry(6.5, .2, 4, 3, .08), new THREE.MeshStandardMaterial({ color: 0x14203a, emissive: k ? C.green : C.blue, emissiveIntensity: .15 })); g.add(base);
    const mats: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < 6; i++) { const m = new THREE.MeshStandardMaterial({ color: 0x1a2740, emissive: C.blue, emissiveIntensity: .3 }); mats.push(m); const b = new THREE.Mesh(new RoundedBoxGeometry(.9, 1.2, .9, 2, .06), m); b.position.set(-2.2 + (i % 3) * 2.2, .7, (Math.floor(i / 3) - .5) * 1.8); g.add(b); }
    const lab = plate(3.2, .5, (ctx, cw, ch) => { ctx.fillStyle = "#0f1626ee"; rr(ctx, 0, 0, cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = "#e8eef7"; ctx.font = font(700, 60); ctx.textAlign = "center"; ctx.fillText(s, cw / 2, ch / 2 + 22); }).mesh; lab.position.set(0, 2.3, 1.6); g.add(lab);
    return { g, mats };
  });
  const dcLink = [0, 1].map((k) => link(PART, V(0, 3, -4), V(-4 + k * 8, 1.6, -11), k ? C.green : C.blue, 1.6, 8));
  const partLight = new THREE.PointLight(0xbfd8ff, 80, 50, 1.1); partLight.position.set(0, 10, 12); PART.add(partLight);

  const sets = [INBOX, REQ, ARCH, TOWER, PART];

  // ============ Camera
  const { camera, shot } = createCamera(36, W / H);
  const S = (target: XYZ, dir: XYZ, width: number): Pose => shot(target, dir, width);
  const cut = (at: number, pose: Pose): Move => [at, at, pose];
  const go = (from: number, to: number, pose: Pose, ease = inOut): Move => [from, to, pose, ease];
  const lin = (n: number) => clamp(n);
  const TOP = (x: number, z: number, width: number, tilt = .75, side = 1): Pose => S([x + side * width * .17, .4, z], [0, tilt, 1], width);
  const track = poseTrack([
    cut(0, S([0, 2.6, 0], [0, .05, 1], 11)),
    go(0, c.subject, S([0, 2.6, 0], [0, .04, 1], 10), lin),
    go(c.subject, c.subject + .8, S([.3, 3.6, 0], [0, .02, 1], 6.5)),
    go(c.inside, c.inside + .6, S([.6, 3.3, 0], [0, .02, 1], 6.0)),
    go(c.hbo2, c.hbo2 + .8, S([0, 2.6, 0], [0, .05, 1], 11)),
    go(c.reach, c.weak, S([0, 3, 0], [.2, .35, 1], 24), lin),
    cut(c.intro, S([0, 2.7, 1], [0, .25, 1], 15)),
    go(c.req1, c.req1 + 1, S([0, 1.7, 0], [0, .2, 1], 12.5)),
    go(c.req2, c.req2 + .8, S([-4.3, 1.4, 4.6], [0, .2, 1], 9)),
    go(c.req3, c.req3 + .8, S([7.6, 2.3, 3.4], [-.35, .1, 1], 8.6)),
    go(c.req4, c.req4 + .8, S([0, 1.7, 1], [0, .25, 1], 15)),
    cut(c.prov1, TOP(7.5, -1, 17, .75, -1)),
    go(c.apns, c.fcm + .5, TOP(9.5, -3, 12, .55, -1)),
    go(c.prov2, c.prov2 + .8, TOP(7.5, -2.5, 17, .6, -1)),
    go(c.prov3, c.prov3 + .7, TOP(5.5, -2.5, 12, .5, -1)),
    go(c.prov4, c.prov4 + .7, TOP(4.5, -1.5, 13, .55, -1)),
    go(c.prov5, c.prov5 + .8, TOP(8, -.5, 18, .65, -1)),
    cut(c.naive1, TOP(-3, -.5, 27, .7)),
    go(c.naive2, c.campaign + .4, TOP(-3.5, 0, 22, .65), lin),
    cut(c.api, TOP(-13, 0, 12, .6)),
    go(c.auth, c.auth + .6, TOP(-11.5, 0, 9, .5)),
    go(c.enrich, c.enrich + .7, TOP(-10.5, -3.5, 11, .8)),
    go(c.rules, c.rules + .7, TOP(-7.5, 0, 12, .6)),
    go(c.queue, c.queue + .8, TOP(-2.5, 0, 15, .7)),
    go(c.decouple, c.netflix, TOP(1.5, 0, 22, .75), lin),
    go(c.netflix, c.netflix + .6, TOP(-1, -2, 13, .7)),
    go(c.workers, c.workers + .7, TOP(3.5, 0, 13, .7)),
    go(c.log, c.log + .7, TOP(1.5, 4.8, 15, .95)),
    cut(c.retry, TOP(6, 0, 13, .55)),
    go(c.backoff, c.backoff + .7, TOP(6, 0, 12, .55)),
    go(c.dlq, c.dlq + .7, TOP(3.6, 6.4, 12, 1.0)),
    go(c.dupes, c.dupes + .7, TOP(11, -2.4, 9, .45)),
    go(c.idem, c.idem + .7, TOP(3.5, -4.5, 12, .85)),
    go(c.stale, c.stale + .7, TOP(1, -2, 14, .7)),
    cut(c.rights, S([-3, 3, 0], [0, .25, 1], 15)),
    go(c.caps, c.caps + .7, S([1.4, 2.4, .5], [-.1, .2, 1], 12)),
    go(c.safety, c.safety + .8, S([7, 1.2, 0], [0, .3, 1], 13)),
    cut(c.track, TOP(6, 1.5, 18, .7)),
    cut(c.partition, S([1.4, 1.4, .6], [0, .62, 1], 19)),
    go(c.local, c.local + .6, S([3.2, 1.4, -.6], [0, .45, 1], 19)),
    go(c.dc, c.dc + .9, S([0, 1, -12], [0, .55, 1], 16)),
    cut(c.recap1, TOP(-2, 0, 36, .75, -1)),
    go(c.recap1 + .3, c.recap2, TOP(-9, 0, 22, .7, -1), lin),
    go(c.recap2, c.logged, TOP(6, 1, 24, .7, -1), lin),
    go(c.logged, c.cta, TOP(-1, 0, 36, .8, -1)),
  ]);
  let lastPose = track(0);

  const after = (k: string, d = 0) => (t: number) => t >= c[k] + d;
  const between = (a: string, b: string) => (t: number) => t >= c[a] && t < c[b];

  function apply(t: number) {
    const idx = notifySet(c, t);
    sets.forEach((s, i) => { s.visible = i === idx; });
    (scene.background as THREE.Color).setHex(C.bg); (scene.fog as THREE.Fog).color.setHex(C.bg);
    key.intensity = 1.2; hemi.intensity = .55; rim.intensity = 1.2; scene.environmentIntensity = .35;

    if (idx === 0) {
      drawInbox(t >= c.inside - .2 && t < c.hbo2 + .6 ? "open" : "list");
      const spread = span(t, c.reach, Math.max(1, c.weak - c.reach));
      envs.forEach((s, i) => {
        const u = s.userData as { a: number; r: number; y: number; d: number };
        const k = clamp(spread * 1.4 - u.d * .4);
        s.visible = k > 0;
        s.position.set(Math.cos(u.a + t * .2) * u.r * k, lerp(2.6, u.y, k), Math.sin(u.a + t * .2) * u.r * k * .6 - 1);
        (s.material as THREE.SpriteMaterial).color.setHex(t >= c.careless && i % 5 === 0 && t < c.weak ? 0xff6b5c : t >= c.weak && i % 4 === 0 ? 0x5a6b80 : 0xffffff);
      });
      mon.position.y = 2.6 + (spread > 0 ? -spread * .2 : 0);
    }

    if (idx === 1) {
      pushIcon.scr.set(t >= c.req1 + .4 ? "on" : "off");
      pushIcon.g.rotation.y = Math.sin(t * .8) * .25; smsBubble.rotation.y = Math.sin(t * .8 + 1) * .25; envelope.rotation.y = Math.sin(t * .8 + 2) * .25;
      smsDots.forEach((d, i) => { d.position.y = Math.max(0, Math.sin(t * 6 - i)) * .12; });
      teams.forEach(({ f, lab, item }, i) => {
        const on = t >= c.teams + i * .5; f.root.visible = lab.visible = t >= c.req2 - .1;
        f.r.upper.rotation.x = on ? -1.2 : 0;
        const k = out(span(t, c.teams + i * .5, .9));
        item.visible = on && t < c.req4;
        item.position.set(lerp(-6.5 + i * 2.2, [-4, 0, 4][i], k), lerp(1.8, 3.6, k), lerp(4.6, .3, k));
      });
      clockP.mesh.visible = t >= c.scheduled && t < c.req4; clockP.set((t * 3).toFixed(1));
      settings.mesh.visible = t >= c.req3 - .2 && t < c.req4; settings.set(t >= c.req3 + 1.2 ? "off" : "on");
    }

    if (idx === 2) {
      const ch = t < c.naive1 ? "prov" : t < c.api ? "naive" : t < c.retry ? "arch" : t < c.rights ? "rel" : "full";
      const isProv = ch === "prov", isNaive = ch === "naive";
      const show = (n: Node | { g: THREE.Object3D }, on: boolean) => { n.g.visible = on; };
      // providers and devices are on screen from chapter 2 onward
      [apns, fcm, smsGw, mailSvc].forEach((p, i) => { show(p, isProv ? (i < 2 || t >= c.prov5) : true); });
      [iphone, android, smsPhone, laptopD].forEach((d, i) => { show(d, isProv ? (i < 2 || t >= c.prov5) : true); d.scr.set(t > c.notify || !isProv ? (ch === "rel" && i === 1 && t >= c.twice && t < c.idem ? "dup" : "on") : "off"); });
      show(backend, isProv); backend.setState(t >= c.backend && isProv ? "on" : "idle", t);
      teamN.forEach((n) => show(n, !isProv)); show(naiveSrv, isNaive);
      const archOn = !isProv && !isNaive;
      const builtAt = (k: string) => archOn && t >= c[k] - .1;
      show(svc, archOn); gate.visible = builtAt("auth");
      show(cacheN, builtAt("enrich")); show(dbN, builtAt("enrich"));
      show(rulesN, builtAt("rules"));
      [qPush, qSms, qMail].forEach((q) => { q.g.visible = builtAt("queue"); });
      qPushHi.g.visible = builtAt("netflix");
      workerPods.forEach((pods, j) => pods.forEach((p, i) => { p.g.visible = builtAt("workers") && (i < 2 || t >= c.spike + .3 + j * .1); }));
      workerLab.forEach((m) => { m.visible = builtAt("workers"); });
      show(logN, builtAt("log")); show(dlqN, archOn && t >= c.replay - .2); show(dedupN, archOn && t >= c.idem);
      // states
      const emailSlow = (ch === "arch" && t >= c.emailslow && t < c.netflix) || (isNaive && t >= c.slow);
      mailSvc.setState(emailSlow ? "warn" : "idle", t);
      const retrying = ch === "rel" && t >= c.retry && t < c.dlq;
      fcm.setState(retrying ? (t < c.backoff ? "bad" : "warn") : "idle", t);
      naiveSrv.setState(isNaive && t >= c.crash && t < c.slow ? "bad" : isNaive ? "on" : "idle", t);
      svc.setState(t >= c.api && t < c.enrich ? "on" : "idle", t);
      cacheN.setState(t >= c.cache && t < c.rules ? "on" : "idle", t);
      rulesN.setState(t >= c.rules && t < c.queue ? "on" : "idle", t);
      dlqN.setState(t >= c.replay && t < c.dupes ? "on" : "idle", t);
      dedupN.setState(t >= c.skip && t < c.stale ? "on" : "idle", t);
      logN.setState((t >= c.log && t < c.retry) || (t >= c.opens && t < c.partition) ? "on" : "idle", t);
      teamN.forEach((n, i) => n.setState(t >= c.ratelimit && t < c.enrich && i === 2 ? "warn" : "idle", t));
      // links
      const flowAll = archOn;
      L.team.forEach((l, i) => l.show(archOn, t, i === 2 && t >= c.ratelimit && t < c.enrich ? 1.4 : .6, i === 2 && t >= c.ratelimit && t < c.enrich ? C.red : undefined));
      L.cache.show(builtAt("enrich"), t, .8, undefined, t < c.rules + 2 || ch !== "arch"); L.db.show(builtAt("enrich"), t, .4);
      L.rules.show(builtAt("rules"), t);
      L.q.forEach((l) => l.show(builtAt("queue"), t)); L.qHi.show(builtAt("netflix"), t, 1.2);
      L.w.forEach((l, j) => l.show(builtAt("workers"), t, j === 2 && emailSlow ? .15 : .6));
      L.prov.forEach((l, i) => l.show(builtAt("workers"), t, i === 3 && emailSlow ? .12 : i === 1 && retrying ? 1.6 : .6, i === 1 && retrying ? C.red : undefined, !(i === 1 && retrying && t >= c.backoff && Math.floor((t - c.backoff) * 1.2) % 2 === 1)));
      L.dev.forEach((l) => l.show(!isNaive && (isProv ? t >= c.notify : flowAll && t >= c.workers), t, .7));
      L.backendP.forEach((l, i) => l.show(isProv && t >= c.notify && (i < 2 || t >= c.prov5), t, .7));
      L.tokenUp.show(isProv && t >= c.token && t < c.prov3, t, .8, undefined, true);
      L.naiveIn.forEach((l) => l.show(isNaive, t, .5)); L.naiveOut.forEach((l, i) => l.show(isNaive && !(t >= c.crash && t < c.slow), t, i === 3 && t >= c.slow ? .1 : .5, i === 3 && t >= c.slow ? C.amber : undefined));
      L.log.show(builtAt("log"), t, .5); L.dlq.show(archOn && t >= c.replay && t < c.dupes + 2, t, .5);
      L.dedup.show(archOn && t >= c.idem, t, .9, undefined, true, Math.floor(t * 2) % 2 === 0);
      L.feedback.forEach((l) => l.show(ch === "full" && t >= c.track && t < c.partition, t, .5, C.green, true, false));
      // queues fill: email queue grows when the email provider is slow
      qPush.set(builtAt("queue") ? 5 : 0, t); qSms.set(builtAt("queue") ? 4 : 0, t);
      qMail.set(builtAt("queue") ? (emailSlow ? 5 + Math.floor(span(t, c.emailslow, 3) * 7) : 4) : 0, t, !emailSlow);
      qPushHi.set(builtAt("netflix") ? 2 : 0, t);
      // provider chapter props
      payload.visible = isProv && t >= c.kb - .1 && t < c.prov4; payload.position.set(5.2, 0, -3.1 + Math.sin(t * 1.5) * .1);
      payloadBox.scale.setScalar(1 + Math.sin(t * 4) * .03);
      prio.mesh.visible = isProv && t >= c.priority && t < c.prov4; prio.set(t >= c.high && Math.floor((t - c.high) / 1.4) % 2 === 0 ? "high" : "normal");
      prio.mesh.position.set(5.4, 2.6, -1.4);
      const tokOn = isProv && t >= c.prov4 - .1 && t < c.prov5;
      tokens.forEach((p, i) => {
        p.mesh.visible = tokOn; p.mesh.position.set(2.2 - 1.4 + i * .7, 2.1 + (i % 2) * .55, 0);
        const age = span(t, c.month, 2.2);
        p.set(t >= c.unreg + .4 && i === 3 ? "gone" : i === 3 && age > .6 ? "expired" : i >= 2 && age > .3 ? "stale" : "fresh");
      });
      tokenAge.mesh.visible = tokOn; tokenAge.set(t >= c.unreg ? "UNREGISTERED → delete" : t >= c.month + 1.3 ? "270 days → expired" : t >= c.month ? "1 month → stale" : "device tokens");
      tokenAge.mesh.position.set(2.2, 3.4, 0);
      // travelling request cubes
      reqCubes.forEach((m, i) => {
        let vis = false; const u = (t * .45 + i / reqCubes.length) % 1;
        if (isNaive) { // single-file line into the one server
          vis = !(t >= c.crash && t < c.slow); const team = teamN[i % 3];
          const from = P(team, .5).add(V(1, 0, 0)), to = P(naiveSrv, .7).add(V(-1.3, 0, 0));
          const k = t >= c.slow ? Math.min(u, .85 - (i % 10) * .06) : u;
          m.position.lerpVectors(from, to, k);
          (m.material as THREE.MeshStandardMaterial).emissive.setHex(i % 7 === 0 ? C.red : [C.blue, C.pink, C.amber][i % 3]);
          if (t >= c.campaign) { vis = true; m.position.lerpVectors(V(-16, .5, -3 + (i % 8) * .8), to, Math.min(u * 1.6, 1)); }
        }
        m.visible = vis;
      });
    }

    if (idx === 3) {
      beacon.visible = true; (beacon.material as THREE.SpriteMaterial).opacity = .5 + Math.sin(t * 5) * .3;
      planes.forEach((g, i) => { const a = t * .4 + i / planes.length * Math.PI * 2, r = 3.2 + (i % 2) * .9; g.position.set(Math.cos(a) * r, 3.4 + Math.sin(t + i) * .3, Math.sin(a) * r * .7); g.rotation.y = -a; g.visible = t < c.safety; });
      const capsOn = t >= c.caps && t < c.safety;
      capMeter.mesh.visible = capsOn; capMeter.set(String(Math.min(6, Math.floor(span(t, c.caps, 1.6) * 6))));
      const dk = span(t, c.digest, 1.0);
      digestEnvs.forEach((s, i) => { s.visible = capsOn && t >= c.digest - .1 && dk < 1; s.position.set(lerp(1.2 + i * .6, 2.6, dk), lerp(1.2 + (i % 2) * .5, 1.5, dk), 2); });
      digest.visible = capsOn && dk >= 1; digest.position.set(2.6, 1.5, 2.1);
      const safe = t >= c.safety;
      fences.forEach((g) => { g.visible = safe; }); wall.visible = safe; keyLab.visible = t >= c.approval;
      (wall.material as THREE.MeshStandardMaterial).emissiveIntensity = .4 + Math.sin(t * 6) * .2;
    }

    if (idx === 4) {
      const partOn = t < c.dc;
      procs.forEach((p) => { p.g.visible = partOn; p.setState("on", t); });
      users.forEach((m) => {
        const home = m.userData.home as THREE.Vector3, k = m.userData.k as number;
        const go2 = span(t, c.member, 1.2);
        const target = V(-4.5 + k * 3, 1.0, -1);
        m.visible = partOn; m.position.copy(home.clone().lerp(target, inOut(go2) * ((Math.sin(t * 2 + home.x) + 1) / 2 * .9)));
        (m.material as THREE.MeshStandardMaterial).emissive.setHex(t >= c.partition + .6 ? [C.blue, C.green, C.amber, C.pink][k] : 0x8aa0bd);
      });
      remote.g.visible = partOn && t >= c.local - .2;
      localTag.mesh.visible = partOn && t >= c.local - .2; localTag.set(Math.floor((t - c.local) / 1.3) % 2 === 0 ? "local" : "remote");
      localTag.mesh.position.set(Math.floor((t - c.local) / 1.3) % 2 === 0 ? -4.5 : 8.2, 2.6, -.4);
      const dcOn = t >= c.dc;
      const failed = t >= c.fail + .3;
      dcs.forEach((d, k) => { d.g.visible = dcOn; d.mats.forEach((m) => { m.emissive.setHex(k === 0 && failed ? C.red : k ? C.green : C.blue); m.emissiveIntensity = k === 0 && failed ? .5 + Math.sin(t * 9) * .2 : .35; }); });
      dcLink.forEach((l, k) => l.show(dcOn, t, .8, k === 0 && failed ? C.red : undefined, !(k === 0 && failed)));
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
  void after; void between; void mannequin;
  return { draw, dispose: studio.dispose };
}
