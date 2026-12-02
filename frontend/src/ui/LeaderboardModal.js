import { UIAnimations } from '../animations/UIAnimations.js';

export class LeaderboardModal {
  constructor({ api, socketService, onClose }) {
    this.api = api;
    this.socketService = socketService;
    this.onClose = onClose;
    this._unsub = null;
  }

  render() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-panel" role="dialog" aria-modal="true" aria-label="Global Leaderboard">
        <div class="modal-header">
          <h2 class="display-title">Observatory Leaderboard</h2>
          <button class="btn" data-action="close">Back</button>
        </div>
        <div id="lb-body" style="min-height:180px;">
          <p class="mono-readout" style="color:var(--celestial-cyan);">Loading celestial rankings...</p>
        </div>
      </div>
    `;

    const body = overlay.querySelector('#lb-body');

    const renderRows = (entries = [], sourceNote = '') => {
      if (!entries.length) {
        body.innerHTML = `
          <p style="color:rgba(243,246,255,0.78);">
            No leaderboard records yet. Sign in and complete Level 1 to claim Rank #1!
          </p>
        `;
        return;
      }
      body.innerHTML = `
        <table class="leaderboard-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Astronomer</th>
              <th>Chambers Restored</th>
              <th>Total Score</th>
            </tr>
          </thead>
          <tbody class="mono-readout">
            ${entries
              .map(
                (row, i) => `
              <tr>
                <td>#${i + 1}</td>
                <td>${row.username}</td>
                <td>${row.completedLevels} / 5</td>
                <td style="color:var(--warm-gold); font-weight:700;">${row.totalScore}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
        ${sourceNote ? `<p style="margin-top:10px; font-size:0.78rem; color:rgba(243,246,255,0.62);">${sourceNote}</p>` : ''}
      `;
    };

    const refreshLeaderboard = (note = '') => {
      this.api
        .getLeaderboard(1, 15)
        .then((res) => renderRows(res.items || [], note))
        .catch(() => {
          renderRows([], 'Backend offline — start the backend server or deploy to Vercel to sync live rankings.');
        });
    };

    refreshLeaderboard();
    const pollTimer = setInterval(() => refreshLeaderboard(), 12000);

    if (this.socketService) {
      this._unsub = this.socketService.on('leaderboard:updated', (items) => {
        if (Array.isArray(items)) renderRows(items, 'Updated live via Socket.IO');
      });
    }

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-action="close"]')) {
        clearInterval(pollTimer);
        this._unsub?.();
        this.onClose();
      }
    });

    UIAnimations.revealPanel(overlay.querySelector('.modal-panel'));
    overlay.querySelector('[data-action="close"]')?.focus();
    return overlay;
  }
}
