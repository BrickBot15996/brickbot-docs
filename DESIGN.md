# BrickDocs Design System

Inherited directly from BrickBot #15996's rebrand (`https://dev.brickbot.ro`) and adapted for calm, distraction-free internal documentation on Astro Starlight (`https://docs.brickbot.ro`).

## Mode & Theme

- **Dark-only** (`color-scheme: dark`, `data-theme="dark"` enforced by `ThemeProvider.astro`).
- **Two surfaces:**
  - **Homepage (`/en/`, `/ro/`):** *Search Stage & Section Boards* — zero sidebars, centered `⌘K` search stage with subtle diode dot-matrix texture, one `.arc` electric yellow hairline divider, and a 3×2 squircle `.board` grid of the 6 tracks.
  - **Docs Reading View (`/en/<track>/<page>/`, `/ro/<track>/<page>/`):** *Track Tabs + Focused Sidebar* — `60px` sticky masthead, `44px` diode-black top track tab bar, focused left sidebar scoped strictly to the active track, calm `68ch` reading column on pure `#000000`, and right-hand TOC.

## Color Tokens (`src/styles/brickbot.css`)

| Token | Value | Usage |
|---|---|---|
| `--black` | `#000000` | Page ground, sticky masthead, docs reading column |
| `--diode` | `#050505` | Search stage ground, top track tab bar, code blocks, tables |
| `--surface` | `#121210` | `.bd-board` section cards, callouts, search trigger, active sidebar item, pagination cards |
| `--surface-2` | `#1c1b18` | Hover elevation, inline code chips, kbd pills |
| `--unlit` | `#1b1a17` | Subtle tag pills, unlit dot-matrix accents |
| `--rule` | `rgb(244 241 232 / 0.14)` | Structural hairlines (header, sidebar, TOC, cards, tables) |
| `--ink` | `#f4f1e8` | Primary headings and body prose |
| `--ink-2` | `#bdb9ad` | Descriptions, secondary copy, callout body |
| `--ink-3` | `#8e8b81` | Inactive tabs, sidebar group headers, placeholders |
| `--yellow` | `#ffec17` | Brand accent, active tab/nav state, hover borders, links, focus ring |
| `--yellow-border` | `rgb(255 236 23 / 0.42)` | Active sidebar pill border, search trigger border, tip callout border |
| `--caution` | `#ff8a1e` | Caution callout border & title |

## Typography

- **Primary variable sans (`--f`):** `Anek Latin Variable` (`@fontsource-variable/anek-latin`, width `75%–125%`, weight `100–800`)
  - Display / H1: `font-weight: 800`, `font-stretch: 112%–116%`, tight `-0.015em` tracking
  - Prose body: `font-stretch: 100%`, `1.0625rem`, `line-height: 1.68`, `max-width: 68ch`
  - Labels / track tabs / sidebar group headings / language toggle: `font-stretch: 78%–84%`, `font-weight: 700–800`, uppercase, `0.06em–0.12em` tracking
- **Monospace (`--f-mono`):** `JetBrains Mono` (`@fontsource/jetbrains-mono`) for code blocks, inline code, and `⌘K` pills.

## Shape & Motion

- Progressive `corner-shape: squircle` (`--r-board: 22px` / `38px` squircle; `--r-card: 16px` / `24px` squircle; `--r-sm: 10px` / `16px` squircle).
- Full borders on all cards, callouts, and active sidebar items (no one-sided border stripes on rounded boxes).
- Exponential ease-out `--ease: cubic-bezier(0.16, 1, 0.3, 1)` with full `@media (prefers-reduced-motion: reduce)` fallbacks.
- Official brand icon loaded from `https://cdn-next.brickbot.ro/projects/brickdocs-icon.hxbpr9.svg`.
