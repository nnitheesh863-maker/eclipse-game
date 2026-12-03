import * as THREE from 'three';

/**
 * Detailed Dark-Slate & Antique-Gold Astronomical Navigator Character.
 * Built with proportional human anatomy, sculpted face/hood/hair silhouette,
 * articulated cape, satchel, scroll tube, and luminous celestial instrumentation.
 */
export class Player {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'CelestialNavigator';

    this.joints = {};
    this._buildCharacter();
  }

  _buildCharacter() {
    // Lite-dark twilight palette so fabric folds & armor highlights read crisply
    const velvetSlate = new THREE.MeshStandardMaterial({
      color: 0x161f33,
      roughness: 0.72,
      metalness: 0.16,
    });
    const darkCharcoal = new THREE.MeshStandardMaterial({
      color: 0x1d2536,
      roughness: 0.48,
      metalness: 0.45,
    });
    const deepBurgundy = new THREE.MeshStandardMaterial({
      color: 0x42182b,
      roughness: 0.78,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });
    const antiqueGold = new THREE.MeshStandardMaterial({
      color: 0xc8a45c,
      roughness: 0.25,
      metalness: 0.9,
    });
    const darkLeather = new THREE.MeshStandardMaterial({
      color: 0x2c201b,
      roughness: 0.64,
      metalness: 0.14,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xdcb89d,
      roughness: 0.54,
      metalness: 0.03,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x17141d,
      roughness: 0.7,
      metalness: 0.12,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161d2e });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x54e6ff,
      emissive: 0x54e6ff,
      emissiveIntensity: 1.75,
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

    // Tapered tailored coat torso
    const upperTorso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.185, 0.46, 18),
      velvetSlate
    );
    upperTorso.position.y = 0.31;
    upperTorso.castShadow = true;
    torso.add(upperTorso);

    // Sculpted armor vest & gold trim lapels
    const vest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.242, 0.198, 0.34, 16),
      darkCharcoal
    );
    vest.position.y = 0.33;
    vest.castShadow = true;
    torso.add(vest);

    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.32, 0.04), antiqueGold);
      lapel.position.set(side * 0.095, 0.34, 0.21);
      lapel.rotation.z = side * 0.14;
      torso.add(lapel);
    }

    // Chest astrolabe medallion
    const medallion = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.013, 8, 20), antiqueGold);
    medallion.position.set(0, 0.41, 0.235);
    torso.add(medallion);
    const medallionCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.025, 0), cyanGlowMat);
    medallionCore.position.set(0, 0.41, 0.242);
    torso.add(medallionCore);

    // Cross-body leather astronomer satchel strap
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 24), darkLeather);
    strap.position.y = 0.31;
    strap.rotation.set(0.35, 0.25, 0.72);
    torso.add(strap);

    // Flared split explorer coat skirt
    const coatSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.31, 0.42, 18, 1, true, Math.PI * 0.18, Math.PI * 1.64),
      velvetSlate
    );
    coatSkirt.position.y = -0.07;
    coatSkirt.rotation.y = Math.PI;
    coatSkirt.castShadow = true;
    torso.add(coatSkirt);
    this.joints.coatTail = coatSkirt;

    // Articulated flowing capelet attached at upper shoulders
    const cloakPivot = new THREE.Group();
    cloakPivot.position.set(0, 0.52, -0.15);
    torso.add(cloakPivot);
    this.joints.cloak = cloakPivot;

    const cloakOuter = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.74, 0.03),
      velvetSlate
    );
    cloakOuter.position.set(0, -0.37, -0.04);
    cloakOuter.castShadow = true;
    cloakPivot.add(cloakOuter);

    const cloakInner = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.7, 0.02),
      deepBurgundy
    );
    cloakInner.position.set(0, -0.37, -0.022);
    cloakPivot.add(cloakInner);

    const cloakGoldTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.47, 0.03, 0.038),
      antiqueGold
    );
    cloakGoldTrim.position.set(0, -0.73, -0.035);
    cloakPivot.add(cloakGoldTrim);

    // Radiant golden astrolabe crest embroidered on the back of the cape
    const capeCrest = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 20), antiqueGold);
    capeCrest.position.set(0, -0.34, -0.062);
    cloakPivot.add(capeCrest);
    const capeGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), cyanGlowMat);
    capeGem.position.set(0, -0.34, -0.064);
    cloakPivot.add(capeGem);

    // Utility belt, buckle, scroll tube, and hip compass
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.085, 18), darkLeather);
    belt.position.y = 0.08;
    torso.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.055), antiqueGold);
    buckle.position.set(0, 0.08, 0.205);
    torso.add(buckle);

    const scrollCase = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.28, 12), darkLeather);
    scrollCase.position.set(0.18, 0.07, -0.14);
    scrollCase.rotation.z = 0.85;
    scrollCase.rotation.y = 0.4;
    torso.add(scrollCase);

    const compassGroup = new THREE.Group();
    compassGroup.position.set(-0.235, 0.07, 0.07);
    const compassHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.038, 16), antiqueGold);
    compassHousing.rotation.z = Math.PI / 2;
    const compassCore = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), cyanGlowMat);
    compassGroup.add(compassHousing, compassCore);
    torso.add(compassGroup);
    this.joints.compass = compassCore;

    // High-collar mantle & layered bronze shoulder pauldrons
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.165, 0.11, 14, 1, true, -Math.PI * 0.65, Math.PI * 1.3),
      darkCharcoal
    );
    collar.position.set(0, 0.56, -0.02);
    collar.rotation.y = Math.PI;
    torso.add(collar);

    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.135, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
        darkCharcoal
      );
      pauldron.position.set(side * 0.275, 0.52, 0);
      pauldron.rotation.z = -side * 0.4;
      pauldron.castShadow = true;
      torso.add(pauldron);

      const pauldronRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.128, 0.013, 8, 22),
        antiqueGold
      );
      pauldronRim.position.set(side * 0.275, 0.495, 0);
      pauldronRim.rotation.x = Math.PI / 2;
      pauldronRim.rotation.y = side * 0.4;
      torso.add(pauldronRim);
    }

    // Sculpted Head, Hair, Eyes, Brow, and Astronomer Hood
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.58, 0);
    torso.add(headGroup);
    this.joints.head = headGroup;

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.11, 12), skinMat);
    neck.position.y = 0.05;
    headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.138, 20, 18), skinMat);
    head.scale.set(0.92, 1.06, 0.96);
    head.position.y = 0.2;
    head.castShadow = true;
    headGroup.add(head);

    // Subtle nose bridge & eyes so the face reads realistically up close
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.045, 6), skinMat);
    nose.rotation.x = Math.PI * 0.35;
    nose.position.set(0, 0.195, 0.136);
    headGroup.add(nose);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), eyeMat);
      eye.position.set(side * 0.044, 0.215, 0.118);
      headGroup.add(eye);
    }

    // Swept dark hair framing the brow under the hood
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.146, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCrown.position.set(0, 0.22, -0.015);
    hairCrown.rotation.x = -0.22;
    headGroup.add(hairCrown);

    // Tailored dark-slate hood with antique-gold edge trim
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.168, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.7),
      velvetSlate
    );
    hood.position.set(0, 0.215, -0.032);
    hood.rotation.x = -0.45;
    hood.castShadow = true;
    headGroup.add(hood);

    const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.012, 8, 24, Math.PI * 1.15), antiqueGold);
    hoodRim.position.set(0, 0.235, 0.035);
    hoodRim.rotation.x = 0.3;
    hoodRim.rotation.z = -0.22;
    headGroup.add(hoodRim);

    // Sleek brass optical lens monocle over right eye
    const lensFrame = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 16), antiqueGold);
    lensFrame.position.set(0.045, 0.216, 0.132);
    headGroup.add(lensFrame);

    const lensGlass = new THREE.Mesh(new THREE.CircleGeometry(0.024, 14), cyanGlowMat);
    lensGlass.position.set(0.045, 0.216, 0.133);
    headGroup.add(lensGlass);

    // Articulated Arms & Legs
    this._buildArm(-1, torso, velvetSlate, darkLeather, antiqueGold, skinMat);
    this._buildArm(1, torso, velvetSlate, darkLeather, antiqueGold, skinMat);
    this._buildLeg(-1, hips, darkCharcoal, darkLeather, antiqueGold);
    this._buildLeg(1, hips, darkCharcoal, darkLeather, antiqueGold);

    const compassLight = new THREE.PointLight(0x54e6ff, 0.85, 5.5);
    compassLight.position.set(-0.35, 1.05, 0.25);
    this.root.add(compassLight);
    this.compassLight = compassLight;
  }

  _buildArm(side, parent, sleeveMat, gloveMat, goldMat, skinMat) {
    const key = side < 0 ? 'left' : 'right';
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.275, 0.48, 0);
    parent.add(shoulder);
    this.joints[`${key}Shoulder`] = shoulder;

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.2, 6, 12), sleeveMat);
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);
    this.joints[`${key}Elbow`] = elbow;

    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.14, 12), gloveMat);
    bracer.position.y = -0.13;
    elbow.add(bracer);

    const cuffRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.008, 6, 16), goldMat);
    cuffRing.rotation.x = Math.PI / 2;
    cuffRing.position.y = -0.065;
    elbow.add(cuffRing);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.12, 6, 12), sleeveMat);
    forearm.position.y = -0.07;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), skinMat);
    hand.scale.set(0.85, 1.1, 0.75);
    hand.position.y = -0.24;
    elbow.add(hand);
  }

  _buildLeg(side, parent, pantMat, bootMat, goldMat) {
    const key = side < 0 ? 'left' : 'right';
    const hip = new THREE.Group();
    hip.position.set(side * 0.12, -0.04, 0);
    parent.add(hip);
    this.joints[`${key}Hip`] = hip;

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.28, 6, 12), pantMat);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.4, 0);
    hip.add(knee);
    this.joints[`${key}Knee`] = knee;

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.34, 12), bootMat);
    shin.position.y = -0.2;
    shin.castShadow = true;
    knee.add(shin);

    const bootCuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.01, 6, 16), goldMat);
    bootCuff.rotation.x = Math.PI / 2;
    bootCuff.position.y = -0.04;
    knee.add(bootCuff);

    const kneeGuard = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), goldMat);
    kneeGuard.position.set(0, 0.01, 0.032);
    knee.add(kneeGuard);

    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.12, 6, 10), bootMat);
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, -0.39, 0.05);
    boot.castShadow = true;
    knee.add(boot);
  }
}
