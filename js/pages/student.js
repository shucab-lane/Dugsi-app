import { requireTeacher } from '../auth.js';
import { supabase } from '../supabase.js';
import { getSurah, SURAHS } from '../quran.js';
import '../components/progress-bar.js';

const pageContent = document.getElementById('page-content');

// Get student id from URL ?id=...
const params     = new URLSearchParams(window.location.search);
const studentId  = params.get('id');

let teacherProfile = null;
let studentProfile = null;
let mistakes       = [];

async function init() {
  if (!studentId) {
    window.location.href = '/dugsi/students.html';
    return;
  }

  const auth = await requireTeacher();
  if (!auth) return;
  teacherProfile = auth.profile;

  // Load student + open mistakes in parallel
  const [profileRes, mistakesRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('*')
      .eq('id', studentId)
      .eq('teacher_id', teacherProfile.id)  // security: only own students
      .single(),

    supabase
      .from('mistakes')
      .select('*')
      .eq('student_id', studentId)
      .is('resolved_at', null)
      .order('created_at', { ascending: false }),
  ]);

  if (profileRes.error || !profileRes.data) {
    pageContent.innerHTML = `
      <div class="empty-state">
        <h3>Student not found</h3>
        <p><a href="students.html">← Back to students</a></p>
      </div>
    `;
    return;
  }

  studentProfile = profileRes.data;
  mistakes       = mistakesRes.data || [];

  renderPage();
  setupModals();
}

function renderPage() {
  const s       = studentProfile;
  const surah   = getSurah(s.current_surah);
  const rateDollars = s.monthly_rate_cents ? (s.monthly_rate_cents / 100).toFixed(2) : '—';

  pageContent.innerHTML = `
    <div class="page-header" style="margin-bottom:1.5rem;">
      <div>
        <h1 id="student-name">${s.full_name}</h1>
        <p style="color:var(--gray-600); margin-top:.2rem;">Student detail</p>
      </div>
      <div style="display:flex; gap:.5rem;">
        <button class="btn btn-secondary" id="edit-info-btn">Edit info</button>
        <button class="btn btn-secondary" id="quran-pos-btn">Update Quran position</button>
        <button class="btn btn-primary"   id="log-mistake-btn">+ Log mistake</button>
      </div>
    </div>

    <!-- Two-column layout -->
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:1.25rem; align-items:start;">

      <!-- Left: Info card -->
      <div class="card" id="info-card">
        <h3 style="margin-bottom:1rem;">Student info</h3>
        <table>
          <tr><td style="color:var(--gray-600); width:40%;">Parent</td>
              <td id="td-parent">${s.parent_name || '—'}</td></tr>
          <tr><td style="color:var(--gray-600);">Contact</td>
              <td id="td-contact">${s.contact_number || '—'}</td></tr>
          <tr><td style="color:var(--gray-600);">Emergency</td>
              <td id="td-emergency">${s.emergency_number || '—'}</td></tr>
          <tr><td style="color:var(--gray-600);">Allergies</td>
              <td id="td-allergies">${s.allergies || '—'}</td></tr>
          <tr><td style="color:var(--gray-600);">Monthly rate</td>
              <td id="td-rate">$${rateDollars}</td></tr>
        </table>
      </div>

      <!-- Right: Quran progress -->
      <div class="card">
        <h3 style="margin-bottom:1rem;">Quran progress</h3>
        <progress-bar
          id="quran-pb"
          surah="${s.current_surah || 0}"
          ayah="${s.current_ayah || 0}"
          direction="${s.quran_direction || 'fatiha_down'}">
        </progress-bar>
        <div style="margin-top:1rem; font-size:.88rem; color:var(--gray-600);">
          <div>Current surah: <strong>${surah ? `${surah.number}. ${surah.name} (${surah.arabic})` : 'Not set'}</strong></div>
          <div>Current ayah: <strong>${s.current_ayah || '—'}</strong></div>
        </div>
      </div>
    </div>

    <!-- Mistakes section -->
    <div style="margin-top:1.5rem;">
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:1rem;">
        <p class="section-title">Open mistakes (${mistakes.length})</p>
      </div>
      <div id="mistakes-list"></div>
    </div>
  `;

  renderMistakes();
}

function renderMistakes() {
  const el = document.getElementById('mistakes-list');
  if (!el) return;

  if (mistakes.length === 0) {
    el.innerHTML = `
      <div class="empty-state">
        <h3>No open mistakes</h3>
        <p>Great work — nothing flagged.</p>
      </div>
    `;
    return;
  }

  el.innerHTML = '';
  const card = document.createElement('div');
  card.className = 'card';
  card.style.padding = '0';

  const table = document.createElement('table');
  table.innerHTML = `
    <thead>
      <tr>
        <th>Surah</th>
        <th>Ayah</th>
        <th>Note</th>
        <th>Date</th>
        <th></th>
      </tr>
    </thead>
    <tbody id="mistakes-tbody"></tbody>
  `;
  card.appendChild(table);
  el.appendChild(card);

  const tbody = document.getElementById('mistakes-tbody');

  mistakes.forEach(m => {
    const surah = getSurah(m.surah_number);
    const date  = new Date(m.created_at).toLocaleDateString('en-CA');
    const tr    = document.createElement('tr');
    tr.dataset.id = m.id;

    tr.innerHTML = `
      <td>${m.surah_number}. ${surah?.name || ''}</td>
      <td>${m.ayah_number}</td>
      <td>${m.note}</td>
      <td style="color:var(--gray-600); font-size:.85rem;">${date}</td>
      <td>
        <button class="btn btn-sm btn-secondary resolve-btn" data-id="${m.id}">Resolve</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Resolve buttons
  tbody.addEventListener('click', async (e) => {
    const btn = e.target.closest('.resolve-btn');
    if (!btn) return;

    btn.disabled = true;
    btn.textContent = '…';

    const { error } = await supabase
      .from('mistakes')
      .update({ resolved_at: new Date().toISOString() })
      .eq('id', btn.dataset.id);

    if (error) {
      btn.disabled = false;
      btn.textContent = 'Resolve';
      alert('Error: ' + error.message);
      return;
    }

    // Remove from list and re-render
    mistakes = mistakes.filter(m => m.id !== btn.dataset.id);
    renderMistakes();

    // Update section title
    const title = document.querySelector('.section-title');
    if (title) title.textContent = `Open mistakes (${mistakes.length})`;
  });
}

function setupModals() {
  // ---- Edit Info Modal ----
  document.getElementById('edit-info-btn').addEventListener('click', () => {
    document.getElementById('e-parent').value    = studentProfile.parent_name    || '';
    document.getElementById('e-contact').value   = studentProfile.contact_number || '';
    document.getElementById('e-emergency').value = studentProfile.emergency_number || '';
    document.getElementById('e-allergies').value = studentProfile.allergies       || '';
    document.getElementById('e-rate').value      = studentProfile.monthly_rate_cents
      ? (studentProfile.monthly_rate_cents / 100).toFixed(2) : '';
    document.getElementById('edit-modal').style.display = 'flex';
  });

  document.getElementById('edit-cancel').addEventListener('click', () => {
    document.getElementById('edit-modal').style.display = 'none';
  });

  document.getElementById('edit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('edit-message');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving…';

    const rateCents = Math.round((parseFloat(document.getElementById('e-rate').value) || 0) * 100);

    const updates = {
      parent_name:        document.getElementById('e-parent').value.trim(),
      contact_number:     document.getElementById('e-contact').value.trim(),
      emergency_number:   document.getElementById('e-emergency').value.trim(),
      allergies:          document.getElementById('e-allergies').value.trim(),
      monthly_rate_cents: rateCents,
    };

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', studentId);

    if (error) {
      msgEl.className = 'message error';
      msgEl.textContent = error.message;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save changes';
      return;
    }

    // Update local state
    Object.assign(studentProfile, updates);

    // Update displayed values
    document.getElementById('td-parent').textContent    = updates.parent_name    || '—';
    document.getElementById('td-contact').textContent   = updates.contact_number || '—';
    document.getElementById('td-emergency').textContent = updates.emergency_number || '—';
    document.getElementById('td-allergies').textContent = updates.allergies       || '—';
    document.getElementById('td-rate').textContent      = `$${(rateCents / 100).toFixed(2)}`;

    document.getElementById('edit-modal').style.display = 'none';
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save changes';
  });

  // ---- Quran Position Modal ----
  document.getElementById('quran-pos-btn').addEventListener('click', () => {
    document.getElementById('q-surah').value = studentProfile.current_surah || '';
    document.getElementById('q-ayah').value  = studentProfile.current_ayah  || '';
    document.getElementById('q-direction').value = studentProfile.quran_direction || 'fatiha_down';
    document.getElementById('quran-modal').style.display = 'flex';
  });

  document.getElementById('quran-cancel').addEventListener('click', () => {
    document.getElementById('quran-modal').style.display = 'none';
  });

  document.getElementById('quran-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('quran-message');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving…';

    const surahNum  = parseInt(document.getElementById('q-surah').value);
    const ayahNum   = parseInt(document.getElementById('q-ayah').value);
    const direction = document.getElementById('q-direction').value;

    // Validate ayah against surah
    const surah = getSurah(surahNum);
    if (!surah) {
      msgEl.className = 'message error';
      msgEl.textContent = 'Invalid surah number.';
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save position';
      return;
    }
    if (ayahNum < 1 || ayahNum > surah.ayahs) {
      msgEl.className = 'message error';
      msgEl.textContent = `${surah.name} has ${surah.ayahs} ayahs. Enter a number between 1 and ${surah.ayahs}.`;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save position';
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        current_surah:    surahNum,
        current_ayah:     ayahNum,
        quran_direction:  direction,
      })
      .eq('id', studentId);

    if (error) {
      msgEl.className = 'message error';
      msgEl.textContent = error.message;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save position';
      return;
    }

    studentProfile.current_surah   = surahNum;
    studentProfile.current_ayah    = ayahNum;
    studentProfile.quran_direction = direction;

    // Update progress bar
    const pb = document.getElementById('quran-pb');
    pb.setAttribute('surah',     surahNum);
    pb.setAttribute('ayah',      ayahNum);
    pb.setAttribute('direction', direction);

    // Update text
    const surahName = `${surah.number}. ${surah.name} (${surah.arabic})`;
    const infoDiv = document.querySelector('.card:last-of-type div[style]');
    document.querySelector('[data-field="surah-display"]')?.remove();

    document.getElementById('quran-modal').style.display = 'none';
    msgEl.className = 'message';
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save position';

    // Refresh the Quran card section text
    const quranCard = pb.closest('.card');
    const metaDiv = quranCard.querySelector('div[style*="margin-top"]');
    if (metaDiv) {
      metaDiv.innerHTML = `
        <div>Current surah: <strong>${surahName}</strong></div>
        <div>Current ayah: <strong>${ayahNum}</strong></div>
      `;
    }
  });

  // ---- Log Mistake Modal ----
  document.getElementById('log-mistake-btn').addEventListener('click', () => {
    document.getElementById('m-surah').value = studentProfile.current_surah || '';
    document.getElementById('m-ayah').value  = studentProfile.current_ayah  || '';
    document.getElementById('m-note').value  = '';
    document.getElementById('mistake-modal').style.display = 'flex';
  });

  document.getElementById('mistake-cancel').addEventListener('click', () => {
    document.getElementById('mistake-modal').style.display = 'none';
  });

  document.getElementById('mistake-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('mistake-message');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging…';

    const surahNum = parseInt(document.getElementById('m-surah').value);
    const ayahNum  = parseInt(document.getElementById('m-ayah').value);
    const note     = document.getElementById('m-note').value.trim();

    const { data, error } = await supabase
      .from('mistakes')
      .insert({
        student_id:   studentId,
        teacher_id:   teacherProfile.id,
        surah_number: surahNum,
        ayah_number:  ayahNum,
        note,
      })
      .select()
      .single();

    if (error) {
      msgEl.className = 'message error';
      msgEl.textContent = error.message;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Log mistake';
      return;
    }

    mistakes.unshift(data);
    renderMistakes();

    const title = document.querySelector('.section-title');
    if (title) title.textContent = `Open mistakes (${mistakes.length})`;

    document.getElementById('mistake-modal').style.display = 'none';
    submitBtn.disabled = false;
    submitBtn.textContent = 'Log mistake';
  });

  // Close modals on backdrop click
  ['edit-modal', 'quran-modal', 'mistake-modal'].forEach(id => {
    document.getElementById(id).addEventListener('click', (e) => {
      if (e.target === document.getElementById(id)) {
        document.getElementById(id).style.display = 'none';
      }
    });
  });
}

init();
