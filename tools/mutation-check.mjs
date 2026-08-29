/* Are the tests actually load-bearing?

   Re-introduces each bug that really shipped, into a throwaway copy of
   index.html, and asserts the suite goes red. A suite that stays green here
   proves nothing about the suite that stays green on the real file.

   Run: npm run test:mutation */

import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REAL = join(HERE, '..', 'index.html');
const TEST_GLOB = join(HERE, '..', 'test', '*.test.mjs');
const original = readFileSync(REAL, 'utf8');

/* Each mutation reverts one historical bug. */
const MUTATIONS = [
    {
        name: 'shuffle reduced with LCG low bits (biased draw)',
        apply: (s) => s.replace(
            'const j = Math.floor(rnd() * (i + 1));',
            'const j = (Math.imul(seed, 1664525) + 1013904223 + i) % (i + 1);'
        )
    },
    {
        // The historical bug needed BOTH halves: a seed linear in the date and a
        // modulo reduction. Hashing the seed alone already fixes it, so the
        // mutation has to restore the modulo to be a real defect.
        name: 'daily draw reduced with a raw modulo (deck collapses per life path)',
        apply: (s) => s
            .replace(
                "return hash32('daily#' + dayKey + '#' + personKey(name, dob));",
                'return ((date.getFullYear()*10000 + date.getMonth()*100 + date.getDate()) * (name.length || 1)) >>> 0;'
            )
            .replace(
                'idx: Math.floor(rnd() * deckCount(deck)),',
                'idx: (seed >>> 0) % deckCount(deck),'
            )
    },
    {
        name: 'name seed as a character sum (anagrams collide)',
        apply: (s) => s.replace(
            '        const key = personKey(name, dob);',
            '        const key = String(name.split("").reduce((a,c)=>a+c.charCodeAt(0),0));'
        )
    },
    {
        // Shipping the Minor Arcana without versioning the deck would have
        // silently rewritten every reading anyone had ever shared.
        name: 'the legacy 22-card deck is ignored (old permalinks deal new cards)',
        apply: (s) => s.replace(
            'function deckCount(deck) { return DECK_SIZE[deck] || DECK_SIZE[DECK_DEFAULT]; }',
            'function deckCount(deck) { return DECK_SIZE[DECK_DEFAULT]; }'
        )
    },
    {
        name: 'the three-card seed is qualified by its spread (old readings change)',
        apply: (s) => s.replace(
            "        if (!spread || spread === SPREAD_DEFAULT) return hash32('sigils#' + key);",
            "        if (!spread) return hash32('sigils#' + key);"
        )
    },
    {
        name: 'every spread draws from the same seed (four identical readings)',
        apply: (s) => s.replace(
            "            : 'sigils#' + spread + '#' + key);",
            "            : 'sigils#' + key);"
        )
    },
    {
        name: 'a reversal stops flipping the Yes/No verdict',
        apply: (s) => s.replace('const score = card.rev ? -pol : pol;',
                                'const score = pol;')
    },
    {
        name: 'a spread declares fewer positions than it draws',
        apply: (s) => s.replace(
            '                    positions: ["Azione · Bastoni","Emozioni · Coppe","Mente · Spade","Materia · Denari"] },',
            '                    positions: ["Azione · Bastoni","Emozioni · Coppe","Mente · Spade"] },'
        )
    },
    {
        name: 'an Italian reading template glues a preposition onto a card key',
        apply: (s) => s.replace('nelle Coppe il sentimento chiede {k1}',
                                'nelle Coppe il sentimento parla di {k1}')
    },
    {
        name: 'a Minor Arcanum loses its plain-language line',
        apply: (s) => s.replace(
            '                "Un\'idea nuova che chiede di partire: energia allo stato puro.",',
            '                "",'
        )
    },
    {
        name: 'two Minor Arcana end up with the same name',
        apply: (s) => s.replace('{n:"Due di Bastoni"', '{n:"Asso di Bastoni"')
    },
    {
        // As a flex item the compact cross was squeezed below its own height
        // and the staff and detail panel were painted over it.
        name: 'the compact Celtic board goes back to being a flex container',
        apply: (s) => s.replace('.board-compact.spread-celtic { display: block; }',
                                '.board-compact.spread-celtic { display: flex; flex-direction: column; }')
    },
    {
        name: 'the three big Sigils are compacted too',
        apply: (s) => s.replace(
            "const COMPACT_MQ = { celtic: '(max-width: 1039px)', suits: '(max-width: 560px)' };",
            "const COMPACT_MQ = { celtic: '(max-width: 1039px)', suits: '(max-width: 560px)', ppf: '(max-width: 560px)' };"
        )
    },
    {
        name: 'the detail panel is shown next to full-size cards as well',
        apply: (s) => s.replace('            display: none;\n        }\n        .board-compact .card-detail { display: block; }',
                                '            display: block;\n        }\n        .board-compact .card-detail { display: block; }')
    },
    {
        name: 'a detail-panel arrow drops below the 44px touch target',
        apply: (s) => s.replace('            min-width: 44px; min-height: 44px; padding: 8px 14px;',
                                '            min-width: 30px; min-height: 30px; padding: 8px 14px;')
    },
    {
        name: 'the suit accordions ship open (56 rows unrolled again)',
        apply: (s) => s.replace("            acc.className = 'suit-acc';",
                                "            acc.className = 'suit-acc';\n            acc.open = true;")
    },
    {
        name: 'the remember box ships ticked (name and DOB stored unasked)',
        apply: (s) => s.replace('<input type="checkbox" id="remember-me">',
                                '<input type="checkbox" id="remember-me" checked>')
    },
    {
        name: '"Purga Dati" leaves the remembered name in storage',
        apply: (s) => s.replace(
            '        // the button promises to purge the data: a remembered reading is data\n        forgetRemembered();\n', '')
    },
    {
        name: 'a stored reading is trusted without validation',
        apply: (s) => s.replace(
            "            if (!v || !validName(String(v.n || '')) || !validDate(String(v.d || ''))) return null;",
            '            if (!v) return null;')
    },
    {
        name: 'an Italian template glues a preposition onto an article again',
        apply: (s) => s.replace('mentre alle spalle si allontana {k3}',
                                'mentre alle spalle resta indietro il {k3}')
    },
    {
        name: 'a card key loses its capital and reads as a typo mid-sentence',
        apply: (s) => s.replace('"Il Seme del Fuoco","La Visione"',
                                '"il Seme del Fuoco","La Visione"')
    },
    {
        name: 'a reading template picks up a double space',
        apply: (s) => s.replace('Il Passato porta {k0}; il Presente',
                                'Il Passato porta {k0};  il Presente')
    },
    {
        // one card for life: every question the same person ever asked got the
        // same answer, which is not an oracle
        name: 'the Yes/No draw ignores the question',
        apply: (s) => s.replace(
            "        const q = (SPREADS[spread] && SPREADS[spread].asks) ? normalizeQuestion(question) : '';",
            "        const q = '';")
    },
    {
        name: 'the question leaks into the other spreads',
        apply: (s) => s.replace(
            "        const q = (SPREADS[spread] && SPREADS[spread].asks) ? normalizeQuestion(question) : '';",
            '        const q = normalizeQuestion(question);')
    },
    {
        name: 'punctuation makes the same question a different one',
        apply: (s) => s.replace(
            "            .replace(/^[\"'«»“”\\s]+|[\"'«»“”\\s?!.…]+$/g, '');",
            "            .replace(/^\\s+|\\s+$/g, '');")
    },
    {
        name: 'the oracle goes back to saying yes half the time',
        apply: (s) => s.replace(
            '        swords:    [ 1, 0,-1, 0,-1, 1,-1,-1,-1,-1,-1,-1, 0, 0],',
            '        swords:    [ 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],')
    },
    {
        name: 'the Celtic reading goes back to all-or-nothing',
        apply: (s) => s.replace(
            "        celtic: { count: 10, size: 'sm', stages: [6, 10], templates: ['readingCeltic', 'readingCelticStaff'] },",
            "        celtic: { count: 10, size: 'sm' },")
    },
    {
        name: 'a pasted permalink is ignored in an open tab',
        apply: (s) => s.replace("    window.addEventListener('hashchange', () => {",
                                "    window.addEventListener('hashchange_disabled', () => {")
    },
    {
        name: 'the hashchange handler reloads on every navigation anchor',
        apply: (s) => s.replace(
            "        if (!n || !d || !validName(n) || !validDate(d)) return;   // #sec-tarot and friends",
            '        if (false) return;')
    },
    {
        name: 'Chinese zodiac ignores the lunar new year',
        apply: (s) => s.replace(
            'const lunarYear = (cny !== null && doy < cny) ? year - 1 : year;',
            'const lunarYear = year;'
        )
    },
    {
        name: 'one wrong Chinese New Year entry in the table',
        apply: (s) => s.replace("'ati8qe4nc1k9sg5", "'bti8qe4nc1k9sg5")
    },
    {
        name: 'master numbers reduced away',
        apply: (s) => s.replace(
            'if (this.masters.has(n) || n < 10) return n;',
            'if (n < 10) return n;'
        )
    },
    {
        name: 'zodiac boundary off by one day',
        apply: (s) => s.replace('[[1,20],[2,19],', '[[1,20],[2,20],')
    },
    {
        name: 'Y counted as a vowel',
        apply: (s) => s.replace(
            "vowels: new Set(['a','e','i','o','u']),",
            "vowels: new Set(['a','e','i','o','u','y']),"
        )
    },
    {
        name: 'future dates accepted',
        apply: (s) => s.replace('return dt <= today && dt.getFullYear() >= 1000;',
            'return dt.getFullYear() >= 1000;')
    },
    {
        name: 'escapeHtml stops escaping angle brackets',
        apply: (s) => s.replace("'<':'&lt;','>':'&gt;',", "'<':'<','>':'>',")
    },
    {
        name: 'a UI string dropped from the Spanish dictionary',
        apply: (s) => s.replace("                tarotReveal: 'Revelar la carta — {pos}',\n", '')
    },
    {
        name: 'a placeholder lost from an English template',
        apply: (s) => s.replace(
            'dateInfo: \'Born {d}/{m}/{y} · Life Path {cy} · Personal Year {py}\',',
            'dateInfo: \'Born {d}/{m}/{y} · Life Path {cy} · Personal Year\','
        )
    },
    {
        name: 'share link falls back to a query string (leaks name and DOB to logs)',
        apply: (s) => s.replace("return baseURL() + '#' + p.toString();",
                                "return baseURL() + '?' + p.toString();")
    },
    {
        name: 'baseURL uses location.origin (breaks on file://)',
        apply: (s) => s.replace("function baseURL() { return location.href.split(/[?#]/)[0]; }",
                                "function baseURL() { return location.origin + location.pathname; }")
    },
    {
        name: 'a self-hosted font reference points back at the CDN',
        apply: (s) => s.replace('src: url(fonts/dm-mono-400-latin.woff2)',
                                'src: url(https://fonts.gstatic.com/s/dmmono/v14/x.woff2)')
    },
    {
        name: 'a font is declared but never shipped',
        apply: (s) => s.replace('url(fonts/syne-600-800-latin.woff2)',
                                'url(fonts/syne-999-latin.woff2)')
    },
    {
        name: 'the results view loses its h1',
        apply: (s) => s.replace('<h1 class="masthead-name" id="res-name">',
                                '<div class="masthead-name" id="res-name">')
                       .replace('</h1>\n                <div class="masthead-sub"',
                                '</div>\n                <div class="masthead-sub"')
    },
    {
        name: 'a font preload loses crossorigin (font fetched twice)',
        apply: (s) => s.replace('href="fonts/dm-mono-400-latin.woff2" crossorigin>',
                                'href="fonts/dm-mono-400-latin.woff2">')
    },
    {
        name: 'a ui key referenced by the code is missing from every dictionary',
        apply: (s) => s
            .replace("                themeToDark: 'Passa al tema Occulto / Scuro',\n", '')
            .replace("                themeToDark: 'Switch to the Occult / Dark theme',\n", '')
            .replace("                themeToDark: 'Cambiar al tema Oculto / Oscuro',\n", '')
    },
    {
        name: 'a language button drops below the 44px touch target',
        apply: (s) => s.replace('min-height: 44px; min-width: 44px;\n        }\n        .lang-switch .lang-btn:first-child',
                                'min-height: 32px; min-width: 32px;\n        }\n        .lang-switch .lang-btn:first-child')
    },
    {
        name: 'a font family is bundled without being credited',
        apply: (s) => s.replace("font-family: 'Syne';", "font-family: 'Syne Uncredited';")
    },
    {
        name: 'the entertainment disclaimer is removed from the page',
        apply: (s) => s.replace(/\n\s*<p class="footer-disclaimer"[\s\S]*?<\/p>/, '')
    },
    {
        name: 'the disclaimer is watered down to a vague phrase',
        apply: (s) => s.replace(
            /disclaimer: 'ARCANUM is a creative work[^']*',/,
            "disclaimer: 'ARCANUM is just for fun.',")
    },
    {
        name: 'legacy word-break returns and splits words mid-token',
        apply: (s) => s.replace('            overflow-wrap: break-word;\n        }',
                                '            overflow-wrap: break-word;\n            word-break: break-word;\n        }')
    },
    {
        name: 'the Roman numeral column goes back to a fixed width',
        apply: (s) => s.replace('grid-template-columns: minmax(46px, max-content) 1fr',
                                'grid-template-columns: 46px 1fr')
    },
    {
        name: 'headings lose line balancing',
        apply: (s) => s.replace('            text-wrap: balance;\n        }', '        }')
    },
    {
        name: 'the numerology cards go back to two columns on phones',
        apply: (s) => s.replace('.numero-grid { grid-template-columns: 1fr; gap: 12px; }',
                                '.numero-grid { grid-template-columns: 1fr 1fr; gap: 10px; }')
    },
    {
        name: 'hyphenation loses its minimum-fragment limit',
        apply: (s) => s.replace('            hyphenate-limit-chars: 7 3 3;\n', '')
    },
];

const dir = mkdtempSync(join(tmpdir(), 'arcanum-mutation-'));
let survivors = 0;

console.log(`Checking ${MUTATIONS.length} mutations against the suite\n`);

for (const mut of MUTATIONS) {
    const mutated = mut.apply(original);
    if (mutated === original) {
        console.log(`  ??  ${mut.name}\n      MUTATION DID NOT APPLY — pattern no longer present`);
        survivors++;
        continue;
    }
    const path = join(dir, 'index.html');
    writeFileSync(path, mutated);

    let caught = false;
    try {
        execFileSync(process.execPath, ['--test', TEST_GLOB], {
            env: { ...process.env, ARCANUM_INDEX: path },
            stdio: 'pipe'
        });
    } catch {
        caught = true;   // suite failed, which is what we want
    }
    console.log(`  ${caught ? '✔ caught ' : '✘ SURVIVED'}  ${mut.name}`);
    if (!caught) survivors++;
}

rmSync(dir, { recursive: true, force: true });

console.log();
if (survivors) {
    console.error(`${survivors} mutation(s) survived — the suite has blind spots.`);
    process.exit(1);
}
console.log('All mutations caught.');
