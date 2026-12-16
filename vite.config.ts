import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages 하위 경로(/저장소이름/)에서도 동작하도록 상대 경로로 빌드
  base: './',
  worker: { format: 'es' },
  server: {
    host: '127.0.0.1',
    port: 5188,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4188,
    strictPort: true,
  },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 1400,
    // 게임(/)과 1차시 튜토리얼(/tutorial/) 두 페이지
    rollupOptions: { input: ['index.html', 'tutorial/index.html'] },
  },
});
