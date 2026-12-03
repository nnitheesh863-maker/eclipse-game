import * as THREE from 'three';
import { computeLevelScore } from '../shared/gameConstants.js';
import { DEFAULT_SETTINGS, STORAGE_KEYS } from '../utils/Constants.js';
import { radToDeg, normalizeAngle } from '../utils/MathUtils.js';
import { SceneManager } from './SceneManager.js';
import { CameraController } from './CameraController.js';
import { InputController } from './InputController.js';
import { CollisionSystem } from './CollisionSystem.js';
import { PhysicsController } from './PhysicsController.js';
import { GameLoop } from './GameLoop.js';
import { GameState } from './GameState.js';
import { LevelManager } from './LevelManager.js';
import { Player } from '../characters/Player.js';
import { PlayerAnimations } from '../characters/PlayerAnimations.js';
import { Skybox } from '../environment/Skybox.js';
import { Observatory } from '../environment/Observatory.js';
import { CelestialBodies } from '../environment/CelestialBodies.js';
import { Lighting } from '../environment/Lighting.js';
import { UmbraPenumbraSystem } from '../mechanics/UmbraPenumbraSystem.js';
import { AstrolabeController } from '../mechanics/AstrolabeController.js';
import { StarTriangulation } from '../mechanics/StarTriangulation.js';
import { CollapsingTiles } from '../mechanics/CollapsingTiles.js';
import { EclipseController } from '../mechanics/EclipseController.js';
import { PuzzleManager } from '../mechanics/PuzzleManager.js';
import { ParticleEffects } from '../animations/ParticleEffects.js';
import { Cinematics } from '../animations/Cinematics.js';
import { AudioManager } from '../audio/AudioManager.js';

export class GameEngine {
  constructor(canvasContainer, services = {}) {
    this.services = services;
    this.settings = this._loadSettings();
    this.state = new GameState();
    this._loadLocalProgress();

    this.sceneManager = new SceneManager(canvasContainer);
    this.webglSupported = this.sceneManager.webglSupported;
    if (!this.webglSupported) return;

    this.cameraController = new CameraController(this.sceneManager.camera);
    this.inputController = new InputController(this.sceneManager.renderer.domElement);
    this.collisionSystem = new CollisionSystem();
    this.physics = new PhysicsController(this.collisionSystem);
    this.audio = new AudioManager(this.settings);

    // Persistent environment
    this.skybox = new Skybox(this.sceneManager.environmentGroup);
    this.observatory = new Observatory(this.sceneManager.environmentGroup);
    this.celestialBodies = new CelestialBodies(this.sceneManager.environmentGroup);
    this.lighting = new Lighting(this.sceneManager.environmentGroup);

    // Player
    this.player = new Player();
    this.playerAnimations = new PlayerAnimations(this.player);
    this.sceneManager.scene.add(this.player.root);

    // Mechanics
    this.umbraSystem = new UmbraPenumbraSystem(this.sceneManager.effectsGroup);
    this.astrolabeController = new AstrolabeController(this.sceneManager.levelGroup, this.umbraSystem);
    this.starTriangulation = new StarTriangulation();
    this.collapsingTiles = new CollapsingTiles(
      this.sceneManager.levelGroup,
      this.collisionSystem,
      (evt, pos) => this._handleTileEvent(evt, pos)
    );
    this.eclipseController = new EclipseController(this.sceneManager.levelGroup);
    this.puzzleManager = new PuzzleManager();
    this.particleEffects = new ParticleEffects(this.sceneManager.effectsGroup);
    this.cinematics = new Cinematics({
      cameraController: this.cameraController,
      observatory: this.observatory,
      particleEffects: this.particleEffects,
    });

    this.levelManager = new LevelManager({
      sceneManager: this.sceneManager,
      collisionSystem: this.collisionSystem,
      collapsingTiles: this.collapsingTiles,
      astrolabeController: this.astrolabeController,
      eclipseController: this.eclipseController,
      starTriangulation: this.starTriangulation,
      celestialBodies: this.celestialBodies,
    });

    this.currentLevelConfig = null;
    this.elapsedTime = 0;
    this.hudSyncTimer = 0;
    this.countdownTickSecond = -1;
    this.activeSessionId = null;
    this.bonusScore = 0;

    this.applySettings(this.settings);
    this.cameraController.setMode('menu');
    this.player.root.visible = false;

    this.loop = new GameLoop(
      (dt) => this.update(dt),
      () => this.sceneManager.render(),
      () => this.sceneManager.stepDownPixelRatio()
    );
    this.loop.start();
  }

  _loadSettings() {
    const isCoarseMobile =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth <= 820);
    const adaptiveDefaults = {
      ...DEFAULT_SETTINGS,
      graphicsQuality: isCoarseMobile ? 'medium' : DEFAULT_SETTINGS.graphicsQuality,
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.settings);
      return raw ? { ...adaptiveDefaults, ...JSON.parse(raw) } : adaptiveDefaults;
    } catch {
      return adaptiveDefaults;
    }
  }

  _loadLocalProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.localProgress);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.state.unlockedLevel = parsed.unlockedLevel || 1;
        this.state.completedLevels = parsed.completedLevels || {};
      }
    } catch {
      // Ignore storage failure
    }
  }

  _saveLocalProgress() {
    try {
      localStorage.setItem(
        STORAGE_KEYS.localProgress,
        JSON.stringify({
          unlockedLevel: this.state.unlockedLevel,
          completedLevels: this.state.completedLevels,
        })
      );
    } catch {
      // Ignore
    }
  }

  applySettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(this.settings));
    } catch {
      // Ignore
    }
    this.sceneManager?.applyGraphicsQuality(this.settings.graphicsQuality);
    this.lighting?.applyGraphicsQuality(this.settings.graphicsQuality);
    this.audio?.setVolumes({
      musicVolume: this.settings.musicVolume,
      sfxVolume: this.settings.sfxVolume,
    });
  }

  async startLevel(levelId) {
    if (!this.webglSupported) return;
    this.audio.unlock();

    const config = this.levelManager.loadLevel(levelId, this.settings.difficultyOverride);
    this.currentLevelConfig = config;
    this.puzzleManager.reset();
    this.elapsedTime = 0;
    this.hudSyncTimer = 0;
    this.countdownTickSecond = -1;
    this.bonusScore = 0;

    const spawn = new THREE.Vector3(config.spawn.x, config.spawn.y, config.spawn.z);
    this.physics.reset(spawn, 0);
    this.player.root.position.copy(spawn);
    this.player.root.visible = true;
    this.playerAnimations.clearAction();

    this.cameraController.resetForPlayer(spawn, 0);
    this.cinematics.playLevelIntro(config);
    this.inputController.setEnabled(true);

    this.state.patch({
      screen: 'playing',
      levelId: config.id,
      levelName: config.name,
      difficulty: config.effectiveDifficulty,
      dawnRemaining: config.dawnCountdownSeconds,
      dawnTotal: config.dawnCountdownSeconds,
      elapsedTime: 0,
      attemptsRemaining: config.maxAttempts,
      maxAttempts: config.maxAttempts,
      falls: 0,
      alignmentProgress: 0,
      stationsAligned: 0,
      stationsTotal: config.stations.length,
      activeStation: null,
      inPenumbraDanger: false,
      penumbraExposure: 0,
      beaconReady: false,
      triangulationSolved: false,
      starsIdentified: 0,
      starsTotal: config.referenceStars.length,
      shardsCollected: 0,
      shardsTotal: config.shards?.length || 0,
      currentStep: 1,
      objectiveText: `Scan ${config.referenceStars.length} reference stars (Press F)`,
      hintText: config.tutorialSteps?.[0] || '',
      interactionPrompt: '',
    });

    // Notify backend session start if signed in
    if (this.services?.api && this.services?.auth?.isAuthenticated()) {
      this.services.api
        .startSession(config.id, config.effectiveDifficulty)
        .then((res) => {
          this.activeSessionId = res?.session?._id || null;
        })
        .catch(() => {});
    }
  }

  pauseGame() {
    if (this.state.screen !== 'playing') return;
    this.astrolabeController.exitAdjustment();
    this.inputController.setEnabled(false);
    this.state.patch({ screen: 'paused', activeStation: null });
  }

  resumeGame() {
    if (this.state.screen !== 'paused') return;
    this.inputController.setEnabled(true);
    this.state.patch({ screen: 'playing' });
  }

  returnToMenu() {
    this.astrolabeController.exitAdjustment();
    this.inputController.setEnabled(false);
    this.player.root.visible = false;
    this.cameraController.setMode('menu');
    this.observatory.setDomeOpen(0);
    this.state.patch({ screen: 'menu', activeStation: null });
  }

  scanNearestStar() {
    if (this.state.screen !== 'playing') return;
    const camAzimuth = normalizeAngle(radToDeg(-this.cameraController.yaw));
    const result = this.starTriangulation.identifyStarByLookDirection(null, camAzimuth);
    if (result.identifiedStar) {
      this.celestialBodies.markStarIdentified(result.identifiedStar.id);
      this.audio.playStarScan();
      this.playerAnimations.triggerAction('activate', 0.45);
      this.puzzleManager.recordProgress();
      this.state.emit('toast', {
        title: `Star Recorded: ${result.identifiedStar.name}`,
        detail: `Azimuth ${Math.round(result.identifiedStar.azimuth)}° · Elevation ${Math.round(result.identifiedStar.elevation)}°`,
        tone: 'cyan',
      });
    }
    this._syncHudState(true);
  }

  adjustActiveAstrolabe(deltaAz, deltaEl) {
    const station = this.astrolabeController.activeStation;
    if (!station || !this.astrolabeController.isAdjusting) return;
    station.adjust(deltaAz, deltaEl);
    this.playerAnimations.triggerAction('rotate', 0.2);
    this.audio.playGearTick();
    this._syncHudState(true);
  }

  confirmActiveAstrolabe() {
    const station = this.astrolabeController.activeStation;
    if (!station || !this.astrolabeController.isAdjusting) return;

    const { success, metrics } = station.confirmAlignment();
    if (success) {
      this.audio.playAlignmentSuccess();
      this.playerAnimations.triggerAction('activate', 0.65);
      this.particleEffects.spawnBurst(station.position, {
        count: 26,
        color: 0x35d6b4,
        speed: 5.5,
        gravity: 3,
      });
      this.puzzleManager.recordProgress();
      this.levelManager.spawnStationPillar(station.position);
      this.astrolabeController.exitAdjustment();
      this.state.emit('toast', {
        title: `${station.label} Aligned!`,
        detail: `Accuracy ${Math.round(metrics.alignmentPct)}% · Celestial energy restored`,
        tone: 'teal',
      });
    } else {
      this.audio.playAlignmentFail();
      this.puzzleManager.recordFailedConfirm();
      this.cameraController.triggerShake(0.1);
      this.state.emit('toast', {
        title: 'Alignment Off Target',
        detail: `Angular error: Az ${Math.round(metrics.azDiff)}° / El ${Math.round(metrics.elDiff)}°`,
        tone: 'amber',
      });
    }
    this._syncHudState(true);
  }

  exitAstrolabeMode() {
    this.astrolabeController.exitAdjustment();
    this._syncHudState(true);
  }

  _handleTileEvent(event, pos) {
    if (event === 'warning') {
      this.audio.playTileWarning();
    } else if (event === 'crack') {
      this.audio.playTileCrack();
      this.particleEffects.spawnBurst(pos, { count: 8, color: 0xffb547, speed: 2.5, gravity: 8, scale: 0.7 });
    } else if (event === 'collapse') {
      this.audio.playTileCollapse();
      this.cameraController.triggerShake(0.08);
      this.particleEffects.spawnBurst(pos, { count: 20, color: 0x9274e8, speed: 4.5, gravity: 11, scale: 1 });
    }
  }

  _triggerFallRespawn() {
    const falls = this.state.falls + 1;
    const attempts = this.state.attemptsRemaining - 1;
    this.audio.playTileCollapse();

    if (attempts <= 0) {
      this._triggerDefeat('Out of stability attempts after falling from the observatory.');
      return;
    }

    this.collapsingTiles.restoreAll();
    const safePos = this.physics.lastSafePosition.clone();
    safePos.y += 0.35;
    this.physics.reset(safePos, this.physics.facingYaw);
    this.state.patch({
      falls,
      attemptsRemaining: attempts,
      penumbraExposure: 0,
    });
    this.state.emit('toast', {
      title: 'Recovered onto Safe Balcony',
      detail: `${attempts} attempt${attempts === 1 ? '' : 's'} remaining · Collapsing tiles restored`,
      tone: 'amber',
    });
  }

  async _triggerVictory() {
    if (this.state.screen === 'victory') return;
    const cfg = this.currentLevelConfig;
    const isFinal = cfg.id === 5;
    this.inputController.setEnabled(false);
    this.astrolabeController.exitAdjustment();
    this.playerAnimations.triggerAction('victory', 10);
    this.audio.playLevelComplete(isFinal);
    this.levelManager.triggerBeaconShockwave();
    this.cinematics.playVictorySequence(this.levelManager.beaconPos, isFinal);

    const progressSummary = this.astrolabeController.getOverallProgress();
    const completionTime = Math.round(this.elapsedTime * 10) / 10;
    const accuracy = progressSummary.avgAccuracy;
    const baseComputedScore = computeLevelScore({
      levelId: cfg.id,
      difficulty: cfg.effectiveDifficulty,
      remainingSeconds: this.state.dawnRemaining,
      accuracy,
      falls: this.state.falls,
    });
    const score = baseComputedScore + (this.bonusScore || 0);
    const starsEarned = accuracy >= 90 && this.state.falls === 0 ? 3 : accuracy >= 75 ? 2 : 1;

    // Persist locally
    const prev = this.state.completedLevels[cfg.id];
    this.state.completedLevels[cfg.id] = {
      completed: true,
      bestScore: Math.max(prev?.bestScore || 0, score),
      bestCompletionTime: prev?.bestCompletionTime
        ? Math.min(prev.bestCompletionTime, completionTime)
        : completionTime,
      alignmentAccuracy: Math.max(prev?.alignmentAccuracy || 0, accuracy),
      starsEarned: Math.max(prev?.starsEarned || 0, starsEarned),
    };
    this.state.unlockedLevel = Math.max(this.state.unlockedLevel, Math.min(5, cfg.id + 1));
    this._saveLocalProgress();

    this.state.patch({
      screen: 'victory',
      lastAccuracy: accuracy,
    });

    const resultPayload = {
      levelId: cfg.id,
      levelName: cfg.name,
      difficulty: cfg.effectiveDifficulty,
      completionTime,
      remainingSeconds: Math.round(this.state.dawnRemaining),
      accuracy,
      starsEarned,
      score,
      falls: this.state.falls,
      isFinal,
      sessionId: this.activeSessionId,
    };

    this.state.emit('toast', {
      title: isFinal ? 'All Levels Complete!' : `Level ${cfg.id} Complete!`,
      detail: `${cfg.name} restored in ${completionTime}s · Score ${score}`,
      tone: 'teal',
    });

    // Show victory modal immediately without blocking on network sync
    this.state.emit('victory', resultPayload);

    // Sync with backend asynchronously if authenticated
    if (this.services?.api && this.services?.auth?.isAuthenticated()) {
      this.services.api
        .submitCompletion(resultPayload)
        .then((backendRes) => {
          if (backendRes?.achievementsUnlocked?.length) {
            for (const ach of backendRes.achievementsUnlocked) {
              this.state.emit('toast', {
                title: `Achievement Unlocked: ${ach.name}`,
                detail: ach.description,
                tone: 'teal',
              });
            }
          }
        })
        .catch(() => {
          // Offline / local fallback already saved
        });
    }
  }

  _triggerDefeat(reason) {
    if (this.state.screen === 'defeat') return;
    this.inputController.setEnabled(false);
    this.astrolabeController.exitAdjustment();
    this.playerAnimations.triggerAction('defeat', 10);
    this.cinematics.playDefeatSequence();
    this.audio.playAlignmentFail();

    this.state.patch({ screen: 'defeat' });
    this.state.emit('defeat', {
      levelId: this.currentLevelConfig?.id || 1,
      reason,
    });
  }

  update(dt) {
    this.elapsedTime += dt;
    const isPlaying = this.state.screen === 'playing';
    const dawnProgress = this.currentLevelConfig
      ? 1 - Math.max(0, this.state.dawnRemaining) / Math.max(1, this.state.dawnTotal)
      : 0;

    const astroSummary = this.astrolabeController.getOverallProgress();
    const totality = isPlaying ? 0.25 + (astroSummary.pct / 100) * 0.72 : 0.45;

    this.skybox.update(dt, dawnProgress);
    this.observatory.update(dt, isPlaying && this.state.beaconReady ? 2.4 : 1.0);
    this.celestialBodies.update(dt, this.sceneManager.camera, totality);
    this.lighting.update(dawnProgress, totality);
    this.particleEffects.update(dt, this.player.root.visible ? this.player.root.position : null);

    if (!isPlaying) {
      this.cameraController.update(dt, this.physics.position);
      this.playerAnimations.update(dt, {
        grounded: true,
        speed: 0,
        velocityY: 0,
        landedThisFrame: false,
      });
      return;
    }

    // Pause shortcut
    if (this.inputController.consumePress('Escape')) {
      if (this.astrolabeController.isAdjusting) {
        this.exitAstrolabeMode();
      } else {
        this.pauseGame();
      }
      this.inputController.endFrame();
      return;
    }

    // Instant level restart (R key)
    if (this.inputController.consumePress('KeyR') && !this.astrolabeController.isAdjusting) {
      this.startLevel(this.state.levelId);
      this.inputController.endFrame();
      return;
    }

    // Dawn countdown
    const nextDawn = Math.max(0, this.state.dawnRemaining - dt);
    if (nextDawn <= 20 && Math.ceil(nextDawn) !== this.countdownTickSecond && nextDawn > 0) {
      this.countdownTickSecond = Math.ceil(nextDawn);
      this.audio.playCountdownTick();
    }
    if (nextDawn <= 0) {
      this._triggerDefeat('Sunrise arrived before the astronomical alignment was completed.');
      return;
    }

    // Camera orbit & zoom
    const { dx, dy, wheel } = this.inputController.consumeMouseDeltas();
    if (dx !== 0 || dy !== 0) {
      this.cameraController.setOrbit(dx, dy, this.settings.mouseSensitivity);
    }
    if (wheel !== 0) {
      this.cameraController.zoom(wheel * this.settings.cameraSensitivity);
    }

    // Star scanning (F key)
    if (this.inputController.consumePress('KeyF')) {
      this.scanNearestStar();
    }

    // Handle Astrolabe Adjustment Mode vs Exploration Mode
    const nearestStation = this.astrolabeController.findNearestStation(this.physics.position);
    const distToBeacon = this.physics.position.distanceTo(this.levelManager.beaconPos);
    const allAligned = astroSummary.total > 0 && astroSummary.alignedCount === astroSummary.total;
    const beaconReady = allAligned && this.starTriangulation.solved;

    if (this.inputController.consumePress('KeyE')) {
      if (beaconReady && distToBeacon <= 3.1) {
        this._triggerVictory();
        this.inputController.endFrame();
        return;
      }
      if (this.astrolabeController.isAdjusting) {
        this.exitAstrolabeMode();
      } else if (nearestStation && !nearestStation.aligned) {
        if (!this.starTriangulation.solved) {
          this.state.emit('toast', {
            title: 'Reference Stars Required',
            detail: 'Press F (or click Scan Star) to record all reference stars first!',
            tone: 'amber',
          });
        } else {
          this.astrolabeController.enterAdjustment(nearestStation);
          this.audio.playGearTick();
        }
      }
    }

    // Adjust rings while inside astrolabe mode
    if (this.astrolabeController.isAdjusting && this.astrolabeController.activeStation) {
      const rotSpeed = 48 * dt;
      let dAz = 0;
      let dEl = 0;
      if (this.inputController.isDown('KeyA') || this.inputController.isDown('ArrowLeft')) dAz -= rotSpeed;
      if (this.inputController.isDown('KeyD') || this.inputController.isDown('ArrowRight')) dAz += rotSpeed;
      if (this.inputController.isDown('KeyW') || this.inputController.isDown('ArrowUp')) dEl += rotSpeed;
      if (this.inputController.isDown('KeyS') || this.inputController.isDown('ArrowDown')) dEl -= rotSpeed;
      if (dAz !== 0 || dEl !== 0) {
        this.astrolabeController.activeStation.adjust(dAz, dEl);
      }
      if (this.inputController.consumePress('Enter') || this.inputController.consumePress('Space')) {
        this.confirmActiveAstrolabe();
      }
    }

    // Movement & Physics
    const axes = this.inputController.getMovementAxes();
    const motion = this.physics.update(
      dt,
      axes,
      this.cameraController.yaw,
      this.astrolabeController.isAdjusting
    );

    if (motion.jumpedThisFrame) this.audio.playJump();
    if (motion.landedThisFrame) {
      this.audio.playLand();
      this.particleEffects.spawnBurst(this.physics.position, {
        count: 7,
        color: 0x54e6ff,
        speed: 2.2,
        gravity: 7,
        scale: 0.55,
      });
    }
    if (motion.speed > 0.8 && this.physics.grounded && !this.astrolabeController.isAdjusting) {
      this.audio.playFootstep(motion.sprinting);
    }

    if (motion.fellOutOfWorld) {
      this._triggerFallRespawn();
      this.inputController.endFrame();
      return;
    }

    // Collapsing floor tile contact detection
    if (motion.stoodOnCollider) {
      this.collapsingTiles.onPlayerContact(motion.stoodOnCollider);
    }
    this.collapsingTiles.update(dt);

    // Starlight Shard collectible check
    const collectedShards = this.levelManager.checkShardCollection(this.physics.position);
    for (const shard of collectedShards) {
      this.bonusScore += 250;
      this.audio.playStarScan();
      this.particleEffects.spawnBurst(shard.position, {
        count: 20,
        color: 0xd7b56d,
        speed: 4.5,
        gravity: 3,
      });
      this.state.emit('toast', {
        title: `Collected ${shard.label}`,
        detail: '+250 Bonus Score',
        tone: 'cyan',
      });
    }

    // Creeping penumbra check
    const penumbraState = this.eclipseController.update(dt, this.physics.position);
    let nextExposure = this.state.penumbraExposure;
    if (penumbraState.inPenumbra) {
      nextExposure = Math.min(1, nextExposure + dt * 0.42);
      if (nextExposure >= 1) {
        this.state.emit('toast', {
          title: 'Overwhelmed by Solar Penumbra',
          detail: 'Stepped out of shadow surge — lost 1 stability attempt.',
          tone: 'red',
        });
        this.state.patch({ penumbraExposure: 0 });
        this._triggerFallRespawn();
        this.inputController.endFrame();
        return;
      }
    } else {
      nextExposure = Math.max(0, nextExposure - dt * 0.6);
    }

    // Sync player 3D transform & animations
    this.player.root.position.copy(this.physics.position);
    this.player.root.rotation.y = this.physics.facingYaw;
    this.playerAnimations.update(dt, {
      grounded: this.physics.grounded,
      speed: motion.speed,
      velocityY: this.physics.velocity.y,
      landedThisFrame: motion.landedThisFrame,
    });

    this.astrolabeController.update(dt, this.elapsedTime);
    this.levelManager.updateBeacon(dt, beaconReady);
    this.cameraController.update(dt, this.physics.position);

    // Point 3D waypoint chevron toward active step objective
    if (beaconReady) {
      this.levelManager.updateObjectiveWaypoint(this.levelManager.beaconPos, true, 0x35d6b4);
    } else if (this.starTriangulation.solved) {
      const nextStation = this.astrolabeController.stations.find((s) => !s.aligned);
      this.levelManager.updateObjectiveWaypoint(nextStation?.position || null, Boolean(nextStation), 0xffb547);
    } else {
      this.levelManager.updateObjectiveWaypoint(null, false);
    }

    // Compute dynamic prompt & AI hint
    let interactionPrompt = '';
    if (beaconReady && distToBeacon <= 3.1) {
      interactionPrompt = `Press E to activate ${this.currentLevelConfig.beacon.label}`;
    } else if (this.astrolabeController.isAdjusting) {
      interactionPrompt = 'A/D Azimuth · W/S Elevation · Enter Confirm · E Exit';
    } else if (nearestStation && !nearestStation.aligned) {
      interactionPrompt = `Press E to align ${nearestStation.label}`;
    }

    const hintText = this.puzzleManager.computeDynamicHint({
      levelConfig: this.currentLevelConfig,
      difficulty: this.state.difficulty,
      triangulation: this.starTriangulation,
      astrolabeController: this.astrolabeController,
      beaconReady,
      playerPos: this.physics.position,
      dt,
      hintsEnabled: this.settings.showHints,
    });

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this._syncHudState(false, {
        dawnRemaining: nextDawn,
        inPenumbraDanger: penumbraState.inPenumbra,
        penumbraExposure: nextExposure,
        interactionPrompt,
        hintText,
        beaconReady,
        totality,
      });
    } else {
      this.state.dawnRemaining = nextDawn;
      this.state.penumbraExposure = nextExposure;
    }

    this.inputController.endFrame();
  }

  _syncHudState(force = false, extra = {}) {
    const astroSummary = this.astrolabeController.getOverallProgress();
    const triSummary = this.starTriangulation.getSummary();
    const active = this.astrolabeController.isAdjusting ? this.astrolabeController.activeStation : null;
    const beaconReady =
      extra.beaconReady ?? (astroSummary.alignedCount === astroSummary.total && triSummary.solved);

    let objectiveText = '';
    if (!triSummary.solved) {
      objectiveText = `Identify reference stars (${triSummary.identifiedCount}/${triSummary.totalStars})`;
    } else if (!beaconReady) {
      objectiveText = `Align Astrolabe Network (${astroSummary.alignedCount}/${astroSummary.total})`;
    } else {
      objectiveText = `Activate ${this.currentLevelConfig?.beacon?.label || 'Celestial Beacon'}`;
    }

    const activeStationData = active
      ? {
          id: active.id,
          label: active.label,
          currentAzimuth: Math.round(active.currentAzimuth),
          currentElevation: Math.round(active.currentElevation),
          targetAzimuth: Math.round(active.targetAzimuth),
          targetElevation: Math.round(active.targetElevation),
          ...active.getMetrics(),
        }
      : null;

    const totality = extra.totality ?? 0.25 + (astroSummary.pct / 100) * 0.72;
    const eclipsePhase =
      totality >= 0.9 ? 'Near Totality' : totality >= 0.6 ? 'Deep Umbra' : 'Partial Penumbra';

    const shardsCollected = this.levelManager.shards.filter((s) => s.collected).length;
    const shardsTotal = this.levelManager.shards.length;
    const currentStep = !triSummary.solved
      ? 1
      : beaconReady
        ? 4
        : this.astrolabeController.isAdjusting
          ? 3
          : 2;

    this.state.patch({
      elapsedTime: this.elapsedTime,
      alignmentProgress: astroSummary.pct,
      stationsAligned: astroSummary.alignedCount,
      stationsTotal: astroSummary.total,
      triangulationSolved: triSummary.solved,
      starsIdentified: triSummary.identifiedCount,
      starsTotal: triSummary.totalStars,
      shardsCollected,
      shardsTotal,
      currentStep,
      beaconReady,
      objectiveText,
      eclipsePhase,
      activeStation: activeStationData,
      ...extra,
    });
  }

  dispose() {
    this.loop?.dispose();
    this.inputController?.dispose();
    this.sceneManager?.dispose();
  }
}
