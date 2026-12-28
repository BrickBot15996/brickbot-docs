import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parseOutline } from './outline.ts';
import { search, type Entry } from './search.ts';
import { cubic } from './bezier.ts';

const folder = new URL('../content/outline/en/', import.meta.url), courses = readdirSync(folder).filter((f) => f.endsWith('.txt')).map((f) => parseOutline(readFileSync(new URL(f, folder), 'utf8'), f));
const lessons = courses.flatMap((c) => c.stages.flatMap((s) => s.lessons.map((l) => ({ c, s, l }))));

test('every outlined lesson has text and a visual in each part', () => {
  assert.equal(courses.length, 4);
  for (const { c, l } of lessons) for (const p of l.parts) { assert(p.text, `${c.id}/${l.slug}: "${p.title}" has no text`); assert(p.visuals.length, `${c.id}/${l.slug}: "${p.title}" has no visual`); }
});
test('mistakes in an outline name the line', () => {
  const start = '# a | A | text | hero\n== s | S | text | hero | You can.\n-- one | One | text\n';
  assert.throws(() => parseOutline(`${start}-- one | Again | text`, 'x.txt'), /x\.txt, line 4: there are two lessons/);
  assert.throws(() => parseOutline(`${start}## Part\n[dance] Title :: what`), /line 5: a visual looks like/);
  assert.throws(() => parseOutline(`${start}lost text`), /line 4: this text is not inside a part/);
});
test('search finds the lesson people mean', () => {
  const entries: Entry[] = lessons.map(({ c, l }) => ({ url: `${c.id}/${l.slug}`, title: l.title, course: c.title, summary: l.summary, parts: l.parts.map((p) => p.title).join(' '), text: l.parts.map((p) => `${p.text} ${p.visuals.map((v) => `${v.title} ${v.does}`).join(' ')}`).join(' ') }));
  const urls = (q: string) => search(entries, q).map((e) => e.url);
  for (const [q, want] of [['mecanum', 'robot/mecanum-drivetrain'], ['how do I use silicone', 'robot/silicone'], ['macanum', 'robot/mecanum-drivetrain'], ['belts', 'robot/gears-chains-belts'], ['pedro', 'programming/tune-pedro'], ['virtual four bar', 'robot/arms-and-virtual-four-bars'], ['carbon', 'robot/materials'], ['panels', 'programming/panels'], ['ABS', 'robot/3d-printing']] as const) assert(urls(q).slice(0, 3).includes(want), `"${q}" gave ${urls(q)}`);
  assert.deepEqual(urls('xylophone'), []); assert.deepEqual(urls('   '), []);
});
test('a path starts and ends on its outer points, heading for the next one', () => {
  const p = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 10 }] as const;
  assert.deepEqual(cubic(p, 0), { x: 0, y: 0, angle: 0 }); assert.equal(cubic(p, 1).x, 20); assert.equal(cubic(p, 0.5).y, 5);
});
test('a written lesson has the parts of its outline, so what each visual still needs shows up under it', () => {
  const root = new URL('../content/lessons/en/', import.meta.url);
  for (const { c, l } of lessons) {
    const file = new URL(`${c.id}/${l.slug}.mdx`, root); if (!existsSync(file)) continue;
    const steps = [...readFileSync(file, 'utf8').matchAll(/<Step id="([^"]+)" title="([^"]+)"/g)].map((m) => `${m[1]} ${m[2]}`);
    for (const p of l.parts) assert(steps.includes(`${p.id} ${p.title.replace(/’/g, "'")}`) || steps.includes(`${p.id} ${p.title}`), `${c.id}/${l.slug} has no step "${p.id}" "${p.title}"`);
  }
});
test('a need says what it is for', () => { assert.throws(() => parseOutline('# a | A | text | hero\n== s | S | text | hero | You can.\n-- one | One | text\n## Part\n[play] Title :: what {needs: a photo}'), /line 5: a need looks like/); });
