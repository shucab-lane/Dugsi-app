import { supabase } from './supabase.js';

// Fetch the current user's profile from the profiles table
export async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data;
}

// Resolves a path relative to the dugsi/ root, works both locally and on Netlify
function go(page) {
  const base = window.location.pathname.replace(/\/[^/]*$/, '');
  window.location.href = base + '/' + page;
}

// Call at the top of every protected page.
// Returns { session, profile } or redirects to login.
export async function requireAuth() {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    go('login.html');
    return null;
  }

  const profile = await getProfile(session.user.id);
  return { session, profile };
}

// Call on teacher-only pages.
// Redirects students to dashboard.
export async function requireTeacher() {
  const auth = await requireAuth();
  if (!auth) return null;

  if (auth.profile.role !== 'teacher') {
    go('dashboard.html');
    return null;
  }

  return auth;
}

// Sign out and go to login
export async function signOut() {
  await supabase.auth.signOut();
  go('login.html');
}
