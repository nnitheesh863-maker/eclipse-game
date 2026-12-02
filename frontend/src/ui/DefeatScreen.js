import { UIAnimations } from '../animations/UIAnimations.js';

export class DefeatScreen {
  constructor({ payload, onRetry, onLevelSelect, onMainMenu }) {
    this.payload = payload;
    this.onRetry = onRetry;
    this.onLevelSelect = onLevelSelect;
    this.onMainMenu = onMainMenu;
  }

  render() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-panel narrow" role="dialog" aria-modal="true" aria-label="Alignment Failed">
        <div class="modal-header">
          <h2 class="display-title" style="color: var(--critical-red);">Dawn Interrupted the Eclipse</h2>
        </div>
        <p style="margin:0 0 18px; color:rgba(243,246,255,0.86); line-height:1.5;">
          ${this.payload.reason || 'The celestial alignment could not be stabilized in time.'}
        </p>
        <div class="menu-nav">
          <button class="btn btn-primary" data-action="retry">Retry Level ${this.payload.levelId}</button>
          <button class="btn" data-action="levels">Return to Level Selection</button>
          <button class="btn" data-action="menu">Main Menu</button>
        </div>
      </div>
    `;

    overlay.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'retry') this.onRetry(this.payload.levelId);
      if (btn.dataset.action === 'levels') this.onLevelSelect();
      if (btn.dataset.action === 'menu') this.onMainMenu();
    });

    UIAnimations.revealPanel(overlay.querySelector('.modal-panel'));
    overlay.querySelector('[data-action="retry"]')?.focus();
    return overlay;
  }
}
