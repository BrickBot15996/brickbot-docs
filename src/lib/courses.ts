import { getCollection } from 'astro:content';
import { parseOutline, type Course, type Lesson, type Stage, type Visual } from './outline';
const files = import.meta.glob<string>('../content/outline/*/*.txt', { query: '?raw', import: 'default', eager: true });
const ORDER = ['robot', 'programming', 'portfolio', 'judging'];
/** Every language that has outlines. */
export const LANGS = [...new Set(Object.keys(files).map((f) => f.split('/').at(-2)!))];
export const courses = (lang = 'en'): Course[] => Object.entries(files).filter(([f]) => f.includes(`/outline/${lang}/`)).map(([f, source]) => parseOutline(source, f.split('/').at(-1))).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
export interface Place { course: Course; stage: Stage; lesson: Lesson }
export const lessonsOf = (course: Course): Place[] => course.stages.flatMap((stage) => stage.lessons.map((lesson) => ({ course, stage, lesson })));
/** A lesson that has been written lives in src/content/lessons/<language>/<course>/<lesson>.mdx and replaces its outline. */
export const written = async (lang: string) => new Map((await getCollection('lessons')).filter((l) => l.id.startsWith(`${lang}/`)).map((l) => [l.id.slice(lang.length + 1), l]));
const pages = import.meta.glob<string>('../content/lessons/*/*/*.mdx', { query: '?raw', import: 'default', eager: true });
/** Does this visual work already? True once its lesson is written, unless the lesson only holds its place with <Needs title="…" />. */
export const works = (lang: string, course: string, lesson: string, v: Visual) => { const page = pages[`../content/lessons/${lang}/${course}/${lesson}.mdx`]; return !!v.demo || (!!page && !page.includes(`<Needs slot="toy" title="${v.title}"`)); };
