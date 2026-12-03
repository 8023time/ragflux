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

          // 只钉住「始终需要」的核心库，避免它们被动态 import 拖散或重复打包。
          // 重型预览库（pdfjs-dist、docx-preview、shiki、highlight.js 等）不在这里钉住，
          // 交给 Rollup 按动态 import 自动拆分，让它们只在查看对应格式时按需下载。
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/react-router/') ||
            id.includes('/scheduler/')
          ) {
            return 'react';
          }
          if (id.includes('@mantine/core') || id.includes('@mantine/hooks') || id.includes('@mantine/notifications')) {
            return 'mantine';
          }
          if (id.includes('@tanstack/react-query')) return 'query';
          if (id.includes('/marked/') || id.includes('/dompurify/') || id.includes('/katex/')) return 'markdown';
          return undefined;
        },
      },
    },
  },
});
