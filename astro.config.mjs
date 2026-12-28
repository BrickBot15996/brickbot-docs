import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://docs.brickbot.ro',
  // Not Astro's usual 4321: the brick-web website runs there.
  server: { port: 4330, host: '127.0.0.1' },
  integrations: [mdx()],
  i18n: { locales: ['en', 'ro'], defaultLocale: 'en', routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false } },

  redirects: { '/': '/en', '/en/gears-chains-belts': '/en/robot/gears-chains-belts' },
});
