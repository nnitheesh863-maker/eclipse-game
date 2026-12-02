export class GameLoop {
  constructor(updateCallback, renderCallback) {
    this.updateCallback = updateCallback;
    this.renderCallback = renderCallback;
    this.running = false;
    this.pausedByVisibility = false;
    this._rafId = null;
    this._lastTime = 0;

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

      // Clamp delta time so tab-switching or hiccups never teleport physics
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
      this._lastTime = now;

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
