import { search, type Entry } from '../lib/search';
const index = new Map<string, Promise<Entry[]>>();
const load = (lang: string) => { if (!index.has(lang)) index.set(lang, fetch(`/${lang}/search.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch((e) => { index.delete(lang); throw e; })); return index.get(lang)!; };
let count = 0;

class SiteSearch extends HTMLElement {
  connectedCallback() {
    const input = this.querySelector('input')!, list = this.querySelector<HTMLElement>('[role="listbox"]')!, none = this.querySelector<HTMLElement>('.search__none')!, live = this.querySelector<HTMLElement>('[aria-live]')!;
    const t = JSON.parse(this.dataset.t!), lang = document.documentElement.lang, id = `s${count++}`; let at = -1, run = 0;
    list.id = id; input.setAttribute('aria-controls', id);
    const options = () => [...list.querySelectorAll<HTMLAnchorElement>('a')];
    const close = () => { list.hidden = none.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); at = -1; };
    const mark = (i: number) => {
      const all = options(); if (!all.length) return;
      at = (i + all.length) % all.length; all.forEach((a, k) => a.setAttribute('aria-selected', String(k === at)));
      input.setAttribute('aria-activedescendant', all[at]!.id); all[at]!.scrollIntoView({ block: 'nearest' });
    };
    const show = async () => {
      const q = input.value.trim(), mine = ++run; if (!q) return close();
      let found: Entry[]; try { found = search(await load(lang), q); } catch { if (mine !== run) return; list.hidden = true; none.hidden = false; none.querySelector('b')!.textContent = t.searchDown; none.querySelector('span')!.textContent = ''; return; }
      if (mine !== run) return;
      list.replaceChildren(...found.map((e, i) => {
        const a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'), c = document.createElement('small');
        a.href = e.url; a.id = `${id}-${i}`; a.tabIndex = -1; a.setAttribute('role', 'option'); b.textContent = e.title; s.textContent = e.summary; c.textContent = e.course; a.append(b, c, s); return a;
      }));
      list.hidden = !found.length; none.hidden = !!found.length; none.querySelector('b')!.textContent = t.nothing.replace('{q}', q); none.querySelector('span')!.textContent = t.nothingTip;
      live.textContent = found.length ? `${t.results}: ${found.length}` : none.textContent; input.setAttribute('aria-expanded', String(!!found.length));
      if (found.length) mark(0);
    };
    input.addEventListener('focus', () => { load(lang).catch(() => {}); show(); });
    input.addEventListener('input', show);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); mark(at + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); mark(at - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); options()[at]?.click(); } else if (e.key === 'Escape') { if (list.hidden && none.hidden) input.blur(); close(); }
    });
    this.addEventListener('focusout', (e) => { if (!this.contains(e.relatedTarget as Node)) close(); });
    list.addEventListener('pointerdown', (e) => e.preventDefault()); // keeps the list open until the click lands
    if (this.hasAttribute('data-main')) addEventListener('keydown', (e) => { if ((e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && !(e.target as Element).closest('input, textarea, select')) { e.preventDefault(); input.focus(); } });
  }
}
customElements.define('site-search', SiteSearch);
