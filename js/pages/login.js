import { supabase } from '../supabase.js';
import { getProfile } from '../auth.js';

const form    = document.getElementById('login-form');
const msgEl   = document.getElementById('message');
const emailEl = document.getElementById('email');
const passEl  = document.getElementById('password');

// If already logged in, go straight to dashboard
supabase.auth.getSession().then(({ data: { session } }) => {
  if (session) window.location.href = '/dugsi/dashboard.html';
});

function showError(msg) {
  msgEl.className = 'message error';
  msgEl.textContent = msg;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  msgEl.className = 'message';
  msgEl.textContent = '';

  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Signing in…';

  const { data, error } = await supabase.auth.signInWithPassword({
    email:    emailEl.value.trim(),
    password: passEl.value,
  });

  if (error) {
    showError(error.message);
    submitBtn.disabled = false;
    submitBtn.textContent = 'Sign in';
    return;
  }

  try {
    const profile = await getProfile(data.user.id);
    if (profile.role === 'student') {
      window.location.href = 'student-dashboard.html';
    } else {
      window.location.href = 'dashboard.html';
    }
  } catch {
    window.location.href = '/dugsi/dashboard.html';
  }
});
