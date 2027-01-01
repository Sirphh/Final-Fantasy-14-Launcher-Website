// A small static file server that behaves like GitHub Pages, for development and tests.

import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
};

/** `base` is the folder the site has on GitHub Pages, such as `/repository/`. */
export async function serve(folder, { port = 0, base = '/' } = {}) {
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const send = async (status, file) => {
      const content = await readFile(file);
      response.writeHead(status, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
      response.end(content);
    };
    try {
      if (!pathname.startsWith(base)) throw new Error('This is outside the site.');
      const file = path.join(folder, path.normalize(`/${decodeURIComponent(pathname.slice(base.length))}`));
      if (pathname.endsWith('/')) await send(200, path.join(file, 'index.html'));
      else if ((await stat(file)).isDirectory()) response.writeHead(301, { Location: `${pathname}/` }).end();
      else await send(200, file);
    } catch {
      await send(404, path.join(folder, '404.html')).catch(() => response.writeHead(404).end());
    }
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return { url: `http://localhost:${server.address().port}${base}`, close: () => new Promise((resolve) => server.close(resolve)) };
}
