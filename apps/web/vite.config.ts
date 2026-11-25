import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import { globalConfig } from '@ragflux/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  server: {
    port: globalConfig.development.ports.web,
    strictPort: true,
    proxy: {
      '/api': {
        target: globalConfig.development.urls.api,
        changeOrigin: true,
      },
    },
  },

  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('@mantine')) return 'mantine';
          if (id.includes('@tanstack')) return 'query';
          if (id.includes('react')) return 'react';
          if (id.includes('marked') || id.includes('dompurify') || id.includes('katex')) return 'markdown';
          return 'vendor';
        },
      },
    },
  },
});
