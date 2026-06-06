import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

// Main client — used for all authenticated requests
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Ghost client — used only for creating student accounts
// Has its own in-memory auth so it doesn't log the teacher out
export const ghostClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    },
    autoRefreshToken: false,
    persistSession: false,
  },
});
