/* Assembles _site/ — exactly what gets published, nothing else.

   This is an ALLOWLIST on purpose. A denylist would silently publish anything
   added to the repo later; here a new file has to be named to reach the web.
   There is still no build step for the app itself: the files are copied
   verbatim, so _site/index.html is byte-for-byte the file you edit.

   Run: npm run build     Preview: npm run preview */

import {
    readdirSync, statSync, existsSync, rmSync, mkdirSync, copyFileSync, readFileSync
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, '_site');

/* Files the site needs to work. Everything else stays in the repo only. */
const FILES = [
    'index.html',
    'manifest.webmanifest',
    'sw.js',
    'icon-192.png',
    'icon-512.png',
    'icon-maskable-512.png',
    'og.jpg'
];
const DIRS = ['fonts', 'arte'];

/* Anything matching these must never appear in _site. */
const FORBIDDEN = [
    /^package\.json$/, /^package-lock\.json$/, /^node_modules\//,
    /^test\//, /^tools\//, /^\.github\//, /^\.git\//,
    /\.md$/, /\.backup\.html$/, /^_site\//
];

function copyDir(from, to) {
    mkdirSync(to, { recursive: true });
    for (const entry of readdirSync(from)) {
        const src = join(from, entry), dst = join(to, entry);
        if (statSync(src).isDirectory()) copyDir(src, dst);
        else copyFileSync(src, dst);
    }
}

function walk(dir, base = dir, acc = []) {
    for (const entry of readdirSync(dir)) {
        const p = join(dir, entry);
        if (statSync(p).isDirectory()) walk(p, base, acc);
        else acc.push(relative(base, p));
    }
    return acc;
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const missing = [];
for (const f of FILES) {
    const src = join(ROOT, f);
    if (!existsSync(src)) { missing.push(f); continue; }
    copyFileSync(src, join(OUT, f));
}
for (const d of DIRS) {
    const src = join(ROOT, d);
    if (!existsSync(src)) { missing.push(d + '/'); continue; }
    copyDir(src, join(OUT, d));
}

if (missing.length) {
    console.error('Missing required files: ' + missing.join(', '));
    process.exit(1);
}

/* Guard: the allowlist must not have let anything unexpected through. */
const shipped = walk(OUT).sort();
const leaked = shipped.filter((f) => FORBIDDEN.some((re) => re.test(f)));
if (leaked.length) {
    console.error('Refusing to publish: ' + leaked.join(', '));
    process.exit(1);
}

/* Guard: every font the page declares must be present in the output. */
const html = readFileSync(join(OUT, 'index.html'), 'utf8');
const declared = [...html.matchAll(/url\(fonts\/([^)]+\.woff2)\)/g)].map((m) => m[1]);
const absent = declared.filter((f) => !existsSync(join(OUT, 'fonts', f)));
if (absent.length) {
    console.error('Fonts declared but not published: ' + absent.join(', '));
    process.exit(1);
}

let total = 0;
for (const f of shipped) total += statSync(join(OUT, f)).size;
console.log(`_site/ ready — ${shipped.length} files, ${(total / 1024).toFixed(0)} KB`);
for (const f of shipped.filter((x) => !x.startsWith('fonts/'))) {
    console.log(`  ${f.padEnd(28)} ${String(statSync(join(OUT, f)).size).padStart(8)} B`);
}
console.log(`  fonts/${' '.repeat(22)} ${declared.length} files`);
