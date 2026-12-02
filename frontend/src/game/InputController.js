export class InputController {
  constructor(domElement) {
    this.domElement = domElement;
    this.keys = new Set();
    this.justPressed = new Set();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.wheelDelta = 0;
    this.isDragging = false;
    this.isPointerLocked = false;
    this.enabled = false;

    // Multi-touch pointer tracking for canvas camera orbit & pinch zoom
    this.activePointers = new Map();
    this.orbitPointerId = null;
    this.lastPinchDist = null;

    // Virtual joystick / touch state
    this.touchMove = { x: 0, y: 0 };
    this.touchSprint = false;

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onWheel = this._handleWheel.bind(this);
    this._onPointerLockChange = this._handlePointerLockChange.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    window.addEventListener('pointermove', this._onPointerMove);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    if (this.domElement) {
      this.domElement.addEventListener('pointerdown', this._onPointerDown);
      this.domElement.addEventListener('wheel', this._onWheel, { passive: true });
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.justPressed.clear();
      this.mouseDeltaX = 0;
      this.mouseDeltaY = 0;
      this.wheelDelta = 0;
      this.isDragging = false;
      this.activePointers.clear();
      this.orbitPointerId = null;
      this.lastPinchDist = null;
      this.touchMove = { x: 0, y: 0 };
      this.touchSprint = false;
      if (document.pointerLockElement === this.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  setTouchAxes(x, y, sprinting = false) {
    this.touchMove.x = x;
    this.touchMove.y = y;
    this.touchSprint = sprinting;
  }

  triggerVirtualPress(code) {
    this.justPressed.add(code);
  }

  requestPointerLock() {
    if (this.domElement && document.pointerLockElement !== this.domElement) {
      try {
        this.domElement.requestPointerLock?.();
      } catch {
        // Fallback drag rotation remains active when pointer lock is unavailable
      }
    }
  }

  _handlePointerLockChange() {
    this.isPointerLocked = document.pointerLockElement === this.domElement;
  }

  _handleKeyDown(e) {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const code = e.code;
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
    }
    this.keys.add(code);

    if (this.enabled && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
  }

  _handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  _handlePointerDown(e) {
    if (!this.enabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;

    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.orbitPointerId === null) {
      this.orbitPointerId = e.pointerId;
      this.isDragging = true;
    }

    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  }

  _handlePointerMove(e) {
    if (!this.enabled) return;

    if (this.isPointerLocked) {
      this.mouseDeltaX += e.movementX || 0;
      this.mouseDeltaY += e.movementY || 0;
      return;
    }

    if (!this.activePointers.has(e.pointerId)) return;

    const prev = this.activePointers.get(e.pointerId);
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this.lastPinchDist !== null) {
        this.wheelDelta += (this.lastPinchDist - dist) * 3.2;
      }
      this.lastPinchDist = dist;
    } else if (e.pointerId === this.orbitPointerId && this.isDragging) {
      // Slightly amplify touch swipe sensitivity so single-thumb camera look feels natural
      const touchBoost = e.pointerType === 'touch' ? 1.55 : 1.0;
      this.mouseDeltaX += dx * touchBoost;
      this.mouseDeltaY += dy * touchBoost;
    }
  }

  _handlePointerUp(e) {
    this.activePointers.delete(e.pointerId);
    if (e.pointerId === this.orbitPointerId) {
      this.orbitPointerId = null;
      this.isDragging = false;
    }
    if (this.activePointers.size < 2) {
      this.lastPinchDist = null;
    }
  }

  _handleWheel(e) {
    if (!this.enabled) return;
    this.wheelDelta += e.deltaY;
  }

  isDown(code) {
    return this.keys.has(code);
  }

  consumePress(code) {
    if (this.justPressed.has(code)) {
      this.justPressed.delete(code);
      return true;
    }
    return false;
  }

  getMovementAxes() {
    let forward = 0;
    let right = 0;

    if (this.isDown('KeyW') || this.isDown('ArrowUp')) forward += 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) forward -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) right += 1;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) right -= 1;

    forward += this.touchMove.y;
    right += this.touchMove.x;

    const length = Math.hypot(forward, right);
    if (length > 1) {
      forward /= length;
      right /= length;
    }

    return {
      forward,
      right,
      sprinting: this.isDown('ShiftLeft') || this.isDown('ShiftRight') || this.touchSprint,
      jumpPressed: this.consumePress('Space'),
    };
  }

  consumeMouseDeltas() {
    const dx = this.mouseDeltaX;
    const dy = this.mouseDeltaY;
    const wheel = this.wheelDelta;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.wheelDelta = 0;
    return { dx, dy, wheel };
  }

  endFrame() {
    this.justPressed.clear();
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    window.removeEventListener('pointermove', this._onPointerMove);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
    if (this.domElement) {
      this.domElement.removeEventListener('pointerdown', this._onPointerDown);
      this.domElement.removeEventListener('wheel', this._onWheel);
    }
  }
}
