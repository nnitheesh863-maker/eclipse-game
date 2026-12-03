import './styles/main.css';
import './styles/menu.css';
import './styles/hud.css';
import './styles/responsive.css';

import { GameEngine } from './game/GameEngine.js';
import { MainMenu } from './ui/MainMenu.js';
import { GameHUD } from './ui/GameHUD.js';
import { PauseMenu } from './ui/PauseMenu.js';
import { LevelSelection } from './ui/LevelSelection.js';
import { VictoryScreen } from './ui/VictoryScreen.js';
import { DefeatScreen } from './ui/DefeatScreen.js';
import { Settings } from './ui/Settings.js';
import { GuideModal } from './ui/GuideModal.js';
import { AuthModal } from './ui/AuthModal.js';
import { LeaderboardModal } from './ui/LeaderboardModal.js';
import { UIAnimations } from './animations/UIAnimations.js';
import { api } from './services/api.js';
import { auth } from './services/auth.js';
import { socketService } from './services/socket.js';

const uiRoot = document.getElementById('ui-root');
const canvasContainer = document.getElementById('canvas-container');
const loadingOverlay = document.getElementById('loading-overlay');
const loadingBar = document.getElementById('loading-bar-fill');
const loadingStatus = document.getElementById('loading-status');
const toastContainer = document.getElementById('toast-container');

function showToast({ title, detail = '', tone = 'cyan' }) {
  const el = document.createElement('div');
  el.className = `game-toast tone-${tone}`;
  el.innerHTML = `
    <div class="game-toast-title">${title}</div>
    ${detail ? `<div class="game-toast-detail">${detail}</div>` : ''}
  `;
  toastContainer.appendChild(el);
  UIAnimations.pulseToast(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
    setTimeout(() => el.remove(), 260);
  }, 3200);
}

loadingBar.style.width = '45%';
loadingStatus.textContent = 'Constructing Celestial Observatory...';

const engine = new GameEngine(canvasContainer, { api, auth, socketService });

if (!engine.webglSupported) {
  loadingStatus.textContent = 'WebGL is unavailable in this browser. Enable hardware acceleration to play.';
} else {
  loadingBar.style.width = '100%';
  loadingStatus.textContent = 'Observatory Calibrated';
  setTimeout(() => loadingOverlay.classList.add('is-hidden'), 260);
}

// Screen Stack Management
let activeHud = null;
let activeModal = null;

function clearModal() {
  if (activeModal) {
    activeModal.remove();
    activeModal = null;
  }
}

function clearHud() {
  if (activeHud) {
    activeHud.destroy();
    activeHud = null;
  }
}

function showMainMenu() {
  clearModal();
  clearHud();
  uiRoot.innerHTML = '';
  const menu = new MainMenu({
    engine,
    auth,
    callbacks: {
      onStartLevel: (id) => {
        // Teach visually with graphics first when starting Level 1
        try {
          if (id === 1 && !localStorage.getItem('eclipse_astrolabe_seen_guide')) {
            openVisualGuide(() => {
              localStorage.setItem('eclipse_astrolabe_seen_guide', '1');
              launchLevel(1);
            }, 'Start Level 1');
            return;
          }
        } catch {
          // Ignore storage failure
        }
        launchLevel(id);
      },
      onOpenLevels: () => openLevelSelection(),
      onOpenLeaderboard: () => openLeaderboard(),
      onOpenHowToPlay: () => openVisualGuide(() => {}, 'Got It'),
      onOpenSettings: () => openSettings('settings'),
      onOpenCredits: () => openSettings('credits'),
      onOpenAuth: () => openAuthModal(),
      onLogout: async () => {
        await auth.logout();
        showToast({ title: 'Signed Out', detail: 'Playing in local explorer mode.' });
        showMainMenu();
      },
    },
  });
  uiRoot.appendChild(menu.render());
}

function launchLevel(levelId) {
  clearModal();
  clearHud();
  uiRoot.innerHTML = '';
  activeHud = new GameHUD({
    engine,
    onPause: () => {
      engine.pauseGame();
      openPauseMenu();
    },
    onShowGuide: () => {
      engine.pauseGame();
      openVisualGuide(() => engine.resumeGame(), 'Resume Mission');
    },
  });
  uiRoot.appendChild(activeHud.render());
  engine.startLevel(levelId);
  socketService.emitSessionStatus({ levelId, status: 'active' });
}

function openVisualGuide(onDone, buttonLabel = 'Start Game') {
  clearModal();
  const guide = new GuideModal({
    buttonLabel,
    onComplete: () => {
      clearModal();
      onDone?.();
    },
  });
  activeModal = guide.render();
  uiRoot.appendChild(activeModal);
}

function openPauseMenu() {
  clearModal();
  const pause = new PauseMenu({
    callbacks: {
      onResume: () => {
        clearModal();
        engine.resumeGame();
      },
      onRestart: () => launchLevel(engine.state.levelId),
      onSettings: () => openSettings('settings', () => openPauseMenu()),
      onControls: () => openSettings('how-to-play', () => openPauseMenu()),
      onMainMenu: () => {
        engine.returnToMenu();
        showMainMenu();
      },
    },
  });
  activeModal = pause.render();
  uiRoot.appendChild(activeModal);
}

function openLevelSelection() {
  clearModal();
  const modal = new LevelSelection({
    state: engine.state,
    onSelectLevel: (id) => launchLevel(id),
    onClose: () => clearModal(),
  });
  activeModal = modal.render();
  uiRoot.appendChild(activeModal);
}

function openSettings(tab = 'settings', onBack = null) {
  clearModal();
  const modal = new Settings({
    engine,
    initialTab: tab,
    onClose: () => {
      clearModal();
      onBack?.();
    },
  });
  activeModal = modal.render();
  uiRoot.appendChild(activeModal);
}

function openAuthModal() {
  clearModal();
  const modal = new AuthModal({
    auth,
    onSuccess: async () => {
      clearModal();
      showToast({ title: 'Signed In', detail: `Welcome back, ${auth.getUser()?.username}` });
      await syncRemoteProgress();
      showMainMenu();
    },
    onClose: () => clearModal(),
  });
  activeModal = modal.render();
  uiRoot.appendChild(activeModal);
}

function openLeaderboard() {
  clearModal();
  const modal = new LeaderboardModal({
    api,
    socketService,
    onClose: () => clearModal(),
  });
  activeModal = modal.render();
  uiRoot.appendChild(activeModal);
}

async function syncRemoteProgress() {
  if (!auth.isAuthenticated()) return;
  try {
    const profileRes = await api.getProfile();
    if (profileRes?.progress) {
      let maxUnlocked = engine.state.unlockedLevel || 1;
      for (const p of profileRes.progress) {
        engine.state.completedLevels[p.levelId] = {
          completed: p.completed,
          bestScore: p.bestScore,
          bestCompletionTime: p.bestCompletionTime,
          alignmentAccuracy: p.alignmentAccuracy,
          starsEarned: p.starsEarned,
        };
        if (p.unlocked) maxUnlocked = Math.max(maxUnlocked, p.levelId);
        if (p.completed) maxUnlocked = Math.max(maxUnlocked, Math.min(5, p.levelId + 1));
      }
      engine.state.unlockedLevel = maxUnlocked;
      engine._saveLocalProgress();
    }
  } catch {
    // Offline fallback remains active
  }
}

// Engine event bindings
engine.state.on('toast', showToast);
engine.state.on('stateChange', (s) => {
  if (s.screen === 'paused' && !activeModal) {
    openPauseMenu();
  }
});

engine.state.on('victory', (result) => {
  clearModal();
  socketService.emitSessionStatus({ levelId: result.levelId, status: 'completed', score: result.score });
  const modal = new VictoryScreen({
    result,
    onNextLevel: (nextId) => launchLevel(nextId),
    onReplay: (id) => launchLevel(id),
    onMainMenu: () => {
      engine.returnToMenu();
      showMainMenu();
    },
  });
  activeModal = modal.render();
  uiRoot.appendChild(activeModal);
});

engine.state.on('defeat', (payload) => {
  clearModal();
  socketService.emitSessionStatus({ levelId: payload.levelId, status: 'failed' });
  const modal = new DefeatScreen({
    payload,
    onRetry: (id) => launchLevel(id),
    onLevelSelect: () => {
      engine.returnToMenu();
      showMainMenu();
      openLevelSelection();
    },
    onMainMenu: () => {
      engine.returnToMenu();
      showMainMenu();
    },
  });
  activeModal = modal.render();
  uiRoot.appendChild(activeModal);
});

socketService.on('achievement:unlocked', (ach) => {
  showToast({ title: `Achievement Unlocked: ${ach.name}`, detail: ach.description, tone: 'teal' });
});

// Boot
socketService.connect();
syncRemoteProgress().finally(() => {
  showMainMenu();
});
