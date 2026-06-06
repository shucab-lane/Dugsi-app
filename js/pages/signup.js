import { supabase } from '../supabase.js';

const form    = document.getElementById('signup-form');
const msgEl   = document.getElementById('message');
const nameEl  = document.getElementById('name');
const emailEl = document.getElementById('email');
const passEl  = document.getElementById('password');

function showMsg(text, type) {
  msgEl.className = `message ${type}`;
  msgEl.textContent = text;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  msgEl.className = 'message';

  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Creating account…';

  const { error } = await supabase.auth.signUp({
    email:    emailEl.value.trim(),
    password: passEl.value,
    options: {
      data: {
        full_name: nameEl.value.trim(),
        role:      'teacher',
      },
    },
  });

  if (error) {
    showMsg(error.message, 'error');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Create account';
    return;
  }

  showMsg('Account created! Check your email to confirm, then sign in.', 'success');
  form.reset();
  submitBtn.disabled = false;
  submitBtn.textContent = 'Create account';

  setTimeout(() => {
    window.location.href = '/dugsi/login.html';
  }, 2500);
});
