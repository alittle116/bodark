import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json';

// GitHub Pages serves this repo from /bodark/. Change this if the repo is renamed or a custom domain is used.
export default defineConfig({
  base: '/bodark/',
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version)
  }
});
