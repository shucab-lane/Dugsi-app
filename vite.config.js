import { defineConfig } from 'vite';

export default defineConfig({
  // Serve from the dugsi/ folder root
  root: '.',
  server: {
    port: 3000,
    open: '/login.html',  // auto-opens login page in browser
  },
});
