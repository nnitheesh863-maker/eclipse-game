export class GameHUD {
  constructor({ engine, onPause, onShowGuide }) {
    this.engine = engine;
    this.onPause = onPause;
    this.onShowGuide = onShowGuide;
    this.el = null;
    this._refs = {};
    this._unsubscribe = null;
    this._joyPointerId = null;
  }

  render() {
    const root = document.createElement('div');
    root.className = 'hud-shell';
    root.innerHTML = `
      <header class="hud-top-bar">
        <div class="hud-card hud-primary-card">
          <div class="hud-level-pill">
            <span class="badge" data-ref="levelBadge">L1</span>
            <strong data-ref="levelName">The First Alignment</strong>
            <span class="badge badge-easy" data-ref="diffBadge">Easy</span>
            <span class="badge" data-ref="shardsBadge" hidden>Shards 0/4</span>
          </div>
          <div class="hud-objective-bar">
            <span data-ref="objectiveText">Locate reference stars</span>
            <div class="progress-track" aria-label="Alignment progress">
              <div class="progress-fill" data-ref="progressFill" style="width: 0%"></div>
            </div>
            <span class="mono-readout" data-ref="progressPct">0%</span>
          </div>
          <ol class="mission-steps" aria-label="How to complete this level">
            <li class="mission-step is-active" data-step="1">1. Scan Stars [F]</li>
            <li class="mission-step" data-step="2">2. Reach Astrolabe [E]</li>
            <li class="mission-step" data-step="3">3. Align Umbra [Enter]</li>
            <li class="mission-step" data-step="4">4. Ignite Beacon [E]</li>
          </ol>
        </div>

        <div class="hud-card hud-timer-box" data-ref="timerBox">
          <div class="hud-timer-label">Dawn Countdown</div>
          <div class="mono-readout hud-timer-value" data-ref="timerValue">03:00</div>
          <div class="hud-eclipse-phase" data-ref="eclipsePhase">Partial Penumbra</div>
        </div>

        <div class="hud-card hud-actions-card">
          <div class="hud-stability-box">
            <div class="hud-timer-label">Stability</div>
            <div class="mono-readout" style="font-weight: 700;" data-ref="attemptsText">4 / 4</div>
          </div>
          <button class="btn btn-cyan hud-scan-btn" data-action="scan-star" title="Scan reference star (F)">Scan Star</button>
          <button class="btn hud-guide-btn" data-action="guide" title="How to Play">?</button>
          <button class="btn hud-restart-btn" data-action="restart-level" title="Instant Restart (R)">Restart</button>
          <button class="btn hud-pause-btn" data-action="pause" title="Pause (Esc)">Pause</button>
        </div>
      </header>

      <div class="hud-center-alerts">
        <div class="penumbra-warning" data-ref="penumbraWarning" hidden>
          Solar Penumbra Surge — Move to Clear Stone!
        </div>

        <section class="astrolabe-panel hud-interactive" data-ref="astrolabePanel" hidden aria-label="Astrolabe Calibration">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong style="color: var(--warm-gold);" data-ref="stationTitle">Astrolabe Calibration</strong>
            <span class="badge" data-ref="stationStatus">Unaligned</span>
          </div>
          <div class="astrolabe-readouts mono-readout">
            <div class="stat-box">
              <div class="stat-label">Current</div>
              <div data-ref="curBearing">0° / 30°</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Target</div>
              <div data-ref="tgtBearing">25° / 42°</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Overlap</div>
              <div data-ref="overlapPct">0%</div>
            </div>
          </div>
          <div class="astrolabe-controls">
            <button class="btn" data-adj="-6,0">Az -6°</button>
            <button class="btn" data-adj="6,0">Az +6°</button>
            <button class="btn" data-adj="0,5">El +5°</button>
            <button class="btn" data-adj="0,-5">El -5°</button>
            <button class="btn btn-primary" data-action="confirm-align">Confirm</button>
            <button class="btn" data-action="exit-align">Exit</button>
          </div>
        </section>
      </div>

      <footer class="hud-bottom-bar">
        <div class="hud-status-stack">
          <div class="hud-prompt" data-ref="promptBox" hidden></div>
          <div class="hud-hint" data-ref="hintBox"></div>
        </div>

        <div class="touch-controls hud-interactive" aria-label="Touch Controls">
          <div class="virtual-joystick" data-ref="joystickBase" aria-label="Movement Joystick">
            <div class="joystick-ring"></div>
            <div class="joystick-knob" data-ref="joystickKnob"></div>
          </div>

          <div class="touch-action-cluster">
            <button class="touch-action-btn btn-cyan" data-action="touch-scan">Scan</button>
            <button class="touch-action-btn" data-action="touch-jump">Jump</button>
            <button class="touch-action-btn btn-primary" data-ref="touchInteractBtn" data-action="touch-interact">Use</button>
          </div>
        </div>
      </footer>
    `;

    root.querySelectorAll('[data-ref]').forEach((node) => {
      this._refs[node.dataset.ref] = node;
    });
    this._stepItems = Array.from(root.querySelectorAll('.mission-step'));

    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action], [data-adj]');
      if (!btn) return;
      if (btn.dataset.action === 'pause') this.onPause();
      if (btn.dataset.action === 'guide') this.onShowGuide?.();
      if (btn.dataset.action === 'restart-level') {
        this.engine.startLevel(this.engine.state.levelId);
      }
      if (btn.dataset.action === 'scan-star' || btn.dataset.action === 'touch-scan') {
        this.engine.scanNearestStar();
      }
      if (btn.dataset.action === 'confirm-align') this.engine.confirmActiveAstrolabe();
      if (btn.dataset.action === 'exit-align') this.engine.exitAstrolabeMode();
      if (btn.dataset.action === 'touch-jump') {
        this.engine.inputController.triggerVirtualPress('Space');
      }
      if (btn.dataset.action === 'touch-interact') {
        this.engine.inputController.triggerVirtualPress('KeyE');
      }
      if (btn.dataset.adj) {
        const [dAz, dEl] = btn.dataset.adj.split(',').map(Number);
        this.engine.adjustActiveAstrolabe(dAz, dEl);
      }
    });

    this._bindJoystick();

    this.el = root;
    this._unsubscribe = this.engine.state.on('stateChange', (s) => this.sync(s));
    this.sync(this.engine.state);
    return root;
  }

  _bindJoystick() {
    const base = this._refs.joystickBase;
    const knob = this._refs.joystickKnob;
    if (!base || !knob) return;

    const maxRadius = 42;

    const updateStick = (clientX, clientY) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }

      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const normX = dx / maxRadius;
      const normY = -dy / maxRadius;
      const sprinting = dist > maxRadius * 0.78;
      this.engine.inputController.setTouchAxes(normX, normY, sprinting);
    };

    const resetStick = () => {
      this._joyPointerId = null;
      knob.style.transform = 'translate(0px, 0px)';
      this.engine.inputController.setTouchAxes(0, 0, false);
    };

    base.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this._joyPointerId = e.pointerId;
      base.setPointerCapture?.(e.pointerId);
      updateStick(e.clientX, e.clientY);
    });

    base.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this._joyPointerId) return;
      e.stopPropagation();
      updateStick(e.clientX, e.clientY);
    });

    base.addEventListener('pointerup', (e) => {
      if (e.pointerId !== this._joyPointerId) return;
      e.stopPropagation();
      resetStick();
    });

    base.addEventListener('pointercancel', (e) => {
      if (e.pointerId !== this._joyPointerId) return;
      resetStick();
    });
  }

  sync(state) {
    if (!this.el) return;
    const r = this._refs;
    r.levelBadge.textContent = `L${state.levelId}`;
    r.levelName.textContent = state.levelName;
    r.diffBadge.textContent = state.difficulty.charAt(0).toUpperCase() + state.difficulty.slice(1);
    r.diffBadge.className = `badge badge-${state.difficulty}`;

    if (r.shardsBadge) {
      r.shardsBadge.hidden = !state.shardsTotal;
      if (state.shardsTotal) {
        r.shardsBadge.textContent = `Shards ${state.shardsCollected}/${state.shardsTotal}`;
      }
    }

    r.objectiveText.textContent = state.objectiveText;
    r.progressFill.style.width = `${state.alignmentProgress}%`;
    r.progressPct.textContent = `${state.alignmentProgress}%`;

    // Update 4-step live mission checklist
    if (this._stepItems) {
      for (const item of this._stepItems) {
        const stepNum = Number(item.dataset.step);
        const isDone =
          (stepNum === 1 && state.triangulationSolved) ||
          (stepNum === 2 && state.currentStep > 2) ||
          (stepNum === 3 && state.beaconReady);
        const isActive = stepNum === state.currentStep;
        item.classList.toggle('is-done', isDone);
        item.classList.toggle('is-active', isActive && !isDone);
      }
    }

    const totalSec = Math.ceil(state.dawnRemaining);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    r.timerValue.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    r.timerBox.classList.toggle('is-urgent', totalSec <= 25);
    r.eclipsePhase.textContent = state.eclipsePhase;

    r.attemptsText.textContent = `${state.attemptsRemaining} / ${state.maxAttempts}`;

    r.penumbraWarning.hidden = !state.inPenumbraDanger;
    if (state.inPenumbraDanger) {
      r.penumbraWarning.textContent = `Solar Penumbra Surge (${Math.round(state.penumbraExposure * 100)}%) — Move to Clear Stone!`;
    }

    if (state.activeStation) {
      const st = state.activeStation;
      r.astrolabePanel.hidden = false;
      r.stationTitle.textContent = st.label;
      r.stationStatus.textContent = st.isAligned ? 'Aligned — Ready!' : `${Math.round(st.alignmentPct)}% Aligned`;
      r.stationStatus.className = `badge ${st.isAligned ? 'badge-easy' : 'badge-medium'}`;
      r.curBearing.textContent = `${st.currentAzimuth}° / ${st.currentElevation}°`;
      r.tgtBearing.textContent = `${st.targetAzimuth}° / ${st.targetElevation}°`;
      r.overlapPct.textContent = `${Math.round(st.shadowOverlap)}%`;
    } else {
      r.astrolabePanel.hidden = true;
    }

    r.promptBox.hidden = !state.interactionPrompt;
    if (state.interactionPrompt) r.promptBox.textContent = state.interactionPrompt;

    r.hintBox.hidden = !state.hintText;
    if (state.hintText) r.hintBox.textContent = state.hintText;

    if (r.touchInteractBtn) {
      r.touchInteractBtn.classList.toggle('is-highlighted', Boolean(state.interactionPrompt));
    }
  }

  destroy() {
    this._unsubscribe?.();
    this.el?.remove();
  }
}
