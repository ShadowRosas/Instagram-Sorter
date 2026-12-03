import { defineConfig } from 'vite';

export default defineConfig({
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    target: 'chrome120',
    lib: {
      entry: 'src/content/index.tsx',
      name: 'InstagramSorter',
      formats: ['iife'],
      fileName: () => 'content.js',
    },
  },
});
