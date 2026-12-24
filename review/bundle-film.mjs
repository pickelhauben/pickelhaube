/** Bundles the opening film (and the parts of three.js it uses) into film/scene.js. */
import { build } from 'vite';

await build({
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  build: {
    outDir: 'review/dist/film',
    emptyOutDir: false,
    chunkSizeWarningLimit: 800,
    modulePreload: false,
    rollupOptions: {
      input: 'review/src/film/scene.js',
      preserveEntrySignatures: 'strict',
      output: { format: 'es', entryFileNames: 'scene.js' },
    },
  },
});
