import * as THREE from 'three';
import {
  CharacterId,
  MainHeadwear,
  MainOutfit,
  MainPose,
} from '../types/characters';
import {
  createBlockHand,
  createBlockSneaker,
  createTaperedTorsoGeometry,
  makeRoundedBox,
} from './geometryHelpers';
import {
  createBackwardsCap,
  createBraidsHair,
  createChainNecklace,
  createCoilyFadeHair,
  createEyewear,
  createGoldHoops,
  createHangingBeltStrap,
  createHighBunHair,
  createOverEarHeadphones,
  createWristWatch,
} from './accessories';
import {
  createFaceDecalTexture,
  createJosuuHoodieTexture,
  createPhotoSweatshirtTexture,
  FaceTextureOptions,
} from './textures';

export interface CharacterBuildOptions {
  mainPose?: MainPose;
  mainOutfit?: MainOutfit;
  mainHeadwear?: MainHeadwear;
  maxAniso?: number;
}

interface BaseRigConfig {
  id: CharacterId;
  name: string;
  skinHex: string;
  pantsColor: number;
  isCargoPants?: boolean;
  hasBelt?: boolean;
  hasHangingBelt?: boolean;
  shoeUpper: number;
  shoeAccent: number;
  shirtColor: number;
  torsoStyle:
    | 'photoTee'
    | 'blueHoodie'
    | 'charcoalHoodie'
    | 'cropTank'
    | 'purpleCollared'
    | 'creamOvershirt'
    | 'tee';
  isFemale?: boolean;
  face: FaceTextureOptions;
  leftArmPose?: 'relaxed' | 'hip' | 'pocket' | 'chin' | 'crossed';
  rightArmPose?: 'relaxed' | 'hip' | 'wave' | 'crossed';
  headTilt?: number;
}

function buildHeadAssembly(
  cfg: BaseRigConfig,
  skinMat: THREE.MeshStandardMaterial,
  maxAniso: number
): THREE.Group {
  const headGroup = new THREE.Group();
  headGroup.name = 'Head_Group';

  // Seamless neck post extending well into BOTH torso top (1.48) and head bottom (1.72)
  const neckGeo = new THREE.CylinderGeometry(0.088, 0.098, 0.24, 18);
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.name = 'Neck';
  neck.position.set(0, 1.59, 0);
  neck.castShadow = true;
  neck.receiveShadow = true;
  headGroup.add(neck);

  // Smoothly rounded chin & block head (0.46w x 0.43h x 0.43d, smooth radius 0.056!)
  const head = makeRoundedBox(
    'Head_Block',
    0.46,
    0.43,
    0.43,
    0.056,
    skinMat,
    5
  );
  head.position.set(0, 1.87, 0);
  headGroup.add(head);

  // Joined chamfered block ears nestled smoothly into head sides
  for (const side of [-1, 1]) {
    const ear = makeRoundedBox(
      `Ear_${side < 0 ? 'R' : 'L'}`,
      0.056,
      0.118,
      0.084,
      0.016,
      skinMat,
      3
    );
    ear.position.set(side * 0.236, 1.845, -0.01);
    headGroup.add(ear);
  }

  // Sculpted 3D geometric block nose
  const nose = makeRoundedBox(
    'Nose_3D',
    0.054,
    0.052,
    0.038,
    0.012,
    skinMat,
    3
  );
  nose.position.set(0, 1.832, 0.218);
  headGroup.add(nose);

  // Real 3D sculpted eyebrows above slightly larger eyes
  const browMat = new THREE.MeshStandardMaterial({
    color: 0x161213,
    roughness: 0.62,
    metalness: 0.04,
  });
  for (const side of [-1, 1]) {
    const brow = makeRoundedBox(
      `Brow_3D_${side < 0 ? 'R' : 'L'}`,
      cfg.isFemale ? 0.072 : 0.078,
      cfg.isFemale ? 0.015 : 0.021,
      0.018,
      0.006,
      browMat,
      2
    );
    brow.position.set(side * 0.068, 1.930, 0.216);
    brow.rotation.z =
      cfg.face.smileType === 'smirk' && side === 1
        ? -0.10
        : side * (cfg.isFemale ? -0.08 : -0.06);
    headGroup.add(brow);
  }

  // High-res 1024px expressive eyes & smile decal flush on front face
  const faceTex = createFaceDecalTexture(cfg.id, cfg.face, maxAniso);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    transparent: true,
    alphaTest: 0.02,
    roughness: 0.44,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.35),
    faceMat
  );
  facePlane.name = 'Face_Features';
  facePlane.position.set(0, 1.87, 0.2165);
  headGroup.add(facePlane);

  return headGroup;
}

function buildLegsAndShoes(
  cfg: BaseRigConfig,
  skinMat: THREE.MeshStandardMaterial
): THREE.Group {
  const lowerGroup = new THREE.Group();
  lowerGroup.name = 'LowerBody_Group';

  const pantsMat = new THREE.MeshStandardMaterial({
    color: cfg.pantsColor,
    roughness: 0.72,
    metalness: 0.04,
  });

  // Hip/pelvis block overlapping cleanly into torso bottom & leg tops
  const hips = makeRoundedBox(
    'Pelvis_Block',
    cfg.isFemale ? 0.49 : 0.52,
    0.16,
    0.30,
    0.020,
    pantsMat,
    3
  );
  hips.position.set(0, 0.90, 0);
  lowerGroup.add(hips);

  if (cfg.hasHangingBelt) {
    lowerGroup.add(createHangingBeltStrap());
  } else if (cfg.hasBelt) {
    const beltMat = new THREE.MeshStandardMaterial({
      color: 0x15161b,
      roughness: 0.45,
      metalness: 0.12,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe6b84d,
      roughness: 0.2,
      metalness: 0.9,
    });
    const belt = makeRoundedBox(
      'Belt_Strap',
      cfg.isFemale ? 0.505 : 0.535,
      0.062,
      0.315,
      0.010,
      beltMat,
      2
    );
    belt.position.set(0, 0.945, 0);
    lowerGroup.add(belt);

    const buckle = makeRoundedBox(
      'Belt_Buckle',
      0.088,
      0.072,
      0.028,
      0.006,
      goldMat,
      2
    );
    buckle.position.set(0, 0.945, 0.162);
    lowerGroup.add(buckle);
  }

  for (const side of [-1, 1]) {
    const sideLabel = side < 0 ? 'R' : 'L';
    const xOffset = side * 0.145;

    const legGroup = new THREE.Group();
    legGroup.name = `Leg_${sideLabel}`;

    const legW = cfg.isFemale ? 0.215 : 0.235;
    const legD = cfg.isFemale ? 0.245 : 0.265;

    // Leg spans y = 0.16 to y = 0.90 (joined directly into pelvis & sneaker!)
    const leg = makeRoundedBox(
      `Leg_Pant_${sideLabel}`,
      legW,
      0.74,
      legD,
      0.020,
      pantsMat,
      3
    );
    leg.position.set(xOffset, 0.53, 0);
    legGroup.add(leg);

    // Ankle cuff seated flush onto sneaker collar (zero gap!)
    const cuff = makeRoundedBox(
      `Leg_Cuff_${sideLabel}`,
      legW + 0.02,
      0.085,
      legD + 0.02,
      0.014,
      pantsMat,
      3
    );
    cuff.position.set(xOffset, 0.215, 0);
    legGroup.add(cuff);

    if (cfg.isCargoPants) {
      const pocket = makeRoundedBox(
        `Leg_CargoPocket_${sideLabel}`,
        0.042,
        0.21,
        0.160,
        0.010,
        pantsMat,
        2
      );
      pocket.position.set(xOffset + side * (legW / 2 + 0.01), 0.51, 0.01);
      legGroup.add(pocket);

      const flap = makeRoundedBox(
        `Leg_CargoFlap_${sideLabel}`,
        0.048,
        0.045,
        0.164,
        0.008,
        pantsMat,
        2
      );
      flap.position.set(xOffset + side * (legW / 2 + 0.012), 0.60, 0.01);
      legGroup.add(flap);
    }

    const shoe = createBlockSneaker(
      `Shoe_${sideLabel}`,
      cfg.shoeUpper,
      cfg.shoeAccent
    );
    shoe.position.set(xOffset, 0, 0);
    legGroup.add(shoe);

    lowerGroup.add(legGroup);
  }

  return lowerGroup;
}

function buildTorso(
  cfg: BaseRigConfig,
  skinMat: THREE.MeshStandardMaterial,
  maxAniso: number
): THREE.Group {
  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'Torso_Group';

  const shirtMat = new THREE.MeshStandardMaterial({
    color: cfg.shirtColor,
    roughness: 0.72,
    metalness: 0.04,
  });

  if (cfg.torsoStyle === 'cropTank') {
    const midriff = makeRoundedBox(
      'Torso_Midriff',
      0.45,
      0.20,
      0.275,
      0.020,
      skinMat,
      3
    );
    midriff.position.set(0, 1.05, 0);
    torsoGroup.add(midriff);

    const cropGeo = createTaperedTorsoGeometry(0.47, 0.52, 0.43, 0.295, 0.020);
    const crop = new THREE.Mesh(cropGeo, shirtMat);
    crop.name = 'Torso_CropTank';
    crop.position.set(0, 1.335, 0);
    crop.castShadow = true;
    crop.receiveShadow = true;
    torsoGroup.add(crop);

    const neckline = makeRoundedBox(
      'Torso_NecklineSkin',
      0.24,
      0.09,
      0.042,
      0.012,
      skinMat,
      2
    );
    neckline.position.set(0, 1.525, 0.128);
    torsoGroup.add(neckline);
    return torsoGroup;
  }

  const bottomW = cfg.isFemale ? 0.48 : 0.52;
  const topW = cfg.isFemale ? 0.52 : 0.58;
  const torsoGeo = createTaperedTorsoGeometry(bottomW, topW, 0.58, 0.31, 0.020);
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.name = 'Torso_Main';
  torso.position.set(0, 1.245, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  torsoGroup.add(torso);

  if (cfg.torsoStyle === 'photoTee' || cfg.torsoStyle === 'tee') {
    if (cfg.torsoStyle === 'photoTee') {
      const graphicTex = createPhotoSweatshirtTexture(maxAniso);
      const graphicMat = new THREE.MeshStandardMaterial({
        map: graphicTex,
        roughness: 0.74,
        metalness: 0.03,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const frontPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.42),
        graphicMat
      );
      frontPanel.name = 'Torso_PhotoGraphic';
      frontPanel.position.set(0, 1.25, 0.158);
      torsoGroup.add(frontPanel);
    }

    const collar = makeRoundedBox(
      'Torso_CrewCollar',
      0.25,
      0.044,
      0.21,
      0.014,
      shirtMat,
      2
    );
    collar.position.set(0, 1.538, 0.01);
    torsoGroup.add(collar);
  } else if (
    cfg.torsoStyle === 'blueHoodie' ||
    cfg.torsoStyle === 'charcoalHoodie' ||
    cfg.torsoStyle === 'creamOvershirt'
  ) {
    const innerColor =
      cfg.torsoStyle === 'creamOvershirt' ? 0x1a1c22 : 0xf4f5f8;
    const innerMat = new THREE.MeshStandardMaterial({
      color: innerColor,
      roughness: 0.72,
      metalness: 0.03,
    });

    const innerTee = makeRoundedBox(
      'Torso_InnerTee',
      0.205,
      0.56,
      0.32,
      0.014,
      innerMat,
      2
    );
    innerTee.position.set(0, 1.245, 0.006);
    torsoGroup.add(innerTee);

    const jacketTex =
      cfg.torsoStyle === 'blueHoodie'
        ? createJosuuHoodieTexture(maxAniso)
        : undefined;

    for (const side of [-1, 1]) {
      const panel = makeRoundedBox(
        `Jacket_Panel_${side < 0 ? 'R' : 'L'}`,
        0.175,
        0.57,
        0.332,
        0.018,
        shirtMat,
        3
      );
      panel.position.set(side * 0.178, 1.245, 0.004);
      torsoGroup.add(panel);
    }

    if (cfg.torsoStyle === 'blueHoodie' && jacketTex) {
      const jMat = new THREE.MeshStandardMaterial({
        map: jacketTex,
        roughness: 0.55,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const jPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), jMat);
      jPlate.name = 'Hoodie_J_Emblem';
      const uvs = jPlate.geometry.attributes.uv;
      uvs.setXY(0, 0.58, 0.80);
      uvs.setXY(1, 0.88, 0.80);
      uvs.setXY(2, 0.58, 0.48);
      uvs.setXY(3, 0.88, 0.48);
      jPlate.scale.set(0.32, 0.32, 1);
      jPlate.position.set(0.175, 1.36, 0.173);
      torsoGroup.add(jPlate);
    }

    if (cfg.torsoStyle !== 'creamOvershirt') {
      const hoodBack = makeRoundedBox(
        'Hoodie_FoldedHood',
        0.46,
        0.135,
        0.16,
        0.025,
        shirtMat,
        3
      );
      hoodBack.position.set(0, 1.54, -0.135);
      torsoGroup.add(hoodBack);

      for (const side of [-1, 1]) {
        const hoodSide = makeRoundedBox(
          `Hoodie_Lapel_${side}`,
          0.10,
          0.115,
          0.24,
          0.02,
          shirtMat,
          3
        );
        hoodSide.position.set(side * 0.184, 1.54, 0.02);
        torsoGroup.add(hoodSide);
      }
    } else {
      for (const side of [-1, 1]) {
        const collar = makeRoundedBox(
          `Overshirt_Collar_${side}`,
          0.13,
          0.08,
          0.20,
          0.015,
          shirtMat,
          2
        );
        collar.position.set(side * 0.145, 1.545, 0.03);
        collar.rotation.z = -side * 0.18;
        torsoGroup.add(collar);
      }
    }
  } else if (cfg.torsoStyle === 'purpleCollared') {
    const neckline = makeRoundedBox(
      'Torso_VNeckSkin',
      0.12,
      0.14,
      0.038,
      0.010,
      skinMat,
      2
    );
    neckline.position.set(0, 1.48, 0.140);
    torsoGroup.add(neckline);

    for (const side of [-1, 1]) {
      const collar = makeRoundedBox(
        `Collar_${side}`,
        0.14,
        0.075,
        0.19,
        0.014,
        shirtMat,
        2
      );
      collar.position.set(side * 0.138, 1.54, 0.03);
      collar.rotation.z = -side * 0.22;
      torsoGroup.add(collar);
    }
  }

  return torsoGroup;
}

function buildArms(
  cfg: BaseRigConfig,
  skinMat: THREE.MeshStandardMaterial
): {
  armsGroup: THREE.Group;
  leftWristAnchor: THREE.Group;
  rightWristAnchor: THREE.Group;
} {
  const armsGroup = new THREE.Group();
  armsGroup.name = 'Arms_Group';

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: cfg.shirtColor,
    roughness: 0.72,
    metalness: 0.04,
  });

  const isShortSleeve = cfg.torsoStyle === 'tee' || cfg.torsoStyle === 'photoTee';
  const isSleeveless = cfg.torsoStyle === 'cropTank';
  // Nestled directly into torso shoulders so there is ZERO shoulder gap!
  const shoulderX = cfg.isFemale ? 0.308 : 0.338;

  const leftWristAnchor = new THREE.Group();
  leftWristAnchor.name = 'LeftWrist_Anchor';
  const rightWristAnchor = new THREE.Group();
  rightWristAnchor.name = 'RightWrist_Anchor';

  const buildSingleArm = (isLeft: boolean) => {
    const side = isLeft ? 1 : -1;
    const pose = isLeft
      ? cfg.leftArmPose ?? 'relaxed'
      : cfg.rightArmPose ?? 'relaxed';

    const shoulderPivot = new THREE.Group();
    shoulderPivot.name = `ShoulderPivot_${isLeft ? 'L' : 'R'}`;
    shoulderPivot.position.set(side * shoulderX, 1.46, 0);

    const upperArmMat = isSleeveless ? skinMat : sleeveMat;
    const upperW = cfg.isFemale ? 0.138 : 0.156;

    // Seamless spherical shoulder socket bridging torso side directly into upper arm
    const shoulderCap = new THREE.Mesh(
      new THREE.SphereGeometry(upperW * 0.56, 16, 14),
      upperArmMat
    );
    shoulderCap.name = `ShoulderJoint_${isLeft ? 'L' : 'R'}`;
    shoulderCap.position.set(-side * 0.025, 0.005, 0);
    shoulderCap.castShadow = true;
    shoulderCap.receiveShadow = true;
    shoulderPivot.add(shoulderCap);

    const upperArm = makeRoundedBox(
      `UpperArm_${isLeft ? 'L' : 'R'}`,
      upperW,
      0.255,
      upperW,
      0.020,
      upperArmMat,
      3
    );
    upperArm.position.set(0, -0.105, 0);
    shoulderPivot.add(upperArm);

    if (isShortSleeve) {
      const cuffRing = makeRoundedBox(
        `SleeveCuff_${isLeft ? 'L' : 'R'}`,
        upperW + 0.022,
        0.052,
        upperW + 0.022,
        0.012,
        sleeveMat,
        2
      );
      cuffRing.position.set(0, -0.195, 0);
      shoulderPivot.add(cuffRing);
    }

    const elbowPivot = new THREE.Group();
    elbowPivot.name = `ElbowPivot_${isLeft ? 'L' : 'R'}`;
    elbowPivot.position.set(0, -0.215, 0);
    shoulderPivot.add(elbowPivot);

    const foreMat = isSleeveless || isShortSleeve ? skinMat : sleeveMat;
    const foreW = cfg.isFemale ? 0.128 : 0.142;

    // Seamless elbow joint sphere so bent elbows NEVER break apart!
    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(foreW * 0.52, 16, 14),
      foreMat
    );
    elbowJoint.name = `ElbowJoint_${isLeft ? 'L' : 'R'}`;
    elbowJoint.castShadow = true;
    elbowJoint.receiveShadow = true;
    elbowPivot.add(elbowJoint);

    // Forearm overlaps upward into elbowJoint
    const forearm = makeRoundedBox(
      `Forearm_${isLeft ? 'L' : 'R'}`,
      foreW,
      0.24,
      foreW,
      0.018,
      foreMat,
      3
    );
    forearm.position.set(0, -0.098, 0);
    elbowPivot.add(forearm);

    const hand = createBlockHand(
      `Hand_${isLeft ? 'L' : 'R'}`,
      skinMat,
      isLeft,
      pose === 'wave'
    );
    hand.position.set(0, -0.228, 0.005);
    elbowPivot.add(hand);

    const wristAnchor = isLeft ? leftWristAnchor : rightWristAnchor;
    wristAnchor.position.set(0, -0.185, 0);
    elbowPivot.add(wristAnchor);

    if (pose === 'wave') {
      shoulderPivot.rotation.z = side * 0.50;
      shoulderPivot.rotation.x = -0.18;
      elbowPivot.rotation.z = side * 2.26;
      elbowPivot.rotation.x = -0.14;
    } else if (pose === 'pocket') {
      shoulderPivot.rotation.z = side * 0.24;
      shoulderPivot.rotation.x = 0.08;
      elbowPivot.rotation.z = -side * 0.44;
      elbowPivot.rotation.x = -0.18;
    } else if (pose === 'hip') {
      shoulderPivot.rotation.z = side * 0.40;
      elbowPivot.rotation.z = -side * 0.72;
      elbowPivot.rotation.x = -0.12;
    } else if (pose === 'chin') {
      shoulderPivot.rotation.x = -0.92;
      shoulderPivot.rotation.z = -side * 0.24;
      elbowPivot.rotation.x = -1.32;
      elbowPivot.rotation.z = -side * 0.32;
    } else if (pose === 'crossed') {
      shoulderPivot.rotation.x = -0.45;
      shoulderPivot.rotation.z = side * 0.14;
      elbowPivot.rotation.x = -0.95;
      elbowPivot.rotation.z = -side * 0.92;
    } else {
      shoulderPivot.rotation.z = side * 0.09;
      elbowPivot.rotation.x = -0.10;
    }

    armsGroup.add(shoulderPivot);
  };

  buildSingleArm(false);
  buildSingleArm(true);

  return { armsGroup, leftWristAnchor, rightWristAnchor };
}

/**
 * Builds any of the 7 JOSUU 3D block characters with seamless joined limbs,
 * proportional 0.46w heads, 3D sculpted brows, and crisp 1024px eyes.
 */
export function buildCharacter(
  id: CharacterId,
  options: CharacterBuildOptions = {}
): THREE.Group {
  const maxAniso = options.maxAniso ?? 8;
  const mainPose = options.mainPose ?? 'wave';
  const mainOutfit = options.mainOutfit ?? 'photo';
  const mainHeadwear = options.mainHeadwear ?? 'cap_phones';

  const configs: Record<CharacterId, BaseRigConfig> = {
    main: {
      id: 'main',
      name: 'JOSUU_Main_User',
      skinHex: '#BE7142',
      pantsColor: 0x1b1d24,
      isCargoPants: true,
      hasHangingBelt: true,
      shoeUpper: 0x1539cf,
      shoeAccent: 0xf4f5f8,
      shirtColor: mainOutfit === 'photo' ? 0x14151b : 0x1438ce,
      torsoStyle: mainOutfit === 'photo' ? 'photoTee' : 'blueHoodie',
      face: {
        skinHex: '#BE7142',
        smileType: 'warm',
        hasFaintMustache: false,
      },
      leftArmPose: mainPose === 'wave' ? 'pocket' : 'relaxed',
      rightArmPose: mainPose === 'wave' ? 'wave' : 'relaxed',
      headTilt: mainPose === 'wave' ? -0.045 : 0,
    },
    char2: {
      id: 'char2',
      name: 'JOSUU_Char2_Marcus',
      skinHex: '#BA6D3F',
      pantsColor: 0x1d1f26,
      isCargoPants: true,
      shoeUpper: 0x1c1e26,
      shoeAccent: 0xf4f5f8,
      shirtColor: 0x262932,
      torsoStyle: 'charcoalHoodie',
      face: {
        skinHex: '#BA6D3F',
        smileType: 'smirk',
      },
      leftArmPose: 'crossed',
      rightArmPose: 'crossed',
    },
    char3: {
      id: 'char3',
      name: 'JOSUU_Char3_Maya',
      skinHex: '#C27446',
      pantsColor: 0xe5d6c3,
      isCargoPants: true,
      hasBelt: true,
      shoeUpper: 0xe8dfd3,
      shoeAccent: 0x18191e,
      shirtColor: 0x15161b,
      torsoStyle: 'cropTank',
      isFemale: true,
      face: {
        skinHex: '#C27446',
        smileType: 'warm',
        hasLashes: true,
        hasBabyHairs: true,
        lipColor: '#A94B3E',
      },
      leftArmPose: 'relaxed',
      rightArmPose: 'hip',
    },
    char4: {
      id: 'char4',
      name: 'JOSUU_Char4_Devon',
      skinHex: '#B6683B',
      pantsColor: 0x16171d,
      shoeUpper: 0x16171d,
      shoeAccent: 0xf4f5f8,
      shirtColor: 0x15161b,
      torsoStyle: 'tee',
      face: {
        skinHex: '#B6683B',
        smileType: 'smirk',
      },
      leftArmPose: 'chin',
      rightArmPose: 'relaxed',
    },
    char5: {
      id: 'char5',
      name: 'JOSUU_Char5_Zoe',
      skinHex: '#BD7044',
      pantsColor: 0x1b1d24,
      hasBelt: true,
      shoeUpper: 0x6d19d9,
      shoeAccent: 0xf4f5f8,
      shirtColor: 0x6d19d9,
      torsoStyle: 'purpleCollared',
      isFemale: true,
      face: {
        skinHex: '#BD7044',
        smileType: 'bright',
        hasLashes: true,
        hasBabyHairs: true,
        lipColor: '#B54745',
      },
      leftArmPose: 'hip',
      rightArmPose: 'relaxed',
    },
    char6: {
      id: 'char6',
      name: 'JOSUU_Char6_Jordan',
      skinHex: '#BE7142',
      pantsColor: 0x1f2128,
      shoeUpper: 0xdfd1bd,
      shoeAccent: 0x1b1d24,
      shirtColor: 0xe2d0b9,
      torsoStyle: 'creamOvershirt',
      face: {
        skinHex: '#BE7142',
        smileType: 'warm',
      },
      leftArmPose: 'relaxed',
      rightArmPose: 'relaxed',
    },
    char7: {
      id: 'char7',
      name: 'JOSUU_Char7_Nia',
      skinHex: '#C17345',
      pantsColor: 0x1a1c22,
      hasBelt: true,
      shoeUpper: 0xf4f5f8,
      shoeAccent: 0x18191e,
      shirtColor: 0xf4f5f8,
      torsoStyle: 'cropTank',
      isFemale: true,
      face: {
        skinHex: '#C17345',
        smileType: 'warm',
        hasLashes: true,
        hasBabyHairs: true,
        lipColor: '#AD4A44',
      },
      leftArmPose: 'hip',
      rightArmPose: 'relaxed',
    },
  };

  const cfg = configs[id];
  const root = new THREE.Group();
  root.name = cfg.name;
  root.userData.characterId = id;

  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.skinHex),
    roughness: 0.44,
    metalness: 0.03,
  });

  root.add(buildLegsAndShoes(cfg, skinMat));
  root.add(buildTorso(cfg, skinMat, maxAniso));

  const headAssembly = buildHeadAssembly(cfg, skinMat, maxAniso);
  if (cfg.headTilt) {
    const headTiltPivot = new THREE.Group();
    headTiltPivot.name = 'HeadTilt_Pivot';
    headTiltPivot.position.set(0, 1.60, 0);
    headAssembly.position.set(0, -1.60, 0);
    headTiltPivot.rotation.z = cfg.headTilt;
    headTiltPivot.add(headAssembly);
    root.add(headTiltPivot);
  } else {
    root.add(headAssembly);
  }

  const { armsGroup, leftWristAnchor, rightWristAnchor } = buildArms(
    cfg,
    skinMat
  );
  root.add(armsGroup);

  switch (id) {
    case 'main': {
      if (mainHeadwear === 'cap_phones') {
        headAssembly.add(createBackwardsCap());
        headAssembly.add(createOverEarHeadphones());
      } else if (mainHeadwear === 'hair_phones') {
        headAssembly.add(createCoilyFadeHair('hero'));
        headAssembly.add(createOverEarHeadphones());
      } else {
        headAssembly.add(createCoilyFadeHair('hero'));
      }
      leftWristAnchor.add(createWristWatch(0x16171d, 0xd4d8e2));
      if (mainOutfit === 'hoodie') {
        root.add(createChainNecklace(0xd8dde6, true));
      }
      break;
    }
    case 'char2': {
      headAssembly.add(createCoilyFadeHair('short'));
      root.add(createChainNecklace(0xd8dde6, true));
      break;
    }
    case 'char3': {
      headAssembly.add(createBraidsHair('long'));
      headAssembly.add(createGoldHoops());
      const bracelet = createWristWatch(0xe6b84d, 0xe6b84d);
      bracelet.scale.set(0.92, 0.42, 0.92);
      rightWristAnchor.add(bracelet);
      break;
    }
    case 'char4': {
      headAssembly.add(createCoilyFadeHair('flattop'));
      headAssembly.add(createEyewear('sunglasses'));
      root.add(createChainNecklace(0xd8dde6, false));
      leftWristAnchor.add(createWristWatch(0x15161b, 0x23252c));
      break;
    }
    case 'char5': {
      headAssembly.add(createHighBunHair());
      headAssembly.add(createGoldHoops());
      break;
    }
    case 'char6': {
      headAssembly.add(createCoilyFadeHair('short'));
      headAssembly.add(createEyewear('glasses'));
      root.add(createChainNecklace(0x282a34, false));
      break;
    }
    case 'char7': {
      headAssembly.add(createBraidsHair('bob'));
      headAssembly.add(createGoldHoops());
      break;
    }
  }

  root.traverse((obj) => {
    obj.userData.characterId = id;
  });

  return root;
}
