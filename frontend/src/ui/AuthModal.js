import { UIAnimations } from '../animations/UIAnimations.js';

export class AuthModal {
  constructor({ auth, onSuccess, onClose }) {
    this.auth = auth;
    this.onSuccess = onSuccess;
    this.onClose = onClose;
    this.mode = 'login';
  }

  render() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    const draw = () => {
      const isRegister = this.mode === 'register';
      overlay.innerHTML = `
        <div class="modal-panel narrow" role="dialog" aria-modal="true" aria-label="Observatory Account">
          <div class="modal-header">
            <h2 class="display-title">${isRegister ? 'Register Explorer' : 'Sign In'}</h2>
            <button class="btn" data-action="close">Close</button>
          </div>
          <form class="form-stack" id="auth-form">
            ${
              isRegister
                ? `
              <label class="form-field">
                <span>Username</span>
                <input name="username" type="text" required minlength="3" maxlength="28" placeholder="AstronomerVega" />
              </label>
            `
                : ''
            }
            <label class="form-field">
              <span>Email</span>
              <input name="email" type="email" required placeholder="explorer@observatory.org" />
            </label>
            <label class="form-field">
              <span>Password</span>
              <input name="password" type="password" required minlength="6" placeholder="At least 6 characters" />
            </label>
            <div class="form-error" id="auth-error" hidden></div>
            <button class="btn btn-primary" type="submit">${isRegister ? 'Create Account' : 'Sign In'}</button>
            <button class="btn" type="button" data-action="toggle-mode">
              ${isRegister ? 'Already registered? Sign In' : 'Need an account? Register'}
            </button>
          </form>
        </div>
      `;

      const form = overlay.querySelector('#auth-form');
      const errBox = overlay.querySelector('#auth-error');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errBox.hidden = true;
        const fd = new FormData(form);
        try {
          if (isRegister) {
            await this.auth.register({
              username: fd.get('username'),
              email: fd.get('email'),
              password: fd.get('password'),
            });
          } else {
            await this.auth.login({
              email: fd.get('email'),
              password: fd.get('password'),
            });
          }
          this.onSuccess();
        } catch (err) {
          errBox.textContent = err.message || 'Authentication failed';
          errBox.hidden = false;
        }
      });
    };

    draw();

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-action="close"]')) {
        this.onClose();
        return;
      }
      if (e.target.closest('[data-action="toggle-mode"]')) {
        this.mode = this.mode === 'login' ? 'register' : 'login';
        draw();
      }
    });

    UIAnimations.revealPanel(overlay.querySelector('.modal-panel'));
    return overlay;
  }
}
