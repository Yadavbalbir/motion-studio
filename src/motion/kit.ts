import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvasTexture, seeded, shadowed } from "./core";

/** Shared building blocks for story reels (OpenClaw, CrowdStrike): labels, glows, a glossy mannequin, phones and chat screens. */
export const pulse = (t: number, at: number, len: number) => t > at && t < at + len ? Math.sin(Math.PI * (t - at) / len) : 0;
export const font = (weight: number, size: number, family = "'Space Grotesk', sans-serif") => `${weight} ${size}px ${family}`;

export function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

/** A flat label drawn once on a canvas; `lit` labels ignore scene lighting. */
export function plate(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, lit = true, px = 256) {
  const w = Math.round(width * px), h = Math.round(height * px);
  const tex = canvasTexture(w, h, (ctx) => draw(ctx, w, h));
  const material = lit ? new THREE.MeshBasicMaterial({ map: tex.texture, transparent: true, depthWrite: false })
    : new THREE.MeshStandardMaterial({ map: tex.texture, transparent: true, roughness: .6 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  return { mesh, ...tex };
}

export function glow(size: number, color: number) {
  const tex = canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "#ffffffdd"); g.addColorStop(.35, "#ffffff55"); g.addColorStop(1, "#ffffff00");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.texture, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sprite.scale.setScalar(size);
  return sprite;
}

export function glossy(color: number, roughness = .32) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: .05 });
}

/** A glossy faceless figure (one colour), posed by pivots: arms, forearms, legs, knees. */
export function mannequin(color: number) {
  const mat = glossy(color, .3);
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = .95; root.add(hips);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .36, 8, 18), mat);
  torso.scale.set(1.15, 1, .72); torso.position.y = .3; hips.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.15, 28, 20), mat);
  head.scale.set(.92, 1.08, 1); head.position.y = .78; hips.add(head);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.055, .065, .1, 12), mat); neck.position.y = .63; hips.add(neck);
  const limb = (length: number, radius: number) => {
    const pivot = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length - radius * 2, 6, 14), mat);
    mesh.position.y = -length / 2; pivot.add(mesh);
    const end = new THREE.Group(); end.position.y = -length; pivot.add(end);
    return { pivot, end };
  };
  const arm = (side: number) => {
    const upper = limb(.3, .06); upper.pivot.position.set(side * .27, .5, 0); hips.add(upper.pivot);
    const fore = limb(.28, .052); upper.end.add(fore.pivot);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.06, 14, 10), mat); hand.position.y = -.3; fore.pivot.add(hand);
    return { upper: upper.pivot, fore: fore.pivot, hand: fore.end };
  };
  const leg = (side: number) => {
    const upper = limb(.46, .085); upper.pivot.position.set(side * .11, 0, 0); hips.add(upper.pivot);
    const lower = limb(.46, .072); upper.end.add(lower.pivot);
    const foot = new THREE.Mesh(new RoundedBoxGeometry(.12, .07, .24, 3, .03), mat); foot.position.set(0, -.47, .06); lower.pivot.add(foot);
    return { upper: upper.pivot, lower: lower.pivot };
  };
  const r = arm(-1), l = arm(1), rl = leg(-1), ll = leg(1);
  r.upper.rotation.z = .12; l.upper.rotation.z = -.12;
  return { root: shadowed(root), mat, hips, head, r, l, rl, ll };
}
export type Figure = ReturnType<typeof mannequin>;

/** Right hand raised to hold a phone in front of the chest. */
export function holdPhone(f: Figure, raise = 1) {
  f.r.upper.rotation.set(-.55 * raise, 0, .12 + .25 * raise);
  f.r.fore.rotation.set(-1.55 * raise, 0, 0);
}

export function phoneBody(screen: THREE.Texture, scale = 1) {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(new RoundedBoxGeometry(.8, 1.6, .08, 6, .1), new THREE.MeshStandardMaterial({ color: 0x14191d, roughness: .25, metalness: .6 }));
  const mat = new THREE.MeshBasicMaterial({ map: screen, toneMapped: false });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(.72, 1.48), mat);
  glass.position.z = .042;
  group.add(shell, glass);
  group.scale.setScalar(scale);
  return { group: shadowed(group), mat };
}

/** A phone screen canvas redrawn only when its state key changes. */
export function screenCanvas(draw: (ctx: CanvasRenderingContext2D, w: number, h: number, mode: string, n: number) => void) {
  const tex = canvasTexture(540, 1110, () => undefined);
  let last = "";
  return {
    texture: tex.texture,
    set(mode: string, n = 0) {
      const key = `${mode}|${Math.round(n * 30)}`;
      if (key === last) return;
      last = key;
      draw(tex.ctx, tex.canvas.width, tex.canvas.height, mode, n);
      tex.texture.needsUpdate = true;
    },
  };
}

export function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, line: number) {
  let row = "", yy = y;
  for (const word of text.split(" ")) {
    const test = row ? `${row} ${word}` : word;
    if (ctx.measureText(test).width > max && row) { ctx.fillText(row, x, yy); row = word; yy += line; } else row = test;
  }
  ctx.fillText(row, x, yy);
  return yy;
}

export function chatHeader(ctx: CanvasRenderingContext2D, w: number, name: string, color = "#128c5e") {
  ctx.fillStyle = "#0e1417"; ctx.fillRect(0, 0, w, 1110);
  ctx.fillStyle = color; ctx.fillRect(0, 0, w, 130);
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(64, 78, 30, 0, Math.PI * 2); ctx.fill();
  ctx.font = font(400, 34, "sans-serif"); ctx.textAlign = "center"; ctx.fillText("🦞", 64, 90); ctx.textAlign = "left";
  ctx.fillStyle = "#fff"; ctx.font = font(700, 38); ctx.fillText(name, 112, 72);
  ctx.font = font(500, 24, "Inter, sans-serif"); ctx.globalAlpha = .8; ctx.fillText("online", 112, 104); ctx.globalAlpha = 1;
}

export function bubble(ctx: CanvasRenderingContext2D, w: number, y: number, text: string, mine: boolean, size = 32) {
  ctx.font = font(500, size, "Inter, sans-serif");
  const lines: string[] = []; let row = "";
  for (const word of text.split(" ")) { const test = row ? `${row} ${word}` : word; if (ctx.measureText(test).width > 330 && row) { lines.push(row); row = word; } else row = test; }
  lines.push(row);
  const bw = Math.min(380, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 48), bh = lines.length * (size + 10) + 34;
  const x = mine ? w - bw - 24 : 24;
  ctx.fillStyle = mine ? "#1f6f4f" : "#253036"; rr(ctx, x, y, bw, bh, 24); ctx.fill();
  ctx.fillStyle = "#eef6f2"; lines.forEach((l, i) => ctx.fillText(l, x + 24, y + 22 + size + i * (size + 10) - 6));
  return y + bh + 18;
}

export function waveBubble(ctx: CanvasRenderingContext2D, w: number, y: number) {
  const bw = 360, x = w - bw - 24;
  ctx.fillStyle = "#1f6f4f"; rr(ctx, x, y, bw, 96, 24); ctx.fill();
  ctx.fillStyle = "#eef6f2"; ctx.beginPath(); ctx.moveTo(x + 30, y + 30); ctx.lineTo(x + 58, y + 48); ctx.lineTo(x + 30, y + 66); ctx.fill();
  const rand = seeded(5);
  for (let i = 0; i < 26; i++) { const hh = 10 + rand() * 46; ctx.fillRect(x + 78 + i * 10, y + 48 - hh / 2, 5, hh); }
  ctx.font = font(500, 22, "Inter, sans-serif"); ctx.fillText("0:07", x + bw - 70, y + 86);
  return y + 114;
}

