import { LEVEL_METADATA } from '../utils/Constants.js';
import { UIAnimations } from '../animations/UIAnimations.js';

export class LevelSelection {
  constructor({ state, onSelectLevel, onClose }) {
    this.state = state;
    this.onSelectLevel = onSelectLevel;
    this.onClose = onClose;
  }

  render() {
    const unlocked = this.state.unlockedLevel || 1;
    const completed = this.state.completedLevels || {};

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-panel" role="dialog" aria-modal="true" aria-label="Level Selection">
        <div class="modal-header">
          <h2 class="display-title">Observatory Chambers</h2>
          <button class="btn" data-action="close">Back</button>
        </div>
        <div class="level-list">
          ${LEVEL_METADATA.map((lvl) => {
            const isUnlocked = lvl.id <= unlocked;
            const prog = completed[lvl.id];
            const stars = prog?.starsEarned ? '★'.repeat(prog.starsEarned) + '☆'.repeat(3 - prog.starsEarned) : '☆☆☆';
            return `
              <div class="level-row ${isUnlocked ? '' : 'is-locked'}">
                <div>
                  <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <strong>Level ${lvl.id}: ${lvl.name}</strong>
                    <span class="badge badge-${lvl.difficulty}">${lvl.difficulty.toUpperCase()}</span>
                    ${prog?.completed ? `<span class="badge badge-easy">Completed</span>` : ''}
                    <span style="color:var(--warm-gold);">${stars}</span>
                  </div>
                  <p style="margin:6px 0 0; font-size:0.86rem; color:rgba(243,246,255,0.78);">${lvl.summary}</p>
                  <div class="level-meta mono-readout">
                    <span>Stations: ${lvl.requiredStations}</span>
                    <span>Stars: ${lvl.referenceStarsCount}</span>
                    <span>Dawn: ${lvl.dawnCountdownSeconds}s</span>
                    ${prog?.bestScore ? `<span>Best: ${prog.bestScore}</span>` : ''}
                  </div>
                </div>
                <button class="btn ${isUnlocked ? 'btn-primary' : ''}" data-level="${lvl.id}" ${isUnlocked ? '' : 'disabled'}>
                  ${isUnlocked ? 'Launch' : 'Locked'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-action="close"]')) {
        this.onClose();
        return;
      }
      const launch = e.target.closest('[data-level]');
      if (launch && !launch.disabled) {
        this.onSelectLevel(Number(launch.dataset.level));
      }
    });

    UIAnimations.revealPanel(overlay.querySelector('.modal-panel'));
    overlay.querySelector('button:not(:disabled)')?.focus();
    return overlay;
  }
}
