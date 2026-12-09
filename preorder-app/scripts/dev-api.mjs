// Local stand-in for Vercel's function runtime: serves ./api/*.js on :8788.
import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const apiDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'api');

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const name = url.pathname.replace(/^\/api\//, '');
  if (!/^[a-z]+$/.test(name)) { res.writeHead(404).end(); return; }
  let raw = '';
  for await (const chunk of req) raw += chunk;
  req.query = Object.fromEntries(url.searchParams);
  try { req.body = raw ? JSON.parse(raw) : undefined; } catch { req.body = undefined; }
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(obj)); };
  try {
    const mod = await import(pathToFileURL(join(apiDir, `${name}.js`)).href);
    await mod.default(req, res);
  } catch (err) {
    console.error(err);
    res.status(404).json({ error: 'not found' });
  }
}).listen(8788, () => console.log('dev api on http://localhost:8788'));
