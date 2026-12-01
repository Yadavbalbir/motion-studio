import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  type MotionScene, type Move, type Pose, type XYZ, blurredDraw, canvasTexture, clamp, createCamera, createStudio,
  inOut, out, poseSpeed, poseTrack, seeded, shadowed, span, standard,
} from "./motion/core";
import { font, glossy, glow, mannequin, plate, pulse, rr } from "./motion/kit";
import { type OutlookCues, dominoTimes } from "./outlookMotionModel";

const BLUE = "#0f6cbd", INK = "#11181d", RED = "#e2483b", GREEN = "#1fae6a", PURPLE = "#7b6cf6";

/** Generic mail-app screen: connecting spinner, a "can't connect" error, or a normal inbox. */
export function drawMail(ctx: CanvasRenderingContext2D, w: number, h: number, mode: string, spin: number) {
  ctx.fillStyle = "#f3f5f8"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = BLUE; ctx.fillRect(0, 0, w, h * .12);
  ctx.fillStyle = "#fff"; ctx.font = font(700, h * .065, "Inter, sans-serif"); ctx.textAlign = "left"; ctx.fillText("✉ Mail", w * .04, h * .085);
  ctx.fillStyle = "#e3e8ef"; ctx.fillRect(0, h * .12, w * .22, h);
  ctx.fillStyle = "#5d6a70"; ctx.font = font(600, h * .045, "Inter, sans-serif");
  ["Inbox", "Sent", "Drafts", "Archive"].forEach((l, i) => ctx.fillText(l, w * .03, h * (.22 + i * .09)));
  if (mode === "ok") {
    const rows = [["Priya", "Q4 deck, final"], ["Rahul", "Standup at 11:30"], ["HR", "Holiday list 2027"], ["Aman", "PR review please"], ["Neha", "Lunch?"]];
    rows.forEach(([from, sub], i) => {
      const y = h * (.16 + i * .16);
      ctx.fillStyle = i === 0 ? "#dbe9f8" : "#fff"; ctx.fillRect(w * .23, y, w * .76, h * .145);
      ctx.fillStyle = INK; ctx.font = font(700, h * .05, "Inter, sans-serif"); ctx.fillText(from, w * .26, y + h * .06);
      ctx.fillStyle = "#5d6a70"; ctx.font = font(500, h * .042, "Inter, sans-serif"); ctx.fillText(sub, w * .26, y + h * .115);
    });
    return;
  }
  const cx = w * .61, cy = h * .5, r = h * .12;
  ctx.strokeStyle = "#cfd8e3"; ctx.lineWidth = h * .025; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = BLUE; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(cx, cy, r, spin, spin + 1.6); ctx.stroke();
  ctx.fillStyle = "#5d6a70"; ctx.textAlign = "center"; ctx.font = font(600, h * .05, "Inter, sans-serif"); ctx.fillText("Connecting…", cx, cy + r + h * .1);
  if (mode === "error") {
    ctx.fillStyle = RED; ctx.fillRect(w * .23, h * .12, w * .77, h * .12);
    ctx.fillStyle = "#fff"; ctx.font = font(700, h * .05, "Inter, sans-serif"); ctx.fillText("⚠ Can't connect to server", w * .61, h * .2);
  }
}

export function skyline() {
  return canvasTexture(2048, 768, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 768); g.addColorStop(0, "#8ec5f2"); g.addColorStop(.7, "#d9ecfa"); g.addColorStop(1, "#f6efe1");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 2048, 768);
    const rand = seeded(8);
    for (let layer = 0; layer < 2; layer++) {
      let x = 0;
      while (x < 2048) {
        const bw = 60 + rand() * 140, bh = (layer ? 240 : 360) + rand() * (layer ? 220 : 300);
        ctx.fillStyle = layer ? "#5b7a99" : "#9db6cf"; ctx.fillRect(x, 768 - bh, bw, bh);
        ctx.fillStyle = layer ? "#c9dcef" : "#dbe7f3";
        for (let wy = 768 - bh + 14; wy < 760; wy += 22) for (let wx = x + 8; wx < x + bw - 10; wx += 18) if (rand() > .35) ctx.fillRect(wx, wy, 9, 12);
        x += bw + 4;
      }
    }
  }).texture;
}

export function createOutlookScene(output: HTMLCanvasElement, c: OutlookCues): MotionScene {
  const studio = createStudio(output);
  const { scene, key, hemi, rim } = studio;
  scene.fog = new THREE.Fog(0xdfeaf5, 14, 40);
  const set = () => { const g = new THREE.Group(); scene.add(g); return g; };

  // ---------- 0 · New York office, 11:20 AM: every screen spins
  const OFFICE = set();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(26, 9.75), new THREE.MeshBasicMaterial({ map: skyline(), toneMapped: false }));
  glass.position.set(0, 4.2, -6.5); OFFICE.add(glass);
  for (let i = -6; i <= 6; i++) { const mull = new THREE.Mesh(new THREE.BoxGeometry(.08, 9, .1), standard(0x2b3540, .4)); mull.position.set(i * 2, 4.2, -6.4); OFFICE.add(mull); }
  const mailTex = [canvasTexture(640, 400, () => undefined), canvasTexture(640, 400, () => undefined), canvasTexture(640, 400, () => undefined)];
  let mailKey = "";
  const setMail = (mode: string, spin: number) => {
    const k = `${mode}|${Math.floor(spin * 2)}`; if (k === mailKey) return; mailKey = k;
    mailTex.forEach((tx, i) => { drawMail(tx.ctx, 640, 400, mode, spin + i * 1.3); tx.texture.needsUpdate = true; });
  };
  const deskMat = standard(0xe9e4da, .5), legMat = standard(0x3a4048, .4);
  const desks: { screen: THREE.Mesh }[] = [];
  const workers: ReturnType<typeof mannequin>[] = [];
  const colors = [0x4f86e8, 0xe2483b, 0x1fae6a, 0xffb347, 0x8f7bff, 0x4f86e8];
  let wi = 0;
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
    const x = (col - 1.5) * 2.3, z = 1.4 - row * 2.4;
    const top = new THREE.Mesh(new RoundedBoxGeometry(1.7, .06, .8, 2, .02), deskMat); top.position.set(x, .76, z); OFFICE.add(top);
    [-.78, .78].forEach((lx) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.05, .76, .7), legMat); l.position.set(x + lx, .38, z); OFFICE.add(l); });
    const mon = new THREE.Group(); mon.position.set(x, 1.12, z - .22); OFFICE.add(mon);
    mon.add(new THREE.Mesh(new RoundedBoxGeometry(.86, .56, .04, 2, .02), standard(0x15191c, .4)));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(.8, .5), new THREE.MeshBasicMaterial({ map: mailTex[(row + col) % 3].texture, toneMapped: false }));
    screen.position.z = .022; mon.add(screen);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .3, 8), legMat); stem.position.set(x, .9, z - .22); OFFICE.add(stem);
    desks.push({ screen });
    if ((row + col) % 2 === 0 && !(row === 0 && col === 1)) {
      const m = mannequin(colors[wi++ % colors.length]);
      m.root.position.set(x, 0, z + .55); m.root.rotation.y = Math.PI;
      m.hips.position.y = .55; m.rl.upper.rotation.x = m.ll.upper.rotation.x = -1.5; m.rl.lower.rotation.x = m.ll.lower.rotation.x = 1.5;
      m.r.upper.rotation.x = m.l.upper.rotation.x = -.8; m.r.fore.rotation.x = m.l.fore.rotation.x = -.7;
      OFFICE.add(m.root); workers.push(m);
      const chair = new THREE.Mesh(new RoundedBoxGeometry(.5, .06, .5, 2, .02), standard(0x2b3540, .5)); chair.position.set(x, .5, z + .6); OFFICE.add(chair);
    }
  }
  shadowed(OFFICE);
  const clockTex = canvasTexture(300, 300, () => undefined);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(.55, 48), new THREE.MeshBasicMaterial({ map: clockTex.texture }));
  clock.position.set(-5.2, 3.2, -1.2); clock.rotation.y = .7; OFFICE.add(clock);
  const drawClock = (sec: number) => {
    const ctx = clockTex.ctx; ctx.fillStyle = "#fbf8f1"; ctx.beginPath(); ctx.arc(150, 150, 148, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.fillStyle = INK; ctx.fillRect(150 + Math.sin(a) * 120 - 4, 150 - Math.cos(a) * 120 - 4, 8, 8); }
    const hand = (a: number, len: number, wdt: number, col: string) => { ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(150, 150); ctx.lineTo(150 + Math.sin(a) * len, 150 - Math.cos(a) * len); ctx.stroke(); };
    hand((11 + 20 / 60) / 12 * Math.PI * 2, 70, 10, INK); hand(20 / 60 * Math.PI * 2, 105, 7, INK); hand(sec / 60 * Math.PI * 2, 115, 3, RED);
    clockTex.texture.needsUpdate = true;
  };
  const panels: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(6, .5), new THREE.MeshBasicMaterial({ color: 0xffffff })); p.rotation.x = Math.PI / 2; p.position.set(0, 4.6, 1.5 - i * 2.4); OFFICE.add(p); panels.push(p); }
  const sun = new THREE.DirectionalLight(0xfff2dc, 1.6); sun.position.set(-4, 6, -8); OFFICE.add(sun);

  // ---------- 1 · The hidden bug: a calendar flips July → November
  const BUG = set();
  const cal = canvasTexture(600, 460, () => undefined);
  const calMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.3), new THREE.MeshBasicMaterial({ map: cal.texture })); calMesh.position.set(-1.25, 2.4, 0); calMesh.rotation.y = .2; BUG.add(calMesh);
  let calLast = "";
  const setCal = (m: string, hot: boolean) => {
    if (calLast === m + hot) return; calLast = m + hot;
    const ctx = cal.ctx; ctx.fillStyle = "#fbf8f1"; ctx.fillRect(0, 0, 600, 460);
    ctx.fillStyle = hot ? RED : "#2b4a7a"; ctx.fillRect(0, 0, 600, 110);
    ctx.fillStyle = "#fff"; ctx.font = font(700, 70); ctx.textAlign = "center"; ctx.fillText("2026", 300, 82);
    ctx.fillStyle = INK; ctx.font = font(700, 190); ctx.fillText(m, 300, 340);
    cal.texture.needsUpdate = true;
  };
  const glassBox = new THREE.Mesh(new RoundedBoxGeometry(1.5, 2.4, 1.2, 4, .06), new THREE.MeshStandardMaterial({ color: 0x8fb8ff, transparent: true, opacity: .14, roughness: .1, depthWrite: false }));
  glassBox.position.set(1.2, 1.25, 0); BUG.add(glassBox);
  for (let i = 0; i < 6; i++) { const slab = new THREE.Mesh(new RoundedBoxGeometry(1.3, .22, 1.0, 2, .03), standard(0x26363c, .4)); slab.position.set(1.2, .35 + i * .36, 0); BUG.add(slab); }
  const bug = new THREE.Group(); bug.position.set(1.2, 1.4, .62); BUG.add(bug);
  const bugMat = new THREE.MeshStandardMaterial({ color: 0xe2483b, emissive: 0xe2483b, emissiveIntensity: .8, roughness: .3 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(.13, 18, 12), bugMat); body.scale.set(1, .7, 1.4); bug.add(body);
  const headB = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 10), bugMat); headB.position.z = .2; bug.add(headB);
  for (let i = 0; i < 6; i++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .2, 5), standard(0x3a0f0c)); const s = i < 3 ? 1 : -1; leg.position.set(s * .14, -.02, -.1 + (i % 3) * .1); leg.rotation.z = s * 1.0; bug.add(leg); }
  const bugGlow = glow(1.4, 0xff3b2f); bugGlow.position.copy(bug.position); BUG.add(bugGlow);
  const hackTag = plate(1.6, .42, (ctx, w, h) => { ctx.fillStyle = "#1b2730"; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#cfd8dc"; ctx.font = font(700, 70); ctx.textAlign = "center"; ctx.fillText("HACK?", w / 2, h / 2 + 24); ctx.strokeStyle = RED; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(40, h / 2); ctx.lineTo(w - 40, h / 2); ctx.stroke(); }).mesh;
  hackTag.position.set(1.2, 2.9, .4); BUG.add(hackTag);
  const bugLight = new THREE.PointLight(0xff6b5c, 14, 8, 1.4); bugLight.position.set(1.2, 2, 2); BUG.add(bugLight);

  // ---------- 2 · Test lab vs production
  const LAB = set();
  const coreGrid = (n: number, cols: number, size: number) => {
    const tex = canvasTexture(512, 512, () => undefined);
    let last = -2;
    const draw = (bad: number) => {
      if (bad === last) return; last = bad;
      const ctx = tex.ctx; ctx.fillStyle = "#11181d"; ctx.fillRect(0, 0, 512, 512);
      const cell = 512 / cols;
      for (let i = 0; i < n; i++) {
        const x = (i % cols) * cell, y = Math.floor(i / cols) * cell;
        ctx.fillStyle = i < bad ? RED : GREEN; rr(ctx, x + 6, y + 6, cell - 12, cell - 12, 10); ctx.fill();
        if (i < bad) { ctx.fillStyle = "#fff"; ctx.font = `${cell * .45}px sans-serif`; ctx.textAlign = "center"; ctx.fillText("🔒", x + cell / 2, y + cell * .66); }
      }
      tex.texture.needsUpdate = true;
    };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex.texture, toneMapped: false }));
    return { mesh, draw };
  };
  const testBox = new THREE.Mesh(new RoundedBoxGeometry(1.0, 1.0, .8, 3, .05), standard(0x2b3540, .4)); testBox.position.set(-1.7, .5, 0); LAB.add(testBox);
  const testCores = coreGrid(4, 2, .7); testCores.mesh.position.set(-1.7, .55, .41); LAB.add(testCores.mesh);
  const prodBox = new THREE.Mesh(new RoundedBoxGeometry(1.8, 2.6, 1.0, 3, .06), standard(0x1b2328, .4)); prodBox.position.set(1.3, 1.3, -.2); LAB.add(prodBox);
  const prodCores = coreGrid(36, 6, 1.5); prodCores.mesh.position.set(1.3, 1.45, .31); LAB.add(prodCores.mesh);
  const tagOf = (text: string, color: string, wd = 1.8) => plate(wd, .34, (ctx, w, h) => { ctx.fillStyle = color; rr(ctx, 0, 0, w, h, h / 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = font(700, 50); ctx.textAlign = "center"; ctx.fillText(text, w / 2, h / 2 + 17); }).mesh;
  const testTag = tagOf("TEST · 4 cores", "#3b6fc8"); testTag.position.set(-1.7, 1.35, .3); LAB.add(testTag);
  const prodTag = tagOf("PROD · 36+ cores", "#c8541f", 2.1); prodTag.position.set(1.3, 2.95, .2); LAB.add(prodTag);
  const passTag = tagOf("LOAD TEST ✓", "#1fae6a"); passTag.position.set(-1.7, 1.8, .3); LAB.add(passTag);
  const prodHeat = glow(4, 0xff3b2f); prodHeat.position.set(1.3, 1.4, -.6); LAB.add(prodHeat);
  const labLight = new THREE.PointLight(0xbfd8ff, 16, 10, 1.4); labLight.position.set(0, 3.5, 3); LAB.add(labLight);

  // ---------- 3 · Gateway row: Teams surge, 14% dark, then dominoes
  const GATE = set();
  const N = 12, GAP = .95, H = 2.2, W = .62;
  const racks = Array.from({ length: N }, (_, i) => {
    const pivot = new THREE.Group(); pivot.position.set((i - (N - 1) / 2) * GAP + W / 2, 0, 0); GATE.add(pivot);
    const mat = new THREE.MeshStandardMaterial({ color: 0x33414c, roughness: .35, metalness: .35, emissive: 0x1fae6a, emissiveIntensity: .0 });
    const box = new THREE.Mesh(new RoundedBoxGeometry(W, H, .9, 3, .04), mat); box.position.set(-W / 2, H / 2, 0); box.castShadow = true; pivot.add(box);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x1fae6a });
    for (let k = 0; k < 7; k++) { const led = new THREE.Mesh(new THREE.BoxGeometry(W * .7, .05, .02), ledMat); led.position.set(-W / 2, .3 + k * .27, .46); pivot.add(led); }
    return { pivot, mat, ledMat };
  });
  const dead = new Set([2, 9]);
  const stream = new THREE.Group(); GATE.add(stream);
  const parts = Array.from({ length: 70 }, (_, i) => { const s = glow(.22, i % 3 === 0 ? 0x7b6cf6 : 0x4fa3ff); s.userData.seed = i * .137; stream.add(s); return s; });
  const teamsTag = tagOf("Teams traffic →", PURPLE, 2.2); teamsTag.position.set(-4.4, 3.35, .5); GATE.add(teamsTag);
  const mailTag = tagOf("Outlook / Exchange", "#0f6cbd", 2.4); mailTag.position.set(-4.4, 2.8, .5); GATE.add(mailTag);
  const pctTag = tagOf("14% servers OFF", "#5d6a70", 2.2); GATE.add(pctTag);
  const shedGate = new THREE.Mesh(new THREE.BoxGeometry(.12, 2.6, 1.6), new THREE.MeshStandardMaterial({ color: 0xffc46b, transparent: true, opacity: .55, emissive: 0xffc46b, emissiveIntensity: .6 }));
  shedGate.position.set(-6.4, 1.3, 0); GATE.add(shedGate);
  const gateTag = tagOf("LOAD SHEDDING", "#c88a1f", 2.2); gateTag.position.set(-6.4, 3.0, .3); GATE.add(gateTag);
  const gateLight = new THREE.PointLight(0x8fb8ff, 48, 16, 1.2); gateLight.position.set(-2, 4.5, 4); GATE.add(gateLight);
  const gateFill = new THREE.PointLight(0xbfd8ff, 22, 14, 1.3); gateFill.position.set(4, 3.5, 3); GATE.add(gateFill);
  const redLight = new THREE.PointLight(0xff3b2f, 0, 12, 1.3); redLight.position.set(0, 3, 2); GATE.add(redLight);

  const sets = [OFFICE, BUG, LAB, GATE];
  const bgs = [0xdfeaf5, 0x0b1016, 0x0b1016, 0x070d14];

  // ---------- Camera
  const { camera, shot } = createCamera(40);
  const S = (target: XYZ, dir: XYZ, width: number): Pose => shot(target, dir, width);
  const cut = (at: number, pose: Pose): Move => [at, at, pose];
  const go = (from: number, to: number, pose: Pose, ease = inOut): Move => [from, to, pose, ease];
  const lin = (n: number) => clamp(n);
  const HERO: XYZ = [-1.15, 1.12, 1.18];
  const D = dominoTimes(c);
  const track = poseTrack([
    cut(0, S([0, 1.6, -1.2], [.05, .22, 1], 7.4)),
    go(0, c.inbox, S([-1.0, 1.25, .6], [.03, .12, 1], 3.0), lin),
    go(c.inbox, c.inbox + .8, S(HERO, [0, .05, 1], 1.05)),
    cut(c.hack, S([0, 1.6, 0], [.1, .12, 1], 5.4)),
    go(c.hack, c.question, S([.4, 1.6, 0], [.05, .1, 1], 4.6), lin),
    go(c.question, c.fix, S([1.2, 1.4, .6], [0, .05, 1], 2.0)),
    cut(c.fix, S([0, 1.3, 0], [0, .15, 1], 6.2)),
    go(c.fix, c.weak, S([-1.4, 1.0, 0], [.1, .15, 1], 3.2)),
    go(c.prod, c.prod + .8, S([1.3, 1.5, 0], [-.05, .08, 1], 2.8)),
    cut(c.three, S([-3.0, 1.2, 0], [-.85, .32, .75], 5.6)),
    go(c.three, c.fall, S([-2.2, 1.2, 0], [-.8, .32, .8], 6.2), lin),
    go(c.fall, c.eighty + .4, S([3.4, 1.1, 0], [-.6, .32, 1], 5.4), lin),
    go(c.eighty + .4, c.restart, S([0, 1.1, 0], [-.45, .42, 1], 9.6)),
    cut(c.restart, S([-1.5, 1.2, 0], [-.6, .3, 1], 7.0)),
    go(c.restart, c.rule, S([-.5, 1.2, 0], [-.5, .3, 1], 7.6), lin),
    cut(c.rule, S([-5.6, 1.3, 0], [.25, .22, 1], 4.6)),
    go(c.slow - .3, c.slow + .6, S([-1.2, 1.25, 0], [-.2, .3, 1], 9.6)),
    cut(c.cta, S([0, 1.6, -1.2], [.05, .22, 1], 7.4)),
  ]);

  let lastPose = track(0);

  function apply(t: number) {
    const loop = t >= c.cta;
    const idx = loop || t < c.hack ? 0 : t < c.fix ? 1 : t < c.three ? 2 : 3;
    sets.forEach((s, i) => { s.visible = i === idx; });
    const bg = new THREE.Color(bgs[idx]); (scene.background as THREE.Color).copy(bg); (scene.fog as THREE.Fog).color.copy(bg);
    const day = idx === 0;
    studio.tableMaterial.color.setHex(day ? 0xb9bcc0 : 0x1c242c); studio.wallMaterial.color.setHex(day ? 0xdfe6ee : 0x121820);
    key.intensity = day ? 2.4 : 1.1; hemi.intensity = day ? 1.3 : .4; rim.intensity = day ? 1.0 : 1.4;
    scene.environmentIntensity = day ? .6 : .25;

    // 0 · office
    setMail(loop ? "ok" : t > c.inbox ? "error" : "load", t * 6);
    drawClock(20 + (t % 60));
    workers.forEach((w, i) => { w.head.rotation.x = .3 + Math.sin(t * 1.5 + i) * .06; w.r.fore.rotation.x = -.7 + (loop ? Math.sin(t * 16 + i) * .05 : 0); });

    // 1 · bug + calendar
    const months = ["JUL", "AUG", "SEP", "OCT", "NOV"];
    const mi = Math.min(4, Math.floor(span(t, c.july + .3, (c.question + .5) - (c.july + .3)) * 5));
    setCal(t < c.july ? "JUL" : months[mi], mi === 4);
    const showBug = t > c.july;
    bug.visible = showBug; bug.scale.setScalar(showBug ? out(span(t, c.july, .4)) : .01);
    bug.rotation.y = Math.sin(t * 3) * .6; bug.position.x = 1.2 + Math.sin(t * 2) * .25;
    bugGlow.position.copy(bug.position); (bugGlow.material as THREE.SpriteMaterial).opacity = showBug ? .6 + Math.sin(t * 8) * .2 : 0;
    hackTag.visible = t >= c.hack && t < c.july + .4;
    prodTag.visible = t < c.prod;

    // 2 · test vs prod
    testCores.draw(0);
    passTag.visible = t > c.pass;
    const bad = t > c.prod + .2 ? Math.min(36, Math.floor((t - c.prod - .2) * 30)) : 0;
    prodCores.draw(bad);
    (prodHeat.material as THREE.SpriteMaterial).opacity = bad / 36 * .8;
    prodBox.position.x = 1.3 + (bad > 20 ? Math.sin(t * 60) * .015 : 0);

    // 3 · gateway row
    const teamsOn = t > c.teams;
    const restartAt = c.restart + .15, fallAgain = c.again;
    racks.forEach((r, i) => {
      let tilt = 0, state: "ok" | "dead" | "red" | "down" = "ok";
      if (t >= c.off && dead.has(i)) state = "dead";
      if (t >= c.wake && i === 0) state = "red";
      if (t >= D[i]) { tilt = out(span(t, D[i], .4)) * 1.05; state = "down"; }
      if (t >= restartAt && t < c.rule) {
        const up = out(span(t, restartAt + i * .03, .35));
        tilt = 1.05 * (1 - up); state = "ok";
        if (t >= fallAgain) { tilt = out(span(t, fallAgain + i * .04, .35)) * 1.05; state = "down"; }
      }
      if (t >= c.rule) {
        tilt = 0; state = "dead";
        const group = Math.floor(i / 3);
        if (t >= c.slow + .2 + group * .35) state = "ok";
      }
      r.pivot.rotation.z = -tilt;
      const col = state === "ok" ? 0x1fae6a : state === "red" ? 0xff3b2f : state === "down" ? 0x6a1a14 : 0x2a3036;
      r.ledMat.color.setHex(col);
      r.mat.emissive.setHex(state === "red" ? 0xff3b2f : 0x1fae6a); r.mat.emissiveIntensity = state === "red" ? .5 + Math.sin(t * 20) * .3 : state === "ok" ? .08 : 0;
      r.pivot.position.y = state === "red" ? Math.abs(Math.sin(t * 40)) * .02 : 0;
    });
    pctTag.position.set(racks[2].pivot.position.x - .3, 3.45, .5); pctTag.visible = t > c.off && t < c.fall;
    teamsTag.visible = teamsOn && t < c.fall; mailTag.visible = t > c.three - .1 && t < c.fall;
    // Traffic particles: flow left → right into the first standing server; at the restart they arrive as one wave; at "shed" a gate drops some.
    const standing = racks.findIndex((_, i) => !(t >= D[i] && t < c.restart));
    const target = standing < 0 ? N - 1 : standing;
    parts.forEach((p, i) => {
      const purple = i % 3 === 0;
      const u = ((t * .55 + (p.userData.seed as number)) % 1);
      const x0 = -8.5, x1 = racks[target].pivot.position.x - W / 2;
      let x = x0 + (x1 - x0) * u, y = .6 + ((i * 37) % 13) / 13 * 1.6, z = ((i * 53) % 11) / 11 * .8 - .4;
      let visible = t > c.three && (!purple || teamsOn);
      let colour = purple ? 0x7b6cf6 : 0x4fa3ff;
      if (t >= c.restart && t < c.rule) { const wave = span(t, c.restart + .7, .5); x = x0 + (x1 - x0) * wave + ((i * 7) % 5) * .15; visible = wave > 0 && wave < 1; }
      if (t >= c.rule) {
        visible = t > c.shed; colour = 0x4fa3ff;
        const dropped = i % 4 === 0;
        if (dropped && x > shedGate.position.x) { y -= (x - shedGate.position.x) * .9; colour = 0xff3b2f; visible = visible && y > 0; }
      }
      p.visible = visible; p.position.set(x, y, z);
      (p.material as THREE.SpriteMaterial).color.setHex(colour);
    });
    shedGate.visible = gateTag.visible = t >= c.rule;
    redLight.intensity = t > c.fall && t < c.rule ? 26 + Math.sin(t * 12) * 8 : 0;
    gateLight.color.setHex(t > c.fall && t < c.rule ? 0xffb0a0 : 0x8fb8ff);
    void pulse;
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
