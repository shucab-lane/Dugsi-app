import { signOut } from '../auth.js';

class AppNav extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      nav {
        background: #1b4332;
        color: #ffffff;
        padding: 0 1.5rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: 56px;
        position: sticky;
        top: 0;
        z-index: 50;
        box-shadow: 0 2px 8px rgba(0,0,0,.2);
      }
      .logo {
        font-size: 1.25rem;
        font-weight: 700;
        color: #d8f3dc;
        text-decoration: none;
        letter-spacing: -.3px;
      }
      .links {
        display: flex;
        align-items: center;
        gap: .25rem;
      }
      a, button {
        color: #d8f3dc;
        background: none;
        border: none;
        text-decoration: none;
        font-size: .88rem;
        font-weight: 500;
        padding: .4rem .75rem;
        border-radius: 6px;
        cursor: pointer;
        font-family: inherit;
        transition: background .15s;
      }
      a:hover, button:hover {
        background: rgba(255,255,255,.12);
      }
      a.active {
        background: rgba(255,255,255,.18);
        color: #ffffff;
      }
      .signout {
        color: #fca5a5;
        margin-left: .5rem;
      }
      .signout:hover { background: rgba(239,68,68,.2); }
    `;

    this.shadowRoot.innerHTML = `
      <nav>
        <a class="logo" href="dashboard.html">Dugsi</a>
        <div class="links">
          <a href="dashboard.html" data-page="dashboard">Dashboard</a>
          <a href="students.html"  data-page="students">Students</a>
          <button class="signout" id="signout-btn">Sign out</button>
        </div>
      </nav>
    `;

    this.shadowRoot.appendChild(style);
  }

  connectedCallback() {
    // Highlight the active link
    const page = this.getAttribute('page');
    if (page) {
      const link = this.shadowRoot.querySelector(`[data-page="${page}"]`);
      if (link) link.classList.add('active');
    }

    this.shadowRoot.getElementById('signout-btn').addEventListener('click', async () => {
      await signOut();
    });
  }
}

customElements.define('app-nav', AppNav);
