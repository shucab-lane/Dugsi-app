import './progress-bar.js';

class StudentCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      .card {
        background: #ffffff;
        border-radius: 10px;
        box-shadow: 0 1px 3px rgba(0,0,0,.08);
        padding: 1.1rem 1.25rem;
        display: flex;
        flex-direction: column;
        gap: .65rem;
        cursor: pointer;
        transition: box-shadow .15s, transform .15s;
        text-decoration: none;
        color: inherit;
      }
      .card:hover {
        box-shadow: 0 4px 12px rgba(0,0,0,.12);
        transform: translateY(-1px);
      }
      .top {
        display: flex;
        align-items: center;
        gap: .75rem;
      }
      .avatar {
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background: #d8f3dc;
        color: #1b4332;
        font-weight: 700;
        font-size: 1.1rem;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .name {
        font-weight: 600;
        font-size: 1rem;
        color: #1f2937;
      }
      .meta {
        font-size: .8rem;
        color: #6b7280;
      }
      .badges {
        display: flex;
        gap: .4rem;
        flex-wrap: wrap;
      }
      .badge {
        display: inline-block;
        padding: .15rem .55rem;
        border-radius: 999px;
        font-size: .72rem;
        font-weight: 600;
      }
      .badge-red    { background: #fee2e2; color: #991b1b; }
      .badge-green  { background: #d8f3dc; color: #1b4332; }
      .badge-gray   { background: #f3f4f6; color: #6b7280; }
    `;

    this.shadowRoot.innerHTML = `
      <a class="card" href="">
        <div class="top">
          <div class="avatar"></div>
          <div>
            <div class="name"></div>
            <div class="meta parent"></div>
          </div>
        </div>
        <progress-bar></progress-bar>
        <div class="badges"></div>
      </a>
    `;

    this.shadowRoot.appendChild(style);
  }

  static get observedAttributes() {
    return ['student-id', 'name', 'parent-name', 'surah', 'ayah', 'direction', 'open-mistakes'];
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue) this.render();
  }

  render() {
    const id            = this.getAttribute('student-id') || '';
    const name          = this.getAttribute('name')         || 'Unknown';
    const parentName    = this.getAttribute('parent-name')  || '';
    const surah         = this.getAttribute('surah')        || '0';
    const ayah          = this.getAttribute('ayah')         || '0';
    const direction     = this.getAttribute('direction')    || 'fatiha_down';
    const openMistakes  = parseInt(this.getAttribute('open-mistakes') || '0');

    // Avatar initials
    const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    this.shadowRoot.querySelector('.avatar').textContent = initials;

    this.shadowRoot.querySelector('.name').textContent   = name;
    this.shadowRoot.querySelector('.parent').textContent = parentName ? `Parent: ${parentName}` : '';

    this.shadowRoot.querySelector('a.card').href = `/dugsi/student.html?id=${id}`;

    const pb = this.shadowRoot.querySelector('progress-bar');
    pb.setAttribute('surah',     surah);
    pb.setAttribute('ayah',      ayah);
    pb.setAttribute('direction', direction);

    // Badges
    const badgesEl = this.shadowRoot.querySelector('.badges');
    badgesEl.innerHTML = '';

    if (openMistakes > 0) {
      const b = document.createElement('span');
      b.className = 'badge badge-red';
      b.textContent = `${openMistakes} open mistake${openMistakes > 1 ? 's' : ''}`;
      badgesEl.appendChild(b);
    } else {
      const b = document.createElement('span');
      b.className = 'badge badge-green';
      b.textContent = 'No open mistakes';
      badgesEl.appendChild(b);
    }
  }
}

customElements.define('student-card', StudentCard);
