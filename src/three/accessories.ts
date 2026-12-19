import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  makeRoundedBox,
  mergeNormalizedGeometries,
} from './geometryHelpers';

/**
 * Creates crisp tapered coily/curly hair fitted snugly to the 0.46 x 0.43 x 0.43 head.
 */
export function createCoilyFadeHair(
  style: 'hero' | 'short' | 'flattop' | 'tuftAndFade' = 'short'
): THREE.Group {
  const hairGroup = new THREE.Group();
  hairGroup.name = 'Hair_Coily';

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x161518,
    roughness: 0.74,
    metalness: 0.05,
  });

  if (style === 'tuftAndFade') {
    // Coily front tuft peeking out of the backwards cap cutout + clean side/nape fade
    const curlGeos: THREE.BufferGeometry[] = [];
    const tuftOffsets = [
      [-0.068, 2.045, 0.205, 0.050],
      [-0.022, 2.058, 0.212, 0.056],
      [0.024, 2.056, 0.210, 0.054],
      [0.068, 2.042, 0.202, 0.048],
      [-0.044, 2.030, 0.216, 0.044],
      [0.002, 2.035, 0.220, 0.048],
      [0.046, 2.028, 0.214, 0.044],
    ];
    tuftOffsets.forEach(([x, y, z, s], i) => {
      const g = new RoundedBoxGeometry(s, s * 0.88, s, 2, s * 0.30);
      g.rotateY((i * 0.7) % Math.PI);
      g.translate(x, y, z);
      curlGeos.push(g);
    });
    const merged = mergeNormalizedGeometries(curlGeos);
    const tuftMesh = new THREE.Mesh(merged, hairMat);
    tuftMesh.name = 'Hair_CapTuft';
    tuftMesh.castShadow = true;
    tuftMesh.receiveShadow = true;
    hairGroup.add(tuftMesh);

    for (const side of [-1, 1]) {
      const sideStrip = makeRoundedBox(
        `Hair_SideFade_${side < 0 ? 'R' : 'L'}`,
        0.022,
        0.115,
        0.25,
        0.008,
        hairMat,
        2
      );
      sideStrip.position.set(side * 0.226, 1.955, -0.02);
      hairGroup.add(sideStrip);
    }

    const napeFade = makeRoundedBox(
      'Hair_NapeFade',
      0.425,
      0.16,
      0.04,
      0.012,
      hairMat,
      2
    );
    napeFade.position.set(0, 1.91, -0.202);
    hairGroup.add(napeFade);

    return hairGroup;
  }

  // Fitted crown base cap hugging the 0.46 x 0.43 x 0.43 head
  const fadeCap = makeRoundedBox(
    'Hair_FadeBase',
    0.472,
    0.13,
    0.442,
    0.026,
    hairMat,
    3
  );
  fadeCap.position.set(0, 2.045, -0.008);
  hairGroup.add(fadeCap);

  for (const side of [-1, 1]) {
    const sideStrip = makeRoundedBox(
      `Hair_SideStrip_${side < 0 ? 'R' : 'L'}`,
      0.024,
      0.13,
      0.27,
      0.008,
      hairMat,
      2
    );
    sideStrip.position.set(side * 0.228, 1.96, -0.03);
    hairGroup.add(sideStrip);
  }

  const backFade = makeRoundedBox(
    'Hair_BackTaper',
    0.432,
    0.19,
    0.044,
    0.012,
    hairMat,
    2
  );
  backFade.position.set(0, 1.915, -0.205);
  hairGroup.add(backFade);

  const curlGeos: THREE.BufferGeometry[] = [];
  const cols = style === 'hero' ? 8 : style === 'flattop' ? 8 : 7;
  const rows = style === 'hero' ? 7 : 6;
  const layers = 2;

  for (let l = 0; l < layers; l++) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const seed = l * 101 + r * 37 + c * 19;
        const jx = Math.sin(seed * 1.4) * 0.008;
        const jz = Math.cos(seed * 2.2) * 0.008;
        const jy =
          style === 'flattop'
            ? 0
            : Math.sin(seed * 3.1) * (style === 'hero' ? 0.012 : 0.008);

        const w =
          style === 'hero'
            ? 0.062 + (seed % 3) * 0.007
            : 0.066 + (seed % 3) * 0.006;
        const h =
          style === 'flattop'
            ? 0.048
            : style === 'hero'
              ? 0.064 + (seed % 2) * 0.01
              : 0.056 + (seed % 2) * 0.008;

        const x = -0.195 + (c / (cols - 1)) * 0.39 + jx;
        const z = -0.175 + (r / (rows - 1)) * 0.35 + jz;
        const y = 2.095 + l * 0.036 + jy;

        const g = new RoundedBoxGeometry(w, h, w, 2, w * 0.28);
        g.rotateY((seed * 0.65) % Math.PI);
        if (style !== 'flattop') {
          g.rotateX(Math.sin(seed) * 0.25);
        }
        g.translate(x, y, z);
        curlGeos.push(g);
      }
    }
  }

  if (style === 'hero') {
    for (let i = 0; i < 7; i++) {
      const x = -0.175 + (i / 6) * 0.35;
      const g = new RoundedBoxGeometry(0.056, 0.048, 0.048, 2, 0.015);
      g.rotateY(i * 0.45);
      g.translate(x, 2.075 + Math.sin(i * 1.7) * 0.008, 0.195);
      curlGeos.push(g);
    }
  }

  const mergedCurls = mergeNormalizedGeometries(curlGeos);
  const curlsMesh = new THREE.Mesh(mergedCurls, hairMat);
  curlsMesh.name = 'Hair_Curls';
  curlsMesh.castShadow = true;
  curlsMesh.receiveShadow = true;
  hairGroup.add(curlsMesh);

  return hairGroup;
}

/**
 * Sleek, properly-proportioned backwards black baseball cap with front strap,
 * silver metal clasp buckle, backwards visor bill, and coily tuft fitted snugly
 * to the 0.46 x 0.43 x 0.43 smooth-chinned head.
 */
export function createBackwardsCap(): THREE.Group {
  const capGroup = new THREE.Group();
  capGroup.name = 'Accessory_BackwardsCap';

  const capMat = new THREE.MeshStandardMaterial({
    color: 0x181920,
    roughness: 0.78,
    metalness: 0.05,
  });
  const seamMat = new THREE.MeshStandardMaterial({
    color: 0x0e0f14,
    roughness: 0.85,
    metalness: 0.04,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x20222b,
    roughness: 0.70,
    metalness: 0.06,
  });
  const silverBuckleMat = new THREE.MeshStandardMaterial({
    color: 0xe2e6ef,
    roughness: 0.20,
    metalness: 0.92,
  });

  // Sleek fitted cap crown hugging the 0.46 x 0.43 x 0.43 head
  const crown = makeRoundedBox(
    'Cap_Crown',
    0.478,
    0.145,
    0.448,
    0.048,
    capMat,
    4
  );
  crown.position.set(0, 2.045, -0.006);
  capGroup.add(crown);

  // Subtle contoured upper dome
  const dome = makeRoundedBox(
    'Cap_Dome',
    0.425,
    0.065,
    0.395,
    0.042,
    capMat,
    4
  );
  dome.position.set(0, 2.115, -0.01);
  capGroup.add(dome);

  // Subtle 6-panel seams
  const seamCenter = makeRoundedBox(
    'Cap_SeamCenter',
    0.007,
    0.064,
    0.402,
    0.002,
    seamMat,
    1
  );
  seamCenter.position.set(0, 2.12, -0.01);
  capGroup.add(seamCenter);

  const seamCross = makeRoundedBox(
    'Cap_SeamCross',
    0.432,
    0.064,
    0.007,
    0.002,
    seamMat,
    1
  );
  seamCross.position.set(0, 2.12, -0.01);
  capGroup.add(seamCross);

  // Top fabric button
  const btn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.025, 0.018, 14),
    capMat
  );
  btn.name = 'Cap_TopButton';
  btn.position.set(0, 2.154, -0.01);
  btn.castShadow = true;
  capGroup.add(btn);

  // Front cutout arch rim
  const archRim = makeRoundedBox(
    'Cap_FrontCutoutRim',
    0.26,
    0.028,
    0.042,
    0.010,
    capMat,
    3
  );
  archRim.position.set(0, 2.075, 0.212);
  capGroup.add(archRim);

  // Horizontal adjustment strap across front forehead
  const strap = makeRoundedBox(
    'Cap_Strap',
    0.28,
    0.040,
    0.036,
    0.009,
    strapMat,
    3
  );
  strap.position.set(0, 2.008, 0.218);
  capGroup.add(strap);

  // Crisp silver metal rectangular buckle on strap
  const buckle = makeRoundedBox(
    'Cap_SilverBuckle',
    0.060,
    0.054,
    0.024,
    0.007,
    silverBuckleMat,
    3
  );
  buckle.position.set(-0.068, 2.008, 0.230);
  capGroup.add(buckle);

  const buckleSlot = makeRoundedBox(
    'Cap_BuckleSlot',
    0.028,
    0.032,
    0.028,
    0.003,
    strapMat,
    2
  );
  buckleSlot.position.set(-0.068, 2.008, 0.232);
  capGroup.add(buckleSlot);

  // Backwards visor bill extending cleanly toward -Z
  const billShape = new THREE.Shape();
  billShape.moveTo(-0.215, 0);
  billShape.lineTo(0.215, 0);
  billShape.quadraticCurveTo(0.20, -0.19, 0, -0.225);
  billShape.quadraticCurveTo(-0.20, -0.19, -0.215, 0);

  const billGeo = new THREE.ExtrudeGeometry(billShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  billGeo.rotateX(Math.PI / 2);
  const bill = new THREE.Mesh(billGeo, capMat);
  bill.name = 'Cap_BackwardsBill';
  bill.position.set(0, 1.995, -0.205);
  bill.rotation.x = 0.14;
  bill.castShadow = true;
  bill.receiveShadow = true;
  capGroup.add(bill);

  // Coily tuft + side fade hair
  capGroup.add(createCoilyFadeHair('tuftAndFade'));

  return capGroup;
}

/**
 * Sleek circular over-ear wireless headphones fitted snugly to the 0.46 x 0.43 x 0.43 head.
 */
export function createOverEarHeadphones(): THREE.Group {
  const hpGroup = new THREE.Group();
  hpGroup.name = 'Accessory_Headphones';

  const bandMat = new THREE.MeshStandardMaterial({
    color: 0x18191f,
    roughness: 0.44,
    metalness: 0.15,
  });
  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d24,
    roughness: 0.25,
    metalness: 0.45,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x111216,
    roughness: 0.85,
    metalness: 0.02,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd9dde6,
    roughness: 0.18,
    metalness: 0.94,
  });

  const arcPoints: THREE.Vector3[] = [];
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI;
    const x = Math.cos(t) * 0.272;
    const y = 1.93 + Math.sin(t) * 0.262;
    arcPoints.push(new THREE.Vector3(x, y, -0.01));
  }
  const curve = new THREE.CatmullRomCurve3(arcPoints);
  const bandGeo = new THREE.TubeGeometry(curve, 32, 0.024, 12, false);
  const band = new THREE.Mesh(bandGeo, bandMat);
  band.name = 'Headphones_Band';
  band.scale.set(1, 1, 1.32);
  band.castShadow = true;
  hpGroup.add(band);

  for (const side of [-1, 1]) {
    const sideLabel = side < 0 ? 'R' : 'L';

    const slider = makeRoundedBox(
      `Headphones_Slider_${sideLabel}`,
      0.016,
      0.090,
      0.034,
      0.005,
      chromeMat,
      2
    );
    slider.position.set(side * 0.272, 1.922, -0.01);
    hpGroup.add(slider);

    const pinGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.022, 14);
    pinGeo.rotateZ(Math.PI / 2);
    const pin = new THREE.Mesh(pinGeo, chromeMat);
    pin.name = `Headphones_HingePin_${sideLabel}`;
    pin.position.set(side * 0.278, 1.896, -0.01);
    hpGroup.add(pin);

    const padGeo = new THREE.CylinderGeometry(0.090, 0.090, 0.042, 28);
    padGeo.rotateZ(Math.PI / 2);
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.name = `Headphones_EarPad_${sideLabel}`;
    pad.position.set(side * 0.242, 1.835, -0.01);
    pad.castShadow = true;
    hpGroup.add(pad);

    const cupGeo = new THREE.CylinderGeometry(0.084, 0.088, 0.040, 28);
    cupGeo.rotateZ(Math.PI / 2);
    const cup = new THREE.Mesh(cupGeo, shellMat);
    cup.name = `Headphones_CupShell_${sideLabel}`;
    cup.position.set(side * 0.272, 1.835, -0.01);
    cup.castShadow = true;
    hpGroup.add(cup);

    const ringGeo = new THREE.TorusGeometry(0.068, 0.007, 10, 28);
    ringGeo.rotateY(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, chromeMat);
    ring.name = `Headphones_ChromeRing_${sideLabel}`;
    ring.position.set(side * 0.293, 1.835, -0.01);
    hpGroup.add(ring);
  }

  return hpGroup;
}

export function createHangingBeltStrap(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Accessory_HangingBelt';

  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x16171d,
    roughness: 0.72,
    metalness: 0.06,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xd9dde6,
    roughness: 0.24,
    metalness: 0.9,
  });

  const waistBelt = makeRoundedBox(
    'Cargo_WaistBelt',
    0.535,
    0.052,
    0.315,
    0.010,
    beltMat,
    2
  );
  waistBelt.position.set(0, 0.945, 0);
  group.add(waistBelt);

  const strap = makeRoundedBox(
    'Cargo_HangingStrap',
    0.050,
    0.20,
    0.022,
    0.005,
    beltMat,
    2
  );
  strap.position.set(-0.085, 0.84, 0.160);
  strap.rotation.z = -0.05;
  group.add(strap);

  const buckle = makeRoundedBox(
    'Cargo_SilverBuckle',
    0.068,
    0.080,
    0.028,
    0.006,
    silverMat,
    2
  );
  buckle.position.set(-0.085, 0.825, 0.166);
  group.add(buckle);

  const buckleHole = makeRoundedBox(
    'Cargo_BuckleInner',
    0.036,
    0.048,
    0.032,
    0.003,
    beltMat,
    1
  );
  buckleHole.position.set(-0.085, 0.825, 0.168);
  group.add(buckleHole);

  return group;
}

/**
 * Full-head sculpted box braids filling the ENTIRE crown, temples, sides, and back!
 * Built with 16 braided crown ridges radiating from the center part + 34+ overlapping
 * flowing braids around the entire perimeter so there are zero bare patches.
 */
export function createBraidsHair(length: 'long' | 'bob'): THREE.Group {
  const hairGroup = new THREE.Group();
  hairGroup.name = length === 'long' ? 'Hair_LongBraids' : 'Hair_BobBraids';

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x151417,
    roughness: 0.70,
    metalness: 0.06,
  });
  const partSkinMat = new THREE.MeshStandardMaterial({
    color: 0xb86a3d,
    roughness: 0.55,
    metalness: 0.02,
  });
  const goldCuffMat = new THREE.MeshStandardMaterial({
    color: 0xe6b84d,
    roughness: 0.22,
    metalness: 0.9,
  });

  // Fitted inner scalp wrap covering crown, back-of-head, and upper nape
  const scalp = makeRoundedBox(
    'Hair_Scalp',
    0.475,
    0.135,
    0.442,
    0.035,
    hairMat,
    3
  );
  scalp.position.set(0, 2.04, -0.008);
  hairGroup.add(scalp);

  const backBase = makeRoundedBox(
    'Hair_BackBase',
    0.46,
    0.26,
    0.075,
    0.022,
    hairMat,
    2
  );
  backBase.position.set(0, 1.88, -0.205);
  hairGroup.add(backBase);

  // Subtle crisp center part line down the crown
  const partLine = makeRoundedBox(
    'Hair_CenterPart',
    0.012,
    0.012,
    0.34,
    0.004,
    partSkinMat,
    1
  );
  partLine.position.set(0, 2.112, 0.02);
  hairGroup.add(partLine);

  const strandGeos: THREE.BufferGeometry[] = [];
  const cuffGeos: THREE.BufferGeometry[] = [];

  const bottomY = length === 'long' ? 1.12 : 1.50;
  const strandRadius = length === 'long' ? 0.026 : 0.028;

  // 1. Crown Cornrow / Braided Ridges radiating across the ENTIRE top of the head
  const crownZRows = [0.165, 0.115, 0.065, 0.015, -0.035, -0.085, -0.135, -0.180];
  for (const side of [-1, 1]) {
    crownZRows.forEach((zPos, idx) => {
      const pts = [
        new THREE.Vector3(side * 0.012, 2.112, zPos),
        new THREE.Vector3(side * 0.115, 2.115, zPos * 0.96),
        new THREE.Vector3(side * 0.215, 2.075, zPos * 0.94),
        new THREE.Vector3(side * 0.246, 1.985, zPos * 0.95),
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      strandGeos.push(new THREE.TubeGeometry(curve, 12, strandRadius * 0.96, 7, false));

      // Continue every crown ridge directly into a flowing perimeter braid!
      const isFrontTemple = idx <= 1;
      const forwardPush = isFrontTemple ? 0.045 : 0;
      const outerX = side * (0.252 + (idx % 2) * 0.020);
      const dropPts = [
        new THREE.Vector3(side * 0.246, 1.995, zPos * 0.95),
        new THREE.Vector3(outerX + side * 0.012, 1.82, zPos * 0.95 + forwardPush * 0.6),
        new THREE.Vector3(outerX, (1.82 + bottomY) * 0.5, zPos * 0.94 + forwardPush),
        new THREE.Vector3(outerX - side * 0.008, bottomY + (idx % 3) * 0.02, zPos * 0.92 + forwardPush * 0.8),
      ];
      const dropCurve = new THREE.CatmullRomCurve3(dropPts);
      strandGeos.push(new THREE.TubeGeometry(dropCurve, 14, strandRadius, 7, false));

      if (length === 'long' && idx % 2 === 0) {
        const cuff = new THREE.CylinderGeometry(
          strandRadius * 1.15,
          strandRadius * 1.15,
          0.022,
          8
        );
        cuff.translate(
          outerX - side * 0.008,
          bottomY + (idx % 3) * 0.02 + 0.04,
          zPos * 0.92 + forwardPush * 0.8
        );
        cuffGeos.push(cuff);
      }
    });

    // Second inner-layer side braids filling all spaces behind the ears & shoulders
    const innerZRows = [0.09, 0.02, -0.05, -0.12, -0.18];
    innerZRows.forEach((zPos, idx) => {
      const innerX = side * 0.228;
      const pts = [
        new THREE.Vector3(side * 0.19, 2.06, zPos),
        new THREE.Vector3(innerX, 1.88, zPos - 0.01),
        new THREE.Vector3(innerX + side * 0.015, bottomY + 0.03 + (idx % 2) * 0.02, zPos - 0.015),
      ];
      strandGeos.push(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, strandRadius * 0.95, 7, false)
      );
    });
  }

  // 2. Dense Back Curtain (11 overlapping braids across the full back width!)
  const backXs = [
    -0.205, -0.164, -0.123, -0.082, -0.041, 0, 0.041, 0.082, 0.123, 0.164, 0.205,
  ];
  backXs.forEach((xPos, idx) => {
    const zWave = idx % 2 === 0 ? -0.228 : -0.246;
    const pts = [
      new THREE.Vector3(xPos * 0.72, 2.105, -0.175),
      new THREE.Vector3(xPos * 0.95, 2.02, zWave + 0.01),
      new THREE.Vector3(xPos, 1.82, zWave),
      new THREE.Vector3(xPos * 1.04, bottomY + (idx % 3) * 0.02, zWave + 0.015),
    ];
    strandGeos.push(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, strandRadius, 7, false)
    );
  });

  const mergedStrands = mergeNormalizedGeometries(strandGeos);
  const strandsMesh = new THREE.Mesh(mergedStrands, hairMat);
  strandsMesh.name = 'Hair_BraidStrands';
  strandsMesh.castShadow = true;
  strandsMesh.receiveShadow = true;
  hairGroup.add(strandsMesh);

  if (cuffGeos.length > 0) {
    const mergedCuffs = mergeNormalizedGeometries(cuffGeos);
    const cuffsMesh = new THREE.Mesh(mergedCuffs, goldCuffMat);
    cuffsMesh.name = 'Hair_GoldCuffs';
    hairGroup.add(cuffsMesh);
  }

  return hairGroup;
}

/**
 * Creates Char 5 (Zoe) sleek sculpted high bun with full crown wrap texture.
 */
export function createHighBunHair(): THREE.Group {
  const hairGroup = new THREE.Group();
  hairGroup.name = 'Hair_HighBun';

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x151417,
    roughness: 0.66,
    metalness: 0.06,
  });

  const scalp = makeRoundedBox(
    'Hair_SleekCap',
    0.475,
    0.145,
    0.44,
    0.032,
    hairMat,
    3
  );
  scalp.position.set(0, 2.04, -0.008);
  hairGroup.add(scalp);

  const backWrap = makeRoundedBox(
    'Hair_BackWrap',
    0.43,
    0.19,
    0.06,
    0.018,
    hairMat,
    3
  );
  backWrap.position.set(0, 1.915, -0.205);
  hairGroup.add(backWrap);

  const bunBase = makeRoundedBox(
    'Hair_BunCore',
    0.20,
    0.165,
    0.20,
    0.065,
    hairMat,
    3
  );
  bunBase.position.set(0, 2.175, -0.045);
  hairGroup.add(bunBase);

  const bunTop = makeRoundedBox(
    'Hair_BunCrown',
    0.155,
    0.075,
    0.155,
    0.038,
    hairMat,
    3
  );
  bunTop.position.set(0, 2.255, -0.045);
  hairGroup.add(bunTop);

  return hairGroup;
}

export function createGoldHoops(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Accessory_GoldHoops';

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xebc04d,
    roughness: 0.18,
    metalness: 0.92,
  });

  const geo = new THREE.TorusGeometry(0.042, 0.009, 10, 24);
  for (const side of [-1, 1]) {
    const hoop = new THREE.Mesh(geo, goldMat);
    hoop.name = `Hoop_${side < 0 ? 'R' : 'L'}`;
    hoop.position.set(side * 0.258, 1.775, 0.0);
    hoop.rotation.y = Math.PI / 2;
    hoop.castShadow = true;
    group.add(hoop);
  }
  return group;
}

export function createEyewear(type: 'sunglasses' | 'glasses'): THREE.Group {
  const group = new THREE.Group();
  group.name =
    type === 'sunglasses' ? 'Accessory_Sunglasses' : 'Accessory_Glasses';

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x121318,
    roughness: 0.25,
    metalness: 0.15,
  });

  const lensMat =
    type === 'sunglasses'
      ? new THREE.MeshStandardMaterial({
          color: 0x0b0c10,
          roughness: 0.08,
          metalness: 0.25,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xeaf4ff,
          roughness: 0.05,
          metalness: 0.0,
          transparent: true,
          opacity: 0.26,
          ior: 1.5,
          reflectivity: 0.9,
        });

  const frameThick = type === 'sunglasses' ? 0.020 : 0.014;
  const lensW = type === 'sunglasses' ? 0.154 : 0.146;
  const lensH = type === 'sunglasses' ? 0.098 : 0.088;

  for (const side of [-1, 1]) {
    const cx = side * 0.104;
    const cy = 1.882;
    const cz = 0.232;

    const topBar = makeRoundedBox(
      `Frame_Top_${side}`,
      lensW + frameThick * 2,
      frameThick,
      0.020,
      0.004,
      frameMat,
      2
    );
    topBar.position.set(cx, cy + lensH / 2 + frameThick * 0.35, cz);
    group.add(topBar);

    const botBar = makeRoundedBox(
      `Frame_Bot_${side}`,
      lensW + frameThick * 2,
      frameThick * 0.85,
      0.018,
      0.004,
      frameMat,
      2
    );
    botBar.position.set(cx, cy - lensH / 2 - frameThick * 0.3, cz);
    group.add(botBar);

    const outerBar = makeRoundedBox(
      `Frame_Outer_${side}`,
      frameThick,
      lensH + frameThick,
      0.018,
      0.004,
      frameMat,
      2
    );
    outerBar.position.set(cx + side * (lensW / 2 + frameThick * 0.4), cy, cz);
    group.add(outerBar);

    const innerBar = makeRoundedBox(
      `Frame_Inner_${side}`,
      frameThick,
      lensH + frameThick,
      0.018,
      0.004,
      frameMat,
      2
    );
    innerBar.position.set(cx - side * (lensW / 2 + frameThick * 0.4), cy, cz);
    group.add(innerBar);

    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(lensW, lensH, 0.008),
      lensMat
    );
    lens.name = `Lens_${side < 0 ? 'R' : 'L'}`;
    lens.position.set(cx, cy, cz - 0.002);
    group.add(lens);

    const temple = makeRoundedBox(
      `Temple_${side < 0 ? 'R' : 'L'}`,
      0.014,
      0.018,
      0.24,
      0.004,
      frameMat,
      2
    );
    temple.position.set(side * 0.236, cy + 0.012, 0.11);
    group.add(temple);
  }

  const bridge = makeRoundedBox(
    'Glasses_Bridge',
    0.060,
    0.018,
    0.020,
    0.004,
    frameMat,
    2
  );
  bridge.position.set(0, 1.894, 0.232);
  group.add(bridge);

  return group;
}

export function createChainNecklace(
  colorHex = 0xd8dde6,
  withPendant = true
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Accessory_Necklace';

  const metalMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.2,
    metalness: 0.92,
  });

  const pts = [
    new THREE.Vector3(-0.115, 1.535, 0.055),
    new THREE.Vector3(-0.095, 1.495, 0.145),
    new THREE.Vector3(0, 1.425, 0.172),
    new THREE.Vector3(0.095, 1.495, 0.145),
    new THREE.Vector3(0.115, 1.535, 0.055),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const chainGeo = new THREE.TubeGeometry(curve, 24, 0.010, 8, false);
  const chain = new THREE.Mesh(chainGeo, metalMat);
  chain.name = 'Necklace_Chain';
  chain.castShadow = true;
  group.add(chain);

  if (withPendant) {
    const pendant = makeRoundedBox(
      'Necklace_Pendant',
      0.026,
      0.042,
      0.010,
      0.004,
      metalMat,
      2
    );
    pendant.position.set(0, 1.398, 0.175);
    group.add(pendant);
  }

  return group;
}

export function createWristWatch(
  bandColor = 0x16171d,
  caseColor = 0xd4d8e2
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Accessory_Watch';

  const bandMat = new THREE.MeshStandardMaterial({
    color: bandColor,
    roughness: 0.62,
    metalness: 0.08,
  });
  const caseMat = new THREE.MeshStandardMaterial({
    color: caseColor,
    roughness: 0.22,
    metalness: 0.9,
  });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x0a0d14,
    roughness: 0.08,
    metalness: 0.22,
  });

  const band = makeRoundedBox(
    'Watch_Band',
    0.145,
    0.038,
    0.142,
    0.010,
    bandMat,
    2
  );
  group.add(band);

  const watchCase = makeRoundedBox(
    'Watch_Case',
    0.028,
    0.066,
    0.060,
    0.009,
    caseMat,
    3
  );
  watchCase.position.set(0.072, 0, 0);
  group.add(watchCase);

  const screen = makeRoundedBox(
    'Watch_Screen',
    0.012,
    0.050,
    0.044,
    0.005,
    screenMat,
    2
  );
  screen.position.set(0.082, 0, 0);
  group.add(screen);

  return group;
}
