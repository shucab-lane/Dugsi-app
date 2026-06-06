import { calcProgress, getSurah, TOTAL_AYAHS } from '../quran.js';

class ProgressBar extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      .wrapper {
        background: #f3f4f6;
        border-radius: 999px;
        height: 10px;
        overflow: hidden;
        position: relative;
      }
      .fill {
        height: 100%;
        background: linear-gradient(90deg, #2d6a4f, #52b788);
        border-radius: 999px;
        transition: width .4s ease;
        min-width: 2px;
      }
      .label {
        display: flex;
        justify-content: space-between;
        font-size: .8rem;
        color: #6b7280;
        margin-bottom: .35rem;
      }
      .label .surah-name {
        font-weight: 600;
        color: #2d6a4f;
      }
    `;

    this.shadowRoot.innerHTML = `
      <div class="label">
        <span class="surah-name"></span>
        <span class="pct"></span>
      </div>
      <div class="wrapper">
        <div class="fill"></div>
      </div>
    `;

    this.shadowRoot.appendChild(style);
  }

  static get observedAttributes() {
    return ['surah', 'ayah', 'direction'];
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue) this.render();
  }

  render() {
    const surahNum  = parseInt(this.getAttribute('surah'))     || 0;
    const ayahNum   = parseInt(this.getAttribute('ayah'))      || 0;
    const direction = this.getAttribute('direction') || 'fatiha_down';

    const memorized = calcProgress(surahNum, direction);
    const pct       = surahNum ? Math.min(100, (memorized / TOTAL_AYAHS) * 100) : 0;
    const surah     = getSurah(surahNum);

    this.shadowRoot.querySelector('.fill').style.width        = `${pct.toFixed(1)}%`;
    this.shadowRoot.querySelector('.pct').textContent          = `${pct.toFixed(1)}%`;
    this.shadowRoot.querySelector('.surah-name').textContent   =
      surah ? `${surah.name} (${surah.arabic})` : 'Not started';
  }
}

customElements.define('progress-bar', ProgressBar);
