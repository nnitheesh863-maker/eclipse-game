import { UIAnimations } from '../animations/UIAnimations.js';

const SLIDES = [
  {
    step: 'Step 1 of 4',
    title: 'Scan Reference Stars',
    accent: '#54E6FF',
    summary:
      'Look up at the observatory dome and press F (or tap Scan) to lock onto each glowing reference star. Golden constellation lines will link them and compute your target bearing.',
    controls: 'Desktop: Press F  |  Mobile: Tap Scan',
    svg: `
      <svg viewBox="0 0 360 190" class="guide-svg" aria-hidden="true">
        <defs>
          <radialGradient id="skyGrad1" cx="50%" cy="40%" r="70%">
            <stop offset="0%" stop-color="#281b4d"/>
            <stop offset="100%" stop-color="#071022"/>
          </radialGradient>
        </defs>
        <rect width="360" height="190" rx="12" fill="url(#skyGrad1)"/>
        <path d="M 30 165 Q 180 128 330 165" stroke="#c8a45c" stroke-width="2.5" fill="#131c30"/>
        <line x1="90" y1="62" x2="185" y2="34" stroke="#d7b56d" stroke-width="2" stroke-dasharray="5 4"/>
        <line x1="185" y1="34" x2="274" y2="74" stroke="#d7b56d" stroke-width="2" stroke-dasharray="5 4"/>
        <line x1="274" y1="74" x2="90" y2="62" stroke="#d7b56d" stroke-width="1.5" opacity="0.6"/>
        <line x1="130" y1="145" x2="185" y2="34" stroke="#54e6ff" stroke-width="1.8" opacity="0.55"/>
        <circle cx="90" cy="62" r="12" fill="none" stroke="#35d6b4" stroke-width="2"/>
        <polygon points="90,53 95,62 90,71 85,62" fill="#35d6b4"/>
        <circle cx="185" cy="34" r="14" fill="none" stroke="#54e6ff" stroke-width="2" class="svg-pulse"/>
        <polygon points="185,23 191,34 185,45 179,34" fill="#54e6ff"/>
        <circle cx="274" cy="74" r="12" fill="none" stroke="#ffb547" stroke-width="2"/>
        <polygon points="274,65 279,74 274,83 269,74" fill="#ffb547"/>
        <rect x="122" y="132" width="16" height="22" rx="3" fill="#c8a45c"/>
        <text x="180" y="176" text-anchor="middle" fill="#f3f6ff" font-size="12" font-weight="600">3 / 3 Stars Linked -> Target Bearing Ready</text>
      </svg>
    `,
  },
  {
    step: 'Step 2 of 4',
    title: 'Survive Collapsing Tiles & Penumbras',
    accent: '#FFB547',
    summary:
      'Dark basalt bridge tiles crack and crumble exactly 2.0 seconds after you step on them. Avoid lingering inside sweeping violet solar penumbra zones!',
    controls: 'Move: WASD / Joystick  |  Jump: Space / Jump  |  Sprint: Shift',
    svg: `
      <svg viewBox="0 0 360 190" class="guide-svg" aria-hidden="true">
        <rect width="360" height="190" rx="12" fill="#091122"/>
        <ellipse cx="262" cy="95" rx="52" ry="34" fill="#6037a6" opacity="0.48"/>
        <ellipse cx="262" cy="95" rx="52" ry="34" fill="none" stroke="#b97cff" stroke-width="2" stroke-dasharray="6 4"/>
        <rect x="34" y="74" width="60" height="44" rx="6" fill="#1b263d" stroke="#54e6ff" stroke-width="2"/>
        <text x="64" y="100" text-anchor="middle" fill="#54e6ff" font-size="11" font-weight="700">0.0s Safe</text>
        <rect x="112" y="74" width="60" height="44" rx="6" fill="#3a231c" stroke="#ffb547" stroke-width="2"/>
        <path d="M 122 82 L 145 97 L 164 111" stroke="#ff5e4d" stroke-width="2.4" fill="none"/>
        <text x="142" y="100" text-anchor="middle" fill="#ffb547" font-size="11" font-weight="700">1.0s Crack</text>
        <rect x="190" y="92" width="56" height="38" rx="6" fill="#461622" stroke="#ff4e5b" stroke-width="2" transform="rotate(14 218 111)"/>
        <text x="218" y="148" text-anchor="middle" fill="#ff4e5b" font-size="11" font-weight="700">2.0s Collapse!</text>
        <text x="268" y="99" text-anchor="middle" fill="#f3f6ff" font-size="11" font-weight="600">Penumbra</text>
        <text x="180" y="176" text-anchor="middle" fill="#e8d4a8" font-size="12">Keep moving across unstable tiles &amp; dodge eclipse shadows</text>
      </svg>
    `,
  },
  {
    step: 'Step 3 of 4',
    title: 'Align the Umbra-Penumbra Astrolabe',
    accent: '#D7B56D',
    summary:
      'Approach the glowing Astrolabe and press E (or tap Use). Steer Azimuth (A/D) and Elevation (W/S) until the dark Umbra shadow centers inside the golden target ring, then Confirm!',
    controls: 'Interact: E  |  Rotate: A/D & W/S  |  Lock: Enter',
    svg: `
      <svg viewBox="0 0 360 190" class="guide-svg" aria-hidden="true">
        <rect width="360" height="190" rx="12" fill="#0a1224"/>
        <circle cx="115" cy="94" r="52" fill="none" stroke="#c8a45c" stroke-width="4"/>
        <circle cx="115" cy="94" r="36" fill="none" stroke="#54e6ff" stroke-width="2.5" stroke-dasharray="8 4"/>
        <circle cx="115" cy="94" r="14" fill="#ffb547" opacity="0.88"/>
        <path d="M 185 94 L 222 94" stroke="#54e6ff" stroke-width="2.5"/>
        <polygon points="222,88 234,94 222,100" fill="#54e6ff"/>
        <circle cx="275" cy="94" r="38" fill="#6037a6" opacity="0.45"/>
        <circle cx="275" cy="94" r="22" fill="#050812" stroke="#35d6b4" stroke-width="3"/>
        <circle cx="275" cy="94" r="28" fill="none" stroke="#ffb547" stroke-width="2" stroke-dasharray="4 3"/>
        <text x="115" y="168" text-anchor="middle" fill="#d7b56d" font-size="11.5" font-weight="600">Rotate Brass Rings</text>
        <text x="275" y="168" text-anchor="middle" fill="#35d6b4" font-size="11.5" font-weight="600">Center Umbra -> Confirm</text>
      </svg>
    `,
  },
  {
    step: 'Step 4 of 4',
    title: 'Ignite the Beacon Before Dawn',
    accent: '#35D6B4',
    summary:
      'Once all Astrolabes emit emerald energy pillars into the dome, follow the glowing conduit path to the final Celestial Beacon and press E before the Dawn Countdown reaches 00:00!',
    controls: 'Activate Beacon: E / Use  |  Bonus: Collect floating Starlight Shards (+250)',
    svg: `
      <svg viewBox="0 0 360 190" class="guide-svg" aria-hidden="true">
        <rect width="360" height="190" rx="12" fill="#081326"/>
        <rect x="166" y="16" width="28" height="128" fill="#35d6b4" opacity="0.22"/>
        <line x1="180" y1="16" x2="180" y2="144" stroke="#54e6ff" stroke-width="3"/>
        <ellipse cx="180" cy="144" rx="58" ry="16" fill="#18253d" stroke="#35d6b4" stroke-width="2.5"/>
        <polygon points="180,72 198,96 180,120 162,96" fill="#35d6b4" stroke="#f3f6ff" stroke-width="1.5"/>
        <circle cx="180" cy="96" r="30" fill="none" stroke="#d7b56d" stroke-width="2" stroke-dasharray="6 4"/>
        <text x="180" y="176" text-anchor="middle" fill="#35d6b4" font-size="12" font-weight="700">Press E at Beacon -> Level Complete!</text>
      </svg>
    `,
  },
];

export class GuideModal {
  constructor({ onComplete, buttonLabel = 'Start Mission' }) {
    this.onComplete = onComplete;
    this.buttonLabel = buttonLabel;
    this.index = 0;
  }

  render() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    const draw = () => {
      const slide = SLIDES[this.index];
      const isLast = this.index === SLIDES.length - 1;
      overlay.innerHTML = `
        <div class="modal-panel guide-panel" role="dialog" aria-modal="true" aria-label="Visual Game Guide">
          <div class="modal-header">
            <div>
              <div class="mono-readout" style="font-size:0.78rem; color:${slide.accent}; font-weight:700;">${slide.step}</div>
              <h2 class="display-title">${slide.title}</h2>
            </div>
            <button class="btn" data-action="skip">Skip</button>
          </div>

          <div class="guide-visual-frame">${slide.svg}</div>

          <p class="guide-summary">${slide.summary}</p>
          <div class="guide-controls-pill mono-readout">${slide.controls}</div>

          <div class="guide-dots" aria-hidden="true">
            ${SLIDES.map((_, i) => `<span class="guide-dot ${i === this.index ? 'is-active' : ''}"></span>`).join('')}
          </div>

          <div class="guide-footer">
            <button class="btn" data-action="prev" ${this.index === 0 ? 'disabled' : ''}>Previous</button>
            ${
              isLast
                ? `<button class="btn btn-primary" data-action="finish">${this.buttonLabel}</button>`
                : `<button class="btn btn-primary" data-action="next">Next Visual Step</button>`
            }
          </div>
        </div>
      `;
    };

    draw();

    overlay.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'prev' && this.index > 0) {
        this.index -= 1;
        draw();
      } else if (action === 'next' && this.index < SLIDES.length - 1) {
        this.index += 1;
        draw();
      } else if (action === 'finish' || action === 'skip') {
        this.onComplete?.();
      }
    });

    UIAnimations.revealPanel(overlay.querySelector('.modal-panel'));
    overlay.querySelector('[data-action="next"], [data-action="finish"]')?.focus();
    return overlay;
  }
}
