import { UIAnimations } from '../animations/UIAnimations.js';

export class PauseMenu {
  constructor({ callbacks }) {
    this.callbacks = callbacks;
  }

  render() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-panel narrow" role="dialog" aria-modal="true" aria-label="Game Paused">
        <div class="modal-header">
          <h2 class="display-title">Observatory Paused</h2>
        </div>
        <div class="menu-nav">
          <button class="btn btn-primary" data-action="resume">Resume Expedition</button>
          <button class="btn" data-action="restart">Restart Level</button>
          <button class="btn" data-action="settings">Settings</button>
          <button class="btn" data-action="controls">Controls</button>
          <button class="btn btn-danger" data-action="main-menu">Return to Main Menu</button>
        </div>
      </div>
    `;

    overlay.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const a = btn.dataset.action;
      if (a === 'resume') this.callbacks.onResume();
      if (a === 'restart') this.callbacks.onRestart();
      if (a === 'settings') this.callbacks.onSettings();
      if (a === 'controls') this.callbacks.onControls();
      if (a === 'main-menu') this.callbacks.onMainMenu();
    });

    UIAnimations.revealPanel(overlay.querySelector('.modal-panel'));
    overlay.querySelector('[data-action="resume"]')?.focus();
    return overlay;
  }
}
