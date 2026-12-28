/**
 * Reads a course outline (src/content/outline/<language>/<course>.txt). One line, one thing:
 *   # course | title | description | cover
 *   == stage | title | description | cover | what you have at the end
 *   -- lesson | title | summary       add "| cover" for another picture than the stage's, or "| none"
 *   ~~ heading                      the lessons after it, until the next stage, are extra ones
 *   ## part of a lesson
 *   A sentence about what the text will say.
 *   [kind] visual :: what it does {needs: something from the team => what it is for | another thing => what for} {demo: name}
 *   > go deeper | what it is about
 */
export const KINDS = ['play', 'explore', 'watch', 'compare', 'fix', 'code'] as const;
export type Kind = (typeof KINDS)[number];
export interface Need { what: string; why: string }
export interface Visual { kind: Kind; title: string; does: string; needs: Need[]; demo?: string }
export interface Part { id: string; title: string; text: string; visuals: Visual[] }
export interface Lesson { slug: string; title: string; summary: string; cover: string; extra: boolean; parts: Part[]; deeper: { title: string; text: string }[] }
export interface Stage { id: string; title: string; text: string; cover: string; finish: string; extra: string; lessons: Lesson[] }
export interface Course { id: string; title: string; text: string; cover: string; stages: Stage[] }

export const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function parseOutline(source: string, file = 'outline'): Course {
  let course: Course | undefined, stage: Stage | undefined, lesson: Lesson | undefined, part: Part | undefined;
  source.split('\n').forEach((raw, i) => {
    const line = raw.trim().replace(/(\w)'(?=\w|\s|$)/g, '$1’'), fail = (why: string): never => { throw new Error(`${file}, line ${i + 1}: ${why}\n  ${line}`); };
    if (!line) return;
    const [, mark, rest] = line.match(/^(##|==|--|~~|#|>)\s+(.*)$/) ?? [], cells = (n: number, more = 0) => { const c = (rest ?? '').split('|').map((x) => x.trim()); if (c.length < n || c.length > n + more || c.some((x) => !x)) fail(`expected ${n} pieces separated by |`); return c as [string, string, string, string, string]; };
    if (mark === '#') { const [id, title, text, cover] = cells(4); course = { id, title, text, cover, stages: [] }; }
    else if (mark === '==') {
      if (!course) return fail('a stage needs a course (#) above it');
      const [id, title, text, cover, finish] = cells(5); course.stages.push(stage = { id, title, text, cover, finish, extra: '', lessons: [] }); lesson = part = undefined;
    } else if (mark === '~~') { if (!stage) return fail('extra lessons need a stage (==) above them'); stage.extra = rest!; }
    else if (mark === '--') {
      if (!stage) return fail('a lesson needs a stage (==) above it');
      const [slug, title, summary, cover = stage.cover] = cells(3, 1);
      if (course!.stages.some((s) => s.lessons.some((l) => l.slug === slug))) fail(`there are two lessons called "${slug}" in this course`);
      stage.lessons.push(lesson = { slug, title, summary, cover, extra: !!stage.extra, parts: [], deeper: [] }); part = undefined;
    } else if (mark === '##') { if (!lesson) return fail('a part needs a lesson (--) above it'); lesson.parts.push(part = { id: slugify(rest!), title: rest!, text: '', visuals: [] }); }
    else if (mark === '>') { if (!lesson) return fail('"go deeper" needs a lesson (--) above it'); const [title, text] = cells(2); lesson.deeper.push({ title, text }); }
    else if (!part) fail('this text is not inside a part (##) of a lesson');
    else if (line.startsWith('[')) {
      const [, kind, title, body] = line.match(/^\[(\w+)\]\s*(.+?)\s*::\s*(.+)$/) ?? [];
      if (!KINDS.includes(kind as Kind)) return fail(`a visual looks like "[kind] title :: what it does", where kind is one of ${KINDS.join(', ')}`);
      const tag = (name: string) => body!.match(new RegExp(`\\{${name}:\\s*([^}]+)\\}`))?.[1]?.trim();
      const needs = (tag('needs') ?? '').split('|').filter((n) => n.trim()).map((n) => { const [what, why] = n.split('=>').map((x) => x.trim()); if (!what || !why) fail('a need looks like "{needs: what => what it is for}"'); return { what: what!, why: why! }; });
      part.visuals.push({ kind: kind as Kind, title: title!, does: body!.replace(/\s*\{\w+:[^}]*\}\s*/g, ' ').trim(), needs, demo: tag('demo') });
    } else part.text = `${part.text} ${line}`.trim();
  });
  if (!course) throw new Error(`${file}: the first line must describe the course (#)`);
  return course;
}
