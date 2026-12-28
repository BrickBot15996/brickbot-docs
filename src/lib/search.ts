export interface Entry { url: string; title: string; course: string; summary: string; parts: string; text: string }
const SMALL = new Set('a an the of to in on for and or is are am be do does did how what why which when where who my i it its me we our you your with can should need use make get im'.split(' '));
export const words = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '').split(/[^a-z0-9]+/).filter(Boolean);
/** At most one letter wrong, missing or swapped in. */
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const rest = (x: string, from: number) => x.slice(from);
  return rest(a, i + 1) === rest(b, i + 1) || rest(a, i) === rest(b, i + 1) || rest(a, i + 1) === rest(b, i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(a, i + 2) === rest(b, i + 2));
}
const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|es|s)$/, '') : w);

export function search(entries: Entry[], query: string, limit = 7): Entry[] {
  const all = words(query), picked = all.filter((w) => !SMALL.has(w)), terms = picked.length ? picked : all;
  if (!terms.length) return [];
  const fields = entries.map((e) => [[words(e.title), 12], [words(e.parts), 5], [words(e.summary), 4], [words(e.text), 1.5], [words(e.course), 1]] as [string[], number][]);
  const run = (match: (word: string, term: string) => number, every: boolean) => entries
    .map((e, i) => {
      const scores = terms.map((t) => Math.max(...fields[i]!.map(([ws, weight]) => weight * Math.max(0, ...ws.map((w) => match(w, t))))));
      return { e, hits: scores.filter(Boolean).length, score: scores.reduce((a, b) => a + b, 0) };
    })
    .filter((r) => (every ? r.hits === terms.length : r.hits)).sort((a, b) => b.hits - a.hits || b.score - a.score).slice(0, limit).map((r) => r.e);
  const exact = (w: string, t: string) => (w === t ? 1 : w.startsWith(stem(t)) ? 0.75 : 0), loose = (w: string, t: string) => exact(w, t) || (t.length > 3 && near(w, t) ? 0.4 : 0);
  for (const [match, every] of [[exact, true], [loose, true], [loose, false]] as const) { const r = run(match, every); if (r.length) return r; }
  return [];
}
