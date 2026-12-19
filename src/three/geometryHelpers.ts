import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

export function makeRoundedBox(
  name: string,
  w: number,
  h: number,
  d: number,
  radius: number,
  material: THREE.Material,
  segments = 3
): THREE.Mesh {
  const safeR = Math.min(radius, w * 0.42, h * 0.42, d * 0.42);
  const geo = new RoundedBoxGeometry(w, h, d, segments, safeR);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createTaperedTorsoGeometry(
  bottomW: number,
  topW: number,
  height: number,
  depth: number,
  bevel = 0.020
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const bw = bottomW / 2 - bevel;
  const tw = topW / 2 - bevel;
  const h2 = height / 2 - bevel;

  shape.moveTo(-bw, -h2);
  shape.lineTo(bw, -h2);
  shape.lineTo(tw, h2);
  shape.lineTo(-tw, h2);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.05, depth - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 3,
  });
  geo.center();
  return geo;
}

/**
 * Builds proportional sculpted block hands with wrist cuff joint so hands join seamlessly to forearms.
 */
export function createBlockHand(
  name: string,
  skinMat: THREE.Material,
  isLeft: boolean,
  openWave = false
): THREE.Group {
  const hand = new THREE.Group();
  hand.name = name;
  const dir = isLeft ? 1 : -1;

  // Seamless wrist joint connector overlapping into forearm
  const wristJoint = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.042, 0.055, 14),
    skinMat
  );
  wristJoint.name = 'Wrist_Joint';
  wristJoint.position.set(0, 0.032, 0);
  wristJoint.castShadow = true;
  hand.add(wristJoint);

  if (openWave) {
    const waveInner = new THREE.Group();
    waveInner.name = 'WaveHand_Inner';
    waveInner.rotation.z = Math.PI;

    const palm = makeRoundedBox(
      'Palm',
      0.106,
      0.098,
      0.044,
      0.012,
      skinMat,
      3
    );
    waveInner.add(palm);

    const creaseMat = new THREE.MeshStandardMaterial({
      color: 0x8f4c24,
      roughness: 0.65,
      metalness: 0.02,
    });
    const crease = makeRoundedBox(
      'Palm_Crease',
      0.066,
      0.005,
      0.005,
      0.002,
      creaseMat,
      1
    );
    crease.position.set(dir * 0.006, 0.010, 0.021);
    crease.rotation.z = -dir * 0.25;
    waveInner.add(crease);

    const fingerConfigs = [
      { x: -0.038, len: 0.078, rotZ: 0.11 },
      { x: -0.013, len: 0.092, rotZ: 0.03 },
      { x: 0.013, len: 0.088, rotZ: -0.03 },
      { x: 0.037, len: 0.070, rotZ: -0.11 },
    ];
    fingerConfigs.forEach((fc, idx) => {
      const fGroup = new THREE.Group();
      fGroup.name = `Finger_${idx + 1}`;
      fGroup.position.set(fc.x * dir, 0.046, 0);
      fGroup.rotation.z = fc.rotZ * dir;

      const segH = fc.len * 0.48;
      const baseSeg = makeRoundedBox(
        `Finger_${idx + 1}_Base`,
        0.022,
        segH,
        0.026,
        0.006,
        skinMat,
        2
      );
      baseSeg.position.set(0, segH * 0.50, 0);
      fGroup.add(baseSeg);

      const tipSeg = makeRoundedBox(
        `Finger_${idx + 1}_Tip`,
        0.021,
        segH * 0.95,
        0.024,
        0.006,
        skinMat,
        2
      );
      tipSeg.position.set(0, segH * 1.48, 0);
      fGroup.add(tipSeg);

      waveInner.add(fGroup);
    });

    const thumbGroup = new THREE.Group();
    thumbGroup.name = 'Thumb';
    thumbGroup.position.set(dir * 0.054, -0.008, 0.005);
    thumbGroup.rotation.z = -dir * 0.72;

    const thumbBase = makeRoundedBox(
      'Thumb_Base',
      0.026,
      0.040,
      0.030,
      0.007,
      skinMat,
      2
    );
    thumbBase.position.set(0, 0.018, 0);
    thumbGroup.add(thumbBase);

    const thumbTip = makeRoundedBox(
      'Thumb_Tip',
      0.024,
      0.036,
      0.028,
      0.007,
      skinMat,
      2
    );
    thumbTip.position.set(0, 0.056, 0);
    thumbGroup.add(thumbTip);

    waveInner.add(thumbGroup);
    hand.add(waveInner);
  } else {
    // Proper 5-finger articulated relaxed hand (palm faces inward toward body: +/-X)
    const handInner = new THREE.Group();
    handInner.name = 'RelaxedHand_Inner';
    // Orient palm inward toward body (-dir * X) with thumb facing forward (+Z)
    handInner.rotation.y = -dir * (Math.PI / 2);

    const palm = makeRoundedBox(
      'Palm',
      0.094,
      0.088,
      0.042,
      0.011,
      skinMat,
      3
    );
    palm.position.set(0, -0.012, 0);
    handInner.add(palm);

    // 4 naturally relaxed, slightly curled individual fingers
    const fingerSpecs = [
      { x: 0.033, len: 0.070 }, // Index (front, +Z after rotation)
      { x: 0.011, len: 0.078 }, // Middle
      { x: -0.011, len: 0.074 }, // Ring
      { x: -0.033, len: 0.060 }, // Pinky (back)
    ];

    fingerSpecs.forEach((fs, idx) => {
      const fRoot = new THREE.Group();
      fRoot.name = `Finger_${idx + 1}`;
      fRoot.position.set(fs.x * dir, -0.054, 0.002);
      // Gentle natural resting curl inward
      fRoot.rotation.x = 0.24;

      const segH = fs.len * 0.50;
      const baseSeg = makeRoundedBox(
        `Finger_${idx + 1}_Base`,
        0.019,
        segH,
        0.022,
        0.005,
        skinMat,
        2
      );
      baseSeg.position.set(0, -segH * 0.5, 0);
      fRoot.add(baseSeg);

      const tipPivot = new THREE.Group();
      tipPivot.position.set(0, -segH, 0);
      tipPivot.rotation.x = 0.36;

      const tipSeg = makeRoundedBox(
        `Finger_${idx + 1}_Tip`,
        0.018,
        segH * 0.94,
        0.020,
        0.005,
        skinMat,
        2
      );
      tipSeg.position.set(0, -segH * 0.47, 0);
      tipPivot.add(tipSeg);
      fRoot.add(tipPivot);

      handInner.add(fRoot);
    });

    // Opposable 2-segment thumb positioned naturally forward & slightly curled
    const thumbRoot = new THREE.Group();
    thumbRoot.name = 'Thumb';
    thumbRoot.position.set(dir * 0.048, -0.016, 0.012);
    thumbRoot.rotation.z = dir * 0.52;
    thumbRoot.rotation.x = 0.28;

    const thumbBase = makeRoundedBox(
      'Thumb_Base',
      0.023,
      0.036,
      0.025,
      0.006,
      skinMat,
      2
    );
    thumbBase.position.set(0, -0.018, 0);
    thumbRoot.add(thumbBase);

    const thumbTip = makeRoundedBox(
      'Thumb_Tip',
      0.021,
      0.032,
      0.023,
      0.006,
      skinMat,
      2
    );
    thumbTip.position.set(0, -0.048, 0.005);
    thumbTip.rotation.x = 0.30;
    thumbRoot.add(thumbTip);

    handInner.add(thumbRoot);
    hand.add(handInner);
  }

  return hand;
}

export function createBlockSneaker(
  name: string,
  upperColor: number,
  accentColor: number,
  soleColor = 0xf4f5f8
): THREE.Group {
  const shoe = new THREE.Group();
  shoe.name = name;

  const soleMat = new THREE.MeshStandardMaterial({
    color: soleColor,
    roughness: 0.45,
    metalness: 0.04,
  });
  const upperMat = new THREE.MeshStandardMaterial({
    color: upperColor,
    roughness: 0.55,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.42,
    metalness: 0.08,
  });
  const darkTreadMat = new THREE.MeshStandardMaterial({
    color: 0x16181f,
    roughness: 0.7,
    metalness: 0.05,
  });

  const tread = makeRoundedBox(
    'Shoe_Tread',
    0.246,
    0.024,
    0.395,
    0.006,
    darkTreadMat,
    2
  );
  tread.position.set(0, 0.012, 0.045);
  shoe.add(tread);

  const midsole = makeRoundedBox(
    'Shoe_Midsole',
    0.250,
    0.064,
    0.400,
    0.014,
    soleMat,
    3
  );
  midsole.position.set(0, 0.050, 0.045);
  shoe.add(midsole);

  const upper = makeRoundedBox(
    'Shoe_Upper',
    0.228,
    0.122,
    0.355,
    0.020,
    upperMat,
    3
  );
  upper.position.set(0, 0.126, 0.022);
  shoe.add(upper);

  const toeBox = makeRoundedBox(
    'Shoe_ToeBox',
    0.205,
    0.068,
    0.140,
    0.016,
    accentMat,
    3
  );
  toeBox.position.set(0, 0.104, 0.162);
  shoe.add(toeBox);

  const tongue = makeRoundedBox(
    'Shoe_Tongue',
    0.138,
    0.092,
    0.068,
    0.015,
    accentMat,
    3
  );
  tongue.position.set(0, 0.184, 0.065);
  tongue.rotation.x = -0.25;
  shoe.add(tongue);

  for (let i = 0; i < 3; i++) {
    const lace = makeRoundedBox(
      `Shoe_Lace_${i + 1}`,
      0.128,
      0.016,
      0.02,
      0.005,
      soleMat,
      2
    );
    lace.position.set(0, 0.154 + i * 0.018, 0.142 - i * 0.032);
    shoe.add(lace);
  }

  for (const side of [-1, 1]) {
    const stripe = makeRoundedBox(
      `Shoe_Stripe_${side > 0 ? 'R' : 'L'}`,
      0.014,
      0.042,
      0.175,
      0.005,
      accentMat,
      2
    );
    stripe.position.set(side * 0.114, 0.12, 0.025);
    stripe.rotation.x = -0.14;
    shoe.add(stripe);
  }

  return shoe;
}

export function mergeNormalizedGeometries(
  geos: THREE.BufferGeometry[]
): THREE.BufferGeometry {
  const normalized = geos.map((g) => {
    const nonIndexed = g.index ? g.toNonIndexed() : g.clone();
    if (!nonIndexed.attributes.normal) {
      nonIndexed.computeVertexNormals();
    }
    if (!nonIndexed.attributes.uv) {
      const count = nonIndexed.attributes.position.count;
      nonIndexed.setAttribute(
        'uv',
        new THREE.BufferAttribute(new Float32Array(count * 2), 2)
      );
    }
    return nonIndexed;
  });
  const merged = BufferGeometryUtils.mergeGeometries(normalized, false);
  normalized.forEach((g) => g.dispose());
  geos.forEach((g) => g.dispose());
  return merged;
}
