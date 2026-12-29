// Writes the list of files the game needs offline, with their hashes, into sw.js.
//   node tools/build-pack.mjs          after changing any game file
//   node tools/build-pack.mjs --check  fails if sw.js is out of date
// Installed copies update only when that list changes, so an out-of-date list means players keep
// the old game.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const FOLDERS = { // Folder: what the game loads from it
    'assets/audio': /\.mp3$/,
    'assets/fonts': /\.woff2$/,
    'assets/icons': /\.png$/,
    'assets/lib': /\.js$/,
    'assets/music': /\.mp3$/
};
const walk = dir => readdirSync(dir, { withFileTypes: true })
    .flatMap(entry => entry.isDirectory() ? walk(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]);
const read = path => readFileSync(path, 'utf8');
const art = ['assets/canna-art/manifest.json']; // And every picture it names
JSON.parse(read(art[0]), (key, value) => {
    if (typeof value === 'string' && value.endsWith('.webp')) art.push(`assets/canna-art/${value}`);
    return value;
});
const files = [...new Set([
    'index.html', 'index.js', 'styles.css', 'manifest.webmanifest',
    'inspiresoftwareintro.mp4', 'menu.mp3', 'gameplay.mp3', ...art,
    ...Object.entries(FOLDERS).flatMap(([dir, wanted]) => walk(dir).filter(path => wanted.test(path)))
])].sort();

// Every file the page, styles, script and app manifest name must be in the pack
const named = [
    ...read('index.html').matchAll(/(?:src|href)="(?!https?:|#)([^"]+)"/g),
    ...read('styles.css').matchAll(/url\(([^)]+)\)/g),
    ...read('index.js').matchAll(/['"]((?:assets\/)?[\w./-]+\.(?:mp3|mp4|webp|png|json|woff2))['"]/g),
    ...read('manifest.webmanifest').matchAll(/"src": "([^"]+)"/g)
].map(match => match[1]).filter(path => path !== 'manifest.json');
const lost = [...new Set(named)].filter(path => !files.includes(path));
if (lost.length) {
    console.error(`Named by the game but not in the pack: ${lost.join(', ')}`);
    process.exit(1);
}

const sha = data => createHash('sha256').update(data).digest('hex');
const pack = Object.fromEntries(files.map(path => [path, sha(readFileSync(path))]));
const version = sha(JSON.stringify(pack)).slice(0, 10);
const before = read('sw.js');
const after = before.replace(/\/\/ PACK START[\s\S]*?\/\/ PACK END/,
    `// PACK START\nconst VERSION = '${version}';\nconst PACK = ${JSON.stringify(pack, null, 4).replaceAll('"', "'")};\n// PACK END`);
const bytes = files.reduce((sum, path) => sum + readFileSync(path).length, 0);
const about = `${version}: ${files.length} files, ${(bytes / 1e6).toFixed(1)} MB`;
if (process.argv.includes('--check')) {
    console.log(before === after ? `sw.js is up to date. ${about}` : 'sw.js is out of date: run node tools/build-pack.mjs');
    process.exit(before === after ? 0 : 1);
}
if (before !== after) writeFileSync('sw.js', after);
console.log(about);
