/**
 * Event-driven central game state (never polls DOM every frame).
 * Emits only when subscribed values meaningfully change or on coarse HUD ticks.
 */
export class GameState {
  constructor() {
    this._listeners = new Map();
    this.reset();
  }

  reset() {
    this.screen = 'menu'; // menu | playing | paused | victory | defeat
    this.levelId = 1;
    this.levelName = 'The First Alignment';
    this.difficulty = 'easy';
    this.dawnRemaining = 180;
    this.dawnTotal = 180;
    this.elapsedTime = 0;
    this.attemptsRemaining = 4;
    this.maxAttempts = 4;
    this.falls = 0;
    this.objectiveText = 'Explore the observatory balcony';
    this.hintText = '';
    this.alignmentProgress = 0; // 0-100 overall level progress
    this.stationsAligned = 0;
    this.stationsTotal = 1;
    this.activeStation = null;
    this.inPenumbraDanger = false;
    this.penumbraExposure = 0; // 0..1
    this.eclipsePhase = 'Partial Penumbra';
    this.interactionPrompt = '';
    this.beaconReady = false;
    this.triangulationSolved = false;
    this.starsIdentified = 0;
    this.starsTotal = 3;
    this.shardsCollected = 0;
    this.shardsTotal = 0;
    this.currentStep = 1;
    this.lastAccuracy = 100;
    this.unlockedLevel = 1;
    this.completedLevels = {};
    this.playerName = 'Astronomer';
  }

  on(event, callback) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event).add(callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    this._listeners.get(event)?.delete(callback);
  }

  emit(event, payload) {
    const callbacks = this._listeners.get(event);
    if (!callbacks) return;
    for (const cb of callbacks) {
      cb(payload);
    }
  }

  patch(updates) {
    let changed = false;
    for (const [key, value] of Object.entries(updates)) {
      if (this[key] !== value) {
        this[key] = value;
        changed = true;
      }
    }
    if (changed) {
      this.emit('stateChange', this);
    }
  }
}
