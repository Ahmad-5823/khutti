import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * إضافة Vite صغيرة تعمل وقت البناء فقط:
 * 1) تقرأ قالب الـ Service Worker من pwa/sw.js
 * 2) تجمع أسماء كل الملفات الناتجة (JS/CSS/الخطوط) + ملفات مجلد public
 * 3) تستبدل __PRECACHE_MANIFEST__ و __BUILD_VERSION__ ثم تكتب dist/sw.js
 * أي نشر جديد = رقم إصدار جديد = يكتشف المتصفح التحديث تلقائياً.
 */
export function serviceWorkerPlugin() {
  const root = process.cwd();
  const templatePath = path.resolve(root, 'pwa/sw.js');
  const publicDir = path.resolve(root, 'public');

  const listPublicFiles = (dir, base = '') => {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const rel = base ? `${base}/${entry.name}` : entry.name;
      if (entry.isDirectory()) return listPublicFiles(path.join(dir, entry.name), rel);
      return [rel];
    });
  };

  // نستبعد صيغة woff القديمة (كل المتصفحات الحديثة تدعم woff2) وملفات الخرائط
  const shouldPrecache = (file) =>
    !file.endsWith('.map') && !file.endsWith('.woff') && file !== 'sw.js';

  return {
    name: 'khutti-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const bundleFiles = Object.keys(bundle);
      const publicFiles = listPublicFiles(publicDir);
      const files = [...new Set([...bundleFiles, ...publicFiles])]
        .filter(shouldPrecache)
        .sort();

      // مسارات نسبية لموقع sw.js، فتعمل في جذر الموقع أو في مجلد فرعي
      const precache = ['./', ...files];
      const version = crypto
        .createHash('sha256')
        .update(precache.join('|') + Date.now())
        .digest('hex')
        .slice(0, 10);

      const template = fs.readFileSync(templatePath, 'utf8');
      const source = template
        .replace('__BUILD_VERSION__', version)
        .replace("'__PRECACHE_MANIFEST__'", JSON.stringify(precache, null, 2));

      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}
