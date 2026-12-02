import { UIAnimations } from '../animations/UIAnimations.js';

export class MainMenu {
  constructor({ engine, auth, callbacks }) {
    this.engine = engine;
    this.auth = auth;
    this.callbacks = callbacks;
    this.el = null;
  }

  render() {
    const user = this.auth?.getUser();
    const canContinue = (this.engine.state.unlockedLevel || 1) > 1;
    const completedCount = Object.values(this.engine.state.completedLevels || {}).filter(
      (c) => c.completed
    ).length;

    const wrapper = document.createElement('div');
    wrapper.className = 'menu-backdrop';
    wrapper.innerHTML = `
      <div class="menu-rail">
        <div class="brand-lockup">
          <img class="brand-emblem" src="/favicon.svg" alt="Eclipse Astrolabe Emblem" />
          <div>
            <h1 class="display-title brand-title">Eclipse Astrolabe</h1>
            <p class="brand-subtitle">
              Triangulate celestial bearings and align the umbra-penumbra network before dawn breaks over the clouds.
            </p>
          </div>
        </div>

        <nav class="menu-nav" aria-label="Main Menu">
          ${
            canContinue
              ? `<button class="btn btn-primary" data-action="continue">Continue Expedition (Level ${this.engine.state.unlockedLevel})</button>`
              : ''
          }
          <button class="btn ${canContinue ? '' : 'btn-primary'}" data-action="new-game">New Game (Level 1)</button>
          <button class="btn" data-action="levels">Level Selection</button>
          <button class="btn" data-action="leaderboard">Global Leaderboard</button>
          <button class="btn" data-action="how-to-play">How to Play</button>
          <button class="btn" data-action="settings">Settings</button>
          <button class="btn" data-action="credits">Credits</button>
        </nav>

        <div class="menu-account-bar">
          <div>
            <div style="font-size: 0.78rem; color: rgba(243,246,255,0.68);">Observatory Profile</div>
            <div style="font-weight: 700;">${user ? user.username : 'Guest Astronomer'}</div>
          </div>
          ${
            user
              ? `<button class="btn" data-action="logout">Sign Out</button>`
              : `<button class="btn btn-cyan" data-action="auth">Sign In / Register</button>`
          }
        </div>
      </div>

      <aside class="menu-side-summary">
        <div style="font-size: 0.8rem; color: var(--celestial-cyan); font-weight: 600;">Observatory Telemetry</div>
        <p style="margin: 6px 0 0; font-size: 0.88rem; color: rgba(243,246,255,0.82); line-height: 1.5;">
          ${completedCount}/5 Celestial Chambers Restored · Unstable stone tiles collapse exactly 2.0s after contact.
        </p>
      </aside>
    `;

    wrapper.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'new-game') this.callbacks.onStartLevel(1);
      if (action === 'continue') this.callbacks.onStartLevel(this.engine.state.unlockedLevel || 1);
      if (action === 'levels') this.callbacks.onOpenLevels();
      if (action === 'leaderboard') this.callbacks.onOpenLeaderboard();
      if (action === 'how-to-play') this.callbacks.onOpenHowToPlay();
      if (action === 'settings') this.callbacks.onOpenSettings();
      if (action === 'credits') this.callbacks.onOpenCredits();
      if (action === 'auth') this.callbacks.onOpenAuth();
      if (action === 'logout') this.callbacks.onLogout();
    });

    this.el = wrapper;
    UIAnimations.revealPanel(wrapper.querySelector('.menu-rail'));
    wrapper.querySelector('nav .btn')?.focus();
    return wrapper;
  }
}
