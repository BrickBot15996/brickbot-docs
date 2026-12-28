import { getCollection } from 'astro:content';
/** Deep dives: pages to look things up in, outside the course path. `from` lists the lessons ("course/lesson") that link to them. */
export const dives = async (lang: string) => (await getCollection('dives')).filter((d) => d.id.startsWith(`${lang}/`)).map((d) => ({ ...d, slug: d.id.slice(lang.length + 1) })).sort((a, b) => a.data.title.localeCompare(b.data.title));
