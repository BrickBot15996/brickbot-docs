/** Remembers, only in this browser, which lessons someone has finished and where they stopped. */
interface Progress { done: string[]; last?: { url: string; title: string } }
const KEY = 'brickdocs';
export function progress(): Progress { try { return { done: [], ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { done: [] }; } }
function save(p: Progress) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private window: nothing to remember */ } }
export const visit = (url: string, title: string) => save({ ...progress(), last: { url, title } });
export const finish = (id: string) => { const p = progress(); if (!p.done.includes(id)) save({ ...p, done: [...p.done, id] }); };
/** Small things a toy wants to find again next time, such as a checklist. */
export function recall<T>(key: string, none: T): T { try { return (JSON.parse(localStorage.getItem(`${KEY}-${key}`) ?? 'null') as T | null) ?? none; } catch { return none; } }
export function keep(key: string, value: unknown) { try { localStorage.setItem(`${KEY}-${key}`, JSON.stringify(value)); } catch { /* private window */ } }
