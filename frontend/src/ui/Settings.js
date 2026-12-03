import { UIAnimations } from '../animations/UIAnimations.js';

export class Settings {
  constructor({ engine, initialTab = 'settings', onClose }) {
    this.engine = engine;
    this.initialTab = initialTab;
    this.onClose = onClose;
  }

  render() {
    const s = this.engine.settings;
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-panel" role="dialog" aria-modal="true" aria-label="Settings and Controls">
        <div class="modal-header">
          <h2 class="display-title">${
            this.initialTab === 'how-to-play'
              ? 'How to Play & Complete Levels'
              : this.initialTab === 'credits'
                ? 'Credits'
                : 'Settings & Controls'
          }</h2>
          <button class="btn btn-primary" data-action="close">${
            this.initialTab === 'how-to-play' ? 'Start / Resume' : 'Back'
          }</button>
        </div>

        ${
          this.initialTab === 'credits'
            ? `
          <div style="line-height:1.65; color:rgba(243,246,255,0.86);">
            <p><strong>[G1721] Eclipse Astrolabe</strong> — Astronomical Puzzle-Survival Adventure</p>
            <p>Built with Three.js, WebGL PBR rendering, Web Audio API procedural synthesis, GSAP transitions, Express.js, Socket.IO, and MongoDB Atlas.</p>
            <p style="color:var(--warm-gold);">All 3D observatory geometries, procedural PBR textures, and audio synthesizers are original project assets.</p>
          </div>
        `
            : `
          <div class="settings-grid">
            ${
              this.initialTab === 'settings'
                ? `
              <label class="setting-row">
                <span>Music & Ambience Volume</span>
                <input type="range" min="0" max="1" step="0.05" value="${s.musicVolume}" data-setting="musicVolume" />
              </label>
              <label class="setting-row">
                <span>Sound Effects Volume</span>
                <input type="range" min="0" max="1" step="0.05" value="${s.sfxVolume}" data-setting="sfxVolume" />
              </label>
              <label class="setting-row">
                <span>Graphics Quality</span>
                <select data-setting="graphicsQuality">
                  <option value="low" ${s.graphicsQuality === 'low' ? 'selected' : ''}>Low (Fastest)</option>
                  <option value="medium" ${s.graphicsQuality === 'medium' ? 'selected' : ''}>Medium</option>
                  <option value="high" ${s.graphicsQuality === 'high' ? 'selected' : ''}>High (Cinematic)</option>
                </select>
              </label>
              <label class="setting-row">
                <span>Mouse Orbit Sensitivity</span>
                <input type="range" min="0.3" max="2.5" step="0.1" value="${s.mouseSensitivity}" data-setting="mouseSensitivity" />
              </label>
              <label class="setting-row">
                <span>Camera Zoom Sensitivity</span>
                <input type="range" min="0.3" max="2.5" step="0.1" value="${s.cameraSensitivity}" data-setting="cameraSensitivity" />
              </label>
              <label class="setting-row">
                <span>Difficulty Preset</span>
                <select data-setting="difficultyOverride">
                  <option value="auto" ${s.difficultyOverride === 'auto' ? 'selected' : ''}>Level Default</option>
                  <option value="easy" ${s.difficultyOverride === 'easy' ? 'selected' : ''}>Easy</option>
                  <option value="medium" ${s.difficultyOverride === 'medium' ? 'selected' : ''}>Medium</option>
                  <option value="hard" ${s.difficultyOverride === 'hard' ? 'selected' : ''}>Hard</option>
                </select>
              </label>
            `
                : ''
            }

            <div style="padding:14px; border-radius:10px; border:1px solid var(--border-brass); background:rgba(16,45,80,0.52);">
              <strong style="color:var(--warm-gold);">4 Steps to Complete Every Level</strong>
              <ol style="margin:8px 0 0; padding-left:20px; line-height:1.65; color:rgba(243,246,255,0.92); font-size:0.92rem;">
                <li><strong>Scan Reference Stars:</strong> Press <strong>F</strong> (or tap <strong>Scan</strong>) until all sky stars are recorded (3/3 in Level 1). Golden constellation lines will link them!</li>
                <li><strong>Reach the Astrolabe:</strong> Follow the glowing floating waypoint marker across the bridges. <em>Warning: dark basalt tiles crumble 2.0 seconds after you step on them — keep moving!</em></li>
                <li><strong>Align the Umbra:</strong> Stand at the Astrolabe and press <strong>E</strong> (or tap <strong>Use</strong>). Adjust Azimuth (<strong>A / D</strong>) and Elevation (<strong>W / S</strong>) until the dark Umbra overlaps the golden reticle, then press <strong>Enter</strong> (or <strong>Confirm</strong>).</li>
                <li><strong>Ignite the Celestial Beacon:</strong> Follow the emerald energy beam to the final Beacon platform and press <strong>E</strong> before the Dawn Countdown reaches 00:00!</li>
              </ol>
            </div>

            <div style="margin-top:8px; padding:14px; border-radius:10px; border:1px solid var(--border-cyan); background:rgba(16,45,80,0.42);">
              <strong style="color:var(--celestial-cyan);">Observatory Controls & Mechanics</strong>
              <ul style="margin:8px 0 0; padding-left:18px; line-height:1.65; color:rgba(243,246,255,0.85); font-size:0.9rem;">
                <li><strong>WASD / Arrow Keys:</strong> Move across balconies and suspended bridges</li>
                <li><strong>Shift:</strong> Sprint &nbsp;|&nbsp; <strong>Space:</strong> Jump &nbsp;|&nbsp; <strong>Mouse Drag / Wheel:</strong> Rotate & zoom camera</li>
                <li><strong>F (or Scan Star):</strong> Triangulate sky reference stars to compute target bearings</li>
                <li><strong>E:</strong> Enter / exit Astrolabe calibration or ignite final Celestial Beacon</li>
                <li><strong>Inside Astrolabe Mode:</strong> A/D adjusts Azimuth, W/S adjusts Elevation, Enter confirms when the Umbra overlaps the golden reticle</li>
                <li><strong>Unstable Tiles:</strong> Collapse exactly 2.0 seconds after contact — keep moving!</li>
                <li><strong>Creeping Penumbra:</strong> Avoid lingering inside moving violet eclipse shadows</li>
              </ul>
            </div>
          </div>
        `
        }
      </div>
    `;

    overlay.addEventListener('input', (e) => {
      const target = e.target;
      const key = target.dataset.setting;
      if (!key) return;
      const val = target.type === 'range' ? Number(target.value) : target.value;
      this.engine.applySettings({ [key]: val });
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-action="close"]')) {
        this.onClose();
      }
    });

    UIAnimations.revealPanel(overlay.querySelector('.modal-panel'));
    overlay.querySelector('[data-action="close"]')?.focus();
    return overlay;
  }
}
