// Prueba local: node tools/servidor-prueba.mjs → http://localhost:8787
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path';
process.env.LOCAL_BLOBS ||= '.datos'; process.env.CLAVE_MAESTRA ||= 'prueba-local';
const api = (await import('../netlify/functions/api.mjs')).default, pag = (await import('../netlify/functions/pagina.mjs')).default;
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/manifest+json' };
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://localhost:8787'); const c = []; for await (const x of q) c.push(x);
  const f = u.pathname.startsWith('/api/') ? api : u.pathname.startsWith('/a/') ? pag : null;
  if (f) { const z = await f(new Request(u, { method: q.method, headers: q.headers, body: q.method === 'POST' ? Buffer.concat(c) : undefined })); r.writeHead(z.status, Object.fromEntries(z.headers)); return r.end(Buffer.from(await z.arrayBuffer())); }
  try { const p = path.join('.', path.normalize(u.pathname === '/' ? '/index.html' : decodeURIComponent(u.pathname))); const d = await fs.readFile(p); r.writeHead(200, { 'content-type': T[p.split('.').pop()] || 'text/plain' }); r.end(d); } catch { r.writeHead(404); r.end(); }
}).listen(8787, () => console.log('http://localhost:8787'));
