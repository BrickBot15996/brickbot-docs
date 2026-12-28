import type { APIRoute } from 'astro';
import { LANGS, courses, lessonsOf } from '../../lib/courses';
import { dives } from '../../lib/dives';
import { strings } from '../../i18n';
import type { Entry } from '../../lib/search';
export const getStaticPaths = () => LANGS.map((lang) => ({ params: { lang } }));
export const GET: APIRoute = async ({ params: { lang } }) => Response.json([...(await dives(lang!)).map((d): Entry => ({
  url: `/${lang}/deep/${d.slug}`, title: d.data.title, course: strings(lang, 'deep').title, summary: d.data.description,
  parts: [...(d.body ?? '').matchAll(/^## (.+)$/gm)].map((m) => m[1]).join(' '), text: (d.body ?? '').replace(/^import .*$/gm, '').replace(/<[^>]+>/g, ' '),
})), ...courses(lang).flatMap(lessonsOf).map(({ course, lesson }): Entry => ({
  url: `/${lang}/${course.id}/${lesson.slug}`, title: lesson.title, course: course.title, summary: lesson.summary,
  parts: lesson.parts.map((p) => p.title).join(' '), text: [...lesson.parts.flatMap((p) => [p.text, ...p.visuals.map((v) => `${v.title} ${v.does}`)]), ...lesson.deeper.map((d) => `${d.title} ${d.text}`)].join(' '),
}))]);
