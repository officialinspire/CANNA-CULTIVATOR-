// Writes the list of files the game needs offline, with their hashes and sizes, into sw.js.
//   node tools/build-pack.mjs          after changing any game file
//   node tools/build-pack.mjs --check  fails if sw.js is out of date
//   node tools/build-pack.mjs --list   also shows what the pack is made of, and its largest files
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
    'inspiresoftwareintro.mp4', ...art,
    ...Object.entries(FOLDERS).flatMap(([dir, wanted]) => walk(dir).filter(path => wanted.test(path) && (dir !== 'assets/music' || read('index.js').includes(path)))) // Tracks are large: only those the game plays
])].sort();

// Every file the page, styles, script and app manifest name must be in the pack
const named = [
    ...read('index.html').matchAll(/(?:src|href)="(?!https?:|#)([^"]+)"/g),
    ...read('styles.css').matchAll(/url\(([^)]+)\)/g),
    ...[...read('index.js').matchAll(/(['"])((?:assets\/)?[\w./-]+\.(?:mp3|mp4|webp|png|json|woff2))\1/g)].map(match => match.slice(1)),
    ...read('manifest.webmanifest').matchAll(/"src": "([^"]+)"/g)
].map(match => match[1]).filter(path => path !== 'manifest.json');
const lost = [...new Set(named)].filter(path => !files.includes(path));
const problems = lost.map(path => `${path} is named by the game but not in the pack`);

// Names the script puts together while it runs: a clip for every sound, a picture for every strain
const script = read('index.js');
const keysOf = name => {
    const block = new RegExp(`^const ${name} = \\{$([\\s\\S]*?)^\\};?$`, 'm').exec(script);
    const keys = block ? [...block[1].matchAll(/^ {4}(?:'([^']+)'|"([^"]+)"|(\w+)): \{/gm)].map(([, a, b, c]) => a || b || c) : [];
    if (!keys.length) problems.push(`Found no entries in ${name} in index.js`);
    return keys;
};
const clips = ['CUES', 'DAWN_CUES', 'BARN_CUES', 'SCENE_SOUNDS', 'LOOPS'].flatMap(keysOf).map(name => `assets/audio/${name}.mp3`);
for (const path of clips) if (!files.includes(path)) problems.push(`${path} is played but does not exist`);
const pictures = new Map(JSON.parse(read(art[0])).strains.map(entry => [entry.id, entry]));
for (const name of keysOf('strainDatabase')) {
    const entry = pictures.get(name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
    if (!entry || !entry.card || !entry.badge) problems.push(`${name} has no card or badge in ${art[0]}`);
}

// Everything the game loads comes from its own address. Links for sharing, in <meta>, are not loaded.
const away = [
    ...read('index.html').replace(/<meta[^>]*>/g, '').matchAll(/(?:https?:)?\/\/[\w.-]+\.\w+[^\s"']*/g),
    ...read('styles.css').matchAll(/url\(['"]?(?:https?:)?\/\/[^)]+\)/g),
    ...script.matchAll(/['"`]https?:\/\/[^'"`]+/g)
].map(match => match[0]);
for (const url of away) problems.push(`${url} is not on the game's own address`);

if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
}

const sha = data => createHash('sha256').update(data).digest('hex');
const pack = Object.fromEntries(files.map(path => [path, [sha(readFileSync(path)), readFileSync(path).length]]));
const version = sha(JSON.stringify(pack)).slice(0, 10);
const listing = `{\n${files.map(path => `    '${path.replace(/[\\']/g, '\\$&')}': ['${pack[path][0]}', ${pack[path][1]}]`).join(',\n')}\n}`;
const before = read('sw.js');
const after = before.replace(/\/\/ PACK START[\s\S]*?\/\/ PACK END/,
    `// PACK START\nconst VERSION = '${version}';\nconst PACK = ${listing};\n// PACK END`);
const bytes = files.reduce((sum, path) => sum + pack[path][1], 0);
const about = `${version}: ${files.length} files, ${(bytes / 1e6).toFixed(1)} MB`;
if (process.argv.includes('--list')) {
    const mb = size => `${(size / 1e6).toFixed(2)} MB`.padStart(9);
    const kinds = new Map();
    for (const path of files) {
        const kind = path.includes('/') ? path.split('/').slice(0, path.includes('canna-art/') ? 3 : 2).join('/') : path;
        const [count, size] = kinds.get(kind) || [0, 0];
        kinds.set(kind, [count + 1, size + pack[path][1]]);
    }
    console.log('Made of:');
    for (const [kind, [count, size]] of [...kinds].sort((a, b) => b[1][1] - a[1][1])) console.log(`${mb(size)}  ${kind}${count > 1 ? ` (${count} files)` : ''}`);
    console.log('Largest files:');
    for (const path of [...files].sort((a, b) => pack[b][1] - pack[a][1]).slice(0, 10)) console.log(`${mb(pack[path][1])}  ${path}`);
}
if (process.argv.includes('--check')) {
    console.log(before === after ? `sw.js is up to date. ${about}` : 'sw.js is out of date: run node tools/build-pack.mjs');
    process.exit(before === after ? 0 : 1);
}
if (before !== after) writeFileSync('sw.js', after);
console.log(about);
