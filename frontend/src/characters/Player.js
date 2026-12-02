import * as THREE from 'three';
import { PALETTE } from '../utils/Constants.js';

export class Player {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'AstronomicalExplorer';

    this.joints = {};
    this._buildCharacter();
  }

  _buildCharacter() {
    const navyCloth = new THREE.MeshStandardMaterial({
      color: 0x102d50,
      roughness: 0.72,
      metalness: 0.12,
    });
    const deepTrim = new THREE.MeshStandardMaterial({
      color: 0x071426,
      roughness: 0.8,
      metalness: 0.15,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd7b56d,
      roughness: 0.32,
      metalness: 0.85,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x4b3222,
      roughness: 0.65,
      metalness: 0.1,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xe6c8ae,
      roughness: 0.6,
      metalness: 0.05,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: PALETTE.celestialCyan,
      emissive: 0x54e6ff,
      emissiveIntensity: 1.6,
      roughness: 0.2,
      metalness: 0.3,
    });

    // Pelvis / root body pivot at hip height (y = 0.88)
    const hips = new THREE.Group();
    hips.position.y = 0.88;
    this.root.add(hips);
    this.joints.hips = hips;

    // Torso
    const torso = new THREE.Group();
    hips.add(torso);
    this.joints.torso = torso;

    const chestMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.24, 0.36, 8, 16),
      navyCloth
    );
    chestMesh.position.y = 0.28;
    chestMesh.castShadow = true;
    torso.add(chestMesh);

    // Coat tails
    const coatTail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.31, 0.34, 14, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x102d50,
        roughness: 0.75,
        side: THREE.DoubleSide,
      })
    );
    coatTail.position.y = -0.05;
    coatTail.castShadow = true;
    torso.add(coatTail);
    this.joints.coatTail = coatTail;

    // Leather utility belt & brass buckle
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.09, 16), leatherMat);
    belt.position.y = 0.04;
    torso.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.05), brassMat);
    buckle.position.set(0, 0.04, 0.24);
    torso.add(buckle);

    // Glowing astronomical compass on left hip
    const compassGroup = new THREE.Group();
    compassGroup.position.set(-0.27, 0.03, 0.08);
    const compassHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 16), brassMat);
    compassHousing.rotation.z = Math.PI / 2;
    const compassCore = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), cyanGlowMat);
    compassGroup.add(compassHousing, compassCore);
    torso.add(compassGroup);
    this.joints.compass = compassCore;

    // Brass shoulder pauldrons
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
        brassMat
      );
      pauldron.position.set(side * 0.29, 0.52, 0);
      pauldron.rotation.z = -side * 0.35;
      pauldron.castShadow = true;
      torso.add(pauldron);
    }

    // Neck & Head with Explorer Hood
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.62, 0);
    torso.add(headGroup);
    this.joints.head = headGroup;

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.1, 12), skinMat);
    neck.position.y = 0.04;
    headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 16), skinMat);
    head.position.y = 0.2;
    head.castShadow = true;
    headGroup.add(head);

    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.178, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.72),
      navyCloth
    );
    hood.position.set(0, 0.21, -0.02);
    hood.rotation.x = -0.32;
    hood.castShadow = true;
    headGroup.add(hood);

    // Astronomical brass visor trim + glowing eyepiece
    const visorRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 20, Math.PI), brassMat);
    visorRim.position.set(0, 0.24, 0.04);
    visorRim.rotation.x = 0.25;
    headGroup.add(visorRim);

    const monocle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12), cyanGlowMat);
    monocle.rotation.x = Math.PI / 2;
    monocle.position.set(0.06, 0.21, 0.145);
    headGroup.add(monocle);

    // Arms (Left & Right)
    this._buildArm(-1, torso, navyCloth, leatherMat, brassMat, skinMat);
    this._buildArm(1, torso, navyCloth, leatherMat, brassMat, skinMat);

    // Legs (Left & Right)
    this._buildLeg(-1, hips, deepTrim, leatherMat, brassMat);
    this._buildLeg(1, hips, deepTrim, leatherMat, brassMat);

    // Subtle personal starlight beacon
    const compassLight = new THREE.PointLight(0x54e6ff, 0.7, 4.5);
    compassLight.position.set(-0.35, 1.0, 0.2);
    this.root.add(compassLight);
    this.compassLight = compassLight;
  }

  _buildArm(side, parent, sleeveMat, gloveMat, brassMat, skinMat) {
    const key = side < 0 ? 'left' : 'right';
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.3, 0.48, 0);
    parent.add(shoulder);
    this.joints[`${key}Shoulder`] = shoulder;

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.2, 6, 12), sleeveMat);
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);
    this.joints[`${key}Elbow`] = elbow;

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.05, 12), brassMat);
    cuff.position.y = -0.18;
    elbow.add(cuff);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.18, 6, 12), gloveMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), skinMat);
    hand.position.y = -0.25;
    elbow.add(hand);
  }

  _buildLeg(side, parent, pantMat, bootMat, brassMat) {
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

    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), brassMat);
    kneePad.position.set(0, 0, 0.03);
    knee.add(kneePad);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.24), bootMat);
    boot.position.set(0, -0.39, 0.045);
    boot.castShadow = true;
    knee.add(boot);
  }
}
