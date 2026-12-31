/* The shipped files have to agree with each other: fonts declared in CSS must
   exist, the service worker must precache what the page needs, and nothing may
   reach out to a third party. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDEX, loadEngine } from './harness.mjs';

/* INDEX may be a mutated copy in a temp directory (see tools/mutation-check.mjs),
   so only the HTML comes from there. Every sibling file — sw.js, the manifest,
   fonts, tools/, .github/ — is read from the real project root; deriving them
   from the copy made this file crash on load, which would let a mutation look
   "caught" when in fact nothing was asserted. */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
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
    assert.ok(declaredFonts.length >= 2, `only ${declaredFonts.length} faces declared`);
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
        [...html.matchAll(/--(?:read|serif):\s*([^;]+);/g)]
            .flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]))
    );
    // the reading stack names faces already on the device: nothing to download
    const onDevice = new Set(['Iowan Old Style', 'Palatino Linotype', 'Book Antiqua', 'Noto Serif']);
    assert.ok(used.has('Cinzel'), `the display face is missing, got ${[...used]}`);
    for (const fam of used) {
        if (onDevice.has(fam)) continue;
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

test('every Major has an illustration of its own, available offline', () => {
    // VI e XI dividono il glifo della bilancia: senza `art` dividerebbero anche il disegno
    const names = loadEngine().MAJOR_META.map((m) => m.sym);
    assert.equal(new Set(names).size, 22, 'two Majors share an illustration');
    for (const n of names) {
        assert.ok(sw.includes(`'./arte/${n}.webp'`), `sw.js does not precache arte/${n}.webp`);
    }
});

test('every court card and every suit sign is engraved, available offline', () => {
    const { ARCANA_META, SUIT_SYM, RANK_ID } = loadEngine();
    const suits = Object.values(SUIT_SYM);
    const names = suits.flatMap((s) => [`seme-${s}`, `seme-${s}-carta`,
        ...RANK_ID.slice(10).map((r) => `${r}-${s}`)]);
    assert.equal(names.length, 24);
    for (const n of names) {
        assert.ok(sw.includes(`'./arte/${n}.webp'`), `sw.js does not precache arte/${n}.webp`);
    }
    const majors = ARCANA_META.slice(0, 22).map((m) => m.sym);
    const wanted = new Set([...majors, ...names].map((n) => `${n}.webp`));
    const orphans = readdirSync(join(ROOT, 'arte')).filter((f) => !wanted.has(f));
    assert.deepEqual(orphans, [], `orphan illustrations are shipped: ${orphans.join(', ')}`);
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
    // crawlers do not resolve relative addresses: the image needs the full one
    const SITE = 'https://dslv-tech.github.io/arcanum/';
    assert.ok(img.startsWith(SITE), `og:image is not absolute: ${img}`);
    assert.ok(existsSync(join(ROOT, img.slice(SITE.length))), `og:image missing on disk: ${img}`);
    assert.equal(meta('twitter:image'), img);
    const card = meta('twitter:card');
    // summary_large_image needs a wide asset; a square icon must use summary
    if (card === 'summary_large_image') {
        assert.doesNotMatch(img, /icon-\d+\.png/,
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
        'icon-192.png', 'icon-maskable-512.png', 'fonts/cinzel-400-800-latin.woff2']) {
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

test('interactive header controls keep a 44px touch target', () => {
    // WCAG 2.5.5 (AAA), which the README claims. Padding may shrink on narrow
    // screens; min-width/min-height must not.
    for (const sel of ['.lang-btn', '.theme-btn']) {
        const rule = html.match(
            new RegExp(`\\${sel}\\s*\\{([^}]*)\\}`)
        );
        assert.ok(rule, `no rule for ${sel}`);
        const mw = rule[1].match(/min-width:\s*(\d+)px/);
        const mh = rule[1].match(/min-height:\s*(\d+)px/);
        assert.ok(mw && +mw[1] >= 44, `${sel} min-width is ${mw && mw[1]}`);
        assert.ok(mh && +mh[1] >= 44, `${sel} min-height is ${mh && mh[1]}`);
    }
    // no media query may shrink them below the threshold either
    for (const m of html.matchAll(/(?:\.lang-btn|\.theme-btn)[^{]*\{([^}]*)\}/g)) {
        for (const prop of ['min-width', 'min-height']) {
            const v = m[1].match(new RegExp(`${prop}:\\s*(\\d+)px`));
            if (v) assert.ok(+v[1] >= 44, `${prop}: ${v[1]}px is below 44`);
        }
    }
});

test('the theme control is a single toggle, not a pair of buttons', () => {
    assert.match(html, /id="theme-toggle"/, 'no theme toggle');
    const themeButtons = html.match(/class="[^"]*theme-btn[^"]*"/g) || [];
    assert.equal(themeButtons.length, 1,
        `expected one theme control, found ${themeButtons.length}`);
});

test('the language switch is one segmented control, not separate boxes', () => {
    const group = html.match(/\.lang-switch\s*\{([^}]*)\}/);
    assert.ok(group, 'no .lang-switch rule');
    assert.match(group[1], /border:\s*1px/, 'the group has no outline of its own');
    const btn = html.match(/\.lang-btn\s*\{([^}]*)\}/);
    assert.match(btn[1], /border:\s*0/, 'segments still draw their own full box');
});

test('bundled fonts ship with their OFL licence and attribution', () => {
    // SIL OFL 1.1 permits redistribution only if each copy carries the
    // copyright notice and the licence. Shipping the woff2 files alone is a
    // licence violation, and it is invisible until someone checks.
    const dir = join(ROOT, 'fonts');
    const licences = readdirSync(dir).filter((f) => /^OFL-.*\.txt$/.test(f));
    for (const f of licences) {
        const text = readFileSync(join(dir, f), 'utf8');
        assert.match(text, /SIL OPEN FONT LICENSE Version 1\.1/, `${f} is not an OFL text`);
        assert.match(text, /^Copyright/, `${f} has no copyright line`);
    }

    const notice = readFileSync(join(dir, 'README.txt'), 'utf8');
    // every family named in an @font-face must be credited
    const families = new Set(
        [...html.matchAll(/@font-face\s*\{[^}]*font-family:\s*'([^']+)'/g)].map((m) => m[1])
    );
    assert.ok(licences.length >= families.size,
        `${licences.length} licence files for ${families.size} families`);
    for (const fam of families) {
        assert.ok(notice.includes(fam), `${fam} is bundled but not credited in fonts/README.txt`);
    }
});

test('the licence files reach the published site', () => {
    const build = readFileSync(join(ROOT, 'tools', 'build-site.mjs'), 'utf8');
    const dirs = (build.match(/const DIRS = \[([^\]]*)\]/) || [, ''])[1];
    assert.match(dirs, /'fonts'/, 'fonts/ is not published as a directory');
    // FORBIDDEN must not strip the .txt notices out of fonts/
    const block = build.match(/const FORBIDDEN = \[([\s\S]*?)\];/)[1];
    const guards = [...block.matchAll(/\/((?:\\.|[^/])+)\/([gimsuy]*)/g)]
        .map((m) => new RegExp(m[1], m[2]));
    for (const p of ['fonts/OFL-Cinzel.txt', 'fonts/README.txt']) {
        assert.ok(!guards.some((re) => re.test(p)), `${p} would be stripped from the build`);
    }
});

test('the entertainment disclaimer is present and always visible', () => {
    // it lives in the footer, so it shows on the input screen and on a reading
    assert.match(html, /data-i18n="disclaimer"/, 'no disclaimer node');
    const footer = html.match(/<footer[\s\S]*?<\/footer>/);
    assert.ok(footer, 'no footer');
    assert.match(footer[0], /data-i18n="disclaimer"/,
        'the disclaimer is not in the footer, so it can be scrolled past or hidden');
});

test('no legacy word-break that splits words mid-token', () => {
    // `word-break: break-word` behaves like `overflow-wrap: anywhere`: it makes
    // min-content one character wide, so inside flex/grid items words break far
    // too eagerly. It was cutting the Roman numeral XVIII in half.
    // strip comments first: the explanation of why it was removed names it
    const css = html.replace(/\/\*[\s\S]*?\*\//g, '');
    const decls = [...css.matchAll(/word-break:\s*([\w-]+)/g)].map((m) => m[1]);
    assert.ok(!decls.includes('break-word'),
        'word-break: break-word is back; use overflow-wrap: break-word instead');
    // the safety net for a very long name must stay
    assert.match(html, /overflow-wrap:\s*break-word/, 'no overflow-wrap fallback');
});

test('Roman numerals can never wrap', () => {
    const rule = html.match(/\.seq-roman[^{]*\{([^}]*)\}/g) || [];
    const joined = rule.join(' ');
    assert.match(joined, /white-space:\s*nowrap/,
        'seq-roman may split XVIII across two lines');
    // and the column has to be able to grow to fit the longest numeral
    const item = html.match(/\.seq-item\s*\{([^}]*)\}/);
    assert.match(item[1], /grid-template-columns:\s*minmax\(/,
        'a fixed numeral column cannot fit XVIII');
});

test('headings balance their lines and body text avoids widows', () => {
    const balance = html.match(/text-wrap:\s*balance/g) || [];
    const pretty = html.match(/text-wrap:\s*pretty/g) || [];
    assert.ok(balance.length >= 1, 'no text-wrap: balance rule');
    assert.ok(pretty.length >= 1, 'no text-wrap: pretty rule');

    // the blocks most prone to a lone last word must be covered
    const balanceBlock = html.match(/([^}]*)\{\s*text-wrap:\s*balance/);
    for (const sel of ['.masthead-name', '.num-label', '.section-title', '.btn-primary']) {
        assert.ok(balanceBlock[1].includes(sel), `${sel} is not line-balanced`);
    }
    const prettyBlock = html.match(/([^}]*)\{\s*text-wrap:\s*pretty/);
    for (const sel of ['.num-expl', '.gloss-def', '.reading-num']) {
        assert.ok(prettyBlock[1].includes(sel), `${sel} is not widow-protected`);
    }
});

test('the numerology cards drop to one column on phones', () => {
    // Two-up, the measure tops out around 34 characters per line at 560px and
    // falls to 20 at 375px — far under the 45-75 that reads comfortably. The
    // identity cards hold two or three words each and stay two-up on purpose.
    const blocks = [];
    const re = /@media \(max-width: 560px\)\s*\{/g;
    let m;
    while ((m = re.exec(html))) {                 // brace-match each block
        let i = m.index + m[0].length, depth = 1;
        while (i < html.length && depth > 0) {
            if (html[i] === '{') depth++;
            else if (html[i] === '}') depth--;
            i++;
        }
        blocks.push(html.slice(m.index, i));
    }
    assert.ok(blocks.length, 'no 560px breakpoint');
    const mobile = blocks.join('\n');
    assert.match(mobile, /\.numero-grid \{ grid-template-columns: 1fr;/,
        'the numerology grid is still two columns on a phone');
    assert.match(mobile, /\.identity-grid \{ grid-template-columns: 1fr 1fr/,
        'the identity grid should stay two-up');
});

test('narrow text hyphenates rather than being cut without a hyphen', () => {
    const rule = html.match(/hyphens:\s*auto;([\s\S]{0,300}?)\}/);
    assert.ok(rule, 'no hyphens: auto rule');
    assert.match(rule[1], /hyphenate-limit-chars:\s*\d+ \d+ \d+/,
        'unbounded hyphenation leaves two-letter stubs');
    // the selectors carrying prose in a narrow column must opt in
    const block = html.match(/([^}]*)\{\s*\n\s*hyphens: auto/);
    for (const sel of ['.num-expl', '.num-plain', '.num-archetype']) {
        assert.ok(block[1].includes(sel), `${sel} can be cut without a hyphen`);
    }
});

/* ─── Il tavolo compatto ───────────────────────────────────────────────────
   Su schermo stretto le stese numerose passano a mini-carte più un pannello
   di dettaglio. Le regole che lo rendono utilizzabile sono poche e fragili:
   qui sono fissate perché non si perdano in una modifica successiva. */

test('the compact board stacks its blocks instead of flexing them', () => {
    /* As a flex item the Celtic cross let itself be squeezed below its own
       height and the staff and the detail panel landed on top of it. */
    const rule = html.match(/\.board-compact\.spread-celtic\s*\{([^}]*)\}/);
    assert.ok(rule, 'no compact rule for the Celtic Cross');
    assert.match(rule[1], /display:\s*block/,
        'the compact Celtic board must not be a flex container');
});

test('the detail panel appears only on a compact board', () => {
    // on a full-size board the cards carry their own text; showing the panel
    // there would print every meaning twice
    const base = html.match(/\n\s*\.card-detail\s*\{([^}]*)\}/);
    assert.ok(base, 'no .card-detail rule');
    assert.match(base[1], /display:\s*none/, '.card-detail must start hidden');
    assert.match(html, /\.board-compact\s+\.card-detail\s*\{[^}]*display:\s*block/,
        'nothing ever reveals .card-detail');
});

test('the compact board keeps every control above the 44px touch target', () => {
    for (const sel of ['.cd-step', '.suit-summary']) {
        const rule = html.match(new RegExp('\\' + sel + '\\s*\\{([^}]*)\\}'));
        assert.ok(rule, `no rule for ${sel}`);
        const m = rule[1].match(/min-height:\s*(\d+)px/);
        assert.ok(m, `${sel} declares no min-height`);
        assert.ok(Number(m[1]) >= 44, `${sel} is ${m[1]}px, below the 44px target`);
    }
});

test('the four suits are a closed accordion, not 56 more rows', () => {
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    assert.match(script, /createElement\('details'\)/,
        'the suits must use native disclosure, which works without script');
    assert.doesNotMatch(script, /acc\.open\s*=\s*true/,
        'a suit that starts open defeats the point of collapsing them');
});

test('the position number under a compact tile is hidden from assistive tech', () => {
    // the card's own aria-label already names its position; the badge would
    // read as a bare digit after it
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    const badge = script.match(/num\.className = 'tile-num';([\s\S]{0,200})/);
    assert.ok(badge, 'no tile-num badge');
    assert.match(badge[1], /aria-hidden/, 'the tile number is announced twice');
});

/* ─── La lettura ricordata ─────────────────────────────────────────────────
   Nome e data di nascita finiscono in localStorage solo se lo chiedi tu. Le
   quattro proprietà che rendono accettabile quella scelta sono verificate
   qui, perché sono esattamente quelle che una modifica distratta erode. */

test('remembering a reading is opt-in, never the default', () => {
    const box = html.match(/<input type="checkbox" id="remember-me"[^>]*>/);
    assert.ok(box, 'no remember control');
    assert.doesNotMatch(box[0], /\bchecked\b/,
        'the box ships ticked: a name and a date would be stored without being asked for');
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    assert.doesNotMatch(script, /rememberBox\.checked\s*=\s*true;\s*\n\s*storeRemembered/,
        'nothing may tick the box on the user’s behalf and store in the same breath');
});

test('purging the data purges the remembered reading too', () => {
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    const handler = script.match(/getElementById\('btn-restart'\)\.addEventListener\('click',[\s\S]{0,300}?\}\);/);
    assert.ok(handler, 'no restart handler');
    assert.match(handler[0], /forgetRemembered\(\)/,
        '"Purge Data" reloads the page but leaves the stored name behind');
});

test('a forget control is always within reach', () => {
    assert.match(html, /id="wb-forget"/, 'the welcome panel offers no way to forget');
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    const handler = script.match(/forget\.addEventListener\('click',[\s\S]*?\n        \}\);/);
    assert.ok(handler, 'the forget button is never wired up');
    assert.match(handler[0], /forgetRemembered\(\)/, 'the forget button does not clear storage');
});

test('what comes back out of storage is validated, not trusted', () => {
    // another tab, an older version or a hand-edited value all land here
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    const fn = script.match(/function loadRemembered\(\)[\s\S]*?\n    \}/);
    assert.ok(fn, 'no loadRemembered');
    assert.match(fn[0], /validName\(/, 'a stored name is used without validation');
    assert.match(fn[0], /validDate\(/, 'a stored date is used without validation');
    assert.match(fn[0], /catch/, 'a corrupt stored value would throw on load');
});

test('the remember note says where the data goes, in every language', () => {
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    const notes = [...script.matchAll(/rememberNote: '([^']*)'/g)].map((m) => m[1]);
    assert.equal(notes.length, 3, 'expected one note per language');
    for (const n of notes) {
        assert.ok(n.length > 60, `too vague to be informed consent: ${n}`);
    }
});

test('a permalink pasted into an open tab is acted on', () => {
    /* Same-document navigation: without this the recipient sees their own old
       reading and concludes the link is broken. */
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    const handler = script.match(/addEventListener\('hashchange',[\s\S]*?\n    \}\);/);
    assert.ok(handler, 'nothing listens for hashchange');
    assert.match(handler[0], /location\.reload\(\)/, 'the handler never opens the shared reading');
    // every section chip in the nav is a fragment too, and fires the same event
    assert.match(handler[0], /validName\(n\)[\s\S]*validDate\(d\)/,
        'the handler would reload on every anchor click');
});

test('the Yes/No spread is the only one that takes a question', () => {
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    assert.match(script, /yesno:\s*\{[^}]*asks:\s*true/, 'Yes/No no longer declares asks');
    // the flag, not the spread's name, is what gates the question everywhere
    assert.doesNotMatch(script, /spread === 'yesno'|id === 'yesno'/,
        'a hard-coded name would drift from the flag');
});

/* Safari does not always honour backface-visibility: without an explicit rule a
   face-down card showed its face, mirrored, before anyone had turned it. */
test('a face-down card hides its face without relying on backface-visibility', () => {
    assert.match(html, /\.tarot-card:not\(\.flipped\) \.card-front \{ visibility: hidden; \}/);
});
