import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { serviceWorkerPlugin } from './pwa/swPlugin.js';

// عند البناء: إضافة serviceWorkerPlugin تولّد dist/sw.js
// وتحقن فيه قائمة بكل الملفات الناتجة ليعمل التطبيق بدون إنترنت.
// base: './' = مسارات نسبية، فيعمل التطبيق نفسه على Vercel وNetlify
// وعلى GitHub Pages (الذي يضع التطبيق في مجلد فرعي مثل /khutti/)
export default defineConfig({
  base: './',
  plugins: [react(), serviceWorkerPlugin()],
  server: { host: true },
  build: {
    target: 'es2019',
    assetsInlineLimit: 0,
  },
});
