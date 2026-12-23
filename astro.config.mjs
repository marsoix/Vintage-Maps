import { copyFile, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Keep this URL in sync with `url` in src/config/site.ts, or set SITE_URL.
const FALLBACK_SITE_URL = 'https://vintagemaps.online';
const siteUrl = (process.env.SITE_URL || FALLBACK_SITE_URL).replace(/\/+$/, '');

// @astrojs/sitemap writes sitemap-index.xml + sitemap-0.xml.
// Mirror the index as /sitemap.xml so the conventional URL also works.
const sitemapAlias = {
  name: 'sitemap-alias',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const outDir = fileURLToPath(dir);
      await copyFile(path.join(outDir, 'sitemap-index.xml'), path.join(outDir, 'sitemap.xml'));
    },
  },
};

// public/llms.txt is a static file authored with FALLBACK_SITE_URL links. If
// the build overrides SITE_URL, rewrite the copied file so every absolute URL
// still matches the site configured above.
const llmsCanonicalBase = {
  name: 'llms-canonical-base',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      if (siteUrl === FALLBACK_SITE_URL) return;
      const outFile = path.join(fileURLToPath(dir), 'llms.txt');
      try {
        const source = await readFile(outFile, 'utf8');
        await writeFile(outFile, source.split(FALLBACK_SITE_URL).join(siteUrl), 'utf8');
      } catch {
        // llms.txt is optional; never fail the build if it is absent.
      }
    },
  },
};

export default defineConfig({
  site: siteUrl,
  trailingSlash: 'always',
  integrations: [
    react(),
    sitemap({
      filter: (page) => !page.includes('/404') && !page.includes('/data/') && !page.endsWith('/llms.txt'),
    }),
    sitemapAlias,
    llmsCanonicalBase,
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
