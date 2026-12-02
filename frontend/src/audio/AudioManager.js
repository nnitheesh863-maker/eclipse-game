/**
 * Procedural Web Audio API Sound Engine.
 * Produces atmospheric wind, mechanical gears, tile cracks/collapses,
 * footsteps, jump/land, alignment chimes, and victory fanfares with zero external file failures.
 */
export class AudioManager {
  constructor(settings) {
    this.musicVolume = settings?.musicVolume ?? 0.55;
    this.sfxVolume = settings?.sfxVolume ?? 0.75;
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambientStarted = false;
    this._lastStepTime = 0;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.gain.value = this.musicVolume;
      this.sfxGain.gain.value = this.sfxVolume;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.ambientStarted) {
      this._startAmbientAtmosphere();
      this.ambientStarted = true;
    }
  }

  setVolumes({ musicVolume, sfxVolume }) {
    if (musicVolume !== undefined) {
      this.musicVolume = musicVolume;
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(musicVolume, this.ctx.currentTime, 0.05);
      }
    }
    if (sfxVolume !== undefined) {
      this.sfxVolume = sfxVolume;
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(sfxVolume, this.ctx.currentTime, 0.05);
      }
    }
  }

  _startAmbientAtmosphere() {
    if (!this.ctx || !this.musicGain) return;
    // Soft harmonic astronomical pad (A2 + E3 + B3)
    const freqs = [110, 164.81, 246.94];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.value = 0.035;
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start();
    }

    // Filtered wind noise buffer
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 0.8;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.2;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.08;

    noise.connect(filter);
    filter.connect(windGain);
    windGain.connect(this.musicGain);
    noise.start();
  }

  _playTone(freq, duration, type = 'sine', volume = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.001) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playFootstep(sprinting = false) {
    if (!this.ctx) return;
    const now = performance.now();
    const interval = sprinting ? 250 : 370;
    if (now - this._lastStepTime < interval) return;
    this._lastStepTime = now;
    this._playTone(130 + Math.random() * 25, 0.07, 'triangle', 0.08, 70);
  }

  playJump() {
    this._playTone(180, 0.16, 'sine', 0.14, 380);
  }

  playLand() {
    this._playTone(120, 0.14, 'triangle', 0.18, 55);
  }

  playTileWarning() {
    this._playTone(540, 0.09, 'sine', 0.12, 460);
  }

  playTileCrack() {
    this._playTone(220, 0.12, 'sawtooth', 0.12, 95);
  }

  playTileCollapse() {
    this._playTone(135, 0.34, 'sawtooth', 0.22, 38);
  }

  playGearTick() {
    this._playTone(420 + Math.random() * 40, 0.04, 'triangle', 0.06, 300);
  }

  playStarScan() {
    this._playTone(660, 0.16, 'sine', 0.16, 990);
    this._playTone(990, 0.24, 'sine', 0.12, 1320, 0.09);
  }

  playAlignmentSuccess() {
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      this._playTone(f, 0.35, 'sine', 0.18, null, idx * 0.07);
    });
  }

  playAlignmentFail() {
    this._playTone(210, 0.2, 'sawtooth', 0.14, 165);
    this._playTone(175, 0.25, 'sawtooth', 0.14, 130, 0.1);
  }

  playCountdownTick() {
    this._playTone(780, 0.07, 'sine', 0.1, 740);
  }

  playLevelComplete(isFinal = false) {
    const notes = isFinal
      ? [392, 493.88, 587.33, 783.99, 987.77, 1174.66]
      : [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      this._playTone(f, 0.52, 'triangle', 0.2, null, idx * 0.1);
    });
  }
}
