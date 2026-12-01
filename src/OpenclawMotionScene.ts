import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  type MotionScene, type Move, type Pose, type XYZ, blurredDraw, canvasTexture, clamp, createCamera, createStudio,
  inOut, lerp, out, poseSpeed, poseTrack, seeded, shadowed, span, standard,
} from "./motion/core";
import { type OpenclawCues, revealSteps } from "./openclawMotionModel";
import { bubble, chatHeader, font, glossy, glow, holdPhone, mannequin, phoneBody, plate, pulse, rr, screenCanvas, waveBubble, wrap } from "./motion/kit";

const INK = "#11181d", RED = "#e2483b", GREEN = "#1fae6a", GOLD = "#ffc46b", CREAM = "#f6efe1", SLATE = "#5d7a8c";
/** One studio-sized set per story moment; only the active one is visible. */
export function createOpenclawScene(output: HTMLCanvasElement, c: OpenclawCues): MotionScene {
  const studio = createStudio(output);
  const { scene, key, hemi, rim } = studio;
  studio.mood(1);
  const floor = scene.children.find((o) => o instanceof THREE.Mesh && o.material === studio.tableMaterial) as THREE.Mesh;
  const wall = scene.children.find((o) => o instanceof THREE.Mesh && o.material === studio.wallMaterial) as THREE.Mesh;
  scene.fog = new THREE.Fog(0x0b1016, 12, 42);
  const set = () => { const g = new THREE.Group(); scene.add(g); return g; };

  // ---------- 1 · Stopwatch on a desk (cold open, and again for the loop at the end)
  const WATCH = set();
  const watchBody = new THREE.Group(); watchBody.position.set(0, 1.25, 0); WATCH.add(watchBody);
  const metal = new THREE.MeshStandardMaterial({ color: 0xc9ced2, roughness: .18, metalness: .95 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.95, .11, 24, 72), metal);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, .2, 72), new THREE.MeshStandardMaterial({ color: 0x1b2328, roughness: .4, metalness: .5 }));
  back.rotation.x = Math.PI / 2; back.position.z = -.08;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(.11, .13, .26, 24), metal); crown.position.y = 1.18;
  const crownTop = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .1, 24), metal); crownTop.position.y = 1.33;
  const face = plate(1.84, 1.84, (ctx, w, h) => {
    ctx.fillStyle = "#f4efe4"; ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); ctx.fill();
    ctx.translate(w / 2, h / 2);
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2, big = i % 5 === 0;
      ctx.strokeStyle = big ? INK : "#7d8a90"; ctx.lineWidth = big ? 7 : 3;
      ctx.beginPath(); ctx.moveTo(Math.sin(a) * w * .43, -Math.cos(a) * w * .43); ctx.lineTo(Math.sin(a) * w * (big ? .37 : .4), -Math.cos(a) * w * (big ? .37 : .4)); ctx.stroke();
    }
    ctx.fillStyle = INK; ctx.font = font(700, 44); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    [0, 15, 45].forEach((m) => { const a = m / 60 * Math.PI * 2; ctx.fillText(String(m === 0 ? 60 : m), Math.sin(a) * w * .3, -Math.cos(a) * w * .3); });
    ctx.fillStyle = RED; ctx.font = font(700, 22); ctx.fillText("MINUTES", 0, w * .13);
  });
  face.mesh.position.z = .03;
  const hand = new THREE.Group(); hand.position.z = .06;
  const needle = new THREE.Mesh(new THREE.BoxGeometry(.035, .78, .02), new THREE.MeshBasicMaterial({ color: 0xe2483b })); needle.position.y = .3;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .05, 20), new THREE.MeshBasicMaterial({ color: 0x11181d })); hub.rotation.x = Math.PI / 2;
  hand.add(needle, hub);
  const readout = canvasTexture(420, 110, () => undefined);
  const readMesh = new THREE.Mesh(new THREE.PlaneGeometry(.62, .16), new THREE.MeshBasicMaterial({ map: readout.texture, transparent: true }));
  readMesh.position.set(0, -.5, .055);
  let readLast = "";
  const setReadout = (minutes: number) => {
    const m = Math.min(60, minutes), text = `${String(Math.floor(m / 60)).padStart(1, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}:${String(Math.floor(m * 60 % 60)).padStart(2, "0")}`;
    if (text === readLast) return; readLast = text;
    const { ctx, canvas } = readout;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#11181d"; rr(ctx, 0, 0, canvas.width, canvas.height, 22); ctx.fill();
    ctx.fillStyle = m >= 60 ? "#ff6b5c" : "#7fffc4"; ctx.font = font(700, 74, "'JetBrains Mono', ui-monospace, monospace"); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4); readout.texture.needsUpdate = true;
  };
  watchBody.add(back, ring, crown, crownTop, face.mesh, hand, readMesh);
  shadowed(watchBody);
  const watchGlow = glow(5, 0xff5a3c); watchGlow.position.set(0, 1.25, -.4); WATCH.add(watchGlow);
  const deskLamp = new THREE.PointLight(0xffb27a, 30, 8, 1.6); deskLamp.position.set(-1.6, 3, 2); WATCH.add(deskLamp);
  const coolFill = new THREE.PointLight(0x5fa8ff, 18, 9, 1.6); coolFill.position.set(2.4, 2.2, 1.2); WATCH.add(coolFill);
  const newsScreen = screenCanvas((ctx, w, h, mode) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#1a2a44"); g.addColorStop(1, "#0b1220");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = font(600, 120); ctx.fillText("9:41", w / 2, 250);
    ctx.font = font(500, 30, "Inter, sans-serif"); ctx.globalAlpha = .7; ctx.fillText("Sunday, 15 February", w / 2, 300); ctx.globalAlpha = 1;
    if (mode === "news") {
      ctx.fillStyle = "#ffffffe6"; rr(ctx, 26, 380, w - 52, 230, 30); ctx.fill();
      ctx.textAlign = "left"; ctx.fillStyle = RED; ctx.font = font(700, 26); ctx.fillText("TECH NEWS · NOW", 56, 432);
      ctx.fillStyle = INK; ctx.font = font(700, 38); wrap(ctx, "OpenAI hires OpenClaw creator Peter Steinberger", 56, 486, w - 112, 46);
    }
  });
  const newsPhone = phoneBody(newsScreen.texture, .9);
  newsPhone.group.position.set(1.55, .04, 1.0); newsPhone.group.rotation.set(-Math.PI / 2, 0, -.35);
  WATCH.add(newsPhone.group);

  // ---------- 2 · GitHub star towers
  const STARS = set();
  const tower = (x: number, color: number, label: string) => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: .35, metalness: .2, emissive: color, emissiveIntensity: .25 });
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1, 1.1, 4, .06), mat);
    mesh.position.set(x, .5, 0); mesh.castShadow = true; STARS.add(mesh);
    const base = plate(1.6, .3, (ctx, w, h) => { ctx.fillStyle = "#ffffff"; ctx.font = font(700, 40); ctx.textAlign = "center"; ctx.fillText(label, w / 2, h / 2 + 14); });
    base.mesh.position.set(x, .2, .62); STARS.add(base.mesh);
    const counter = canvasTexture(560, 150, () => undefined);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(1.86, .5), new THREE.MeshBasicMaterial({ map: counter.texture, transparent: true, depthWrite: false }));
    STARS.add(top);
    let last = "";
    const write = (value: number, hot: boolean) => {
      const text = `★ ${Math.round(value).toLocaleString("en-IN")}`;
      if (text + hot === last) return; last = text + hot;
      counter.ctx.clearRect(0, 0, 560, 150);
      counter.ctx.fillStyle = hot ? GOLD : "#d7e2e8"; counter.ctx.font = font(700, 86); counter.ctx.textAlign = "center"; counter.ctx.fillText(text, 280, 105);
      counter.texture.needsUpdate = true;
    };
    return { mesh, mat, top, write };
  };
  const ocTower = tower(-.95, 0xe2483b, "openclaw"), lxTower = tower(.95, 0x5d7a8c, "linux");
  const grid = new THREE.GridHelper(30, 60, 0x2a3c48, 0x18242c); grid.position.y = .005; STARS.add(grid);
  const starGlow = glow(3.2, 0xffb35c); STARS.add(starGlow);
  const starLight = new THREE.PointLight(0xff8a5c, 26, 10, 1.5); starLight.position.set(-1.5, 3.5, 2.5); STARS.add(starLight);
  const starCool = new THREE.PointLight(0x6aa9ff, 16, 10, 1.5); starCool.position.set(2.5, 2.5, 2); STARS.add(starCool);

  // ---------- 3 · Peter at his desk: 13 years, then gone
  const PETER = set();
  const desk = new THREE.Mesh(new RoundedBoxGeometry(2.2, .08, 1.0, 3, .03), standard(0x3a2f28, .55)); desk.position.set(0, .78, 0);
  const legsGeo = new THREE.BoxGeometry(.06, .78, .06);
  [[-1, -.42], [1, -.42], [-1, .42], [1, .42]].forEach(([x, z]) => { const leg = new THREE.Mesh(legsGeo, standard(0x2a221d)); leg.position.set(x, .39, z); PETER.add(leg); });
  const chairSeat = new THREE.Mesh(new RoundedBoxGeometry(.6, .08, .55, 3, .03), standard(0x22282c, .5)); chairSeat.position.set(0, .5, .95);
  const chairBack = new THREE.Mesh(new RoundedBoxGeometry(.6, .7, .07, 3, .03), standard(0x22282c, .5)); chairBack.position.set(0, .9, 1.22);
  const chairPole = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .45, 12), standard(0x111111)); chairPole.position.set(0, .25, .95);
  PETER.add(desk, chairSeat, chairBack, chairPole);
  const laptop = new THREE.Group(); laptop.position.set(0, .82, -.05); PETER.add(laptop);
  const lapBase = new THREE.Mesh(new RoundedBoxGeometry(.9, .04, .6, 3, .015), new THREE.MeshStandardMaterial({ color: 0xb8bec4, roughness: .3, metalness: .8 }));
  const lid = new THREE.Group(); lid.position.set(0, .02, -.3); laptop.add(lapBase, lid);
  const lidShell = new THREE.Mesh(new RoundedBoxGeometry(.9, .6, .03, 3, .012), lapBase.material); lidShell.position.y = .3; lid.add(lidShell);
  const codeTex = plate(.84, .54, (ctx, w, h) => {
    ctx.fillStyle = "#0d1418"; ctx.fillRect(0, 0, w, h);
    const rand = seeded(9), cols = ["#7fffc4", "#ffc46b", "#8fb8ff", "#e9eef0"];
    for (let i = 0; i < 12; i++) { ctx.fillStyle = cols[i % 4]; ctx.fillRect(16 + (i % 3) * 18, 14 + i * 11, 40 + rand() * 130, 6); }
  });
  codeTex.mesh.position.set(0, .3, .017); lid.add(codeTex.mesh);
  const screenGlow = new THREE.PointLight(0x7fd8ff, 5, 3, 1.5); screenGlow.position.set(0, 1.3, .3); PETER.add(screenGlow);
  const peter = mannequin(0x4f86e8);
  peter.root.position.set(0, 0, .95); peter.root.rotation.y = Math.PI;
  peter.hips.position.y = .58;
  peter.rl.upper.rotation.x = peter.ll.upper.rotation.x = -1.5; peter.rl.lower.rotation.x = peter.ll.lower.rotation.x = 1.5;
  PETER.add(peter.root);
  peter.mat.transparent = true;
  const calendar = plate(1.2, .8, () => undefined, false);
  const calTex = canvasTexture(600, 400, () => undefined);
  (calendar.mesh.material as THREE.MeshStandardMaterial).map = calTex.texture;
  calendar.mesh.position.set(-1.6, 2.0, -1.2); calendar.mesh.rotation.y = .35; PETER.add(calendar.mesh);
  let calLast = -1;
  const setCalendar = (years: number, gone: boolean) => {
    const key = gone ? 99 : Math.round(years);
    if (key === calLast) return; calLast = key;
    const ctx = calTex.ctx; ctx.fillStyle = "#f4efe4"; ctx.fillRect(0, 0, 600, 400);
    ctx.fillStyle = gone ? "#5d6a70" : RED; ctx.fillRect(0, 0, 600, 90);
    ctx.fillStyle = "#fff"; ctx.font = font(700, 50); ctx.textAlign = "center"; ctx.fillText(gone ? "BREAK" : "PSPDFKit", 300, 64);
    ctx.fillStyle = INK; ctx.font = font(700, 200); ctx.fillText(gone ? "3" : String(key), 300, 300);
    ctx.font = font(600, 44); ctx.fillText("SAAL", 300, 370); calTex.texture.needsUpdate = true;
  };
  const deskLight = new THREE.SpotLight(0xffd2a0, 60, 9, .55, .6, 1.4); deskLight.position.set(1.4, 4, 2); deskLight.target = desk; PETER.add(deskLight);
  const dust = new THREE.Group(); PETER.add(dust);
  const dustRand = seeded(23);
  for (let i = 0; i < 40; i++) { const g = glow(.12, 0x8fb8ff); g.position.set((dustRand() - .5) * .8, .7 + dustRand() * 1.1, .95 + (dustRand() - .5) * .5); g.userData.v = .2 + dustRand() * .5; dust.add(g); }

  // ---------- 4 · The hack: chat phone → laptop terminal → back
  const HACK = set();
  const chat = screenCanvas((ctx, w, _h, mode) => {
    chatHeader(ctx, w, "Clawd");
    let y = 170;
    y = bubble(ctx, w, y, "kal Vienna ka weather?", true);
    if (mode !== "sent") y = bubble(ctx, w, y, "Kal 14°C, halke baadal. Jacket le lena 🧥", false);
  });
  const hackPhone = phoneBody(chat.texture, 1.15);
  hackPhone.group.position.set(-1.45, 1.25, 0); hackPhone.group.rotation.y = .32; HACK.add(hackPhone.group);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(.35, .45, .25, 30), standard(0x1c2328, .4)); stand.position.set(-1.45, .12, 0); HACK.add(stand);
  const term = canvasTexture(700, 450, () => undefined);
  let termLast = -1;
  const setTerm = (lines: number) => {
    const n = Math.floor(lines); if (n === termLast) return; termLast = n;
    const ctx = term.ctx; ctx.fillStyle = "#0b1114"; ctx.fillRect(0, 0, 700, 450);
    ctx.fillStyle = "#2a3439"; ctx.fillRect(0, 0, 700, 40);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(26 + i * 26, 20, 8, 0, Math.PI * 2); ctx.fill(); });
    const rows: [string, string][] = [["$ claude -p \"kal Vienna ka weather?\"", "#7fffc4"], ["● Searching the web…", "#8fb8ff"], ["● Reading forecast…", "#8fb8ff"], ["✓ Kal 14°C, halke baadal.", "#ffc46b"]];
    ctx.font = font(500, 30, "'JetBrains Mono', ui-monospace, monospace");
    rows.slice(0, n).forEach(([text, col], i) => { ctx.fillStyle = col; ctx.fillText(text, 24, 92 + i * 52); });
    term.texture.needsUpdate = true;
  };
  const hackLap = new THREE.Group(); hackLap.position.set(1.35, .05, -.1); hackLap.rotation.y = -.35; HACK.add(hackLap);
  const hb = new THREE.Mesh(new RoundedBoxGeometry(1.7, .07, 1.15, 3, .02), lapBase.material);
  const hlid = new THREE.Group(); hlid.position.set(0, .035, -.57); hlid.rotation.x = -.18;
  const hls = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.1, .05, 3, .02), lapBase.material); hls.position.y = .55;
  const hscreen = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 1.0), new THREE.MeshBasicMaterial({ map: term.texture, toneMapped: false })); hscreen.position.set(0, .55, .027);
  hlid.add(hls, hscreen); hackLap.add(hb, hlid); shadowed(hackLap);
  const label = (text: string, color: string) => plate(1.6, .26, (ctx, w, h) => { ctx.fillStyle = color; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 40); ctx.textAlign = "center"; ctx.fillText(text, w / 2, h / 2 + 14); }).mesh;
  const waLabel = label("WhatsApp", "#128c5e"); waLabel.position.set(-1.45, 2.55, .1); HACK.add(waLabel);
  const ccLabel = label("Claude Code", "#c8643c"); ccLabel.position.set(1.35, 1.6, .2); HACK.add(ccLabel);
  const arc = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-1.2, 1.9, .2), new THREE.Vector3(0, 3.0, .4), new THREE.Vector3(1.2, 1.0, .1));
  const arcLine = new THREE.Mesh(new THREE.TubeGeometry(arc, 60, .015, 8), new THREE.MeshBasicMaterial({ color: 0x7fffc4, transparent: true, opacity: .35 }));
  HACK.add(arcLine);
  const msgOut = plate(.9, .3, (ctx, w, h) => { ctx.fillStyle = "#1f6f4f"; rr(ctx, 0, 0, w, h, 30); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(600, 34, "Inter, sans-serif"); ctx.textAlign = "center"; ctx.fillText("💬 message", w / 2, h / 2 + 12); }).mesh;
  const msgBack = plate(.9, .3, (ctx, w, h) => { ctx.fillStyle = "#c8643c"; rr(ctx, 0, 0, w, h, 30); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(600, 34, "Inter, sans-serif"); ctx.textAlign = "center"; ctx.fillText("✓ jawab", w / 2, h / 2 + 12); }).mesh;
  HACK.add(msgOut, msgBack);
  const hackGlowA = glow(2.6, 0x1fae6a); hackGlowA.position.set(-1.45, 1.25, -.5);
  const hackGlowB = glow(3, 0xc8643c); hackGlowB.position.set(1.35, .9, -.8);
  HACK.add(hackGlowA, hackGlowB);
  const hackLight = new THREE.PointLight(0x7fd8ff, 14, 8, 1.5); hackLight.position.set(0, 3, 2.5); HACK.add(hackLight);

  // ---------- 5 · Marrakesh at night: walking, voice note
  const STREET = set();
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x5a3422, roughness: .9 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 60), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.z = -10; ground.receiveShadow = true; STREET.add(ground);
  const archShape = new THREE.Shape(); archShape.moveTo(-1.6, 0); archShape.lineTo(1.6, 0); archShape.lineTo(1.6, 4.6); archShape.lineTo(-1.6, 4.6); archShape.lineTo(-1.6, 0);
  const hole = new THREE.Path(); hole.moveTo(-.85, 0); hole.lineTo(-.85, 2.2); hole.absarc(0, 2.2, .85, Math.PI, 0, true); hole.lineTo(.85, 0); hole.lineTo(-.85, 0);
  archShape.holes.push(hole);
  const archGeo = new THREE.ExtrudeGeometry(archShape, { depth: .5, bevelEnabled: false });
  const archMat = new THREE.MeshStandardMaterial({ color: 0xb4643c, roughness: .85 });
  const lanterns: THREE.Sprite[] = [];
  for (let i = 0; i < 7; i++) {
    for (const side of [-1, 1]) {
      const a = new THREE.Mesh(archGeo, archMat); a.position.set(side * 3.1, 0, 2 - i * 3.4); a.rotation.y = side * Math.PI / 2; a.castShadow = a.receiveShadow = true; STREET.add(a);
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(.16), new THREE.MeshBasicMaterial({ color: 0xffc070 }));
      lamp.position.set(side * 2.4, 3.1, .3 - i * 3.4); STREET.add(lamp);
      const g = glow(1.6, 0xff9a3c); g.position.copy(lamp.position); STREET.add(g); lanterns.push(g);
      if (i < 4) { const l = new THREE.PointLight(0xff9a50, 9, 6, 1.6); l.position.copy(lamp.position); STREET.add(l); }
    }
  }
  const walker = mannequin(0x4f86e8);
  STREET.add(walker.root);
  const voice = screenCanvas((ctx, w, _h, mode, n) => {
    chatHeader(ctx, w, "Clawd");
    let y = 170;
    y = bubble(ctx, w, y, "bot: abhi sirf text + images", false, 28);
    if (mode === "idle") return;
    y = waveBubble(ctx, w, y);
    if (mode === "typing") {
      ctx.fillStyle = "#253036"; rr(ctx, 24, y, 150, 74, 24); ctx.fill();
      [0, 1, 2].forEach((i) => { ctx.fillStyle = "#cfe3da"; ctx.globalAlpha = .4 + .6 * Math.max(0, Math.sin(n * 9 - i)); ctx.beginPath(); ctx.arc(64 + i * 34, y + 37, 10, 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;
    }
  });
  const walkPhone = phoneBody(voice.texture, .36);
  walker.r.hand.add(walkPhone.group); walkPhone.group.rotation.set(-1.45, Math.PI, 0); walkPhone.group.position.set(0, -.05, -.06);
  const audioX = plate(.9, .32, (ctx, w, h) => { ctx.fillStyle = "#e2483b"; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 40); ctx.textAlign = "center"; ctx.fillText("🎤 audio ✗", w / 2, h / 2 + 14); }).mesh;
  STREET.add(audioX);
  const moon = glow(6, 0x8fb8ff); moon.position.set(4, 9, -20); STREET.add(moon);

  // ---------- 6 · What the bot did on its own: four steps light up
  const PIPE = set();
  const stepLabels: [string, string][] = [["🎤 file", "no extension"], ["ffmpeg", "→ convert"], ["OpenAI API", "→ transcribe"], ["✓ reply", "sent"]];
  const steps = stepLabels.map(([title, sub], i) => {
    const g = new THREE.Group(); const x = -2.7 + i * 1.8; g.position.set(x, 0, -Math.abs(i - 1.5) * .5 + .4); PIPE.add(g);
    const mat = new THREE.MeshStandardMaterial({ color: 0x1b2730, roughness: .35, metalness: .3, emissive: 0x1fae6a, emissiveIntensity: 0 });
    const block = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1.0, .5, 4, .08), mat); block.position.y = .9; block.castShadow = true; g.add(block);
    const face2 = plate(1.3, .9, (ctx, w, h) => {
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = font(700, 58); ctx.fillText(title, w / 2, h / 2 - 4);
      ctx.font = font(500, 36, "Inter, sans-serif"); ctx.globalAlpha = .8; ctx.fillText(sub, w / 2, h / 2 + 52);
    });
    face2.mesh.position.set(0, .9, .26); g.add(face2.mesh);
    const halo = glow(2.4, 0x1fae6a); halo.position.set(0, .9, -.3); halo.material.opacity = 0; g.add(halo);
    return { g, mat, halo };
  });
  const pipeCurve = new THREE.CatmullRomCurve3(steps.map((s) => new THREE.Vector3(s.g.position.x, .9, s.g.position.z)));
  const pipeTube = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 120, .03, 8), new THREE.MeshBasicMaterial({ color: 0x7fffc4, transparent: true, opacity: .9 }));
  pipeTube.position.z = -.05; PIPE.add(pipeTube);
  const packet = glow(.9, 0x7fffc4); PIPE.add(packet);
  const pipeGrid = new THREE.GridHelper(30, 60, 0x1f3a33, 0x13211e); pipeGrid.position.y = .005; PIPE.add(pipeGrid);
  const noHands = plate(2.4, .36, (ctx, w, h) => { ctx.fillStyle = "#ffffff14"; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#cfe3da"; ctx.font = font(600, 46); ctx.textAlign = "center"; ctx.fillText("koi human nahi 🙅", w / 2, h / 2 + 16); }).mesh;
  noHands.position.set(0, 2.1, .2); PIPE.add(noHands);
  const pipeLight = new THREE.PointLight(0x7fffc4, 14, 10, 1.4); pipeLight.position.set(0, 3, 2.5); PIPE.add(pipeLight);

  // ---------- 7 · The lobster sheds its names
  const LOB = set();
  const lobster = new THREE.Group(); lobster.position.set(0, .9, 0); LOB.add(lobster);
  const shell = glossy(0xe2483b, .25);
  const segs = [.34, .3, .27, .23, .19, .15];
  segs.forEach((r, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), shell); s.scale.set(1, .78, .9); s.position.set(0, -i * .02, -.1 - i * .27); lobster.add(s); });
  const fan = new THREE.Group(); fan.position.set(0, -.12, -1.75); lobster.add(fan);
  [-.5, 0, .5].forEach((a) => { const f = new THREE.Mesh(new THREE.ConeGeometry(.16, .42, 4), shell); f.rotation.set(-Math.PI / 2, 0, 0); f.position.set(Math.sin(a) * .18, 0, -.15); f.rotation.y = a; f.scale.z = .3; fan.add(f); });
  const headL = new THREE.Mesh(new THREE.SphereGeometry(.3, 28, 18), shell); headL.scale.set(.95, .8, 1.25); headL.position.set(0, .04, .32); lobster.add(headL);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: .2 });
  [-1, 1].forEach((s) => {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .2, 8), shell); stalk.position.set(s * .12, .3, .52); stalk.rotation.x = .4; lobster.add(stalk);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.055, 14, 10), eyeMat); eye.position.set(s * .12, .4, .57); lobster.add(eye);
    const ant = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(s * .08, .15, .7), new THREE.Vector3(s * .5, .9, 1.1), new THREE.Vector3(s * 1.2, 1.1, .2)), 20, .012, 6), shell);
    lobster.add(ant);
  });
  const claws = [-1, 1].map((s) => {
    const armG = new THREE.Group(); armG.position.set(s * .25, 0, .45); lobster.add(armG);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .4, 6, 12), shell); upper.rotation.set(Math.PI / 2, 0, -s * .7); upper.position.set(s * .2, 0, .2); armG.add(upper);
    const clawG = new THREE.Group(); clawG.position.set(s * .45, .02, .55); armG.add(clawG);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16), shell); palm.scale.set(.8, .6, 1.3); clawG.add(palm);
    const top = new THREE.Mesh(new THREE.ConeGeometry(.11, .5, 16), shell); top.rotation.x = Math.PI / 2; top.position.set(s * .05, .05, .42); clawG.add(top);
    const pinG = new THREE.Group(); pinG.position.set(-s * .06, -.02, .2); clawG.add(pinG);
    const pin = new THREE.Mesh(new THREE.ConeGeometry(.08, .42, 16), shell); pin.rotation.x = Math.PI / 2; pin.position.z = .2; pinG.add(pin);
    return { clawG, pinG, s };
  });
  [-1, 1].forEach((s) => { for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.025, .35, 4, 8), shell); l.position.set(s * .32, -.2, .05 - i * .2); l.rotation.z = s * .9; lobster.add(l); } });
  shadowed(lobster);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, .3, 64), new THREE.MeshStandardMaterial({ color: 0x1a1214, roughness: .4, metalness: .3 })); pedestal.position.y = .15; pedestal.receiveShadow = true; LOB.add(pedestal);
  const tag = (text: string, color: string) => {
    const p = plate(2.2, .5, (ctx, w, h) => { ctx.fillStyle = color; rr(ctx, 0, 0, w, h, 30); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 76); ctx.textAlign = "center"; ctx.fillText(text, w / 2, h / 2 + 26); });
    p.mesh.position.set(0, 2.55, .3); LOB.add(p.mesh); return p.mesh;
  };
  const tags = [tag("Clawdbot", "#7a2a24"), tag("Moltbot", "#9a3a2c"), tag("OpenClaw", "#e2483b")];
  const mail = plate(1.7, .9, (ctx, w, h) => {
    ctx.fillStyle = "#f4efe4"; rr(ctx, 0, 0, w, h, 24); ctx.fill();
    ctx.strokeStyle = "#c9bfae"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w / 2, h * .55); ctx.lineTo(w, 0); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = font(700, 46); ctx.textAlign = "center"; ctx.fillText("From: Anthropic", w / 2, h - 70);
    ctx.fillStyle = RED; ctx.font = font(700, 40); ctx.fillText("\"Clawd\" ≈ \"Claude\"?", w / 2, h - 22);
  }).mesh;
  LOB.add(mail);
  const burst = new THREE.Group(); LOB.add(burst);
  const burstRand = seeded(77);
  for (let i = 0; i < 46; i++) {
    const s = glow(.3, i % 3 ? 0xffc46b : 0xff6b5c);
    const a = burstRand() * Math.PI * 2, e = burstRand() * 1.2 - .2;
    s.userData.dir = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e) + .5, Math.sin(a) * Math.cos(e)).multiplyScalar(1.2 + burstRand() * 2.4);
    burst.add(s);
  }
  const lobSpot = new THREE.SpotLight(0xfff0d8, 0, 12, .42, .5, 1.2); lobSpot.position.set(0, 7, 1.5); lobSpot.target = pedestal; LOB.add(lobSpot);
  const lobRim = new THREE.PointLight(0xff6b5c, 18, 8, 1.4); lobRim.position.set(-2, 2.5, -1.5); LOB.add(lobRim);
  const lobFill = new THREE.PointLight(0x6aa9ff, 10, 8, 1.4); lobFill.position.set(2.4, 2, 2.4); LOB.add(lobFill);
  const goldHalo = glow(5, 0xffc46b); goldHalo.position.set(0, 1.4, -1); LOB.add(goldHalo);

  // ---------- 8 · Chatbot vs agent
  const LESSON = set();
  const botScreen = screenCanvas((ctx, w, h, mode) => {
    chatHeader(ctx, w, "Chatbot", "#46525a");
    let y = 170;
    y = bubble(ctx, w, y, "deadline yaad dila do", true);
    bubble(ctx, w, y, "Main aapko steps bata sakta hoon: 1) Calendar kholiye 2) …", false, 28);
    if (mode === "x") { ctx.fillStyle = "#00000099"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = RED; ctx.font = font(700, 300); ctx.textAlign = "center"; ctx.fillText("✗", w / 2, h / 2 + 100); }
  });
  const agentScreen = screenCanvas((ctx, w, _h, _mode, n) => {
    chatHeader(ctx, w, "Agent 🦞");
    let y = bubble(ctx, w, 170, "deadline yaad dila do", true);
    const done = ["Mail padha ✓", "Deadline mili: Fri 11:59 PM ✓", "Calendar mein daala ✓", "Reminder set ✓"];
    done.slice(0, Math.floor(n)).forEach((line) => { y = bubble(ctx, w, y, line, false, 28); });
  });
  const botPhone = phoneBody(botScreen.texture, 1.2); botPhone.group.position.set(-1.05, 1.3, 0); botPhone.group.rotation.y = .22;
  const agentPhone = phoneBody(agentScreen.texture, 1.2); agentPhone.group.position.set(1.05, 1.3, 0); agentPhone.group.rotation.y = -.22;
  LESSON.add(botPhone.group, agentPhone.group);
  const agentGlow = glow(4, 0x1fae6a); agentGlow.position.set(1.05, 1.3, -.6); LESSON.add(agentGlow);
  const botGlow = glow(4, 0xe2483b); botGlow.position.set(-1.05, 1.3, -.6); LESSON.add(botGlow);
  const lessonLight = new THREE.PointLight(0xbfd8ff, 16, 9, 1.4); lessonLight.position.set(0, 3, 3); LESSON.add(lessonLight);

  // ---------- 9 · Five projects on one hero phone (and the permissions warning)
  const PROJ = set();
  const projScreen = screenCanvas((ctx, w, h, mode, n) => {
    if (mode === "p1") {
      chatHeader(ctx, w, "College Agent");
      let y = bubble(ctx, w, 170, "📧 3 naye mails padhe", false, 28);
      y = bubble(ctx, w, y, "⚠️ DBMS assignment: kal 11:59 PM", false, 30);
      if (n > .4) bubble(ctx, w, y, "Reminder set kar diya ⏰", false, 28);
    } else if (mode === "p2") {
      chatHeader(ctx, w, "Kharcha Bot");
      let y = waveBubble(ctx, w, 170);
      y = bubble(ctx, w, y, "\"Chai 20, auto 80\"", true, 28);
      ctx.fillStyle = "#f4f7f5"; rr(ctx, 24, y, w - 48, 300, 20); ctx.fill();
      const rows = [["Item", "₹"], ["Chai", "20"], ["Auto", "80"], ["Total", "100"]];
      rows.slice(0, 1 + Math.min(3, Math.floor(n * 4))).forEach(([a, b], i) => {
        ctx.fillStyle = i === 0 ? "#128c5e" : INK; ctx.font = font(i === 0 || i === 3 ? 700 : 500, 34, "Inter, sans-serif");
        ctx.fillText(a, 50, y + 60 + i * 66); ctx.textAlign = "right"; ctx.fillText(b, w - 50, y + 60 + i * 66); ctx.textAlign = "left";
      });
    } else if (mode === "p3") {
      ctx.fillStyle = "#f4efe4"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = INK; ctx.font = font(700, 40); ctx.fillText("JD: Backend Intern", 32, 90);
      ctx.font = font(500, 30, "Inter, sans-serif"); ctx.fillStyle = "#5d6a70"; ctx.fillText("Go · Redis · System design", 32, 136);
      ctx.fillStyle = "#fff"; rr(ctx, 24, 180, w - 48, 620, 24); ctx.fill();
      ctx.fillStyle = INK; ctx.font = font(700, 36); ctx.fillText("Resume", 52, 240);
      const lines = ["Built a Redis clone in Go", "Load-tested to p99 latency", "Designed a URL shortener", "Led college tech fest"];
      lines.forEach((line, i) => {
        const hit = i < 3 && n > .25 + i * .15;
        if (hit) { ctx.fillStyle = "#ffe08a"; ctx.fillRect(46, 268 + i * 90, w - 92, 60); }
        ctx.fillStyle = i < 3 || n < .5 ? INK : "#b3b3b3"; ctx.font = font(500, 30, "Inter, sans-serif"); ctx.fillText(line, 58, 308 + i * 90);
      });
      if (n > .7) { ctx.fillStyle = GREEN; rr(ctx, 120, 860, w - 240, 90, 45); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 40); ctx.textAlign = "center"; ctx.fillText("Tailored ✓", w / 2, 918); ctx.textAlign = "left"; }
    } else if (mode === "p4") {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#2a1414"); g.addColorStop(1, "#0d0a0a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = font(500, 34, "Inter, sans-serif"); ctx.fillText("Incoming call", w / 2, 120);
      ctx.font = font(700, 50); ctx.fillText("+91 9XXXX XXXXX", w / 2, 190);
      ctx.fillStyle = "#ffffff14"; rr(ctx, 30, 250, w - 60, 250, 24); ctx.fill();
      ctx.fillStyle = "#cfd8dc"; ctx.font = font(500, 30, "Inter, sans-serif"); ctx.textAlign = "left";
      wrap(ctx, "\"…aapka KYC expire ho gaya hai, OTP batao…\"", 56, 310, w - 112, 42);
      if (n > .35) { ctx.fillStyle = RED; rr(ctx, 30, 540, w - 60, 150, 26); ctx.fill(); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = font(700, 56); ctx.fillText("⚠ SCAM ALERT", w / 2, 632); }
      ctx.textAlign = "center"; ctx.fillStyle = "#e2483b"; ctx.beginPath(); ctx.arc(w / 2, 900, 70, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(400, 60, "sans-serif"); ctx.fillText("✆", w / 2, 922);
      ctx.textAlign = "left";
    } else if (mode === "p5") {
      chatHeader(ctx, w, "Offline AI", "#4a3b8c");
      ctx.fillStyle = "#ffc46b"; ctx.font = font(700, 30); ctx.textAlign = "right"; ctx.fillText("✈ AIRPLANE MODE", w - 24, 112); ctx.textAlign = "left";
      let y = bubble(ctx, w, 170, "कल की class का summary दो", true, 30);
      if (n > .35) y = bubble(ctx, w, y, "ज़रूर! 3 मुख्य बातें: 1) Indexing 2) Joins 3) Normalization", false, 30);
      if (n > .6) { ctx.fillStyle = "#ffc46b"; ctx.font = font(600, 26, "Inter, sans-serif"); ctx.fillText("● on-device · no internet", 30, y + 20); }
    } else if (mode === "perms") {
      ctx.fillStyle = "#0e1417"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#1c262b"; rr(ctx, 30, 200, w - 60, 640, 30); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = font(700, 40); ctx.textAlign = "center"; ctx.fillText("Agent ko access do?", w / 2, 280);
      const rows: [string, boolean][] = [["📧 Mail padhna", true], ["📅 Calendar", true], ["💬 Messages bhejna", n > .4], ["🏦 Bank / UPI", false]];
      ctx.textAlign = "left";
      rows.forEach(([text, on], i) => {
        const y = 360 + i * 110; ctx.fillStyle = "#e9eef0"; ctx.font = font(500, 34, "Inter, sans-serif"); ctx.fillText(text, 64, y + 12);
        ctx.fillStyle = on ? GREEN : "#5d6a70"; rr(ctx, w - 170, y - 28, 100, 54, 27); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(on ? w - 97 : w - 143, y - 1, 21, 0, Math.PI * 2); ctx.fill();
      });
    }
  });
  const hero = phoneBody(projScreen.texture, 1.7);
  hero.group.position.set(0, 1.6, 0); PROJ.add(hero.group);
  const projGlow = glow(6, 0xffffff); projGlow.position.set(0, 1.6, -1); PROJ.add(projGlow);
  const projColors = [0x1fae6a, 0x2f9bff, 0xffc46b, 0xe2483b, 0x8f7bff, 0xffc46b];
  const projLight = new THREE.PointLight(0xffffff, 18, 9, 1.4); projLight.position.set(1.5, 3, 3); PROJ.add(projLight);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .25 });
  const floorRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.46, 96), ringMat); floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = .01; PROJ.add(floorRing);

  const sets = [WATCH, STARS, PETER, HACK, STREET, PIPE, LOB, LESSON, PROJ];
  const backgrounds = [0x0b1016, 0x0a0f1c, 0x10141a, 0x0b1418, 0x1c110b, 0x081210, 0x120a0c, 0x0b1016, 0x0c1218];

  // ---------- Camera
  const { camera, shot } = createCamera(40);
  const S = (target: XYZ, dir: XYZ, width: number): Pose => shot(target, dir, width);
  const cut = (at: number, pose: Pose): Move => [at, at, pose];
  const go = (from: number, to: number, pose: Pose, ease = inOut): Move => [from, to, pose, ease];
  const linearEase = (n: number) => clamp(n);
  const projAngles: XYZ[] = [[.35, .12, 1], [-.4, .2, 1], [.3, -.05, 1], [-.25, .1, 1], [.4, .25, 1]];
  const P = [c.p1, c.p2, c.p3, c.p4, c.p5];
  const track = poseTrack([
    cut(0, S([0, 1.75, 0], [0, .05, 1], 2.7)),
    go(0, c.hour, S([0, 1.7, 0], [.16, .1, 1], 3.1), linearEase),
    go(c.hour, c.hour + .9, S([0, .95, 0], [.03, .02, 1], 1.5)),
    cut(c.stars, S([0, 1.3, 0], [.25, .05, 1], 5.2)),
    go(c.stars, c.question, S([-.3, 2.3, 0], [.15, .12, 1], 4.3), linearEase),
    go(c.question, c.peter, S([-.15, 3.0, 0], [.05, .25, 1], 3.8)),
    cut(c.peter, S([0, 1.05, .4], [.7, .25, 1], 3.1)),
    go(c.peter, c.vanish, S([0, 1.05, .5], [.55, .22, 1], 2.6), linearEase),
    go(c.vanish, c.hack, S([0, .95, .7], [.2, .35, 1], 3.1)),
    cut(c.hack, S([0, 1.45, 0], [0, .12, 1], 5.6)),
    go(c.hack, c.ai, S([-.1, 1.45, 0], [-.08, .1, 1], 5.2), linearEase),
    go(c.ai, c.back, S([1.3, 1.05, 0], [-.25, .12, 1], 2.5)),
    go(c.back, c.marrakesh, S([-1.45, 1.45, 0], [.12, .05, 1], 2.5)),
    cut(c.marrakesh, S([0, 1.6, -1.5], [0, .18, 1], 4.6)),
    go(c.marrakesh, c.problem, S([0, 1.5, -3.2], [.12, .12, 1], 3.6), linearEase),
    go(c.problem, c.reveal, S([-.08, 1.45, -4.1], [.0, .1, 1], 1.4)),
    cut(c.reveal, S([-2.7, .95, .4], [.15, .15, 1], 2.6)),
    go(c.reveal, c.answered, S([2.7, .95, .4], [-.15, .15, 1], 2.6), linearEase),
    go(c.answered, c.answered + 1.1, S([0, 1.1, 0], [0, .32, 1], 7.6)),
    cut(c.viral, S([0, 1.4, 0], [.2, .15, 1], 4.4)),
    go(c.viral, c.altman, S([0, 1.6, 0], [-.15, .12, 1], 3.8), linearEase),
    go(c.altman, c.lesson, S([0, 1.3, 0], [0, .3, 1], 3.0)),
    cut(c.lesson, S([0, 1.3, 0], [0, .05, 1], 4.4)),
    go(c.lesson, c.lesson + 1.5, S([-1.0, 1.3, 0], [.1, .05, 1], 2.6)),
    go(c.lesson + 1.6, c.formula, S([1.0, 1.3, 0], [-.1, .05, 1], 2.6)),
    ...P.flatMap((at, i): Move[] => [cut(at, S([0, 1.62, 0], projAngles[i], 2.85)), go(at, (P[i + 1] ?? c.warn), S([0, 1.62, 0], [projAngles[i][0] * .3, projAngles[i][1] * .5, 1], 2.6), linearEase)]),
    cut(c.warn, S([0, 1.62, 0], [0, .05, 1], 2.85)),
    go(c.warn, c.rule, S([0, 1.62, 0], [.1, .05, 1], 2.6), linearEase),
    cut(c.rule, S([0, 1.7, 0], [0, .05, 1], 3.0)),
    go(c.rule, c.end, S([0, 1.7, 0], [.1, .08, 1], 3.3), linearEase),
  ]);

  const camAt = new THREE.Vector3();
  let lastPose = track(0);

  function apply(t: number) {
    const idx = t < c.stars ? 0 : t < c.peter ? 1 : t < c.hack ? 2 : t < c.marrakesh ? 3 : t < c.reveal ? 4 : t < c.viral ? 5 : t < c.lesson ? 6 : t < c.p1 ? 7 : t < c.rule ? 8 : 0;
    sets.forEach((s, i) => { s.visible = i === idx; });
    const bg = new THREE.Color(backgrounds[t >= c.rule ? 0 : idx]);
    (scene.background as THREE.Color).copy(bg); (scene.fog as THREE.Fog).color.copy(bg);
    floor.visible = idx !== 4; wall.visible = idx !== 4;
    studio.tableMaterial.color.setHex(idx === 6 ? 0x2a1a1a : 0x26313a); studio.wallMaterial.color.setHex(idx === 6 ? 0x1c1012 : 0x182128);
    key.intensity = idx === 4 ? .5 : 1.3; hemi.intensity = idx === 4 ? .25 : .45; rim.intensity = 1.6;

    // 1 · stopwatch: sweeps a full hour by "ek ghante", then again from "Pehla version ek ghante" for the loop.
    const loop = t >= c.rule;
    const minutes = loop ? 60 * span(t, c.rule + .2, c.end - c.rule - .4) : 60 * inOut(span(t, .1, c.hour + .9));
    hand.rotation.z = -minutes / 60 * Math.PI * 2;
    setReadout(minutes);
    (watchGlow.material as THREE.SpriteMaterial).opacity = .25 + (minutes >= 60 ? .6 : 0) + pulse(t, c.hour + .85, .5) * .6;
    watchBody.rotation.y = Math.sin(t * .6) * .05;
    newsScreen.set(t > c.hire + .1 && !loop ? "news" : "lock");

    // 2 · towers: Linux rises fast, OpenClaw overtakes on "Linux se bhi zyada".
    const lx = 2.56 * out(span(t, c.stars + .15, .9));
    const oc = lerp(0, 2.2, out(span(t, c.stars + .15, .9))) + 1.75 * inOut(span(t, c.linux - .2, .9));
    [[ocTower, oc, 394813 * oc / 3.95, oc > lx], [lxTower, lx, 256071 * lx / 2.56, false]].forEach(([tw, h, v, hot]) => {
      const tt = tw as typeof ocTower, hh = Math.max(.02, h as number);
      tt.mesh.scale.y = hh; tt.mesh.position.y = hh / 2;
      tt.top.position.set(tt.mesh.position.x, hh + .35, .2); tt.top.quaternion.copy(camera.quaternion);
      tt.write(v as number, hot as boolean);
      tt.mat.emissiveIntensity = hot ? .45 : .2;
    });
    starGlow.position.set(-.95, oc + .1, -.3); (starGlow.material as THREE.SpriteMaterial).opacity = oc > lx ? .8 : .2;

    // 3 · Peter: typing, then the lid closes and he fades out.
    const gone = span(t, c.vanish + .2, 1.1);
    peter.r.upper.rotation.x = peter.l.upper.rotation.x = -.9; peter.r.fore.rotation.x = peter.l.fore.rotation.x = -.7 + Math.sin(t * 22) * .08 * (1 - gone);
    peter.head.rotation.x = .25;
    peter.mat.opacity = 1 - gone; peter.root.visible = gone < .99;
    lid.rotation.x = -.25 + inOut(span(t, c.vanish, .6)) * -1.32;
    screenGlow.intensity = 5 * (1 - span(t, c.vanish, .5));
    setCalendar(1 + 12 * span(t, c.years, 1.6), t > c.vanish + .3);
    dust.children.forEach((d) => { const s = d as THREE.Sprite; s.position.y = .7 + ((s.userData.v as number) * (t - c.vanish) % 1.4); (s.material as THREE.SpriteMaterial).opacity = gone * (1 - gone) * 3; });

    // 4 · hack: message out, terminal types, reply back.
    const out1 = span(t, c.msg + .35, 1.0), back1 = span(t, c.back + .1, .9);
    msgOut.position.copy(arc.getPoint(inOut(out1))); msgOut.visible = out1 > 0 && out1 < 1; msgOut.quaternion.copy(camera.quaternion);
    msgBack.position.copy(arc.getPoint(1 - inOut(back1))); msgBack.visible = back1 > 0 && back1 < 1; msgBack.quaternion.copy(camera.quaternion);
    setTerm(t < c.msg + 1.3 ? 0 : 1 + Math.min(3, (t - c.msg - 1.3) / .45));
    chat.set(t > c.back + .9 ? "reply" : "sent");
    (hackGlowA.material as THREE.SpriteMaterial).opacity = .3 + pulse(t, c.msg + .2, .6) * .5 + pulse(t, c.back + .9, .6) * .5;
    (hackGlowB.material as THREE.SpriteMaterial).opacity = .3 + pulse(t, c.msg + 1.3, 1.2) * .5;

    // 5 · Marrakesh: he walks, sends the voice note, waits.
    const walkT = t - c.marrakesh;
    walker.root.position.set(0, 0, -.3 - walkT * .55);
    const stride = Math.sin(walkT * 6.2) * .5;
    walker.rl.upper.rotation.x = stride; walker.ll.upper.rotation.x = -stride;
    walker.rl.lower.rotation.x = Math.max(0, -stride) * .8; walker.ll.lower.rotation.x = Math.max(0, stride) * .8;
    walker.hips.position.y = .95 + Math.abs(Math.cos(walkT * 6.2)) * .03;
    walker.l.upper.rotation.x = -stride * .6;
    holdPhone(walker, 1);
    walker.head.rotation.x = .35;
    voice.set(t < c.marrakesh + .9 ? "idle" : t < c.reply ? "sent" : "typing", t);
    audioX.position.set(.55, 2.15, walker.root.position.z + .2); audioX.quaternion.copy(camera.quaternion);
    audioX.visible = t > c.problem + .2 && t < c.reply;
    audioX.scale.setScalar(Math.min(1, (t - c.problem - .2) / .25 + .01));
    lanterns.forEach((g, i) => { (g.material as THREE.SpriteMaterial).opacity = .7 + Math.sin(t * 3 + i) * .12; });

    // 6 · pipeline: each step lights at its moment, a packet travels.
    const lit = revealSteps(c);
    steps.forEach((s, i) => {
      const on = clamp((t - lit[i]) / .25);
      s.mat.emissiveIntensity = on * .55; (s.halo.material as THREE.SpriteMaterial).opacity = on * .7 + pulse(t, lit[i], .4) * .4;
      s.g.position.y = pulse(t, lit[i], .35) * .12;
    });
    const travel = clamp((t - lit[0]) / (lit[3] - lit[0]));
    packet.position.copy(pipeCurve.getPoint(travel)); packet.position.z -= .05;
    (packet.material as THREE.SpriteMaterial).opacity = t > lit[0] && t < lit[3] + .3 ? 1 : 0;
    noHands.visible = t > c.nobody + .2; noHands.quaternion.copy(camera.quaternion);

    // 7 · lobster: burst on "viral", email, names peel off, spotlight on Altman's post.
    lobster.rotation.y = Math.sin(t * .8) * .35 + .2;
    claws.forEach(({ pinG, clawG, s }) => { pinG.rotation.y = s * (.15 + Math.max(0, Math.sin(t * 7)) * .35); clawG.rotation.x = Math.sin(t * 2 + s) * .1; });
    const b = span(t, c.viral, 1.4);
    burst.children.forEach((sp) => { const s = sp as THREE.Sprite; s.position.copy((s.userData.dir as THREE.Vector3).clone().multiplyScalar(out(b))).add(new THREE.Vector3(0, 1.2, 0)); (s.material as THREE.SpriteMaterial).opacity = b > 0 && b < 1 ? 1 - b : 0; });
    const peel = [c.rename + .15, c.rename + .85];
    tags.forEach((m, i) => {
      const fall = i < 2 ? span(t, peel[i], .55) : 0, appear = i === 0 ? 1 : span(t, peel[i - 1] + .1, .35);
      m.visible = t > c.viral - .1 && appear > 0 && fall < 1;
      m.position.set(fall * (i ? -1.2 : 1.2), 2.55 - fall * fall * 2.4, .3 + i * .01);
      m.rotation.z = fall * (i ? .9 : -.9); m.scale.setScalar(.6 + .4 * out(appear));
      m.quaternion.copy(camera.quaternion); m.rotateZ(fall * (i ? .9 : -.9));
    });
    const mailIn = span(t, c.email, .5), mailOut = span(t, c.rename - .1, .3);
    mail.visible = mailIn > 0 && mailOut < 1;
    mail.position.set(lerp(3.2, 1.05, out(mailIn)) + mailOut * 3, 1.85, .9); mail.scale.setScalar(.8); mail.quaternion.copy(camera.quaternion); mail.rotateZ(.08);
    const spot = span(t, c.altman, .4);
    lobSpot.intensity = spot * 140; (goldHalo.material as THREE.SpriteMaterial).opacity = spot * .8;

    // 8 · chatbot ✗, agent ✓.
    botScreen.set(t > c.lesson + 1.2 ? "x" : "ok");
    agentScreen.set("go", 4 * clamp((t - c.lesson - 1.6) / 1.4));
    (botGlow.material as THREE.SpriteMaterial).opacity = t > c.lesson + 1.2 ? .45 : .1;
    (agentGlow.material as THREE.SpriteMaterial).opacity = t > c.lesson + 1.6 ? .55 : .1;

    // 9 · projects + permissions.
    const pi = t >= c.warn ? 5 : Math.max(0, P.filter((at) => t >= at).length - 1);
    const local = t >= c.warn ? (t - c.warn) / (c.rule - c.warn) : (t - P[pi]) / ((P[pi + 1] ?? c.warn) - P[pi]);
    projScreen.set(t >= c.warn ? "perms" : `p${pi + 1}`, clamp(local));
    const enterP = span(t, t >= c.warn ? c.warn : P[pi], .35);
    hero.group.rotation.y = (1 - out(enterP)) * (pi % 2 ? -.9 : .9) + Math.sin(t * .9) * .06;
    hero.group.position.y = 1.6 + Math.sin(t * 1.4) * .03;
    (projGlow.material as THREE.SpriteMaterial).color.setHex(projColors[pi]); (projGlow.material as THREE.SpriteMaterial).opacity = .45;
    projLight.color.setHex(projColors[pi]);
    ringMat.color.setHex(projColors[pi]);
  }

  function draw(t: number) {
    const pose = track(t);
    const jump = poseSpeed(pose, lastPose);
    const speed = jump > 1.2 ? 0 : jump;
    lastPose = pose;
    blurredDraw(studio, camera, t, speed, (u) => {
      const p = track(u);
      camera.position.set(...p.p); camera.fov = p.fov; camera.updateProjectionMatrix();
      camAt.set(...p.l); camera.lookAt(camAt);
      apply(u);
    });
  }

  return { draw, dispose: studio.dispose };
}
