import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { onRequest } from './functions/api/summary.js';

const port = Number(process.env.PORT ?? 3000);
const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/styles.css', ['styles.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/board.js', ['board.js', 'text/javascript']],
  ['/icons.js', ['icons.js', 'text/javascript']]
]);

createServer(async (incoming, outgoing) => {
  try {
    const base = 'http://' + (incoming.headers.host || '127.0.0.1:' + port);
    const url = new URL(incoming.url, base);
    if (url.pathname === '/api/summary') {
      const method = incoming.method;
      const options = { method, headers: incoming.headers };
      if (method !== 'GET' && method !== 'HEAD') {
        options.body = Readable.toWeb(incoming);
        options.duplex = 'half';
      }
      const response = await onRequest({ request: new Request(url, options), env: process.env });
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      outgoing.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    const asset = assets.get(url.pathname);
    if (!asset) {
      outgoing.writeHead(404).end('Page not found.');
      return;
    }
    if (incoming.method !== 'GET' && incoming.method !== 'HEAD') {
      outgoing.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const [file, mimeType] = asset;
    const contents = await readFile(new URL('./public/' + file, import.meta.url));
    outgoing.writeHead(200, { 'Content-Type': mimeType + '; charset=utf-8', 'Cache-Control': 'no-store' });
    outgoing.end(incoming.method === 'HEAD' ? undefined : contents);
  } catch {
    outgoing.writeHead(500).end('Local server error.');
  }
}).listen(port, '127.0.0.1', () => console.log('Relay is running at http://127.0.0.1:' + port));
