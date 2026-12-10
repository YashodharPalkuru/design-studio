import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Monodot is linked with file:../../packages/react (a symlink). Without dedupe, Vite resolves
// 'react' from packages/react/node_modules (React 18 devDependency) and the page runs two Reacts.
export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: { dedupe: ['react', 'react-dom'] },
  // tokens.css lives in the repo's dist/, outside this site's root.
  server: { fs: { allow: ['../..'] } },
  build: { outDir: 'dist', assetsInlineLimit: 0 },
});
