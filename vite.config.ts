import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Lists the app's files in assets.json, so the app can save them for offline use (see src/lib/load.ts). */
const assetList: Plugin = {
  name: 'asset-list',
  generateBundle(_options, bundle) {
    const files = Object.keys(bundle).filter((f) => /\.(js|css)$/.test(f));
    this.emitFile({ type: 'asset', fileName: 'assets.json', source: JSON.stringify(files) });
  },
};

export default defineConfig({
  // Relative paths, so it works at https://<you>.github.io/<repo>/ too.
  base: './',
  plugins: [react(), assetList],
});
