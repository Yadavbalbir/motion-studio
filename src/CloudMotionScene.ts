import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  type MotionScene, type Move, type XYZ, canvasTexture, clamp, createCamera, createStudio, blurredDraw,
  expoInOut, inOut, linear, mix, out, poseSpeed, poseTrack, shadowed, span, standard,
} from "./motion/core";
import type { CloudCues } from "./cloudMotionModel";

const INK = "#1f2c31", TEAL = "#247b69", ORANGE = "#cd5137", CREAM = "#f6efe1";
const USA: XYZ = [-4.6, 0, 1.4], CHINA: XYZ = [4.6, 0, 1.4], DC: XYZ = [0, 0, -2.8];
const GATE_X = 2.35, LANE_Z = 1.4;
const frac = (n: number) => n - Math.floor(n);
const rise = (n: number) => 1 + 2.4 * (n - 1) ** 3 + 1.4 * (n - 1) ** 2;

function plate(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, px = 256) {
  return canvasTexture(Math.round(width * px), Math.round(height * px), (ctx) => draw(ctx, ctx.canvas.width, ctx.canvas.height));
}
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

/** A camera-facing label tag. */
function tag(text: string, bg: string, width = 2.4) {
  const tex = plate(width, .62, (ctx, w, h) => {
    ctx.fillStyle = bg; roundRect(ctx, 0, 0, w, h, h / 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "700 80px 'Space Grotesk', sans-serif"; ctx.fillText(text, w / 2, h / 2 + 28);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, .62), new THREE.MeshBasicMaterial({ map: tex.texture, transparent: true }));
}

function pad(color: number) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(3.8, .28, 3.2, 4, .12), standard(color, .75));
  mesh.position.y = .14;
  return shadowed(mesh);
}

/** A generic AI accelerator: board, die and heat-sink fins. No brand marks. */
function chip() {
  const group = new THREE.Group();
  const board = new THREE.Mesh(new RoundedBoxGeometry(1.5, .12, 1.1, 3, .04), standard(0x1f6b4f, .5));
  const die = new THREE.Mesh(new RoundedBoxGeometry(.7, .1, .6, 2, .03), new THREE.MeshStandardMaterial({ color: 0x2a3c42, roughness: .3, metalness: .5, emissive: 0x7fffd4, emissiveIntensity: .25 }));
  die.position.y = .1;
  group.add(board, die);
  for (let i = 0; i < 6; i++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(.06, .22, .9), standard(0xb8c2c0, .3, .8)); fin.position.set(-.6 + i * .08, .17, 0); group.add(fin); }
  return shadowed(group);
}

function crate() {
  const group = new THREE.Group();
  const box = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1.0, 1.1, 3, .05), standard(0xc9a26b, .8));
  box.position.y = .5;
  const face = plate(1.3, .9, (ctx, w, h) => {
    ctx.fillStyle = "#c9a26b"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#8a6a3a"; ctx.lineWidth = 10; ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.font = "700 64px 'Space Grotesk', sans-serif"; ctx.fillText("AI CHIPS", w / 2, h / 2 + 4);
    ctx.font = "600 34px Inter, sans-serif"; ctx.fillText("SHIP TO: CHINA", w / 2, h / 2 + 60);
  });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .9), new THREE.MeshStandardMaterial({ map: face.texture, roughness: .8 }));
  label.position.set(0, .5, .556);
  group.add(box, label);
  return shadowed(group);
}

function gate() {
  const group = new THREE.Group();
  const post = new THREE.Mesh(new RoundedBoxGeometry(.24, 1.6, .24, 2, .05), standard(0x1f2c31, .5));
  post.position.set(0, .8, -1.3);
  const armTex = plate(3.2, .3, (ctx, w, h) => { for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? "#ffffff" : "#d8322b"; ctx.fillRect(i * w / 8, 0, w / 8, h); } });
  const arm = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.BoxGeometry(.18, .18, 3.2), new THREE.MeshStandardMaterial({ map: armTex.texture, roughness: .5 }));
  bar.position.z = 1.6;
  arm.add(bar); arm.position.set(0, 1.45, -1.3);
  group.add(post, arm);
  return { group: shadowed(group), arm };
}

function rack() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.2, 2.6, 1.0, 4, .08), standard(0x1f2c31, .45, .2));
  body.position.y = 1.3 + .28;
  group.add(body);
  const leds: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x0b0f10, emissive: 0x2fbf9a, emissiveIntensity: .8 });
    const led = new THREE.Mesh(new RoundedBoxGeometry(.9, .07, .04, 2, .02), mat);
    led.position.set(0, .7 + i * .36, .51); group.add(led); leds.push(mat);
  }
  return { group: shadowed(group), leds };
}

function laptop(screenText: string, accent: string) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.4, .08, .95, 3, .03), standard(0x2a3c42, .4, .4));
  base.position.y = .32;
  const lid = new THREE.Group();
  const shell = new THREE.Mesh(new RoundedBoxGeometry(1.4, .92, .06, 3, .03), standard(0x2a3c42, .4, .4));
  shell.position.y = .46;
  const tex = plate(1.3, .82, (ctx, w, h) => {
    ctx.fillStyle = "#0e1a1d"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent; roundRect(ctx, 40, h / 2 - 44, w - 80, 88, 20); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "700 58px 'Space Grotesk', sans-serif"; ctx.fillText(screenText, w / 2, h / 2 + 20);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .82), new THREE.MeshBasicMaterial({ map: tex.texture }));
  screen.position.set(0, .46, .032);
  lid.add(shell, screen); lid.position.set(0, .34, -.45); lid.rotation.x = -.18;
  group.add(base, lid);
  return shadowed(group);
}

function cab() {
  const group = new THREE.Group();
  const yellow = standard(0xe9b23b, .45, .1);
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.6, .7, 1.25, 4, .18), yellow);
  body.position.y = .62;
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.5, .6, 1.12, 4, .16), standard(0x2a3c42, .2, .3));
  cabin.position.set(-.1, 1.15, 0);
  group.add(body, cabin);
  for (const [x, z] of [[-.85, .62], [.85, .62], [-.85, -.62], [.85, -.62]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .22, 24), standard(0x1b1f20, .6));
    wheel.rotation.x = Math.PI / 2; wheel.position.set(x, .3, z); group.add(wheel);
  }
  const signMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd36a, emissiveIntensity: 0 });
  const sign = new THREE.Mesh(new RoundedBoxGeometry(.7, .22, .3, 2, .06), signMat);
  sign.position.set(-.1, 1.58, 0);
  group.add(sign);
  return { group: shadowed(group), signMat };
}

function cable(a: XYZ, b: XYZ, lift: number, color: number, radius = .05) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const mid = va.clone().lerp(vb, .5); mid.y += lift;
  const curve = new THREE.QuadraticBezierCurve3(va, mid, vb);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, radius, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0 }));
  const count = mesh.geometry.index!.count;
  const set = (drawn: number, opacity: number) => {
    mesh.geometry.setDrawRange(0, Math.floor(clamp(drawn) * count));
    (mesh.material as THREE.MeshBasicMaterial).opacity = opacity;
    mesh.visible = opacity > .01 && drawn > 0;
  };
  set(0, 0);
  return { mesh, curve, set };
}

function glowDisc(radius: number, color: number) {
  const tex = canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "#ffffffcc"); g.addColorStop(.6, "#ffffff44"); g.addColorStop(1, "#ffffff00");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: tex.texture, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = .3;
  return mesh;
}

export function createCloudScene(output: HTMLCanvasElement, c: CloudCues): MotionScene {
  const studio = createStudio(output);
  const { scene } = studio;
  const { camera, shot } = createCamera();

  // Three places.
  const pads = [pad(0xd9cdb3), pad(0xcfd9d3), pad(0xe2c9bd)];
  pads[0].position.set(USA[0], .14, USA[2]); pads[1].position.set(DC[0], .14, DC[2]); pads[2].position.set(CHINA[0], .14, CHINA[2]);
  scene.add(...pads);
  const placeTags = [tag("USA", INK, 1.6), tag("DATA CENTER · SG / MY", TEAL, 4.2), tag("CHINA", ORANGE, 1.9)];
  scene.add(...placeTags);

  // Data center with GPU racks.
  const racks = [rack(), rack()];
  racks[0].group.position.set(DC[0] - .75, 0, DC[2]); racks[1].group.position.set(DC[0] + .75, 0, DC[2]);
  racks.forEach((r) => scene.add(r.group));
  const dcGlow = glowDisc(2.6, 0x2fbf9a); dcGlow.position.set(DC[0], .3, DC[2]); scene.add(dcGlow);
  const meterTex = canvasTexture(640, 220, () => undefined);
  const meter = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .65), new THREE.MeshBasicMaterial({ map: meterTex.texture, transparent: true }));
  scene.add(meter);
  let lastMeter = "";
  const drawMeter = (text: string) => {
    if (text === lastMeter) return; lastMeter = text;
    const { ctx, canvas, texture } = meterTex;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#0e1a1d"; roundRect(ctx, 0, 0, canvas.width, canvas.height, 40); ctx.fill();
    ctx.fillStyle = "#9fb2ad"; ctx.font = "600 40px Inter, sans-serif"; ctx.fillText("GPU-HOURS RENTED", 40, 66);
    ctx.fillStyle = "#ffc46b"; ctx.font = "700 110px 'Space Grotesk', monospace"; ctx.fillText(text, 40, 190);
    texture.needsUpdate = true;
  };

  // The chip, its crate, the ship lane and the border gate.
  const theChip = chip(); scene.add(theChip);
  const box = crate(); scene.add(box);
  const border = gate(); border.group.position.set(GATE_X, 0, LANE_Z); scene.add(border.group);
  const shipNo = tag("SHIP ✕", "#d8322b", 1.9); scene.add(shipNo);

  // China side: the remote user, plus fake identities for the KYC beat.
  const user = laptop("LOGIN", TEAL); user.position.set(CHINA[0] - .2, .28, CHINA[2]); user.rotation.y = -.5; scene.add(user);
  const fakes = [laptop("SHELL CO", "#7b6a50"), laptop("FAKE ID", "#7b6a50"), laptop("VPN", "#7b6a50")];
  fakes.forEach((f, i) => { f.position.set(CHINA[0] + 1.25 * (i - 1) + .2, .28, CHINA[2] + 1.05); f.rotation.y = -.35; scene.add(f); });
  const whoTag = tag("WHO?", "#d8322b", 1.7); scene.add(whoTag);
  const locTag = tag("LOCATION ✓", TEAL, 2.6); scene.add(locTag);

  // Remote access cable and the packets that travel over it.
  const link = cable([CHINA[0] - .2, 1.1, CHINA[2] - .3], [DC[0] + 1.2, 1.9, DC[2] + .2], 2.6, 0xffc46b);
  scene.add(link.mesh);
  const jobMat = new THREE.MeshStandardMaterial({ color: 0xcd5137, emissive: 0xcd5137, emissiveIntensity: .5 });
  const resMat = new THREE.MeshStandardMaterial({ color: 0x2fbf9a, emissive: 0x2fbf9a, emissiveIntensity: .6 });
  const badMat = new THREE.MeshStandardMaterial({ color: 0xd8322b, emissive: 0xd8322b, emissiveIntensity: .8 });
  const PACKETS = 6;
  const jobs = Array.from({ length: PACKETS }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(.32, .32, .32, 2, .06), jobMat); scene.add(m); return m; });
  const results = Array.from({ length: PACKETS }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.17, 20, 14), resMat); scene.add(m); return m; });

  // New rule: a license gate at the data center, and a KYC scanner on the cable.
  const licenseGate = new THREE.Group();
  const lgPosts = [-1.6, 1.6].map((x) => { const p = new THREE.Mesh(new RoundedBoxGeometry(.22, 2.6, .22, 2, .05), standard(0x1f2c31, .5)); p.position.set(x, 1.3, 0); return p; });
  const lgTex = plate(3.6, .7, (ctx, w, h) => { ctx.fillStyle = "#247b69"; roundRect(ctx, 0, 0, w, h, 30); ctx.fill(); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "700 86px 'Space Grotesk', sans-serif"; ctx.fillText("LICENSE REQUIRED", w / 2, h / 2 + 40); });
  const lgBoard = new THREE.Mesh(new RoundedBoxGeometry(3.6, .7, .12, 3, .04), standard(0x247b69, .5));
  const lgFace = new THREE.Mesh(new THREE.PlaneGeometry(3.5, .66), new THREE.MeshStandardMaterial({ map: lgTex.texture, roughness: .5 }));
  lgFace.position.z = .065; lgBoard.add(lgFace); lgBoard.position.y = 2.75;
  licenseGate.add(...lgPosts, lgBoard);
  licenseGate.position.set(DC[0], 0, DC[2] + 2.0);
  scene.add(shadowed(licenseGate));
  const scanTex = plate(2.2, .5, (ctx, w, h) => { ctx.fillStyle = INK; roundRect(ctx, 0, 0, w, h, 24); ctx.fill(); ctx.fillStyle = "#9ff3d9"; ctx.textAlign = "center"; ctx.font = "700 72px 'Space Grotesk', sans-serif"; ctx.fillText("KYC SCAN", w / 2, h / 2 + 26); });
  const scanner = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.9, .09, 12, 48), new THREE.MeshStandardMaterial({ color: 0x1f2c31, emissive: 0x2fbf9a, emissiveIntensity: .9 }));
  const scanLabel = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .5), new THREE.MeshBasicMaterial({ map: scanTex.texture, transparent: true }));
  scanLabel.position.y = 1.3;
  scanner.add(ring, scanLabel);
  scene.add(scanner);
  const scanAt = .78;
  const scanPoint = link.curve.getPoint(scanAt);

  // The cab analogy.
  const taxi = cab(); taxi.group.position.set(0, 0, 4.4); taxi.group.rotation.y = -.35; scene.add(taxi.group);
  const lockTag = tag("BUY ✕", "#d8322b", 1.7), rideTag = tag("RIDE ✓", TEAL, 1.8);
  scene.add(lockTag, rideTag);

  // Camera.
  const wide = (w: number, dir: XYZ = [0, .55, 1]) => shot([0, 1.1, -.5], dir, w);
  const dcShot = (w: number, dir: XYZ = [.15, .35, 1]) => shot([DC[0] + .6, 1.6, DC[2] + .6], dir, w);
  const linkShot = (w: number, dir: XYZ = [.35, .5, 1]) => shot([2.4, 1.5, -.8], dir, w);
  const moves: Move[] = [
    [0, 0, linkShot(9.4)],
    [0, c.reveal, linkShot(8.8, [.3, .48, 1]), linear],
    [c.reveal, c.reveal + .45, dcShot(6.6), expoInOut],
    [c.reveal + .45, c.cab, dcShot(6.1, [.1, .35, 1]), linear],
    [c.cab, c.cab + .45, shot([0, .9, 4.4], [.25, .3, 1], 5.2), expoInOut],
    [c.cab + .45, c.chipsToo, shot([0, .9, 4.4], [.2, .3, 1], 4.8), linear],
    [c.chipsToo, c.chipsToo + .5, wide(12.2), expoInOut],
    [c.chipsToo + .5, c.ban, wide(11.6), linear],
    [c.ban, c.ban + .45, shot([-1.6, .9, LANE_Z], [0, .45, 1], 8.6), expoInOut],
    [c.ban + .45, c.why, shot([-1.0, .9, LANE_Z], [.05, .45, 1], 8.2), linear],
    [c.why, c.why + .5, wide(12.2, [0, .7, 1]), expoInOut],
    [c.why + .5, c.remote, wide(11.6, [0, .7, 1]), linear],
    [c.remote, c.remote + .5, linkShot(9.6, [.4, .55, 1]), inOut],
    [c.remote + .5, c.cloud, linkShot(9.0, [.38, .55, 1]), linear],
    [c.cloud, c.cloud + .45, dcShot(7.2), expoInOut],
    [c.cloud + .45, c.still, dcShot(6.6, [.1, .35, 1]), linear],
    [c.still, c.still + .5, dcShot(5.4, [-.05, .3, 1]), inOut],
    [c.still + .5, c.location, dcShot(5.1, [-.05, .3, 1]), linear],
    [c.location, c.location + .45, wide(12, [0, .75, 1]), expoInOut],
    [c.location + .45, c.who, wide(11.4, [0, .75, 1]), linear],
    [c.who, c.who + .5, shot([CHINA[0], 1.0, CHINA[2]], [-.2, .4, 1], 6.4), inOut],
    [c.who + .5, c.rule, shot([CHINA[0], 1.0, CHINA[2]], [-.15, .4, 1], 6.0), linear],
    [c.rule, c.rule + .45, shot([DC[0], 1.6, DC[2] + 1.6], [0, .35, 1], 8.6), expoInOut],
    [c.rule + .45, c.hard, shot([DC[0], 1.6, DC[2] + 1.6], [.05, .35, 1], 8.0), linear],
    [c.hard, c.hard + .45, shot([CHINA[0], .9, CHINA[2] + .6], [-.15, .45, 1], 7.2), expoInOut],
    [c.hard + .45, c.kyc, shot([CHINA[0], .9, CHINA[2] + .6], [-.1, .45, 1], 6.7), linear],
    [c.kyc, c.kyc + .5, linkShot(9.4, [.45, .5, 1]), inOut],
    [c.kyc + .5, c.ask, linkShot(8.8, [.42, .5, 1]), linear],
    [c.ask, c.ask + .5, wide(12), inOut],
    [c.ask + .5, c.end, wide(11.4), linear],
  ];
  const pose = poseTrack(moves);

  const setTag = (m: THREE.Mesh, on: number, p: XYZ) => {
    m.visible = on > .01;
    m.position.set(p[0], p[1] + Math.sin(p[0] + p[2]) * 0, p[2]);
    m.scale.setScalar(Math.max(.01, on));
    m.quaternion.copy(camera.quaternion);
  };
  const win = (t: number, a: number, b: number, d = .35) => out(span(t, a, d)) * (1 - inOut(span(t, b - .3, .3)));
  const arc = (a: XYZ, b: XYZ, n: number, h: number): XYZ => { const p = mix(a, b, n); p[1] += Math.sin(Math.PI * n) * h; return p; };

  function apply(t: number) {
    const view = pose(t);
    const kick = (at: number, a = .06) => t > at && t < at + .3 ? Math.exp(-(t - at) * 16) * a : 0;
    const shake = kick(c.reveal + .6, .05) + kick(c.noShip + .6, .08) + kick(c.license, .06);
    camera.position.set(view.p[0] + Math.sin(t * 91) * shake, view.p[1] + Math.cos(t * 77) * shake, view.p[2]);
    camera.lookAt(...view.l);
    camera.fov = view.fov; camera.updateProjectionMatrix();
    studio.mood(0);

    // Place tags: shown on the wide establishing shots only.
    const tagsOn = win(t, c.chipsToo, c.cloud) + win(t, c.location, c.who + .2) + win(t, c.ask, c.end + 1);
    setTag(placeTags[0], clamp(tagsOn), [USA[0], 2.3, USA[2]]);
    setTag(placeTags[1], clamp(tagsOn), [DC[0], 3.6, DC[2]]);
    setTag(placeTags[2], clamp(tagsOn + win(t, 0, c.cab) * .9), [CHINA[0], 2.3, CHINA[2]]);

    // Racks: alive whenever the data center is in play.
    racks.forEach((r, k) => r.leds.forEach((m, i) => { m.emissiveIntensity = .5 + .5 * Math.abs(Math.sin(t * 3 + i * .7 + k)); }));
    (dcGlow.material as THREE.MeshBasicMaterial).opacity = t < c.cab || (t > c.dc + .6 && t < c.ask) ? .35 + Math.sin(t * 2) * .05 : .12;

    // Chip journey: USA crate → blocked at the gate → installed in the data center.
    const crateUp = t > c.ban - .2 && t < c.dc + .9;
    box.visible = crateUp;
    if (crateUp) {
      const toGate = inOut(span(t, c.noShip, .7)), back = inOut(span(t, c.noShip + .75, .4));
      const toDc = inOut(span(t, c.dc + .1, .8));
      const atGate = USA[0] + (GATE_X - 1.0 - USA[0]) * toGate - back * 1.2;
      const lane: XYZ = [atGate, .28, LANE_Z];
      const p = toDc > 0 ? arc(lane, [DC[0], .28, DC[2] + 1.2], toDc, 1.6) : lane;
      box.position.set(...p);
      box.scale.setScalar(Math.max(.01, out(span(t, c.ban - .2, .4)) * (1 - span(t, c.dc + .75, .15))));
      box.rotation.y = toDc * .4;
    }
    const chipIn = out(span(t, c.dc + .8, .5));
    theChip.visible = chipIn > .01;
    theChip.position.set(DC[0] + .75, 2.95 + (1 - chipIn) * 1.2 + Math.sin(t * 2) * .03, DC[2] + .1);
    theChip.rotation.y = t * .6;
    theChip.scale.setScalar(Math.max(.01, chipIn));
    const barDown = t > c.noShip - .2 && t < c.dc + .5 ? 1 : 0;
    border.group.visible = t > c.ban - .3 && t < c.cloud;
    border.arm.rotation.x = 0; border.arm.rotation.z = 0;
    border.arm.rotation.y = 0;
    border.arm.children[0].position.z = 1.6;
    border.arm.rotation.x = (1 - barDown) * -1.2;
    setTag(shipNo, win(t, c.noShip + .6, c.dc + .2), [GATE_X, 2.4, LANE_Z]);

    // Remote access cable + packets: the hook (frame 0) and the cloud-rent explanation.
    const linkOn = clamp(win(t, -1, c.cab, .01) + win(t, c.remote, c.location) + win(t, c.kyc, c.ask));
    link.set(t < c.cab ? 1 : span(t, c.remote, .6), .9 * linkOn);
    const flowing = t < c.cab || (t > c.remote + .3 && t < c.location) || (t > c.kyc + .3 && t < c.ask);
    const kycMode = t > c.kyc;
    jobs.forEach((m, i) => {
      const u = frac(t / 2.2 + i / PACKETS);
      m.visible = flowing && u < .97;
      if (!m.visible) return;
      const bad = kycMode && i % 3 !== 0;
      const stopAt = bad ? scanAt : 1;
      const uu = Math.min(u * 1.1, stopAt);
      m.position.copy(link.curve.getPoint(uu));
      m.material = bad && uu >= stopAt - .02 ? badMat : jobMat;
      m.scale.setScalar(bad && uu >= stopAt - .02 ? 1 - span(u * 1.1, stopAt, .15) : linkOn);
      m.rotation.set(t * 2 + i, t * 1.5, 0);
    });
    results.forEach((m, i) => {
      const u = frac(t / 2.2 + i / PACKETS + .5);
      const ok = !kycMode || i % 3 === 0;
      m.visible = flowing && ok && (t < c.cab || t > c.login);
      if (!m.visible) return;
      m.position.copy(link.curve.getPoint(1 - u));
      m.scale.setScalar(linkOn);
    });

    // GPU-hours meter on the rack.
    const meterOn = win(t, c.cloud + .3, c.location);
    meter.visible = meterOn > .01;
    meter.position.set(DC[0] - .75, 3.25, DC[2] + .6);
    meter.scale.setScalar(Math.max(.01, meterOn));
    meter.quaternion.copy(camera.quaternion);
    drawMeter(String(Math.floor(Math.max(0, t - c.cloud) * 37)).padStart(4, "0"));

    // Location vs user.
    setTag(locTag, win(t, c.location + .3, c.who + .5), [DC[0], 4.4, DC[2]]);
    setTag(whoTag, win(t, c.who + .8, c.rule), [CHINA[0] - .2, 2.2, CHINA[2]]);
    user.visible = t < c.cab || (t > c.why && t < c.end);
    (user.children[1].children[1] as THREE.Mesh).visible = true;

    // License gate drops in at the rule.
    const lg = t < c.ask ? rise(clamp(out(span(t, c.license - .15, .45)))) : 1 - inOut(span(t, c.ask, .4));
    licenseGate.visible = lg > .01 && t > c.license - .2;
    licenseGate.position.y = (1 - Math.min(lg, 1.1)) * 4;

    // Fake identities + KYC scanner.
    fakes.forEach((f, i) => {
      const n = t < c.ask ? out(span(t, c.hard + .5 + i * .3, .35)) : 1 - inOut(span(t, c.ask, .3));
      f.visible = n > .01 && t > c.hard;
      f.scale.setScalar(Math.max(.01, n));
    });
    const sc = win(t, c.kyc + .3, c.ask);
    scanner.visible = sc > .01;
    scanner.position.copy(scanPoint);
    scanner.scale.setScalar(Math.max(.01, sc));
    scanner.quaternion.copy(camera.quaternion);
    (ring.material as THREE.MeshStandardMaterial).emissiveIntensity = .7 + .4 * Math.sin(t * 8);

    // The cab: can't buy, can ride.
    const cabOn = win(t, c.cab - .1, c.chipsToo + .4);
    taxi.group.visible = cabOn > .01;
    taxi.group.scale.setScalar(Math.max(.01, cabOn));
    taxi.signMat.emissiveIntensity = t > c.cab + 1.2 ? 1.6 : 0;
    setTag(lockTag, win(t, c.cab + .4, c.cab + 1.2), [0, 2.35, 4.4]);
    setTag(rideTag, win(t, c.cab + 1.2, c.chipsToo + .3), [0, 2.35, 4.4]);
  }

  function speed(t: number) { return poseSpeed(pose(t), pose(t + 1 / 30)); }
  return { draw: (t) => blurredDraw(studio, camera, t, speed(t), apply), dispose: studio.dispose };
}
