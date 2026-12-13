import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

/**
 * The 3D developer portfolio scene (Three.js). The same file drives the real website (Short-ai-portfolio/portfolio,
 * real time, real scroll and mouse) and the reel (time, scroll and mouse set per video frame), so the site in the
 * video is the actual site. Everything animates from the state passed to draw(), never from a clock.
 *
 * Look: warm dark-orange studio. A 3D toy-style developer (orange hoodie, curly hair, beard, headphones) waves and
 * holds a cutting-chai glass; his head and eyes follow the pointer. A glossy laptop floats beside him, tech tiles
 * orbit on a ring behind him, glossy orange lightning bolts drift at the edges, embers rise.
 */
export interface PortfolioState {
  /** seconds */
  t: number;
  /** 0 = hero, ~.5 = projects, 1 = contact globe */
  scroll: number;
  /** pointer, -1..1 */
  mx: number;
  my: number;
}
export interface PortfolioScene {
  resize(width: number, height: number, pixelRatio?: number): void;
  draw(state: PortfolioState): void;
  dispose(): void;
}
export interface PortfolioOptions {
  /** lighter scene for phones (fewer particles) */
  lite?: boolean;
  /** "slow" = the unoptimised first version: huge particle count, full pixel ratio */
  quality?: "normal" | "slow";
}

const ORANGE = 0xff6a1a, AMBER = 0xffa630, EMBER = 0xff3d00;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (u: number) => { u = clamp(u); return u * u * (3 - 2 * u); };

function canvasTex(w: number, h: number, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d")!; paint(ctx, w, h);
  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return { texture, ctx, canvas: c };
}
function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
const MONO = "'JetBrains Mono', Menlo, 'SF Mono', monospace", SANS = "'Outfit', 'Avenir Next', 'Inter', sans-serif";

// ---------- code that scrolls on the laptop screen ----------
const CODE: [string, string][][] = [
  [["import", "#ff8fb1"], [" * as THREE ", "#f5e6da"], ["from", "#ff8fb1"], [" 'three'", "#b5e38a"]],
  [["import", "#ff8fb1"], [" { dev, laptop, orbit } ", "#f5e6da"], ["from", "#ff8fb1"], [" './scene'", "#b5e38a"]],
  [["", "#f5e6da"]],
  [["const", "#ff8fb1"], [" scene", "#ffc37a"], [" = ", "#f5e6da"], ["new", "#ff8fb1"], [" THREE.Scene", "#ffc37a"], ["()", "#f5e6da"]],
  [["scene", "#ffc37a"], [".add(", "#f5e6da"], ["dev", "#ff9d4d"], ["({ chai: ", "#f5e6da"], ["true", "#d0a6ff"], [" }))", "#f5e6da"]],
  [["scene", "#ffc37a"], [".add(", "#f5e6da"], ["orbit", "#ff9d4d"], ["(skills, { speed: ", "#f5e6da"], ["0.4", "#d0a6ff"], [" }))", "#f5e6da"]],
  [["", "#f5e6da"]],
  [["function", "#ff8fb1"], [" tick", "#ffc37a"], ["(t) {", "#f5e6da"]],
  [["  dev", "#f5e6da"], [".lookAt(", "#f5e6da"], ["mouse", "#ff9d4d"], [")", "#f5e6da"]],
  [["  cards", "#f5e6da"], [".flipOn(", "#f5e6da"], ["scroll", "#ff9d4d"], [")", "#f5e6da"]],
  [["  composer", "#f5e6da"], [".render()", "#ffc37a"]],
  [["}", "#f5e6da"]],
  [["", "#f5e6da"]],
  [["// built with an AI code agent ✦", "#8a7466"]],
  [["await", "#ff8fb1"], [" deploy", "#ffc37a"], ["(", "#f5e6da"], ["'vercel'", "#b5e38a"], [")", "#f5e6da"]],
];
function drawScreen(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#1a0f0a"); g.addColorStop(1, "#2a1208");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#24140c"; ctx.fillRect(0, 0, w, 46);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(26 + i * 24, 23, 7, 0, Math.PI * 2); ctx.fill(); });
  ctx.font = `600 20px ${MONO}`; ctx.fillStyle = "#f5e6da"; ctx.fillText("main.ts", 120, 30);
  ctx.fillStyle = "#8a7466"; ctx.fillText("scene.ts   dev.ts", 230, 30);
  ctx.fillStyle = "#ff6a1a"; ctx.fillRect(112, 42, 92, 3);
  const lh = 34, top = 64, rows = Math.ceil((h - top) / lh) + 1, shift = (t * 22) % (CODE.length * lh);
  ctx.save(); ctx.beginPath(); ctx.rect(0, top - 6, w, h - top); ctx.clip();
  for (let r = -1; r < rows + 1; r++) {
    const y = top + r * lh - (shift % lh) + 22;
    const idx = (Math.floor(shift / lh) + r + CODE.length * 4) % CODE.length;
    ctx.font = `500 19px ${MONO}`; ctx.fillStyle = "#5a4436"; ctx.fillText(String(idx + 1).padStart(2, " "), 18, y);
    let x = 70; ctx.font = `500 21px ${MONO}`;
    for (const [s, c] of CODE[idx]) { ctx.fillStyle = c; ctx.fillText(s, x, y); x += ctx.measureText(s).width; }
  }
  ctx.restore();
  if (Math.floor(t * 2) % 2 === 0) { ctx.fillStyle = "#ff6a1a"; ctx.fillRect(70 + ((t * 40) % 300), h - 64, 3, 26); }
}

/** Square tech tile face (drawn mark + label). */
function tileFace(kind: string) {
  return canvasTex(256, 256, (ctx) => {
    const cx = 128, cy = 112;
    const g = ctx.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, "#2b1a12"); g.addColorStop(1, "#150b07");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const bg = (c: string) => { ctx.fillStyle = c; rr(ctx, cx - 70, cy - 70, 140, 140, 30); ctx.fill(); };
    if (kind === "React") {
      bg("#0f2230"); ctx.strokeStyle = "#61dafb"; ctx.lineWidth = 6;
      for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(i * Math.PI / 3); ctx.beginPath(); ctx.ellipse(0, 0, 58, 22, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = "#61dafb"; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
    } else if (kind === "HTML") {
      bg("#e44d26"); ctx.fillStyle = "#fff"; ctx.font = `800 64px ${SANS}`; ctx.fillText("5", cx, cy + 4);
      ctx.font = `700 22px ${SANS}`; ctx.fillText("HTML", cx, cy - 44);
    } else if (kind === "CSS") {
      bg("#2965f1"); ctx.fillStyle = "#fff"; ctx.font = `800 64px ${SANS}`; ctx.fillText("3", cx, cy + 4);
      ctx.font = `700 22px ${SANS}`; ctx.fillText("CSS", cx, cy - 44);
    } else if (kind === "JS") {
      bg("#f7df1e"); ctx.fillStyle = "#111"; ctx.font = `800 62px ${SANS}`; ctx.fillText("JS", cx + 14, cy + 22);
    } else if (kind === "TS") {
      bg("#3178c6"); ctx.fillStyle = "#fff"; ctx.font = `800 62px ${SANS}`; ctx.fillText("TS", cx + 14, cy + 22);
    } else if (kind === "Node") {
      bg("#1f2a1a"); ctx.fillStyle = "#5fa04e"; ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; ctx.lineTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52); }
      ctx.closePath(); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = `800 34px ${SANS}`; ctx.fillText("node", cx, cy + 2);
    } else if (kind === "Python") {
      bg("#1b2430"); ctx.fillStyle = "#3b77a8"; rr(ctx, cx - 48, cy - 48, 60, 60, 18); ctx.fill();
      ctx.fillStyle = "#ffd43b"; rr(ctx, cx - 12, cy - 12, 60, 60, 18); ctx.fill();
    } else {
      bg("#2a1530"); ctx.fillStyle = "#f24e1e"; ctx.beginPath(); ctx.arc(cx - 18, cy - 34, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#a259ff"; ctx.beginPath(); ctx.arc(cx - 18, cy, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#1abcfe"; ctx.beginPath(); ctx.arc(cx + 18, cy, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0acf83"; ctx.beginPath(); ctx.arc(cx - 18, cy + 34, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff7262"; ctx.beginPath(); ctx.arc(cx + 18, cy - 34, 18, 0, Math.PI * 2); ctx.fill();
    }
    ctx.font = `600 26px ${SANS}`; ctx.fillStyle = "#ffd9bf"; ctx.fillText(kind === "Figma" ? "Design" : kind, cx, 226);
  });
}

const PROJECTS: [string, string, string[], string, string][] = [
  ["Chai Tracker", "Expense app with UPI-style receipts", ["React", "Node", "Postgres"], "#ff8a3d", "#5a2208"],
  ["Pixel Chat", "Realtime chat with WebSockets", ["Next.js", "Redis", "Socket.io"], "#ffb648", "#4f3008"],
  ["Rail Radar", "Live train map on a 3D globe", ["Three.js", "Python", "Maps"], "#ff5d6c", "#4a1218"],
];
function projectFace(i: number) {
  const [title, sub, tags, accent, deep] = PROJECTS[i];
  return canvasTex(640, 820, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#2a1810"); g.addColorStop(1, "#140a06");
    rr(ctx, 0, 0, w, h, 44); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,180,130,.35)"; ctx.stroke();
    const pg = ctx.createLinearGradient(40, 40, w - 40, 420); pg.addColorStop(0, deep); pg.addColorStop(1, "#1a0c06");
    rr(ctx, 36, 36, w - 72, 400, 26); ctx.fillStyle = pg; ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.1)"; rr(ctx, 36, 36, w - 72, 44, 22); ctx.fill();
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(66 + k * 22, 58, 7, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = accent;
    if (i === 0) { for (let k = 0; k < 6; k++) { const bh = 50 + ((k * 53) % 140); ctx.globalAlpha = .55 + k * .07; rr(ctx, 90 + k * 76, 400 - bh, 46, bh, 10); ctx.fill(); } ctx.globalAlpha = 1;
      ctx.font = `700 64px ${SANS}`; ctx.fillStyle = "#fff"; ctx.fillText("₹2,480", 80, 170); ctx.font = `400 26px ${SANS}`; ctx.fillStyle = "#e6c3ad"; ctx.fillText("spent on chai this month", 82, 206); }
    if (i === 1) { [[90, 130, 300, "Deploy ho gaya? 🚀"], [230, 220, 300, "Haan, live hai ✓"], [90, 310, 260, "Link bhejo!"]].forEach(([x, y, bw, s], k) => {
      rr(ctx, x as number, y as number, bw as number, 62, 30); ctx.fillStyle = k === 1 ? accent : "rgba(255,255,255,.14)"; ctx.fill();
      ctx.font = `500 26px ${SANS}`; ctx.fillStyle = k === 1 ? "#2a1404" : "#fff"; ctx.fillText(s as string, (x as number) + 24, (y as number) + 40); }); }
    if (i === 2) { ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(w / 2, 250, 140, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = .4; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.ellipse(w / 2, 250, 140, 40 + Math.abs(k) * 22, 0, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(w / 2, 250, 30 + Math.abs(k) * 30, 140, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.strokeStyle = "#ffd479"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(240, 300); ctx.quadraticCurveTo(320, 160, 420, 220); ctx.stroke(); }
    ctx.font = `600 22px ${MONO}`; ctx.fillStyle = accent; ctx.fillText(`0${i + 1} / PROJECT`, 44, 500);
    ctx.font = `600 58px ${SANS}`; ctx.fillStyle = "#fff"; ctx.fillText(title, 44, 568);
    ctx.font = `400 28px ${SANS}`; ctx.fillStyle = "#d9bba8"; ctx.fillText(sub, 44, 614);
    let x = 44; ctx.font = `600 22px ${MONO}`;
    for (const tag of tags) { const tw = ctx.measureText(tag).width + 36; rr(ctx, x, 660, tw, 48, 24); ctx.fillStyle = "rgba(255,255,255,.07)"; ctx.fill(); ctx.strokeStyle = "rgba(255,200,160,.25)"; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = "#f3dccd"; ctx.fillText(tag, x + 18, 692); x += tw + 14; }
    ctx.font = `600 28px ${SANS}`; ctx.fillStyle = accent; ctx.fillText("View live  →", 44, 772);
  });
}
function projectBack() {
  return canvasTex(640, 820, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#ff7a2a"); g.addColorStop(1, "#c2350c");
    rr(ctx, 0, 0, w, h, 44); ctx.fillStyle = g; ctx.fill();
    ctx.globalAlpha = .16; ctx.font = `700 30px ${MONO}`; ctx.fillStyle = "#fff";
    for (let y = 60; y < h; y += 52) ctx.fillText("{ } </> => ( ) [ ] ; { } </>".slice((y / 52) % 6), 30, y);
    ctx.globalAlpha = 1; ctx.font = `800 150px ${MONO}`; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.fillText("</>", w / 2, h / 2 + 50);
  });
}

/** A lightning-bolt shape, extruded and bevelled. */
function boltGeometry() {
  const s = new THREE.Shape();
  s.moveTo(.18, 1); s.lineTo(-.42, -.05); s.lineTo(-.02, -.05); s.lineTo(-.22, -1); s.lineTo(.44, .14); s.lineTo(.04, .14); s.lineTo(.18, 1);
  const g = new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelThickness: .1, bevelSize: .07, bevelSegments: 8, curveSegments: 4 });
  g.center(); return g;
}

export function createPortfolioScene(canvas: HTMLCanvasElement, opts: PortfolioOptions = {}): PortfolioScene {
  const slow = opts.quality === "slow";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .92;
  const scene = new THREE.Scene();
  const bgTex = canvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * .62, h * .5, 10, w * .55, h * .5, w * .78);
    g.addColorStop(0, "#6a2a0a"); g.addColorStop(.38, "#3b1607"); g.addColorStop(.75, "#1c0b05"); g.addColorStop(1, "#0d0604");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  scene.background = bgTex.texture;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, .04).texture;
  scene.environment = env; scene.environmentIntensity = .55;
  const camera = new THREE.PerspectiveCamera(36, 1, .1, 120);
  const textures: THREE.Texture[] = [env, bgTex.texture];

  scene.add(new THREE.HemisphereLight(0xffe2c8, 0x3a1606, .75));
  const keyL = new THREE.DirectionalLight(0xfff0e0, 1.9); keyL.position.set(-3, 5, 6); scene.add(keyL);
  const rimL = new THREE.DirectionalLight(0xff7a2a, 4.2); rimL.position.set(4, 3, -4); scene.add(rimL);
  const rimL2 = new THREE.DirectionalLight(0xffb070, 2.2); rimL2.position.set(-4, 2, -3); scene.add(rimL2);
  const fillL = new THREE.PointLight(ORANGE, 14, 9); fillL.position.set(1.5, .5, 3); scene.add(fillL);

  // ---------- materials ----------
  const phys = (color: number, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .55, clearcoat: .25, clearcoatRoughness: .5, ...o });
  const skin = phys(0xb06a43, { roughness: .48, sheen: .35, sheenColor: new THREE.Color(0xffb48a), sheenRoughness: .5, clearcoat: .2 });
  const skinDark = phys(0x985634, { roughness: .55 });
  const hair = phys(0x2b1810, { roughness: .7, clearcoat: .35 });
  const hoodie = phys(0xe8500c, { roughness: .78, sheen: .45, sheenColor: new THREE.Color(0xff8a4a), sheenRoughness: .7, clearcoat: 0 });
  const hoodieDark = phys(0xb83a06, { roughness: .85, sheen: .4, sheenColor: new THREE.Color(0xff7a3a), clearcoat: 0 });
  const white = phys(0xffffff, { roughness: .25, clearcoat: .6 });
  const dark = phys(0x1c1210, { roughness: .2, clearcoat: 1 });
  const black = phys(0x15110f, { roughness: .4, clearcoat: .6 });

  // ---------- the developer ----------
  const dev = new THREE.Group(); scene.add(dev);
  const body = new THREE.Group(); dev.add(body);
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number], s: [number, number, number] = [1, 1, 1], r: [number, number, number] = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); parent.add(m); return m;
  };
  const sph = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
  const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 10, 24);
  // torso (hoodie), hood, pocket, strings, print
  add(body, cap(.66, .55), hoodie, [0, .78, 0], [1.12, 1, .82]);
  add(body, new THREE.TorusGeometry(.4, .17, 20, 48), hoodieDark, [0, 1.62, -.16], [1, 1, .9], [Math.PI / 2 - .25, 0, 0]);
  add(body, new RoundedBoxGeometry(.9, .32, .12, 4, .06), hoodieDark, [0, .42, .52], [1, 1, 1], [-.1, 0, 0]);
  for (const x of [-.13, .13]) { add(body, new THREE.CylinderGeometry(.018, .018, .42, 8), white, [x, 1.3, .5], [1, 1, 1], [-.2, 0, x * .5]); add(body, sph(.035), white, [x * 1.1, 1.08, .55]); }
  const print = canvasTex(256, 128, (ctx) => { ctx.font = `800 92px ${MONO}`; ctx.fillStyle = "#fff4e8"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("</>", 128, 66); });
  textures.push(print.texture);
  add(body, new THREE.PlaneGeometry(.42, .21), new THREE.MeshStandardMaterial({ map: print.texture, transparent: true, roughness: .9 }), [.0, .82, .555], [1, 1, 1], [-.05, 0, 0]);
  // neck
  add(body, new THREE.CylinderGeometry(.2, .23, .3, 24), skinDark, [0, 1.68, 0]);
  // headphones around the neck
  add(body, new THREE.TorusGeometry(.33, .045, 12, 48, Math.PI * 1.3), black, [0, 1.66, -.02], [1, 1, 1], [Math.PI / 2 + .15, 0, Math.PI * .85]);
  for (const x of [-1, 1]) {
    const cup = new THREE.Group(); cup.position.set(x * .33, 1.6, .2); cup.rotation.set(.3, x * .9, 0); body.add(cup);
    add(cup, new THREE.CylinderGeometry(.16, .16, .1, 32), black, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    add(cup, new THREE.TorusGeometry(.14, .025, 10, 32), new THREE.MeshStandardMaterial({ color: ORANGE, emissive: ORANGE, emissiveIntensity: .6 }), [0, 0, .055]);
  }

  // head
  const head = new THREE.Group(); head.position.set(0, 2.38, 0); body.add(head);
  add(head, sph(.62, 64, 48), skin, [0, 0, 0], [1, 1.06, .98]);
  for (const x of [-1, 1]) add(head, sph(.15), skin, [x * .6, -.02, -.02], [.5, 1, .8]);
  add(head, sph(.12), skinDark, [0, -.1, .6], [1, .9, 1]);
  // beard (lower front shell) + moustache
  add(head, new THREE.SphereGeometry(.645, 48, 32, Math.PI * .04, Math.PI * .92, Math.PI * .66, Math.PI * .27), hair, [0, -.02, 0], [1, 1.06, .99]);
  for (const x of [-1, 1]) add(head, new THREE.SphereGeometry(.645, 24, 24, x < 0 ? Math.PI * .04 : Math.PI * .74, Math.PI * .22, Math.PI * .42, Math.PI * .26), hair, [0, -.02, 0], [1, 1.06, .99]);
  for (const x of [-1, 1]) add(head, cap(.055, .17), hair, [x * .11, -.21, .58], [1, 1, 1], [0, 0, x * 1.25]);
  // open smile + teeth
  const mouth = new THREE.Group(); mouth.position.set(0, -.3, .575); mouth.rotation.x = .5; head.add(mouth);
  add(mouth, new THREE.CircleGeometry(.15, 32, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: 0x5a1712, roughness: .6 }), [0, 0, .012]);
  add(mouth, new THREE.PlaneGeometry(.26, .05), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .4 }), [0, -.024, .016]);
  add(mouth, sph(.06), new THREE.MeshStandardMaterial({ color: 0xd8505a, roughness: .5 }), [0, -.1, .0], [1.4, .6, .4]);
  // eyes
  const eyes: THREE.Group[] = [], pupils: THREE.Group[] = [];
  for (const x of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(x * .22, .08, .5); head.add(e); eyes.push(e);
    add(e, sph(.155), new THREE.MeshPhysicalMaterial({ color: 0xeee6de, roughness: .35, clearcoat: .4 }), [0, 0, 0], [1, 1.1, .62]);
    const p = new THREE.Group(); e.add(p); pupils.push(p);
    add(p, sph(.09), new THREE.MeshPhysicalMaterial({ color: 0x3b2416, roughness: .15, clearcoat: 1 }), [0, 0, .07], [1, 1, .5]);
    add(p, sph(.055), dark, [0, 0, .1], [1, 1, .4]);
    add(p, sph(.022), new THREE.MeshBasicMaterial({ color: 0xffffff }), [.03, .035, .125]);
    add(head, cap(.035, .2), hair, [x * .23, .34, .52], [1, 1, 1], [0, 0, x * -1.4]);
  }
  // curly hair: clusters on top and back, a quiff in front
  let hs = 77;
  const hr = () => (hs = (hs * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const th = hr() * Math.PI * 2, el = .35 + hr() * .9;
    const x = Math.cos(th) * Math.sin(el), y = Math.cos(el), z = Math.sin(th) * Math.sin(el);
    if (z > .45 && y < .78) continue;
    add(head, sph(.15 + hr() * .1, 20, 16), hair, [x * .62, y * .64 + .08, z * .6]);
  }
  for (let i = 0; i < 6; i++) add(head, sph(.17, 20, 16), hair, [-.3 + i * .12, .6 + Math.sin(i) * .05, .32 - Math.abs(i - 2.5) * .03]);

  // arms: a waving one, and one holding a cutting-chai glass
  const arm = (side: number) => {
    const sh = new THREE.Group(); sh.position.set(side * .74, 1.36, 0); body.add(sh);
    add(sh, sph(.25), hoodie, [0, 0, 0]);
    add(sh, cap(.19, .48), hoodie, [0, -.34, 0]);
    const el = new THREE.Group(); el.position.y = -.66; sh.add(el);
    add(el, sph(.19), hoodie, [0, 0, 0]);
    add(el, cap(.17, .4), hoodie, [0, -.28, 0]);
    add(el, new THREE.CylinderGeometry(.18, .18, .1, 24), hoodieDark, [0, -.52, 0]);
    const hand = new THREE.Group(); hand.position.y = -.68; el.add(hand);
    add(hand, sph(.17), skin, [0, 0, 0], [1, 1.1, .8]);
    add(hand, cap(.06, .1), skin, [side * -.15, .06, .05], [1, 1, 1], [0, 0, side * .9]);
    return { sh, el, hand };
  };
  const wave = arm(-1), hold = arm(1);
  wave.sh.rotation.set(0, 0, -2.25); wave.el.rotation.set(0, 0, -.5);
  hold.sh.rotation.set(-.55, 0, .32); hold.el.rotation.set(-1.75, 0, -.25);
  // the glass
  const glass = new THREE.Group(); glass.position.set(0, -.08, .17); glass.rotation.set(1.75, 0, 0); hold.hand.add(glass);
  add(glass, new THREE.CylinderGeometry(.15, .11, .38, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transmission: .9, thickness: .05, ior: 1.4, transparent: true, opacity: .45, side: THREE.DoubleSide }), [0, .06, 0]);
  add(glass, new THREE.CylinderGeometry(.135, .105, .28, 32), new THREE.MeshPhysicalMaterial({ color: 0xa4561c, roughness: .25, clearcoat: 1 }), [0, .0, 0]);
  add(glass, new THREE.CircleGeometry(.135, 32), new THREE.MeshStandardMaterial({ color: 0xc87a3a, roughness: .3 }), [0, .141, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35, depthWrite: false });
  const steam = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), steamMat); glass.add(m); return { m, i }; });

  // glow behind him
  const glowTex = canvasTex(256, 256, (ctx) => { const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(255,120,40,.75)"); g.addColorStop(.4, "rgba(255,80,20,.25)"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256); });
  textures.push(glowTex.texture);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex.texture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.set(0, 1.8, -2.2); glow.scale.set(7.5, 7.5, 1); dev.add(glow);

  // ---------- orbit ring + tech tiles ----------
  const orbit = new THREE.Group(); orbit.position.set(0, 1.55, -1.1); dev.add(orbit);
  add(orbit, new THREE.TorusGeometry(2.25, .008, 8, 220), new THREE.MeshBasicMaterial({ color: 0xffb27a, transparent: true, opacity: .32 }), [0, 0, 0]);
  add(orbit, new THREE.TorusGeometry(1.55, .006, 8, 220), new THREE.MeshBasicMaterial({ color: 0xffb27a, transparent: true, opacity: .18 }), [0, 0, 0]);
  const TILES = ["HTML", "CSS", "JS", "React", "Figma", "Node", "TS", "Python"];
  const tileMat = phys(0x2a1912, { roughness: .25, clearcoat: 1, clearcoatRoughness: .1, metalness: .2 });
  const tiles = TILES.map((k) => {
    const face = tileFace(k); textures.push(face.texture);
    const g = new THREE.Group(); orbit.add(g);
    add(g, new RoundedBoxGeometry(.52, .52, .14, 4, .07), tileMat, [0, 0, 0]);
    add(g, new THREE.PlaneGeometry(.44, .44), new THREE.MeshStandardMaterial({ map: face.texture, roughness: .6, color: 0xcfcfcf }), [0, 0, .072]);
    return g;
  });

  // ---------- glossy lightning bolts ----------
  const boltMat = new THREE.MeshPhysicalMaterial({ color: 0xff3a00, emissive: EMBER, emissiveIntensity: .35, roughness: .06, metalness: .25, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.6 });
  const boltGeo = boltGeometry();
  const bolts = ([[3.0, -.2, -.8, 1.15, .5], [-3.2, .25, -.6, .95, .2], [2.7, 3.05, -2.4, .45, .9]] as const).map(([x, y, z, s, r]) => {
    const m = new THREE.Mesh(boltGeo, boltMat); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.set(.3, r, -.35); scene.add(m); return { m, x, y, r };
  });

  // ---------- the floating laptop ----------
  const laptop = new THREE.Group(); laptop.scale.setScalar(.38); scene.add(laptop);
  const alu = new THREE.MeshPhysicalMaterial({ color: 0x3a2a24, metalness: .85, roughness: .25, clearcoat: .6 });
  add(laptop, new RoundedBoxGeometry(3.3, .13, 2.25, 4, .06), alu, [0, 0, 0]);
  const keys = canvasTex(1024, 512, (ctx, w) => {
    ctx.fillStyle = "#1a110d"; ctx.fillRect(0, 0, w, 512);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) { const x = 26 + c * 70 + (r % 2) * 10, y = 26 + r * 80; if (x + 62 > w - 20) continue; rr(ctx, x, y, 62, 64, 10); ctx.fillStyle = "#2a1c16"; ctx.fill(); ctx.strokeStyle = "rgba(255,120,40,.45)"; ctx.lineWidth = 2; ctx.stroke(); }
  });
  textures.push(keys.texture);
  add(laptop, new THREE.PlaneGeometry(2.9, 1.3), new THREE.MeshStandardMaterial({ map: keys.texture, emissive: 0x3a1204, emissiveMap: keys.texture, emissiveIntensity: .8, roughness: .6 }), [0, .068, -.25], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  const hinge = new THREE.Group(); hinge.position.set(0, .06, -1.1); laptop.add(hinge);
  add(hinge, new RoundedBoxGeometry(3.3, 2.15, .08, 4, .04), alu, [0, 1.075, 0]);
  const screen = canvasTex(1280, 820, (ctx, w, h) => drawScreen(ctx, w, h, 0));
  textures.push(screen.texture);
  add(hinge, new THREE.PlaneGeometry(3.08, 1.97), new THREE.MeshBasicMaterial({ map: screen.texture, toneMapped: false }), [0, 1.075, .045]);
  hinge.rotation.x = -.3;
  let lastScreen = -1;

  // ---------- embers ----------
  const COUNT = slow ? 24000 : opts.lite ? 500 : 1100;
  const pos = new Float32Array(COUNT * 3), col = new Float32Array(COUNT * 3), seed = new Float32Array(COUNT);
  const ca = new THREE.Color(ORANGE), cb = new THREE.Color(AMBER), cc = new THREE.Color(0xffe0b0);
  let s = 1234567;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (rnd() - .5) * 22; pos[i * 3 + 1] = rnd() * 24 - 18; pos[i * 3 + 2] = (rnd() - .5) * 12 - 3;
    const c = rnd() < .5 ? ca : rnd() < .7 ? cb : cc; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; seed[i] = rnd();
  }
  const pGeo = new THREE.BufferGeometry();
  const pAttr = new THREE.BufferAttribute(pos.slice(), 3);
  pGeo.setAttribute("position", pAttr); pGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const dot = canvasTex(64, 64, (ctx) => { const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.3, "rgba(255,255,255,.6)"); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64); });
  textures.push(dot.texture);
  scene.add(new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .055, map: dot.texture, vertexColors: true, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })));

  // ---------- projects (flip on scroll) ----------
  const projects = new THREE.Group(); projects.position.y = -7; scene.add(projects);
  const cards = PROJECTS.map((_, i) => {
    const g = new THREE.Group(); g.position.set((i - 1) * 2.55, 0, i === 1 ? .4 : 0);
    const front = projectFace(i), back = projectBack(); textures.push(front.texture, back.texture);
    const geo = new THREE.PlaneGeometry(2.2, 2.82);
    g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: front.texture, transparent: true })));
    const b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: back.texture, transparent: true })); b.rotation.y = Math.PI; g.add(b);
    projects.add(g); return g;
  });
  const pBolt = new THREE.Mesh(boltGeo, boltMat); pBolt.position.set(3.9, 1.3, -.8); pBolt.scale.setScalar(.7); projects.add(pBolt);

  // ---------- contact globe ----------
  const globe = new THREE.Group(); globe.position.y = -14; scene.add(globe);
  const R = 2.1;
  const spin = new THREE.Group(); globe.add(spin);
  spin.add(new THREE.Mesh(sph(R * .985, 64, 48), new THREE.MeshStandardMaterial({ color: 0x1a0c06, metalness: .3, roughness: .6 })));
  const N = 2600, gp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * Math.PI * (3 - Math.sqrt(5));
    gp[i * 3] = Math.cos(th) * r * R; gp[i * 3 + 1] = y * R; gp[i * 3 + 2] = Math.sin(th) * r * R;
  }
  const gGeo = new THREE.BufferGeometry(); gGeo.setAttribute("position", new THREE.BufferAttribute(gp, 3));
  spin.add(new THREE.Points(gGeo, new THREE.PointsMaterial({ size: .045, color: AMBER, transparent: true, opacity: .95, map: dot.texture, depthWrite: false, blending: THREE.AdditiveBlending })));
  const atmo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex.texture, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false }));
  atmo.scale.set(R * 3.6, R * 3.6, 1); globe.add(atmo);
  const ll = (lat: number, lon: number, r = R) => { const a = THREE.MathUtils.degToRad(90 - lat), b = THREE.MathUtils.degToRad(lon + 180);
    return new THREE.Vector3(-r * Math.sin(a) * Math.cos(b), r * Math.cos(a), r * Math.sin(a) * Math.sin(b)); };
  const india = ll(21, 78);
  const pin = new THREE.Mesh(sph(.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe08a, toneMapped: false })); pin.position.copy(india); spin.add(pin);
  const pulse = new THREE.Mesh(new THREE.RingGeometry(.07, .095, 40), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
  pulse.position.copy(ll(21, 78, R * 1.01)); pulse.lookAt(new THREE.Vector3()); spin.add(pulse);
  const arcs = [[37.7, -122.4], [51.5, -.1], [1.35, 103.8], [35.7, 139.7]].map(([la, lo]) => {
    const end = ll(la, lo), mid = india.clone().add(end).multiplyScalar(.5).normalize().multiplyScalar(R * 1.55);
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(india, mid, end), 80, .012, 6, false), new THREE.MeshBasicMaterial({ color: 0xff8a3d, toneMapped: false }));
    spin.add(m); return m;
  });
  spin.rotation.y = Math.PI;

  // ---------- post: bloom ----------
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), .5, .6, .82));
  composer.addPass(new OutputPass());

  let W = 1, H = 1;
  function resize(width: number, height: number, pixelRatio = 1) {
    W = width; H = height;
    const pr = slow ? Math.max(pixelRatio, 2) : pixelRatio;
    renderer.setPixelRatio(pr); renderer.setSize(width, height, false);
    composer.setPixelRatio(pr); composer.setSize(width, height);
    camera.aspect = width / height; camera.updateProjectionMatrix();
  }

  const KEYS: [number, THREE.Vector3, THREE.Vector3][] = [
    [0, new THREE.Vector3(0, 1.75, 7.6), new THREE.Vector3(0, 1.55, 0)],
    [.5, new THREE.Vector3(0, -6.2, 7.6), new THREE.Vector3(0, -7, 0)],
    [1, new THREE.Vector3(0, -12.1, 10), new THREE.Vector3(0, -13.1, 0)],
  ];
  const camPos = new THREE.Vector3(), look = new THREE.Vector3();

  function draw({ t, scroll, mx, my }: PortfolioState) {
    const sc = clamp(scroll), aspect = W / H, wide = aspect > 1.15;
    const k = sc < .5 ? 0 : 1, u = smooth((sc - KEYS[k][0]) / (KEYS[k + 1][0] - KEYS[k][0]));
    camPos.lerpVectors(KEYS[k][1], KEYS[k + 1][1], u); look.lerpVectors(KEYS[k][2], KEYS[k + 1][2], u);
    const need = (wide ? 3.2 : aspect < .7 ? 2.25 : 3.4) / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect);
    const back = Math.max(0, need - 7.6);
    camPos.z += back; camPos.y += back * .1;
    camPos.x += mx * .3; camPos.y += -my * .18;
    camera.position.copy(camPos); camera.lookAt(look);
    const heroOnly = 1 - smooth(sc / .4);
    if (wide) camera.setViewOffset(W, H, -W * .2 * heroOnly, H * .03 * heroOnly, W, H);
    else camera.setViewOffset(W, H, 0, -H * (aspect < .7 ? .15 : .2) * heroOnly, W, H);

    // the developer: breathing, waving, head + eyes follow the pointer, blinking
    dev.position.set(0, -.55 + Math.sin(t * 1.1) * .03, 0); dev.scale.setScalar(.84);
    body.rotation.y = mx * .12 + Math.sin(t * .5) * .04;
    body.scale.set(1, 1 + Math.sin(t * 2.2) * .008, 1);
    head.rotation.set(-my * .22 + Math.sin(t * .9) * .03, mx * .5, Math.sin(t * .7) * .05);
    pupils.forEach((p) => p.position.set(mx * .045, -my * .035, 0));
    const blinkPhase = t % 3.4;
    const blink = blinkPhase < .14 ? 1 - Math.abs(blinkPhase - .07) / .07 : 0;
    eyes.forEach((e) => e.scale.set(1, 1 - blink * .9, 1));
    wave.sh.rotation.z = -2.25 + Math.sin(t * 1.3) * .05;
    wave.el.rotation.z = -.5 + Math.sin(t * 5.5) * .32;
    hold.sh.rotation.x = -.55 + Math.sin(t * 1.1) * .03;
    steam.forEach(({ m, i }) => {
      const pts: THREE.Vector3[] = [];
      for (let j = 0; j <= 16; j++) { const v = j / 16; pts.push(new THREE.Vector3((i - 1) * .05 + Math.sin(v * 6 + t * 3 + i * 2) * .04 * (1 + v), .17 + v * .5, Math.cos(v * 5 + t * 2.4 + i) * .03)); }
      m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .012 + .006 * Math.sin(t + i), 6, false);
    });
    glow.material.opacity = .85 + Math.sin(t * 1.7) * .15;

    tiles.forEach((g, i) => {
      const a = t * .32 + (i / tiles.length) * Math.PI * 2;
      g.position.set(Math.cos(a) * 2.25, Math.sin(a) * 2.25, Math.sin(a * 2 + i) * .15);
      g.rotation.set(Math.sin(t + i) * .25 - my * .2, Math.cos(t * .8 + i) * .35 + mx * .3, Math.sin(t * .6 + i) * .15);
    });
    orbit.rotation.set(.18 - my * .05, -.2 + mx * .08, t * .02);

    bolts.forEach((b, i) => { b.m.position.y = (i === 1 && wide && aspect < 1.62 ? -1.15 : b.y) + Math.sin(t * .9 + i * 2) * .12; b.m.rotation.y = b.r + Math.sin(t * .6 + i) * .35; b.m.rotation.z = -.35 + Math.sin(t * .5 + i) * .08; });
    pBolt.rotation.y = t * .6;

    const lx = wide ? Math.min(1.9, 1.15 + (aspect - 1.15) * 1.4) : -1.25, ly = wide ? 1.0 : 3.05;
    laptop.position.set(lx, ly + Math.sin(t * 1.3) * .08, .5);
    laptop.rotation.set(.38 + my * .25 + Math.sin(t * .8) * .04, (wide ? -.38 : .6) + mx * .6 + Math.sin(t * .4) * .1, wide ? .08 : -.08);
    const frameKey = Math.round(t * 30);
    if (frameKey !== lastScreen) { lastScreen = frameKey; drawScreen(screen.ctx, screen.canvas.width, screen.canvas.height, t); screen.texture.needsUpdate = true; }

    const arr = pAttr.array as Float32Array;
    for (let i = 0; i < COUNT; i++) {
      const sp = .12 + seed[i] * .35;
      arr[i * 3 + 1] = ((pos[i * 3 + 1] + 18 + t * sp) % 24) - 18;
      arr[i * 3] = pos[i * 3] + Math.sin(t * .6 + seed[i] * 20) * .18;
    }
    pAttr.needsUpdate = true;

    cards.forEach((c, i) => {
      const f = smooth((sc - .2 - i * .06) / .18);
      c.rotation.y = (1 - f) * Math.PI + Math.sin(t * .8 + i) * .06 * f;
      c.position.y = Math.sin(t * 1.1 + i * 1.7) * .08 + (1 - f) * -.6;
    });
    projects.rotation.y = mx * .12;

    spin.rotation.y = Math.PI - .5 + Math.sin(t * .25) * .35;
    globe.rotation.x = .25 + my * .1;
    const pp = (t * .8) % 1; pulse.scale.setScalar(1 + pp * 1.4); (pulse.material as THREE.MeshBasicMaterial).opacity = 1 - pp;
    arcs.forEach((m, i) => { const total = m.geometry.index!.count; m.geometry.setDrawRange(0, Math.floor(clamp((t * .35 + i * .27) % 1.3) * total)); });

    fillL.position.x = 1.5 + Math.sin(t * .7) * .6;
    composer.render();
  }

  function dispose() {
    textures.forEach((tx) => tx.dispose());
    scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => x.dispose()); });
    composer.dispose(); room.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss();
  }
  resize(canvas.width || 800, canvas.height || 600);
  return { resize, draw, dispose };
}

/** Section copy + layout of the portfolio page (the HTML layer above the 3D canvas). Shared by the site and the reel. */
export const PORTFOLIO_NAME = "Aarav Sharma";
export function portfolioHTML() {
  return `
<nav class="pf-nav"><b class="pf-logo">aarav<i>.</i></b>
  <span class="pf-links"><a class="on">Home</a><a>Skills</a><a>Work</a><a>Contact</a></span>
  <a class="pf-cv"><svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10m0 0-4-4m4 4 4-4M5 19h14"/></svg>Resume</a></nav>
<section class="pf-hero">
  <p class="pf-hi">Hey, I'm <b>Aarav</b> 👋</p>
  <h1>Web developer</h1>
  <p class="pf-sub">I build fast, playful websites with React, Node and Three.js. Fuelled by chai.</p>
  <div class="pf-cta"><a class="pf-btn">Hire me</a><a class="pf-round" aria-label="Projects">↗</a></div>
  <hr class="pf-rule">
  <div class="pf-glass"><span class="pf-q">“</span><p>Give me a blank page and a cutting chai, and I'll ship you something people remember.</p>
    <div class="pf-me"><i>A</i><span><b>Aarav Sharma</b><small>Full-stack developer · India</small></span></div></div>
</section>
<section class="pf-work"><p class="pf-kick">Selected work</p><h2>Things I've <em>shipped</em></h2></section>
<section class="pf-contact"><p class="pf-kick">Contact</p><h2>Let's build <em>something.</em></h2><a class="pf-btn">Say hello →</a><p class="pf-foot">Made in India 🇮🇳 · Deployed on Vercel</p></section>`;
}
