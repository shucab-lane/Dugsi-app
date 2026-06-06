import { requireTeacher } from '../auth.js';
import { supabase, ghostClient } from '../supabase.js';
import '../components/student-card.js';

const studentListEl   = document.getElementById('student-list');
const modalBackdrop   = document.getElementById('modal-backdrop');
const addForm         = document.getElementById('add-form');
const modalMsgEl      = document.getElementById('modal-message');
const submitBtn       = document.getElementById('submit-btn');

let teacherProfile = null;
let students = [];

async function init() {
  const auth = await requireTeacher();
  if (!auth) return;
  teacherProfile = auth.profile;

  document.getElementById('add-btn').addEventListener('click', openModal);
  document.getElementById('cancel-btn').addEventListener('click', closeModal);
  addForm.addEventListener('submit', handleAddStudent);

  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  await loadStudents();
}

async function loadStudents() {
  studentListEl.innerHTML = '<div class="loading-wrapper"><div class="spinner"></div></div>';

  const [studentsRes, mistakesRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, parent_name, current_surah, current_ayah, quran_direction')
      .eq('teacher_id', teacherProfile.id)
      .eq('role', 'student')
      .order('full_name'),

    supabase
      .from('mistakes')
      .select('id, student_id')
      .eq('teacher_id', teacherProfile.id)
      .is('resolved_at', null),
  ]);

  students = studentsRes.data || [];
  const mistakes = mistakesRes.data || [];

  const mistakesByStudent = {};
  mistakes.forEach(m => {
    mistakesByStudent[m.student_id] = (mistakesByStudent[m.student_id] || 0) + 1;
  });

  if (students.length === 0) {
    studentListEl.innerHTML = `
      <div class="empty-state">
        <h3>No students yet</h3>
        <p>Click "Add student" to get started.</p>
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

function openModal() {
  modalBackdrop.style.display = 'flex';
  modalMsgEl.className = 'message';
  addForm.reset();
}

function closeModal() {
  modalBackdrop.style.display = 'none';
}

function showModalError(msg) {
  modalMsgEl.className = 'message error';
  modalMsgEl.textContent = msg;
}

async function handleAddStudent(e) {
  e.preventDefault();
  modalMsgEl.className = 'message';
  submitBtn.disabled = true;
  submitBtn.textContent = 'Adding…';

  const name      = document.getElementById('s-name').value.trim();
  const email     = document.getElementById('s-email').value.trim();
  const password  = document.getElementById('s-password').value.trim();
  const parent    = document.getElementById('s-parent').value.trim();
  const contact   = document.getElementById('s-contact').value.trim();
  const emergency = document.getElementById('s-emergency').value.trim();
  const allergies = document.getElementById('s-allergies').value.trim();
  const rateRaw   = parseFloat(document.getElementById('s-rate').value) || 0;
  const rateCents = Math.round(rateRaw * 100);

  // 1. Create auth account using ghost client so teacher stays logged in
  const { data, error: signupError } = await ghostClient.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name:  name,
        teacher_id: teacherProfile.id,
      },
    },
  });

  if (signupError) {
    showModalError(signupError.message);
    submitBtn.disabled = false;
    submitBtn.textContent = 'Add student';
    return;
  }

  const newUserId = data.user?.id;
  if (!newUserId) {
    showModalError('Failed to get new user ID. Try again.');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Add student';
    return;
  }

  // 2. Update the profile with extra info (trigger already created the row)
  // Small delay to let the trigger fire
  await new Promise(r => setTimeout(r, 800));

  const { error: updateError } = await supabase
    .from('profiles')
    .update({
      parent_name:        parent,
      contact_number:     contact,
      emergency_number:   emergency,
      allergies:          allergies,
      monthly_rate_cents: rateCents,
    })
    .eq('id', newUserId);

  if (updateError) {
    showModalError('Student created but profile update failed: ' + updateError.message);
  }

  closeModal();
  await loadStudents();

  submitBtn.disabled = false;
  submitBtn.textContent = 'Add student';
}

init();
