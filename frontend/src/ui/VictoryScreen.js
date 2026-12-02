import { UIAnimations } from '../animations/UIAnimations.js';

export class VictoryScreen {
  constructor({ result, onNextLevel, onReplay, onMainMenu }) {
    this.result = result;
    this.onNextLevel = onNextLevel;
    this.onReplay = onReplay;
    this.onMainMenu = onMainMenu;
  }

  render() {
    const r = this.result;
    const stars = '★'.repeat(r.starsEarned || 1) + '☆'.repeat(3 - (r.starsEarned || 1));
    const hasNext = r.levelId < 5;

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-panel narrow" role="dialog" aria-modal="true" aria-label="Level Complete">
        <div class="modal-header">
          <h2 class="display-title" style="color: var(--aurora-teal);">
            ${r.isFinal ? 'All 5 Levels Complete — Eclipse Master!' : `Level ${r.levelId} Complete!`}
          </h2>
        </div>

        <div style="text-align:center; font-size:1.7rem; color:var(--warm-gold); letter-spacing:4px;">${stars}</div>
        <p style="text-align:center; margin:8px 0 0; color:rgba(243,246,255,0.88); font-size:0.95rem; line-height:1.5;">
          ${
            r.isFinal
              ? 'Congratulations! The observatory dome opens to first light as the celestial network reaches totality.'
              : `Congratulations! Level ${r.levelId}: ${r.levelName} has been completed before sunrise.`
          }
        </p>

        <div class="victory-stats mono-readout">
          <div class="stat-box">
            <div class="stat-label">Score</div>
            <div class="stat-value">${r.score}</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Completion Time</div>
            <div class="stat-value">${r.completionTime}s</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Alignment Accuracy</div>
            <div class="stat-value">${r.accuracy}%</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Falls</div>
            <div class="stat-value">${r.falls}</div>
          </div>
        </div>

        <div class="menu-nav">
          ${hasNext ? `<button class="btn btn-primary" data-action="next">Next Level (Level ${r.levelId + 1})</button>` : ''}
          <button class="btn ${hasNext ? '' : 'btn-primary'}" data-action="replay">Replay Level</button>
          <button class="btn" data-action="menu">Main Menu</button>
        </div>
      </div>
    `;

    overlay.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'next') this.onNextLevel(r.levelId + 1);
      if (btn.dataset.action === 'replay') this.onReplay(r.levelId);
      if (btn.dataset.action === 'menu') this.onMainMenu();
    });

    UIAnimations.revealPanel(overlay.querySelector('.modal-panel'));
    overlay.querySelector('.btn')?.focus();
    return overlay;
  }
}
