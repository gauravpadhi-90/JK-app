import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  const preview = mode === 'preview';
  return {
    base: preview ? './' : '/jk-app/',
    plugins: [preact(), ...(preview ? [viteSingleFile()] : [])],
    define: { __PREVIEW__: JSON.stringify(preview) },
    build: {
      // The TV box's built-in browser can be old: keep the code simple enough for it.
      target: ['chrome70', 'safari14', 'firefox78'],
      outDir: preview ? 'dist-preview' : 'dist',
      emptyOutDir: true,
      assetsInlineLimit: preview ? 100000000 : 4096,
      rollupOptions: {
        input: preview ? { preview: 'preview.html' } : { index: 'index.html', tv: 'tv.html' },
      },
    },
  };
});
