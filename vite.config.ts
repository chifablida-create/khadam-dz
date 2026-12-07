import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __rootDir = path.dirname(fileURLToPath(import.meta.url));

function vercelOutputDirSyncPlugin() {
  return {
    name: 'vercel-output-dir-sync',
    closeBundle() {
      try {
        const cwdDir = process.cwd();
        const distDir = fs.existsSync(path.resolve(cwdDir, 'dist'))
          ? path.resolve(cwdDir, 'dist')
          : path.resolve(__rootDir, 'dist');
        if (!fs.existsSync(distDir)) return;

        // Ensure Google Search Console verification file, sitemap.xml, and robots.txt are always in dist
        fs.writeFileSync(
          path.resolve(distDir, 'googlea428081754d85133.html'),
          'google-site-verification: googlea428081754d85133.html',
          'utf8'
        );
        fs.writeFileSync(
          path.resolve(distDir, 'CNAME'),
          'www.khadmadz.com\n',
          'utf8'
        );
        fs.writeFileSync(
          path.resolve(distDir, 'sitemap.xml'),
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://www.khadmadz.com/</loc>\n    <lastmod>2026-11-10</lastmod>\n    <changefreq>always</changefreq>\n    <priority>1.0</priority>\n  </url>\n  <url>\n    <loc>https://khadmadz.com/</loc>\n    <lastmod>2026-11-10</lastmod>\n    <changefreq>always</changefreq>\n    <priority>1.0</priority>\n  </url>\n  <url>\n    <loc>https://khadmadz.vercel.app/</loc>\n    <lastmod>2026-11-10</lastmod>\n    <changefreq>always</changefreq>\n    <priority>1.0</priority>\n  </url>\n  <url>\n    <loc>https://khadam-dz-qsw8.vercel.app/</loc>\n    <lastmod>2026-11-10</lastmod>\n    <changefreq>always</changefreq>\n    <priority>1.0</priority>\n  </url>\n  <url>\n    <loc>https://khadam-dz-2q6o.vercel.app/</loc>\n    <lastmod>2026-11-10</lastmod>\n    <changefreq>always</changefreq>\n    <priority>1.0</priority>\n  </url>\n  <url>\n    <loc>https://khadam-dz-adua.vercel.app/</loc>\n    <lastmod>2026-11-10</lastmod>\n    <changefreq>always</changefreq>\n    <priority>1.0</priority>\n  </url>\n  <url>\n    <loc>https://chifablida-create.github.io/khadam-dz/</loc>\n    <lastmod>2026-11-10</lastmod>\n    <priority>0.9</priority>\n  </url>\n</urlset>\n',
          'utf8'
        );
        fs.writeFileSync(
          path.resolve(distDir, 'robots.txt'),
          'User-agent: *\nAllow: /\n\nUser-agent: Googlebot\nAllow: /\n\nSitemap: https://www.khadmadz.com/sitemap.xml\nSitemap: https://khadmadz.com/sitemap.xml\nSitemap: https://khadmadz.vercel.app/sitemap.xml\nSitemap: https://khadam-dz-qsw8.vercel.app/sitemap.xml\nSitemap: https://khadam-dz-2q6o.vercel.app/sitemap.xml\nSitemap: https://khadam-dz-adua.vercel.app/sitemap.xml\nSitemap: https://chifablida-create.github.io/khadam-dz/sitemap.xml\n',
          'utf8'
        );

        const initCwd = process.env.INIT_CWD ? path.resolve(process.env.INIT_CWD) : cwdDir;
        const targets = new Set<string>([
          path.resolve(__rootDir, 'dist'),
          path.resolve(cwdDir, 'dist'),
          path.resolve(initCwd, 'dist'),
          path.resolve(__rootDir, 'api', 'dist'),
          path.resolve(__rootDir, 'public', 'dist'),
        ]);

        for (const targetDist of targets) {
          if (targetDist !== distDir) {
            fs.mkdirSync(targetDist, { recursive: true });
            fs.cpSync(distDir, targetDist, { recursive: true, force: true });
          }
        }
      } catch (err) {
        console.warn('vercel-output-dir-sync warning:', err);
      }
    },
  };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [react(), tailwindcss(), vercelOutputDirSyncPlugin()],
    resolve: {
      alias: {
        '@': path.resolve('.'),
      },
    },
    server: {
      allowedHosts: true as const,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      chunkSizeWarningLimit: 2000,
      target: ['es2015', 'chrome58', 'safari11'],
      cssTarget: 'chrome58',
    },
  };
});
