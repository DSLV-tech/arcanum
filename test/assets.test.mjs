/* The shipped files have to agree with each other: fonts declared in CSS must
   exist, the service worker must precache what the page needs, and nothing may
   reach out to a third party. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDEX } from './harness.mjs';

const ROOT = dirname(INDEX);
const html = readFileSync(INDEX, 'utf8');
const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8'));

const declaredFonts = [...html.matchAll(/url\(fonts\/([^)]+\.woff2)\)/g)].map((m) => m[1]);
const fontFiles = existsSync(join(ROOT, 'fonts'))
    ? readdirSync(join(ROOT, 'fonts')).filter((f) => f.endsWith('.woff2'))
    : [];

test('the page makes no third-party requests', () => {
    const urls = [...html.matchAll(/(?:href|src)="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(urls, [], `external references: ${urls.join(', ')}`);
});

test('no reference to a font CDN survives', () => {
    assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
    assert.doesNotMatch(sw, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
});

test('every declared @font-face file exists', () => {
    assert.ok(declaredFonts.length >= 12, `only ${declaredFonts.length} faces declared`);
    for (const f of declaredFonts) {
        const p = join(ROOT, 'fonts', f);
        assert.ok(existsSync(p), `missing font file: fonts/${f}`);
        assert.ok(statSync(p).size > 1000, `suspiciously small: fonts/${f}`);
    }
});

test('no orphan font files are shipped', () => {
    const declared = new Set(declaredFonts);
    const orphans = fontFiles.filter((f) => !declared.has(f));
    assert.deepEqual(orphans, [], `unused font files: ${orphans.join(', ')}`);
});

test('each @font-face declares a weight, a swap policy and a unicode-range', () => {
    const faces = [...html.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]);
    assert.equal(faces.length, declaredFonts.length);
    for (const f of faces) {
        assert.match(f, /font-family:\s*'[^']+'/, 'font-family');
        assert.match(f, /font-weight:\s*\d+( \d+)?/, 'font-weight');
        assert.match(f, /font-display:\s*swap/, 'font-display: swap');
        assert.match(f, /unicode-range:/, 'unicode-range');
    }
});

test('every font-family used in CSS variables is actually declared', () => {
    const declaredFamilies = new Set(
        [...html.matchAll(/@font-face\s*\{[^}]*font-family:\s*'([^']+)'/g)].map((m) => m[1])
    );
    // families named in the :root / theme custom properties
    const used = new Set(
        [...html.matchAll(/--(?:mono|syne|serif|serif-deco):\s*([^;]+);/g)]
            .flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]))
    );
    assert.ok(used.size >= 4, `expected several font stacks, got ${[...used]}`);
    for (const fam of used) {
        assert.ok(declaredFamilies.has(fam), `'${fam}' used but never @font-face'd`);
    }
});

test('preloaded fonts exist and are among the declared faces', () => {
    const preloads = [...html.matchAll(/rel="preload"[^>]*href="fonts\/([^"]+)"/g)].map((m) => m[1]);
    assert.ok(preloads.length > 0, 'no font is preloaded');
    for (const f of preloads) {
        assert.ok(existsSync(join(ROOT, 'fonts', f)), `preloaded but missing: ${f}`);
        assert.ok(declaredFonts.includes(f), `preloaded but never used: ${f}`);
    }
});

test('preloaded fonts are declared crossorigin', () => {
    // a font preload without crossorigin is fetched twice
    for (const tag of html.match(/<link[^>]*rel="preload"[^>]*as="font"[^>]*>/g) || []) {
        assert.match(tag, /crossorigin/, `preload without crossorigin: ${tag}`);
    }
});

test('the service worker precaches every font and core file', () => {
    const assets = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]);
    for (const core of ['index.html', 'manifest.webmanifest', 'icon-192.png',
        'icon-512.png', 'icon-maskable-512.png']) {
        assert.ok(assets.includes(core), `sw.js does not precache ${core}`);
    }
    for (const f of fontFiles) {
        assert.ok(assets.includes(`fonts/${f}`), `sw.js does not precache fonts/${f}`);
    }
});

test('every file the service worker precaches actually exists', () => {
    const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]);
    for (const a of assets) {
        assert.ok(existsSync(join(ROOT, a)), `sw.js precaches a missing file: ${a}`);
    }
});

test('the cache name is bumped away from earlier releases', () => {
    const m = sw.match(/const CACHE = '([^']+)'/);
    assert.ok(m, 'no CACHE constant');
    assert.match(m[1], /^arcanum-v\d+$/);
});

test('the manifest is complete and its icons exist', () => {
    for (const k of ['name', 'short_name', 'start_url', 'scope', 'display',
        'background_color', 'theme_color', 'icons']) {
        assert.ok(manifest[k], `manifest missing ${k}`);
    }
    assert.ok(manifest.icons.length >= 2);
    for (const icon of manifest.icons) {
        assert.ok(existsSync(join(ROOT, icon.src)), `manifest icon missing: ${icon.src}`);
        assert.match(icon.sizes, /^\d+x\d+$/);
    }
    assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'), 'no maskable icon');
});

test('the manifest does not lock orientation', () => {
    // portrait lock also applies to tablets and desktop in an installed PWA
    assert.equal(manifest.orientation, undefined);
});

test('social preview metadata is coherent', () => {
    const meta = (prop) => {
        const m = html.match(
            new RegExp(`<meta[^>]*(?:property|name)="${prop}"[^>]*content="([^"]*)"`));
        return m && m[1];
    };
    const img = meta('og:image');
    assert.ok(img, 'no og:image');
    assert.ok(existsSync(join(ROOT, img)), `og:image missing on disk: ${img}`);
    const card = meta('twitter:card');
    // summary_large_image needs a wide asset; a square icon must use summary
    if (card === 'summary_large_image') {
        assert.notMatch(img, /icon-\d+\.png/,
            'summary_large_image declared but og:image is a square icon');
    }
    assert.ok(meta('og:title') && meta('og:description'));
});

test('the document declares a single visible h1 per screen', () => {
    // one in the input panel, one in the results masthead; only one is ever shown
    const h1s = html.match(/<h1[\s>]/g) || [];
    assert.equal(h1s.length, 2, 'expected exactly two h1 elements');
    assert.match(html, /<h1 class="masthead-name"/, 'results view has no h1');
    const h2s = html.match(/<h2[\s>]/g) || [];
    assert.ok(h2s.length >= 8, `expected section h2s, found ${h2s.length}`);
    assert.doesNotMatch(html, /role="heading"/, 'use real heading elements');
});

test('the publish allowlist covers everything the service worker precaches', () => {
    // if sw.js precaches a file that build-site.mjs never copies, install()
    // rejects and the PWA silently stops working offline in production
    const build = readFileSync(join(ROOT, 'tools', 'build-site.mjs'), 'utf8');
    const files = [...build.matchAll(/^\s*'([^']+)',?$/gm)].map((m) => m[1]);
    const dirs = (build.match(/const DIRS = \[([^\]]*)\]/) || [, ''])[1]
        .split(',').map((s) => s.trim().replace(/'/g, '')).filter(Boolean);

    const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]);
    for (const a of assets) {
        const published = files.includes(a) || dirs.some((d) => a.startsWith(d + '/'));
        assert.ok(published, `sw.js precaches "${a}" but build-site.mjs never publishes it`);
    }
});

test('the publish allowlist refuses to ship the repo-only files', () => {
    const build = readFileSync(join(ROOT, 'tools', 'build-site.mjs'), 'utf8');
    const block = build.match(/const FORBIDDEN = \[([\s\S]*?)\];/)[1];
    const guards = [...block.matchAll(/\/((?:\\.|[^/])+)\/([gimsuy]*)/g)]
        .map((m) => new RegExp(m[1], m[2]));
    assert.ok(guards.length >= 6, `only ${guards.length} guards parsed`);

    for (const p of ['package.json', 'package-lock.json', 'node_modules/x.js',
        'test/engine.test.mjs', 'test/harness.mjs', 'tools/build-site.mjs',
        '.github/workflows/deploy.yml', 'README.md', 'ACCESSIBILITA-AAA.md',
        'index.original.backup.html']) {
        assert.ok(guards.some((re) => re.test(p)), `nothing would block ${p}`);
    }
    for (const p of ['index.html', 'sw.js', 'manifest.webmanifest',
        'icon-192.png', 'icon-maskable-512.png', 'fonts/dm-mono-400-latin.woff2']) {
        assert.ok(!guards.some((re) => re.test(p)), `${p} is wrongly blocked`);
    }
});

test('the deploy workflow runs the tests before publishing', () => {
    const wf = join(ROOT, '.github', 'workflows', 'deploy.yml');
    assert.ok(existsSync(wf), 'no deploy workflow');
    const y = readFileSync(wf, 'utf8');
    assert.match(y, /needs:\s*test/, 'deploy does not depend on the test job');
    assert.match(y, /npm test/, 'workflow never runs the suite');
    assert.match(y, /npm run test:mutation/, 'workflow never runs the mutation check');
    assert.match(y, /path:\s*_site/, 'workflow does not publish _site');
});
