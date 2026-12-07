import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { buildDependencyNotices } from '../scripts/dependency-notices.mjs';

const socialFile = 'assets/branding/z-connect-social.png';
const socialSource = new URL('../assets/branding/z-connect-social.png', import.meta.url);
const dependencyFile = 'third-party-licenses.txt';
const escapeAttribute = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

export default defineConfig(({ mode }) => {
  const { VITE_PROJECT_WEBSITE_URL: website } = loadEnv(mode, process.cwd(), 'VITE_');
  const canonical = website ? new URL(website) : null;
  if (canonical && (canonical.protocol !== 'https:' || canonical.username || canonical.password
      || canonical.search || canonical.hash)) {
    throw new Error('VITE_PROJECT_WEBSITE_URL must be a public HTTPS deployment URL');
  }
  if (canonical && !canonical.pathname.endsWith('/')) canonical.pathname += '/';
  const imageUrl = canonical ? new URL(socialFile, canonical).href : `./${socialFile}`;

  return {
    base: './',
    build: {
      assetsInlineLimit: 0,
      rollupOptions: { output: { assetFileNames: 'assets/[name]-[hash][extname]' } },
    },
    plugins: [tailwindcss(), {
      name: 'z-connect-social-image',
      transformIndexHtml: html => html.replaceAll('__SOCIAL_IMAGE__', escapeAttribute(imageUrl))
        .replace('<!-- PUBLIC_SITE_METADATA -->', canonical
          ? `<link rel="canonical" href="${escapeAttribute(canonical.href)}">\n  <meta property="og:url" content="${escapeAttribute(canonical.href)}">`
          : ''),
      configureServer(server) {
        server.middlewares.use(`/${socialFile}`, (_req, res) => {
          res.setHeader('Content-Type', 'image/png');
          res.end(readFileSync(socialSource));
        });
        server.middlewares.use(`/${dependencyFile}`, (_req, res) => {
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(buildDependencyNotices('website'));
        });
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: socialFile, source: readFileSync(socialSource) });
        this.emitFile({ type: 'asset', fileName: dependencyFile, source: buildDependencyNotices('website') });
        const robots = canonical ? `User-agent: *\nAllow: /\nSitemap: ${new URL('sitemap.xml', canonical)}\n` : 'User-agent: *\nAllow: /\n';
        this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
        if (canonical) {
          const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escapeAttribute(canonical.href)}</loc></url></urlset>\n`;
          this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap });
        }
      },
    }],
  };
});
