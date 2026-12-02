import * as THREE from 'three';

export class Player {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'ObsidianExplorer';

    this.joints = {};
    this._buildCharacter();
  }

  _buildCharacter() {
    // Dark obsidian / gunmetal / weathered bronze palette for realistic silhouette contrast
    const obsidianCloth = new THREE.MeshStandardMaterial({
      color: 0x0c1018,
      roughness: 0.78,
      metalness: 0.16,
    });
    const charcoalArmor = new THREE.MeshStandardMaterial({
      color: 0x171c26,
      roughness: 0.52,
      metalness: 0.45,
    });
    const crimsonLining = new THREE.MeshStandardMaterial({
      color: 0x331120,
      roughness: 0.82,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const antiqueBronze = new THREE.MeshStandardMaterial({
      color: 0x9b7944,
      roughness: 0.28,
      metalness: 0.9,
    });
    const darkLeather = new THREE.MeshStandardMaterial({
      color: 0x1e1613,
      roughness: 0.68,
      metalness: 0.12,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xcfa98e,
      roughness: 0.58,
      metalness: 0.04,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x54e6ff,
      emissive: 0x54e6ff,
      emissiveIntensity: 1.8,
      roughness: 0.18,
      metalness: 0.25,
    });

    // Pelvis pivot at hip height
    const hips = new THREE.Group();
    hips.position.y = 0.88;
    this.root.add(hips);
    this.joints.hips = hips;

    const torso = new THREE.Group();
    hips.add(torso);
    this.joints.torso = torso;

    // Armored dark coat chest
    const chestMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.235, 0.36, 8, 18),
      obsidianCloth
    );
    chestMesh.position.y = 0.28;
    chestMesh.castShadow = true;
    torso.add(chestMesh);

    // Charcoal chestplate cuirass overlay
    const cuirass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, 0.21, 0.32, 14),
      charcoalArmor
    );
    cuirass.position.y = 0.33;
    cuirass.castShadow = true;
    torso.add(cuirass);

    // Bronze sternum astrolabe crest
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 8, 20), antiqueBronze);
    crest.position.set(0, 0.38, 0.235);
    torso.add(crest);

    // Long split coat tails with deep crimson inner lining
    const coatTail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.33, 0.42, 16, 1, true),
      obsidianCloth
    );
    coatTail.position.y = -0.08;
    coatTail.castShadow = true;
    torso.add(coatTail);
    this.joints.coatTail = coatTail;

    // Back cape silhouette
    const cloak = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.36, 0.72, 12, 1, true, Math.PI * 0.75, Math.PI * 0.5),
      crimsonLining
    );
    cloak.position.set(0, 0.15, -0.05);
    cloak.castShadow = true;
    torso.add(cloak);

    // Dark leather utility belt & tarnished bronze buckle
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.095, 18), darkLeather);
    belt.position.y = 0.05;
    torso.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.055), antiqueBronze);
    buckle.position.set(0, 0.05, 0.242);
    torso.add(buckle);

    // Glowing astronomical compass housing on left hip
    const compassGroup = new THREE.Group();
    compassGroup.position.set(-0.275, 0.04, 0.08);
    const compassHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.042, 16), antiqueBronze);
    compassHousing.rotation.z = Math.PI / 2;
    const compassCore = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), cyanGlowMat);
    compassGroup.add(compassHousing, compassCore);
    torso.add(compassGroup);
    this.joints.compass = compassCore;

    // Layered bronze & gunmetal shoulder pauldrons
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.142, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
        charcoalArmor
      );
      pauldron.position.set(side * 0.295, 0.52, 0);
      pauldron.rotation.z = -side * 0.38;
      pauldron.castShadow = true;
      torso.add(pauldron);

      const pauldronTrim = new THREE.Mesh(
        new THREE.TorusGeometry(0.135, 0.014, 8, 20),
        antiqueBronze
      );
      pauldronTrim.position.set(side * 0.295, 0.49, 0);
      pauldronTrim.rotation.x = Math.PI / 2;
      pauldronTrim.rotation.y = side * 0.38;
      torso.add(pauldronTrim);
    }

    // Neck & Hooded Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.62, 0);
    torso.add(headGroup);
    this.joints.head = headGroup;

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.11, 12), obsidianCloth);
    neck.position.y = 0.04;
    headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 16), skinMat);
    head.position.y = 0.2;
    head.castShadow = true;
    headGroup.add(head);

    // Deep obsidian hood overhanging brow
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.184, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.74),
      obsidianCloth
    );
    hood.position.set(0, 0.215, -0.025);
    hood.rotation.x = -0.36;
    hood.castShadow = true;
    headGroup.add(hood);

    const visorRim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.017, 8, 24, Math.PI), antiqueBronze);
    visorRim.position.set(0, 0.24, 0.045);
    visorRim.rotation.x = 0.25;
    headGroup.add(visorRim);

    const monocle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), cyanGlowMat);
    monocle.rotation.x = Math.PI / 2;
    monocle.position.set(0.058, 0.21, 0.145);
    headGroup.add(monocle);

    // Arms & Legs
    this._buildArm(-1, torso, obsidianCloth, darkLeather, antiqueBronze, skinMat);
    this._buildArm(1, torso, obsidianCloth, darkLeather, antiqueBronze, skinMat);
    this._buildLeg(-1, hips, charcoalArmor, darkLeather, antiqueBronze);
    this._buildLeg(1, hips, charcoalArmor, darkLeather, antiqueBronze);

    // Subtle cyan navigator rim light around character
    const compassLight = new THREE.PointLight(0x54e6ff, 0.85, 5.2);
    compassLight.position.set(-0.35, 1.05, 0.25);
    this.root.add(compassLight);
    this.compassLight = compassLight;
  }

  _buildArm(side, parent, sleeveMat, gloveMat, bronzeMat, skinMat) {
    const key = side < 0 ? 'left' : 'right';
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.3, 0.48, 0);
    parent.add(shoulder);
    this.joints[`${key}Shoulder`] = shoulder;

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.2, 6, 12), sleeveMat);
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);
    this.joints[`${key}Elbow`] = elbow;

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.065, 12), bronzeMat);
    cuff.position.y = -0.17;
    elbow.add(cuff);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 6, 12), gloveMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), skinMat);
    hand.position.y = -0.25;
    elbow.add(hand);
  }

  _buildLeg(side, parent, pantMat, bootMat, bronzeMat) {
    const key = side < 0 ? 'left' : 'right';
    const hip = new THREE.Group();
    hip.position.set(side * 0.13, -0.04, 0);
    parent.add(hip);
    this.joints[`${key}Hip`] = hip;

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.28, 6, 12), pantMat);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.4, 0);
    hip.add(knee);
    this.joints[`${key}Knee`] = knee;

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.28, 6, 12), bootMat);
    shin.position.y = -0.19;
    shin.castShadow = true;
    knee.add(shin);

    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), bronzeMat);
    kneePad.position.set(0, 0, 0.03);
    knee.add(kneePad);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.095, 0.24), bootMat);
    boot.position.set(0, -0.39, 0.045);
    boot.castShadow = true;
    knee.add(boot);
  }
}
