import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { type XYZ, inOut, mix, shadowed } from "./core";

/**
 * A stylised "vinyl toy" presenter matching the channel avatar: big head with a dark quiff, trimmed beard,
 * dark sunglasses, navy jacket over a teal tee, amber lanyard, jeans and white sneakers. Root sits at the
 * feet and faces +z (about 1.8 units tall). Arms use a two-bone IK so the right hand follows the phone from
 * the jeans pocket to the chest; the left hand can hover over the screen.
 */
export interface InvestorState {
  grab: number;   // 0 = right hand at rest, 1 = right hand in the pocket
  raise: number;  // 0 = phone in pocket, 1 = phone held in front of the chest
  hover: number;  // 0 = left hand at rest, 1 = left finger over the screen
  press: number;  // 0..1 finger press depth
  look: number;   // 0 = head level, 1 = looking down at the phone
  turn: number;   // head yaw (radians)
  sway: number;   // body roll (radians)
  breathe: number; // seconds, a tiny idle bob
}

const SKIN = 0xd6a072, HAIR = 0x1f150f, BEARD = 0x4a3426, NAVY = 0x22324a, TEE = 0x2f9a86, AMBER = 0xe8a43e, DENIM = 0x34476a;
const UPPER = .29, FORE = .28;
const SHOULDER_R: XYZ = [.28, .9, 0], SHOULDER_L: XYZ = [-.28, .9, 0];
const POCKET: XYZ = [.25, .44, .15], HOLD: XYZ = [.04, .72, .3];
const REST_R: XYZ = [.36, .46, .04], REST_L: XYZ = [-.36, .46, .04];

const v = (p: XYZ) => new THREE.Vector3(...p);
const DOWN = new THREE.Vector3(0, -1, 0);
const mat = (color: number, roughness = .5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

function limb() {
  const shoulder = new THREE.Group();
  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(.068, UPPER - .1, 6, 14), mat(NAVY, .55)); upper.position.y = -UPPER / 2;
  const elbow = new THREE.Group(); elbow.position.y = -UPPER;
  const fore = new THREE.Mesh(new THREE.CapsuleGeometry(.062, FORE - .12, 6, 14), mat(NAVY, .55)); fore.position.y = -FORE / 2 + .01;
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(.058, .016, 8, 20), mat(0x1a2638, .5)); cuff.rotation.x = Math.PI / 2; cuff.position.y = -FORE + .05;
  const hand = new THREE.Mesh(new THREE.SphereGeometry(.058, 18, 14), mat(SKIN, .45)); hand.position.y = -FORE - .02; hand.scale.set(.95, 1.15, .8);
  elbow.add(fore, cuff, hand);
  shoulder.add(upper, elbow);
  return { shoulder, elbow };
}

/** Two-bone IK in the body's space: points the upper arm and forearm so the wrist lands on `target`. */
function solve(shoulder: THREE.Group, elbow: THREE.Group, target: THREE.Vector3, pole: THREE.Vector3) {
  const s = shoulder.position.clone();
  const toT = target.clone().sub(s);
  const d = Math.min(Math.max(toT.length(), .1), UPPER + FORE - .001);
  const dir = toT.normalize();
  const a = Math.acos(Math.min(1, Math.max(-1, (UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d))));
  const axis = new THREE.Vector3().crossVectors(dir, pole).normalize();
  const upperDir = dir.clone().applyAxisAngle(axis, a);
  const elbowPos = s.clone().addScaledVector(upperDir, UPPER);
  const foreDir = s.clone().addScaledVector(dir, d).sub(elbowPos).normalize();
  shoulder.quaternion.setFromUnitVectors(DOWN, upperDir);
  elbow.quaternion.setFromUnitVectors(DOWN, foreDir.applyQuaternion(shoulder.quaternion.clone().invert()));
}

export function createInvestor(screen: THREE.Texture) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Sneakers and jeans.
  for (const x of [-.11, .11]) {
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(.16, .1, .27, 3, .045), mat(0xf4f1ea, .45)); shoe.position.set(x, .05, .04);
    const sole = new THREE.Mesh(new RoundedBoxGeometry(.165, .025, .275, 2, .01), mat(0xc9c2b3, .6)); sole.position.set(x, .012, .04);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .2, 6, 14), mat(DENIM, .7)); leg.position.set(x, .24, 0);
    body.add(shoe, sole, leg);
  }
  const hips = new THREE.Mesh(new RoundedBoxGeometry(.36, .16, .24, 3, .07), mat(DENIM, .7)); hips.position.y = .4;
  body.add(hips);

  // Torso: navy jacket, open over a teal tee; amber lanyard with a badge.
  const jacket = new THREE.Mesh(new THREE.CapsuleGeometry(.25, .2, 8, 22), mat(NAVY, .55)); jacket.position.y = .66; jacket.scale.set(1, 1, .78);
  const tee = new THREE.Mesh(new RoundedBoxGeometry(.16, .36, .05, 3, .025), mat(TEE, .65)); tee.position.set(0, .7, .185);
  const lapels = [-1, 1].map((side) => {
    const lapel = new THREE.Mesh(new RoundedBoxGeometry(.06, .3, .03, 2, .012), mat(0x1a2638, .5));
    lapel.position.set(side * .1, .76, .18); lapel.rotation.z = side * .25; return lapel;
  });
  const lanyard = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v([-.08, .93, .12]), v([-.05, .7, .21]), v([0, .58, .215]), v([.05, .7, .21]), v([.08, .93, .12])]), 40, .011, 6), mat(AMBER, .45));
  const badge = new THREE.Mesh(new RoundedBoxGeometry(.075, .1, .015, 2, .008), mat(0xf4f1ea, .5)); badge.position.set(0, .53, .218);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.075, .085, .1, 16), mat(SKIN, .45)); neck.position.y = .98;
  body.add(jacket, tee, ...lapels, lanyard, badge, neck);

  // Head.
  const head = new THREE.Group(); head.position.y = 1.33;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(.36, 40, 30), mat(SKIN, .42)); skull.scale.set(1, 1.04, .96);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(.372, 40, 20, 0, Math.PI * 2, 0, Math.PI * .44), mat(HAIR, .75));
  hairCap.position.set(0, .02, -.01); hairCap.scale.set(1.02, 1.08, 1);
  const quiff = new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16), mat(HAIR, .75)); quiff.position.set(.04, .3, .14); quiff.scale.set(1.35, .55, .95); quiff.rotation.z = -.18;
  const sideburns = [-1, 1].map((side) => { const sb = new THREE.Mesh(new RoundedBoxGeometry(.05, .16, .12, 2, .02), mat(HAIR, .75)); sb.position.set(side * .345, .02, .05); return sb; });
  const beard = new THREE.Mesh(new THREE.SphereGeometry(.364, 40, 20, Math.PI * .12, Math.PI * .76, Math.PI * .64, Math.PI * .24), mat(BEARD, .9)); beard.scale.set(1, 1.04, .97);
  const moustache = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v([-.1, -.115, .315]), v([-.05, -.088, .342]), v([0, -.093, .349]), v([.05, -.088, .342]), v([.1, -.115, .315])]), 30, .019, 8), mat(BEARD, .9));
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 12), mat(0xc58a5c, .45)); nose.position.set(0, -.03, .35); nose.scale.set(1, .9, .8);
  const ears = [-1, 1].map((side) => { const ear = new THREE.Mesh(new THREE.SphereGeometry(.065, 14, 10), mat(SKIN, .45)); ear.position.set(side * .36, -.01, 0); ear.scale.set(.55, 1, .8); return ear; });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0b0e11, roughness: .12, metalness: .7 });
  const lenses = [-1, 1].map((side) => { const lens = new THREE.Mesh(new THREE.CylinderGeometry(.078, .078, .03, 32), glass); lens.rotation.x = Math.PI / 2; lens.position.set(side * .112, .06, .335); lens.rotation.z = side * .12; return lens; });
  const rims = [-1, 1].map((side) => { const rim = new THREE.Mesh(new THREE.TorusGeometry(.08, .01, 8, 32), mat(0x2a2a2a, .3, .6)); rim.position.set(side * .112, .06, .352); return rim; });
  const shine = [-1, 1].map((side) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(.05, .02), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })); s.position.set(side * .112 - .03, .09, .352); s.rotation.z = .5; return s; });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(.05, .016, .02), glass); bridge.position.set(0, .085, .35);
  // Open smile: a dark half-disc with a strip of teeth, tilted to sit on the curve of the face.
  const smile = new THREE.Group();
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(.062, 24, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: 0x4a1a14, roughness: .6 }));
  const teeth = new THREE.Mesh(new THREE.PlaneGeometry(.1, .018), new THREE.MeshStandardMaterial({ color: 0xf6f1e7, roughness: .4 }));
  teeth.position.set(0, -.012, .002);
  smile.add(mouth, teeth); smile.position.set(0, -.13, .34); smile.rotation.x = -.38;
  head.add(skull, hairCap, quiff, ...sideburns, beard, moustache, nose, ...ears, ...lenses, ...rims, ...shine, bridge, smile);
  body.add(head);

  // Arms.
  const right = limb(), left = limb();
  right.shoulder.position.set(...SHOULDER_R); left.shoulder.position.set(...SHOULDER_L);
  body.add(right.shoulder, left.shoulder);

  // Phone.
  const phone = new THREE.Group();
  const shell = new THREE.Mesh(new RoundedBoxGeometry(.22, .43, .03, 4, .028), mat(0x14191d, .3, .4));
  const screenMat = new THREE.MeshStandardMaterial({ map: screen, roughness: .3, emissive: 0xffffff, emissiveMap: screen, emissiveIntensity: .55 });
  const display = new THREE.Mesh(new THREE.PlaneGeometry(.2, .408), screenMat);
  display.position.z = .016;
  phone.add(shell, display);
  body.add(phone);

  shadowed(root);
  display.castShadow = false;

  const holdQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.38, -.1, 0));
  const pocketQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(.1, 0, -1.25));

  function update(s: InvestorState) {
    body.rotation.z = s.sway;
    body.position.y = Math.sin(s.breathe * 1.6) * .005;
    head.rotation.set(.32 * s.look, s.turn, Math.sin(s.breathe * 1.1) * .02);

    const r = inOut(s.raise);
    const pos = mix(POCKET, HOLD, r);
    pos[1] += Math.sin(Math.PI * r) * .08;
    phone.position.set(...pos);
    phone.quaternion.copy(pocketQuat).slerp(holdQuat, r);
    const shown = s.raise > 0 || s.grab > .96;
    phone.visible = shown;
    phone.scale.setScalar(shown ? Math.min(1, .6 + s.grab * .4 + r) : .01);

    const grip = new THREE.Vector3(0, -.2, -.03).applyQuaternion(phone.quaternion).add(phone.position);
    const rightTarget = s.raise > 0 ? grip : v(mix(REST_R, [POCKET[0] + .01, POCKET[1] + .03, POCKET[2]], inOut(s.grab)));
    solve(right.shoulder, right.elbow, rightTarget, new THREE.Vector3(.45, -1, -.35).normalize());

    const over = new THREE.Vector3(.07, -.1, .09 - .06 * s.press).applyQuaternion(phone.quaternion).add(phone.position);
    solve(left.shoulder, left.elbow, v(REST_L).lerp(over, inOut(s.hover)), new THREE.Vector3(-.45, -1, -.35).normalize());
  }

  update({ grab: 0, raise: 0, hover: 0, press: 0, look: 0, turn: 0, sway: 0, breathe: 0 });

  /** Phone screen centre in world space. */
  const screenWorld = (target = new THREE.Vector3()) => { root.updateMatrixWorld(true); return display.getWorldPosition(target); };
  return { root, phone, display, screenMat, update, screenWorld };
}
export type Investor = ReturnType<typeof createInvestor>;
