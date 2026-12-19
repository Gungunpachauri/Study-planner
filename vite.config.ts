import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative paths, so it works at https://<you>.github.io/<repo>/ too.
  base: './',
  plugins: [react()],
});
