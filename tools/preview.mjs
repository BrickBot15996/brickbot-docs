// Serves .preview (a finished build) on this computer only; the Cloudflare tunnel puts it at docs-preview.brickbot.ro.
//   node tools/preview.mjs
import { createServer } from 'node:http';
import { createReadStream, statSync, realpathSync } from 'node:fs';
import { extname, join, sep } from 'node:path';
const root = realpathSync(new URL('../.preview', import.meta.url)), port = 4331;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const find = (path) => { for (const f of [path, join(path, 'index.html')]) { try { const s = statSync(f); if (s.isFile() && (f === root || f.startsWith(root + sep))) return { f, size: s.size }; } catch {} } };
createServer((req, res) => {
  let path; try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
  const hit = path.includes('\0') ? undefined : find(join(root, path)), page = hit ?? find(join(root, '404.html'));
  if (!page) { res.writeHead(404).end('Not found'); return; }
  // Previews stay out of search engines, and only files with a hash in their name are kept by browsers.
  const head = { 'content-type': types[extname(page.f)] ?? 'application/octet-stream', 'x-robots-tag': 'noindex', 'accept-ranges': 'bytes', 'cache-control': path.startsWith('/_astro/') && hit ? 'public, max-age=31536000, immutable' : 'no-cache' };
  let code = hit ? 200 : 404, start = 0, end = page.size - 1;
  const range = hit && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? ''); // Safari only plays video with ranges
  if (range && (range[1] || range[2])) {
    if (range[1]) { start = +range[1]; if (range[2]) end = Math.min(+range[2], end); } else start = Math.max(0, page.size - +range[2]);
    if (start > end) { res.writeHead(416, { 'content-range': `bytes */${page.size}` }).end(); return; }
    code = 206; head['content-range'] = `bytes ${start}-${end}/${page.size}`;
  }
  head['content-length'] = page.size ? end - start + 1 : 0; res.writeHead(code, head);
  if (req.method === 'HEAD' || !page.size) res.end(); else createReadStream(page.f, { start, end }).on('error', () => res.destroy()).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`.preview on http://127.0.0.1:${port}`));
