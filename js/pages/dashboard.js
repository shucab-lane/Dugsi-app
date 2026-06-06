import { requireTeacher } from '../auth.js';
import { supabase } from '../supabase.js';
import '../components/student-card.js';

const statsEl      = document.getElementById('stats');
const studentListEl = document.getElementById('student-list');
const greetingEl   = document.getElementById('greeting');
const subheadingEl = document.getElementById('subheading');

async function init() {
  const auth = await requireTeacher();
  if (!auth) return;

  const { profile } = auth;
  const firstName = profile.full_name.split(' ')[0];
  greetingEl.textContent  = `Welcome back, ${firstName}`;
  subheadingEl.textContent = new Date().toLocaleDateString('en-CA', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const now   = new Date();
  const month = now.getMonth() + 1;
  const year  = now.getFullYear();

  // Fetch everything in parallel
  const [studentsRes, mistakesRes, paymentsRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, parent_name, current_surah, current_ayah, quran_direction')
      .eq('teacher_id', profile.id)
      .eq('role', 'student')
      .order('full_name'),

    supabase
      .from('mistakes')
      .select('id, student_id')
      .eq('teacher_id', profile.id)
      .is('resolved_at', null),

    supabase
      .from('payments')
      .select('id, student_id, status')
      .eq('teacher_id', profile.id)
      .eq('month', month)
      .eq('year', year),
  ]);

  const students = studentsRes.data  || [];
  const mistakes = mistakesRes.data  || [];
  const payments = paymentsRes.data  || [];

  // Build lookup maps for O(1) access
  const mistakesByStudent = {};
  mistakes.forEach(m => {
    mistakesByStudent[m.student_id] = (mistakesByStudent[m.student_id] || 0) + 1;
  });

  const paidThisMonth = payments.filter(p => p.status === 'paid').length;

  // Render stats
  statsEl.innerHTML = `
    <div class="stat-card">
      <div class="stat-number">${students.length}</div>
      <div class="stat-label">Total students</div>
    </div>
    <div class="stat-card">
      <div class="stat-number" style="color:var(--red)">${mistakes.length}</div>
      <div class="stat-label">Open mistakes</div>
    </div>
    <div class="stat-card">
      <div class="stat-number">${paidThisMonth} / ${students.length}</div>
      <div class="stat-label">Paid this month</div>
    </div>
  `;

  // Render student cards
  if (students.length === 0) {
    studentListEl.innerHTML = `
      <div class="empty-state">
        <h3>No students yet</h3>
        <p><a href="students.html" style="color:var(--green)">Add your first student →</a></p>
      </div>
    `;
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'card-grid';

  students.forEach(s => {
    const card = document.createElement('student-card');
    card.setAttribute('student-id',    s.id);
    card.setAttribute('name',          s.full_name);
    card.setAttribute('parent-name',   s.parent_name || '');
    card.setAttribute('surah',         s.current_surah  || '0');
    card.setAttribute('ayah',          s.current_ayah   || '0');
    card.setAttribute('direction',     s.quran_direction || 'fatiha_down');
    card.setAttribute('open-mistakes', String(mistakesByStudent[s.id] || 0));
    grid.appendChild(card);
  });

  studentListEl.innerHTML = '';
  studentListEl.appendChild(grid);
}

init();
