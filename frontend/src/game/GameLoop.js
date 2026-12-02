export class GameLoop {
  constructor(updateCallback, renderCallback, onLowFps = null) {
    this.updateCallback = updateCallback;
    this.renderCallback = renderCallback;
    this.onLowFps = onLowFps;
    this.running = false;
    this.pausedByVisibility = false;
    this._rafId = null;
    this._lastTime = 0;

    // Lightweight rolling FPS guard to keep gameplay smooth at 60 FPS
    this._slowFrameCount = 0;
    this._adjustedOnce = false;

    this._onVisibilityChange = () => {
      if (document.hidden) {
        this.pausedByVisibility = true;
      } else {
        this.pausedByVisibility = false;
        this._lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._lastTime = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this._rafId = requestAnimationFrame(tick);

      if (this.pausedByVisibility) {
        return;
      }

      const rawDt = (now - this._lastTime) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this._lastTime = now;

      if (!this._adjustedOnce && this.onLowFps && rawDt > 0.025 && rawDt < 0.2) {
        this._slowFrameCount += 1;
        if (this._slowFrameCount >= 45) {
          this._adjustedOnce = true;
          this.onLowFps();
        }
      } else {
        this._slowFrameCount = Math.max(0, this._slowFrameCount - 1);
      }

      this.updateCallback(dt);
      this.renderCallback();
    };
    this._rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  dispose() {
    this.stop();
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
  }
}
