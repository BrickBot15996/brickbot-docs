import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default defineConfig({
  site: 'https://docs.brickbot.ro',
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
  },
  integrations: [
    starlight({
      title: 'BrickDocs',
      description: 'Internal FTC engineering handbook for BrickBot #15996 — mechanical, CAD, programming, portfolio, judging, and curated resources.',
      favicon: 'https://cdn-next.brickbot.ro/projects/brickdocs-icon.hxbpr9.svg',
      defaultLocale: 'en',
      locales: {
        en: {
          label: 'English',
          lang: 'en',
        },
        ro: {
          label: 'Română',
          lang: 'ro',
        },
      },
      customCss: [
        '@fontsource-variable/anek-latin/wdth.css',
        '@fontsource/jetbrains-mono/400.css',
        '@fontsource/jetbrains-mono/600.css',
        './src/styles/brickbot.css',
      ],
      expressiveCode: {
        themes: ['github-dark-default'],
        styleOverrides: {
          borderRadius: '14px',
          borderColor: 'rgba(244, 241, 232, 0.14)',
          codeBackground: '#050505',
          frames: {
            editorTabBarBackground: '#050505',
            editorActiveTabBackground: '#121210',
            editorActiveTabIndicatorBottomColor: '#ffec17',
            terminalTitlebarBackground: '#050505',
            frameBoxShadowCssValue: 'none',
          },
        },
      },
      components: {
        Header: './src/components/overrides/Header.astro',
        Sidebar: './src/components/overrides/Sidebar.astro',
        ThemeProvider: './src/components/overrides/ThemeProvider.astro',
        ThemeSelect: './src/components/overrides/ThemeSelect.astro',
        SiteTitle: './src/components/overrides/SiteTitle.astro',
      },
      head: [
        {
          tag: 'meta',
          attrs: { name: 'theme-color', content: '#000000' },
        },
        {
          tag: 'meta',
          attrs: { name: 'color-scheme', content: 'dark' },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'stylesheet',
            href: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css',
            crossorigin: 'anonymous',
          },
        },
      ],
      sidebar: [
        {
          label: 'Start Here',
          translations: { ro: 'Începe Aici' },
          items: [
            {
              label: 'Handbook Overview',
              translations: { ro: 'Despre BrickDocs' },
              slug: 'intro/start-here',
            },
          ],
        },
        {
          label: 'Mechanical',
          translations: { ro: 'Mecanică' },
          items: [
            {
              label: 'Overview',
              translations: { ro: 'Introducere' },
              slug: 'mechanical/overview',
            },
            {
              label: 'Vendors & Hardware',
              translations: { ro: 'Furnizori și Hardware' },
              slug: 'mechanical/vendors-and-hardware',
            },
            {
              label: 'Drivetrains & Transmission',
              translations: { ro: 'Șasiu și Transmisie' },
              slug: 'mechanical/drivetrains',
            },
            {
              label: 'Wiring & Reliability',
              translations: { ro: 'Cablare și Fiabilitate' },
              slug: 'mechanical/wiring',
            },
          ],
        },
        {
          label: 'CAD & 3D Printing',
          translations: { ro: 'CAD și Printare 3D' },
          items: [
            {
              label: 'Overview',
              translations: { ro: 'Introducere' },
              slug: 'cad/overview',
            },
            {
              label: 'Onshape Workflow',
              translations: { ro: 'Flux de Lucru Onshape' },
              slug: 'cad/onshape-workflow',
            },
            {
              label: '3D Printing & Tolerances',
              translations: { ro: 'Printare 3D și Toleranțe' },
              slug: 'cad/3d-printing-tolerances',
            },
          ],
        },
        {
          label: 'Programming',
          translations: { ro: 'Programare' },
          items: [
            {
              label: 'Overview',
              translations: { ro: 'Introducere' },
              slug: 'programming/overview',
            },
            {
              label: 'Android Studio & SDK',
              translations: { ro: 'Android Studio și SDK' },
              slug: 'programming/android-studio-setup',
            },
            {
              label: 'PIDF & Feedforward Control',
              translations: { ro: 'Control PIDF și Feedforward' },
              slug: 'programming/pidf-control',
            },
          ],
        },
        {
          label: 'Portfolio',
          translations: { ro: 'Portofoliu' },
          items: [
            {
              label: 'Overview',
              translations: { ro: 'Introducere' },
              slug: 'portfolio/overview',
            },
            {
              label: 'Structure & Layout',
              translations: { ro: 'Structură și Layout' },
              slug: 'portfolio/structure-and-layout',
            },
          ],
        },
        {
          label: 'Judging',
          translations: { ro: 'Jurizare' },
          items: [
            {
              label: 'Overview',
              translations: { ro: 'Introducere' },
              slug: 'judging/overview',
            },
            {
              label: 'Presentation & Pit Prep',
              translations: { ro: 'Prezentare și Stand' },
              slug: 'judging/presentation-and-pit',
            },
          ],
        },
        {
          label: 'Resources',
          translations: { ro: 'Resurse' },
          items: [
            {
              label: 'Curated FTC Resources',
              translations: { ro: 'Resurse FTC Selectate' },
              slug: 'resources',
            },
          ],
        },
      ],
    }),
  ],
});
