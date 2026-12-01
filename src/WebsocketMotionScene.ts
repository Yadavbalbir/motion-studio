import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  type MotionScene, type Move, type XYZ, blurredDraw, canvasTexture, clamp, createCamera, createStudio,
  expoInOut, inOut, linear, mix, out, poseSpeed, poseTrack, seeded, shadowed, span, standard,
} from "./motion/core";
import { createInvestor } from "./motion/Character";
import { type WebsocketCues, priceTicks } from "./websocketMotionModel";

const INK = "#1f2c31", TEAL = "#247b69", ORANGE = "#cd5137", CREAM = "#f6efe1", GREEN = "#1f9d6c", RED = "#d2493a";
const CHAR: XYZ = [-1.9, 0, 1.3];
const CHAR_YAW = .38;
const HP: XYZ = [-1.8, 1.62, 1.1];
const SRV: XYZ = [2.7, 0, -1.2];
const ORD: XYZ = [1.0, 0, 3.1];
const CROWD: XYZ[] = [
  [-5.0, 1.5, -2.6], [-3.4, 2.1, -3.6], [-1.4, 1.7, -4.0], [.3, 2.3, -3.9], [-5.6, 2.0, -.2],
  [-5.0, 1.4, 2.9], [-.6, 1.6, 3.7], [.9, 2.2, 3.4], [-6.0, 2.5, 1.5], [-3.0, 2.7, -5.0],
];
const BASE_PRICE = 145;
const frac = (n: number) => n - Math.floor(n);
const pulse = (t: number, at: number, len: number) => t > at && t < at + len ? Math.sin(Math.PI * (t - at) / len) : 0;

function plate(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, px = 256) {
  const w = Math.round(width * px), h = Math.round(height * px);
  return canvasTexture(w, h, (ctx) => draw(ctx, w, h));
}
function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function server(label: string) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1f2c31, roughness: .45, metalness: .2, emissive: 0xff3b2f, emissiveIntensity: 0 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.5, 2.6, 1.2, 4, .08), bodyMat);
  body.position.y = 1.3;
  const face = plate(1.3, 2.3, (ctx, w, h) => {
    ctx.fillStyle = "#26363c"; rr(ctx, 0, 0, w, h, 30); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const y = 30 + i * 78;
      ctx.fillStyle = "#33474e"; rr(ctx, 28, y, w - 56, 56, 12); ctx.fill();
      ctx.fillStyle = "#182327"; for (let k = 0; k < 6; k++) ctx.fillRect(52 + k * 34, y + 14, 18, 28);
    }
    ctx.fillStyle = "#c9d6d2"; ctx.font = "700 44px 'Space Grotesk', sans-serif"; ctx.textAlign = "center"; ctx.fillText(label, w / 2, h - 34);
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.3), new THREE.MeshStandardMaterial({ map: face.texture, roughness: .55 }));
  front.position.set(0, 1.3, .605);
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x0b0f10, emissive: 0x2fbf9a, emissiveIntensity: 1.4, roughness: .3 });
  const led = new THREE.Mesh(new RoundedBoxGeometry(1.1, .09, .05, 2, .02), ledMat);
  led.position.set(0, 2.52, .62);
  group.add(body, front, led);
  return { group: shadowed(group), bodyMat, ledMat };
}

/** A label chip (envelope, reply, status) drawn once; used as a flat card that faces the camera. */
function chip(text: string, bg: string, fg: string, width: number, sub = "") {
  const h = sub ? .42 : .3;
  const tex = plate(width, h, (ctx, w, hh) => {
    ctx.fillStyle = bg; rr(ctx, 0, 0, w, hh, 30); ctx.fill();
    ctx.fillStyle = fg; ctx.textAlign = "center";
    ctx.font = `700 ${sub ? 46 : 50}px 'Space Grotesk', sans-serif`; ctx.fillText(text, w / 2, sub ? 52 : hh / 2 + 18);
    if (sub) { ctx.font = "600 30px Inter, sans-serif"; ctx.globalAlpha = .85; ctx.fillText(sub, w / 2, 92); ctx.globalAlpha = 1; }
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, h), new THREE.MeshBasicMaterial({ map: tex.texture, transparent: true, depthWrite: false }));
  mesh.renderOrder = 5;
  return mesh;
}

function smallPhone() {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(new RoundedBoxGeometry(.34, .64, .05, 4, .04), standard(0x161c20, .3, .4));
  const tex = plate(.3, .6, (ctx, w, h) => {
    ctx.fillStyle = CREAM; rr(ctx, 0, 0, w, h, 18); ctx.fill();
    ctx.fillStyle = TEAL; ctx.fillRect(0, 0, w, 26);
    ctx.fillStyle = INK; ctx.font = "700 18px 'Space Grotesk', sans-serif"; ctx.fillText("PWL", 8, 52);
    ctx.fillStyle = GREEN; ctx.font = "700 20px 'Space Grotesk', sans-serif"; ctx.fillText("₹145.20", 8, 80);
    ctx.strokeStyle = GREEN; ctx.lineWidth = 3; ctx.beginPath();
    [0, 6, 3, 9, 5, 12, 8].forEach((y, i) => ctx.lineTo(8 + i * 9, 130 - y * 2)); ctx.stroke();
  }, 256);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.3, .6), new THREE.MeshStandardMaterial({ map: tex.texture, emissive: 0xffffff, emissiveMap: tex.texture, emissiveIntensity: .5 }));
  screen.position.z = .026;
  group.add(shell, screen);
  return shadowed(group);
}

function glowDisc(radius: number, color: number) {
  const tex = canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "#ffffffcc"); g.addColorStop(.6, "#ffffff44"); g.addColorStop(1, "#ffffff00");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: tex.texture, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
}

function tube(a: THREE.Vector3, b: THREE.Vector3, lift: number, color: number, radius: number) {
  const mid = a.clone().lerp(b, .5); mid.y += lift;
  const curve = new THREE.QuadraticBezierCurve3(a.clone(), mid, b.clone());
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, radius, 10), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }));
  const count = mesh.geometry.index!.count;
  const set = (from: number, to: number, opacity: number) => {
    const a0 = Math.floor(clamp(from) * count / 6) * 6, a1 = Math.floor(clamp(to) * count / 6) * 6;
    mesh.geometry.setDrawRange(a0, Math.max(0, a1 - a0));
    (mesh.material as THREE.MeshBasicMaterial).opacity = opacity;
    mesh.visible = opacity > .01 && a1 > a0;
  };
  set(0, 0, 0);
  return { mesh, curve, set };
}

export function createWebsocketScene(output: HTMLCanvasElement, c: WebsocketCues): MotionScene {
  const studio = createStudio(output);
  const { scene } = studio;

  // --- Phone screen: a demo trading app drawn per state, redrawn only when its content changes.
  const ticks = priceTicks(c);
  const rand = seeded(41);
  const deltas = ticks.map(() => Math.round((rand() - .42) * 90) / 100);
  const priceAt = (t: number) => {
    let p = BASE_PRICE, n = 0, last = 0;
    ticks.forEach((at, i) => { if (t >= at) { p += deltas[i]; n++; last = deltas[i]; } });
    return { p, n, last };
  };
  const screenTex = canvasTexture(540, 1100, () => undefined);
  let screenKey = "";
  const fmt = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const TAPS = [c.watch + .3, c.buy + .45];
  function drawScreen(mode: string, t: number) {
    const { p, n, last } = priceAt(t);
    const flash = ticks.some((at) => t >= at && t < at + .25);
    const tap = TAPS.map((at) => (t - at) / .45).find((u) => u >= 0 && u < 1) ?? -1;
    const key = `${mode}|${n}|${flash}|${Math.floor(tap * 8)}`;
    if (key === screenKey) return;
    screenKey = key;
    const { ctx, canvas, texture } = screenTex;
    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = CREAM; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = TEAL; ctx.fillRect(0, 0, w, 120);
    ctx.fillStyle = "#fff"; ctx.font = "700 40px 'Space Grotesk', sans-serif"; ctx.fillText("demo trading app", 30, 80);
    const liveRow = (y: number, grey: boolean) => {
      ctx.fillStyle = flash && !grey ? (last >= 0 ? "#d9f2e4" : "#fbe0da") : "#fffaf0"; rr(ctx, 24, y, w - 48, 250, 26); ctx.fill();
      ctx.fillStyle = grey ? "#9a9a8e" : INK; ctx.font = "700 46px 'Space Grotesk', sans-serif"; ctx.fillText("PWL", 52, y + 64);
      ctx.fillStyle = "#8a8578"; ctx.font = "600 26px Inter, sans-serif"; ctx.fillText("PhysicsWallah · NSE", 160, y + 62);
      ctx.fillStyle = grey ? "#a8a89c" : (last >= 0 ? GREEN : RED); ctx.font = "700 76px 'Space Grotesk', sans-serif"; ctx.fillText(`₹${fmt(p)}`, 52, y + 150);
      const pct = (p - BASE_PRICE) / BASE_PRICE * 100;
      ctx.font = "700 30px Inter, sans-serif"; ctx.fillText(`${pct >= 0 ? "▲" : "▼"} ${Math.abs(pct).toFixed(2)}% · listing day`, 52, y + 208);
      ctx.strokeStyle = grey ? "#c4c2b6" : GREEN; ctx.lineWidth = 6; ctx.beginPath();
      for (let i = 0; i < 9; i++) { const v = Math.sin(i * 1.7 + n * .9) * 18 + i * 3; ctx.lineTo(w - 230 + i * 22, y + 150 - v); }
      ctx.stroke();
    };
    const status = (text: string, color: string, y = 170) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(52, y - 12, 12, 0, Math.PI * 2); ctx.fill();
      ctx.font = "700 34px Inter, sans-serif"; ctx.fillText(text, 76, y);
    };
    const button = (text: string, y: number, bg: string, pressed = false) => {
      ctx.fillStyle = bg; rr(ctx, 40, y, w - 80, 120, 60); ctx.fill();
      if (pressed) { ctx.fillStyle = "#ffffff55"; rr(ctx, 40, y, w - 80, 120, 60); ctx.fill(); }
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "700 48px 'Space Grotesk', sans-serif"; ctx.fillText(text, w / 2, y + 78); ctx.textAlign = "left";
    };
    if (false) {
    } else if (mode === "add") {
      ctx.fillStyle = "#fffaf0"; rr(ctx, 24, 170, w - 48, 90, 45); ctx.fill();
      ctx.fillStyle = "#8a8578"; ctx.font = "600 34px Inter, sans-serif"; ctx.fillText("🔍  physicswallah", 56, 228);
      ctx.fillStyle = "#fffaf0"; rr(ctx, 24, 300, w - 48, 140, 26); ctx.fill();
      ctx.fillStyle = INK; ctx.font = "700 44px 'Space Grotesk', sans-serif"; ctx.fillText("PWL", 52, 370);
      ctx.fillStyle = "#8a8578"; ctx.font = "600 26px Inter, sans-serif"; ctx.fillText("PhysicsWallah Ltd · ₹145", 52, 410);
      ctx.fillStyle = TEAL; rr(ctx, w - 190, 330, 140, 80, 40); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "700 36px 'Space Grotesk', sans-serif"; ctx.fillText("+ Add", w - 172, 384);
    } else if (mode === "buy" || mode === "placed" || mode === "complete") {
      status("LIVE", GREEN); liveRow(200, false);
      if (mode === "buy") button("BUY", 520, GREEN, true);
      else {
        ctx.fillStyle = mode === "complete" ? "#d9f2e4" : "#fff3dc"; rr(ctx, 24, 500, w - 48, 200, 26); ctx.fill();
        ctx.fillStyle = mode === "complete" ? GREEN : "#b26a12"; ctx.font = "700 48px 'Space Grotesk', sans-serif";
        ctx.fillText(mode === "complete" ? "COMPLETE ✓" : "Order placed", 52, 590);
        ctx.font = "600 30px Inter, sans-serif"; ctx.fillText(mode === "complete" ? "1 share · PWL" : "order_id 2511••••", 52, 650);
      }
    } else {
      const grey = mode === "reconnect";
      status(grey ? "Reconnecting…" : "LIVE", grey ? "#a0998a" : GREEN);
      liveRow(200, grey);
      ctx.fillStyle = "#6f6a5e"; ctx.font = "600 30px Inter, sans-serif"; ctx.fillText(grey ? "waiting for network" : "Watchlist · 1 stock", 40, 520);
    }
    if (tap >= 0) {
      const [x, y] = mode === "add" ? [w - 120, 370] : [w / 2, 580];
      ctx.fillStyle = `rgba(255,255,255,${.55 * (1 - tap)})`; ctx.beginPath(); ctx.arc(x, y, 30 + tap * 110, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#9a8b6e"; ctx.font = "500 20px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("ILLUSTRATIVE APP & PRICE TICKS", w / 2, h - 30); ctx.textAlign = "left";
    texture.needsUpdate = true;
  }

  // --- The investor.
  const investor = createInvestor(screenTex.texture);
  investor.root.position.set(...CHAR);
  investor.root.rotation.y = CHAR_YAW;
  scene.add(investor.root);
  // His phone once raised: the POV push-in ends on this screen.
  investor.update({ grab: 1, raise: 1, hover: 0, press: 0, look: 1, turn: 0, sway: 0, breathe: 0 });
  const CPS = investor.screenWorld();
  const CN = new THREE.Vector3(0, 0, 1).applyQuaternion(investor.display.getWorldQuaternion(new THREE.Quaternion())).normalize();

  // The hero phone: after the POV the story stays on the phone, opposite the servers.
  const hero = new THREE.Group();
  const heroShell = new THREE.Mesh(new RoundedBoxGeometry(.8, 1.56, .07, 6, .09), standard(0x14191d, .3, .4));
  const heroMat = new THREE.MeshStandardMaterial({ map: screenTex.texture, roughness: .3, emissive: 0xffffff, emissiveMap: screenTex.texture, emissiveIntensity: .55 });
  const heroDisplay = new THREE.Mesh(new THREE.PlaneGeometry(.74, 1.5), heroMat);
  heroDisplay.position.z = .036;
  const camBump = new THREE.Mesh(new RoundedBoxGeometry(.22, .22, .03, 3, .04), standard(0x0e1215, .3, .4));
  camBump.position.set(-.22, .58, -.05);
  hero.add(heroShell, heroDisplay, camBump);
  const HERO_SCALE = 1.6;
  hero.position.set(...HP); hero.rotation.set(-.06, .3, 0); hero.scale.setScalar(HERO_SCALE);
  scene.add(shadowed(hero));
  heroDisplay.castShadow = false;
  hero.updateMatrixWorld(true);
  const PS = heroDisplay.getWorldPosition(new THREE.Vector3());
  const heroQuat = heroDisplay.getWorldQuaternion(new THREE.Quaternion());
  const screenNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(heroQuat).normalize();
  // Links leave from the phone's top edge so they never cross the screen in close-ups.
  const PL = new THREE.Vector3(0, .82 * HERO_SCALE, 0).applyQuaternion(heroQuat).add(PS);

  // --- Servers.
  const price = server("PRICE SERVER");
  price.group.position.set(...SRV); price.group.rotation.y = -.25;
  scene.add(price.group);
  const priceGlow = glowDisc(1.9, 0xff3b2f); priceGlow.rotation.x = -Math.PI / 2; priceGlow.position.set(SRV[0], .03, SRV[2]);
  scene.add(priceGlow);
  const orders = server("ORDERS");
  orders.group.position.set(...ORD); orders.group.rotation.y = -.35; orders.group.scale.setScalar(.75);
  scene.add(orders.group);
  const SP = new THREE.Vector3(SRV[0] - .45, 1.9, SRV[2] + .62);
  const OP = new THREE.Vector3(ORD[0] - .35, 1.4, ORD[2] + .45);

  // --- The WebSocket line (and its broken halves for the metro twist).
  const line = tube(PL, SP, 1.1, 0x2fbf9a, .045);
  const halo = tube(PL, SP, 1.1, 0x2fbf9a, .11);
  const serverStub = tube(PL, SP, 1.1, 0x2fbf9a, .045);
  scene.add(line.mesh, halo.mesh, serverStub.mesh);
  const sparks = [glowDisc(.45, 0xffb347), glowDisc(.45, 0xffb347)];
  sparks.forEach((s) => scene.add(s));
  const httpPath = new THREE.QuadraticBezierCurve3(PL.clone(), PL.clone().lerp(OP, .5).add(new THREE.Vector3(0, .6, .4)), OP.clone());
  const requestPath = (from: THREE.Vector3, lift: number) => new THREE.QuadraticBezierCurve3(from.clone(), from.clone().lerp(SP, .5).add(new THREE.Vector3(0, lift, 0)), SP.clone());

  // --- Envelopes and chips.
  const env = {
    get: () => chip("GET /price", CREAM, INK, .9),
    reply: () => chip("₹145.20", TEAL, "#fff", .8),
    tiny: () => chip("GET", CREAM, INK, .42),
  };
  const mainReq = [env.get(), env.get()], mainRep = [env.reply(), env.reply()];
  const crowdReq = CROWD.map(() => env.tiny());
  const spike = chip("₹146.10 ▲", GREEN, "#fff", 1.0);
  const upgrade = chip("Upgrade: websocket", "#e0a03c", INK, 1.5);
  const accept = chip("101", TEAL, "#fff", 1.5, "Switching Protocols");
  const ltp = chip("LTP · 8 bytes", "#fffaf0", INK, 1.3);
  const subscribe = chip("subscribe: PWL", "#e0a03c", INK, 1.35);
  const post = chip("POST /orders", ORANGE, "#fff", 1.25);
  const orderId = chip("order_id ✓", TEAL, "#fff", 1.05);
  const complete = chip("COMPLETE ✓", GREEN, "#fff", 1.15);
  const retryChips = ["1s", "2s", "4s"].map((s) => chip(`retry ${s}`, "#fffaf0", INK, .85));
  const allChips = [...mainReq, ...mainRep, ...crowdReq, spike, upgrade, accept, ltp, subscribe, post, orderId, complete, ...retryChips];
  allChips.forEach((m) => scene.add(m));
  const packets = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 14), new THREE.MeshBasicMaterial({ color: 0xbaffe6 }));
    scene.add(m); return m;
  });
  const retryRings = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(.2, .26, 48), new THREE.MeshBasicMaterial({ color: 0xffd38a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    scene.add(m); return m;
  });

  // --- The crowd of other phones (polling flood, then one line each at scale).
  const crowd = CROWD.map((p) => { const ph = smallPhone(); ph.position.set(...p); ph.rotation.set(-.12, -p[0] * .05, 0); scene.add(ph); return ph; });
  const crowdLines = CROWD.map((p) => { const k = tube(new THREE.Vector3(...p), SP, .7, 0x2fbf9a, .028); scene.add(k.mesh); return k; });

  // --- Metro for the twist: tunnel lights streak past behind him, and a grab pole beside him.
  const tunnel = new THREE.Group();
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: .9 });
  const ARCHES = 10;
  const arches = Array.from({ length: ARCHES }, (_, i) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, .07, .07), lampMat);
    bar.position.set(0, i % 2 ? 3.4 : .55, -2.6 - (i % 3) * .5);
    tunnel.add(bar); return bar;
  });
  tunnel.position.set(HP[0], 0, HP[2]);
  scene.add(tunnel);

  // --- Camera.
  const { camera, shot } = createCamera();
  // Close-up on the hero phone: aim a little above the screen centre so the phone sits below the headline zone.
  const lens = (target: THREE.Vector3, width: number, tilt = 0) => shot([target.x, target.y + width * .2, target.z], [screenNormal.x + tilt, screenNormal.y + .15, screenNormal.z], width);
  const charShot = (width: number, drift = 0) => shot([CHAR[0] + .05, .92, CHAR[2]], [Math.sin(CHAR_YAW) + .08 + drift, .12, Math.cos(CHAR_YAW)], width);
  const charLens = (width: number) => shot(CPS.toArray() as XYZ, [CN.x, CN.y + .1, CN.z], width);
  const heroSide = (width: number, dir: XYZ) => shot([HP[0] + .6, HP[1] + .1, HP[2]], dir, width);
  const midLine = line.curve.getPoint(.5);
  const two = (width: number, dir: XYZ = [0, .34, 1]) => shot([.1, 1.5, .1], dir, width);
  const wide = (width: number, dir: XYZ = [0, .55, 1]) => shot([-1.3, 1.6, -.4], dir, width);
  const moves: Move[] = [
    [0, 0, lens(PS, 2.4)],
    [0, c.tag, lens(PS, 2.27, .04), linear],
    [c.tag, c.pov, lens(PS, 2.24, .05), linear],
    [c.pov, c.pov, charShot(1.85)],
    [c.pov, c.pov + 1.35, charShot(1.65, .06), linear],
    [c.pov + 1.35, c.pov + 1.95, charLens(.4), inOut],
    [c.pov + 1.95, c.pov + 1.95, lens(PS, 2.48)],
    [c.pov + 1.95, c.poll, lens(PS, 2.32, .04), linear],
    [c.poll, c.poll + .45, two(8.6), expoInOut],
    [c.poll + .45, c.flood, two(8.2, [.03, .34, 1]), linear],
    [c.flood, c.flood + .6, wide(14.5), inOut],
    [c.flood + .6, c.miss, wide(13.8, [.03, .55, 1]), linear],
    [c.miss, c.miss + .4, shot([SRV[0] - .6, 2.1, SRV[2] + .4], [-.3, .2, 1], 4.4), expoInOut],
    [c.miss + .4, c.ws, shot([SRV[0] - .6, 2.1, SRV[2] + .4], [-.25, .2, 1], 4.1), linear],
    [c.ws, c.ws + .4, two(8.4), expoInOut],
    [c.ws + .4, c.accept, two(8.0, [.03, .34, 1]), linear],
    [c.accept, c.accept + .35, shot([SRV[0] - .4, 2.2, SRV[2] + .3], [-.35, .18, 1], 4.6), expoInOut],
    [c.accept + .35, c.open, shot([SRV[0] - .4, 2.2, SRV[2] + .3], [-.3, .18, 1], 4.3), linear],
    [c.open, c.open + .6, shot(midLine.toArray() as XYZ, [0, .3, 1], 7.6), inOut],
    [c.open + .6, c.push, shot(midLine.toArray() as XYZ, [.04, .3, 1], 7.2), linear],
    [c.push, c.push + .4, two(7.8, [-.05, .3, 1]), expoInOut],
    [c.push + .4, c.bytes, two(7.4, [-.02, .3, 1]), linear],
    [c.bytes, c.bytes + .4, shot(midLine.toArray() as XYZ, [0, .2, 1], 3.6), expoInOut],
    [c.bytes + .4, c.scale, shot(midLine.toArray() as XYZ, [.04, .2, 1], 3.3), linear],
    [c.scale, c.scale + .7, wide(15.5, [0, .6, 1]), inOut],
    [c.scale + .7, c.twist, wide(14.8, [.03, .6, 1]), linear],
    [c.twist, c.twist + .5, heroSide(5.2, [.45, .12, 1]), expoInOut],
    [c.twist + .5, c.snap, heroSide(4.9, [.4, .12, 1]), linear],
    [c.snap, c.snap + .35, two(8.6, [0, .3, 1]), expoInOut],
    [c.snap + .35, c.retry, two(8.2, [.03, .3, 1]), linear],
    [c.retry, c.retry + .4, shot([HP[0] + 1.1, 2.0, HP[2]], [.25, .2, 1], 4.6), expoInOut],
    [c.retry + .4, c.resub, shot([HP[0] + 1.1, 2.0, HP[2]], [.2, .2, 1], 4.3), linear],
    [c.resub, c.resub + .5, two(8.4), inOut],
    [c.resub + .5, c.buy, two(8.0, [.03, .34, 1]), linear],
    [c.buy, c.buy + .4, lens(PS, 2.4), expoInOut],
    [c.buy + .4, c.http, lens(PS, 2.27, .04), linear],
    [c.http, c.http + .5, shot([-.5, 1.5, 1.6], [.1, .4, 1], 7.6), inOut],
    [c.http + .5, c.update, shot([-.5, 1.5, 1.6], [.13, .4, 1], 7.2), linear],
    [c.update, c.update + .5, two(8.6), inOut],
    [c.update + .5, c.rule, two(8.2, [.03, .34, 1]), linear],
    [c.rule, c.rule + .6, shot([0, 1.4, .6], [0, .45, 1], 10.5), inOut],
    [c.rule + .6, c.end, shot([0, 1.4, .6], [.04, .45, 1], 9.8), linear],
  ];
  const pose = poseTrack(moves);

  const face = (m: THREE.Object3D) => m.quaternion.copy(camera.quaternion);
  const place = (m: THREE.Mesh, p: THREE.Vector3 | null, scale = 1) => {
    m.visible = !!p && scale > .02;
    if (!p) return;
    m.position.copy(p); m.scale.setScalar(Math.max(.01, scale)); face(m);
  };
  const along = (curve: THREE.Curve<THREE.Vector3>, n: number) => curve.getPoint(clamp(n));

  function apply(t: number) {
    const view = pose(t);
    const kick = (at: number, amount = .06) => t > at && t < at + .3 ? Math.exp(-(t - at) * 16) * amount : 0;
    const shake = kick(c.tag + .35, .03) + kick(c.snap, .08) + kick(c.accept + .3, .03);
    camera.position.set(view.p[0] + Math.sin(t * 91) * shake, view.p[1] + Math.cos(t * 77) * shake, view.p[2]);
    camera.lookAt(...view.l);
    camera.fov = view.fov; camera.updateProjectionMatrix();

    const dark = inOut(span(t, c.twist - .3, .6)) * (1 - inOut(span(t, c.buy - .3, .5)));
    studio.mood(dark);

    // The character only appears for the POV: pocket → phone up → push into his screen → cut to the hero phone.
    const charOn = t >= c.pov - .02 && t < c.pov + 1.95;
    const metro = t > c.twist && t < c.buy;
    investor.root.visible = charOn;
    hero.visible = !charOn;
    if (charOn) {
      const raise = t < c.pov + .45 ? 0 : out(span(t, c.pov + .45, .75));
      investor.update({ grab: out(span(t, c.pov + .05, .35)), raise, hover: 0, press: 0, look: raise, turn: 0, sway: 0, breathe: t });
    }
    hero.rotation.z = metro ? Math.sin(t * 5.2) * .045 * inOut(span(t, c.twist, .4)) : 0;
    hero.position.y = HP[1] + (metro ? Math.sin(t * 9) * .015 : 0);

    // Screen state.
    let mode = "live";
    if (t >= c.pov && t < c.watch + .7) mode = "add";
    else if (t >= c.snap && t < c.resub + .3) mode = "reconnect";
    else if (t >= c.buy + .35 && t < c.http + .8) mode = "buy";
    else if (t >= c.http + .8 && t < c.update + .7) mode = "placed";
    else if (t >= c.update + .7 && t < c.rule) mode = "complete";
    drawScreen(mode, t);
    investor.screenMat.emissiveIntensity = .55; heroMat.emissiveIntensity = .55 + dark * .6;

    // Price server state.
    const flooded = t > c.flood + .3 && t < c.ws + .3;
    price.ledMat.emissive.setHex(flooded ? 0xff3b2f : 0x2fbf9a);
    price.ledMat.emissiveIntensity = (flooded ? 1.4 + Math.sin(t * 22) * .6 : 1.4) * (1 + dark * .5);
    price.bodyMat.emissiveIntensity = flooded ? .18 + Math.sin(t * 22) * .06 : 0;
    (priceGlow.material as THREE.MeshBasicMaterial).opacity = flooded ? .55 + Math.sin(t * 22) * .15 : 0;
    const serverOn = t > c.poll - .2;
    price.group.visible = serverOn;
    price.group.position.y = serverOn ? (out(span(t, c.poll - .2, .5)) - 1) * 3 : 0;
    const ordUp = t > c.http && t < c.rule + .3 ? out(span(t, c.http, .5)) * (1 - inOut(span(t, c.rule, .3))) : 0;
    orders.group.visible = ordUp > .01;
    orders.group.position.y = (ordUp - 1) * 2.4;

    // Polling: the phone asks every half second; in the flood every phone does.
    const pollOn = t > c.poll + .3 && t < c.ws;
    const cyc = (t - c.poll - .3) / .55;
    mainReq.forEach((m, k) => {
      const u = frac(cyc + k * .5);
      const go = u < .5;
      place(m, pollOn && go ? along(requestPath(PL, .5), u / .5) : null, .9 * (1 - span(t, c.ws - .25, .25)));
      const rep = mainRep[k];
      place(rep, pollOn && !go ? along(requestPath(PL, .5), 1 - (u - .5) / .5) : null, .8 * (1 - span(t, c.ws - .25, .25)));
    });
    const crowdUp = (t > c.flood && t < c.miss + .3) ? out(span(t, c.flood, .5)) * (1 - inOut(span(t, c.miss - .1, .35)))
      : (t > c.scale && t < c.twist) ? out(span(t, c.scale + .2, .5)) * (1 - inOut(span(t, c.twist - .3, .3))) : 0;
    crowd.forEach((ph, i) => {
      ph.visible = crowdUp > .01;
      ph.scale.setScalar(Math.max(.01, crowdUp * (1 + Math.sin(t * 2 + i) * .02)));
      const u = frac((t - c.flood) / .55 + i * .37);
      const p = requestPath(new THREE.Vector3(...CROWD[i]), .3);
      place(crowdReq[i], t > c.flood + .2 && t < c.miss ? along(p, u) : null, crowdUp * .9);
    });
    const spikeN = pulse(t, c.miss + .2, 1.1);
    place(spike, spikeN > .01 ? new THREE.Vector3(SRV[0] - 1.2, 3.25 + spikeN * .2, SRV[2] + .5) : null, spikeN);

    // Handshake.
    const upN = span(t, c.upgrade + .1, .9);
    place(upgrade, t > c.upgrade && t < c.accept + .2 ? along(requestPath(PL, .7), inOut(upN)) : null, out(span(t, c.upgrade, .2)) * (1 - span(t, c.accept, .2)));
    const accN = t > c.accept && t < c.push ? out(span(t, c.accept + .1, .4)) * (1 - inOut(span(t, c.push - .3, .3))) : 0;
    place(accept, accN > .01 ? new THREE.Vector3(SRV[0] - .3, 3.35, SRV[2] + .6) : null, accN);

    // The line: drawn at "ek line", snaps in the metro, redrawn on resubscribe, fades at the rule.
    const opened = span(t, c.open + .05, .6);
    const fadeRule = 1 - inOut(span(t, c.rule + .5, .5));
    const breakN = t > c.snap ? out(span(t, c.snap, .25)) : 0;
    const relink = span(t, c.resub + .05, .5);
    const closeUp = t > c.buy && t < c.http + .3 ? out(span(t, c.buy, .3)) * (1 - span(t, c.http, .3)) : 0;
    const broken = t >= c.snap && t < c.resub;
    if (t < c.snap) { line.set(0, opened, .95); halo.set(0, opened, .25 + Math.sin(t * 4) * .05 + dark * .2); }
    else if (broken) { line.set(0, .42 - breakN * .12, .9); halo.set(0, 0, 0); }
    else { line.set(0, relink, .95 * fadeRule * (1 - closeUp * .8)); halo.set(0, relink, (.25 + Math.sin(t * 4) * .05) * fadeRule * (1 - closeUp)); }
    // The server-side half of the snapped line, drawn from the far end.
    serverStub.set(.58 + breakN * .12, 1, broken ? .9 : 0);
    sparks.forEach((s, k) => {
      s.visible = broken;
      if (!broken) return;
      s.position.copy(line.curve.getPoint(k === 0 ? .42 - breakN * .12 : .58 + breakN * .12));
      face(s);
      (s.material as THREE.MeshBasicMaterial).opacity = (.5 + Math.abs(Math.sin(t * 17 + k)) * .5) * (1 - span(t, c.retry + .8, .4));
    });

    // Price packets ride the line on each tick while it is open (short bursts only).
    const lineLive = t > c.open + .6 && t < c.snap;
    packets.forEach((m, k) => {
      const live = ticks.filter((at) => at > c.push && at < c.scale);
      const at = live.find((a) => t > a - .4 && t < a) ?? null;
      const mine = at !== null && live.indexOf(at) % packets.length === k;
      m.visible = lineLive && mine;
      if (m.visible && at !== null) { m.position.copy(along(line.curve, 1 - (t - (at - .4)) / .4)); m.scale.setScalar(1 + Math.sin(t * 30) * .1); }
    });
    const ltpN = t > c.bytes && t < c.scale ? out(span(t, c.bytes + .1, .4)) * (1 - span(t, c.scale - .2, .2)) : 0;
    place(ltp, ltpN > .01 ? midLine.clone().add(new THREE.Vector3(0, .45, 0)) : null, ltpN);
    if (ltpN > .01) { const m = packets[0]; m.visible = true; m.position.copy(along(line.curve, .5 + Math.sin(t * 2) * .02)); m.scale.setScalar(1.3 * ltpN); }

    // Scale: every crowd phone gets its own line to the same ticker server.
    crowdLines.forEach((k, i) => {
      const on = t > c.scale + .3 && t < c.twist;
      k.set(0, span(t, c.scale + .4 + i * .06, .5), on ? .7 * crowdUp : 0);
    });

    // Metro twist: tunnel arches stream past, retry pulses grow further apart, then resubscribe.
    const tunnelOn = t > c.twist - .2 && t < c.buy;
    tunnel.visible = tunnelOn;
    arches.forEach((bar, i) => { bar.position.x = 9 - frac(t * .9 + i / ARCHES) * 18; bar.scale.x = 1 + (i % 3) * .6; });
    lampMat.opacity = .85 * inOut(span(t, c.twist - .2, .4));
    const retryAt = [c.retry + .3, c.retry + .9, c.retry + 1.8];
    retryRings.forEach((ring, k) => {
      const age = t - retryAt[k];
      const on = age > 0 && age < .8 && t < c.resub + .2;
      ring.visible = on;
      if (on) { ring.position.copy(PS).addScaledVector(screenNormal, .05); face(ring); ring.scale.setScalar(1 + age * 4); (ring.material as THREE.MeshBasicMaterial).opacity = .9 * (1 - age / .8); }
      const ch = retryChips[k];
      const n = t > retryAt[k] && t < c.resub + .1 ? out(span(t, retryAt[k], .25)) : 0;
      place(ch, n > .01 ? along(line.curve, .34 + k * .14).add(new THREE.Vector3(0, .3, 0)) : null, n * .75);
    });
    const subN = span(t, c.resub + .35, .9);
    place(subscribe, t > c.resub + .3 && t < c.resub + 1.4 ? along(line.curve, inOut(subN)).add(new THREE.Vector3(0, .25, 0)) : null, out(span(t, c.resub + .3, .2)) * (1 - span(t, c.resub + 1.2, .2)));

    // Buy: the order goes over plain HTTP to ORDERS, the update comes back down the WebSocket.
    const postN = span(t, c.http + .35, .9), backN = span(t, c.http + 1.3, .7);
    place(post, t > c.http + .3 && t < c.http + 1.3 ? along(httpPath, inOut(postN)) : null, .85);
    place(orderId, t > c.http + 1.3 && t < c.http + 2.1 ? along(httpPath, 1 - inOut(backN)) : null, .8);
    const updN = span(t, c.update + .1, .7);
    place(complete, t > c.update && t < c.update + 1.2 ? along(line.curve, 1 - inOut(updN)).add(new THREE.Vector3(0, .25, 0)) : null, .85 * (1 - span(t, c.update + 1, .2)));
  }

  function speed(t: number): number { return poseSpeed(pose(t), pose(t + 1 / 30)); }

  return {
    draw: (t) => blurredDraw(studio, camera, t, speed(t), apply),
    dispose: studio.dispose,
  };
}
