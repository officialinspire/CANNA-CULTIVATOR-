// The game on this computer only, with the field test controls added to its page.
//   node _dev/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.argv[2]) || 8080;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
    '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

createServer(async (request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname)).replace(/[/\\]$/, `${sep}index.html`);
    try {
        if (path.split(sep).some(part => part.startsWith('.')) || path === `${sep}sw.js`) throw new Error('Not served'); // No offline copy of a test page
        let body = await readFile(join(root, path));
        if (path === `${sep}index.html`) body = body.toString().replace('</body>', '<script src="_dev/field-tests.js"></script></body>');
        response.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'text/plain', 'Cache-Control': 'no-store' });
        response.end(body);
    } catch {
        response.writeHead(404);
        response.end('Not found');
    }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/`));
