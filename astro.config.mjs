import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // TODO: replace with the live domain. Used for canonical URLs and sitemap-style metadata.
  site: 'https://example.com',
  vite: {
    plugins: [tailwindcss()],
  },
});
