/* Every language must be a complete, structurally identical translation.
   A missing key renders as an empty node; a lost {placeholder} silently drops
   the value it was carrying. Neither is visible without looking. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadEngine, INDEX } from './harness.mjs';

const E = loadEngine();
const T = E.T;
const REF = 'it';
const OTHERS = Object.keys(T).filter((l) => l !== REF);

const ARRAYS = ['loader', 'tarot', 'tarotKeys', 'tarotPlain',
    'zodiac', 'chinese', 'compatLevels', 'glossary'];
const DICTS = ['numero', 'numeroPlain', 'cycleYear', 'cycleKw', 'elements',
    'chakras', 'stones', 'spreads', 'suits'];

const placeholders = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const tags = (s) => [...String(s).matchAll(/<\/?\w+>/g)].map((m) => m[0]).join('');

test('the expected languages are present', () => {
    assert.deepEqual(Object.keys(T).sort(), ['en', 'es', 'it']);
});

test('every language declares its own code and locale', () => {
    for (const [code, d] of Object.entries(T)) {
        assert.equal(d.code, code);
        assert.match(d.locale, /^[a-z]{2}-[A-Z]{2}$/, `${code} locale`);
        assert.ok(d.docTitle, `${code} docTitle`);
    }
});

test('no language is missing a top-level section', () => {
    for (const lang of OTHERS) {
        const missing = Object.keys(T[REF]).filter((k) => !(k in T[lang]));
        assert.deepEqual(missing, [], `${lang} missing: ${missing}`);
    }
});

test('UI keys match exactly — no missing and no leftovers', () => {
    const ref = Object.keys(T[REF].ui).sort();
    for (const lang of OTHERS) {
        assert.deepEqual(Object.keys(T[lang].ui).sort(), ref, `${lang}.ui`);
    }
});

test('no UI string is empty', () => {
    for (const [lang, d] of Object.entries(T)) {
        for (const [k, v] of Object.entries(d.ui)) {
            assert.equal(typeof v, 'string', `${lang}.ui.${k}`);
            assert.ok(v.trim().length > 0, `${lang}.ui.${k} is empty`);
        }
    }
});

test('templates carry the same placeholders in every language', () => {
    for (const k of Object.keys(T[REF].ui)) {
        const ref = placeholders(T[REF].ui[k]);
        for (const lang of OTHERS) {
            assert.equal(placeholders(T[lang].ui[k]), ref,
                `${lang}.ui.${k} placeholders differ from ${REF}`);
        }
    }
});

test('templates carry the same inline markup in every language', () => {
    // these strings are injected with innerHTML
    for (const k of Object.keys(T[REF].ui)) {
        const ref = tags(T[REF].ui[k]);
        for (const lang of OTHERS) {
            assert.equal(tags(T[lang].ui[k]), ref, `${lang}.ui.${k} markup differs`);
        }
    }
});

test('list sections have identical lengths', () => {
    for (const key of ARRAYS) {
        const n = T[REF][key].length;
        for (const lang of OTHERS) {
            assert.equal(T[lang][key].length, n, `${lang}.${key}`);
        }
    }
});

test('keyed sections have identical keys', () => {
    for (const key of DICTS) {
        const ref = Object.keys(T[REF][key]).sort().join(',');
        for (const lang of OTHERS) {
            assert.equal(Object.keys(T[lang][key]).sort().join(','), ref, `${lang}.${key}`);
        }
    }
});

test('there is one tarot entry per arcanum, fully populated', () => {
    for (const [lang, d] of Object.entries(T)) {
        assert.equal(d.tarot.length, E.ARCANA_META.length, `${lang}.tarot length`);
        assert.equal(d.tarotKeys.length, E.ARCANA_META.length, `${lang}.tarotKeys`);
        assert.equal(d.tarotPlain.length, E.ARCANA_META.length, `${lang}.tarotPlain`);
        d.tarot.forEach((c, i) => {
            assert.ok(c.n && c.e && c.kw, `${lang}.tarot[${i}] incomplete`);
        });
        d.tarotPlain.forEach((p, i) => assert.ok(p.trim(), `${lang}.tarotPlain[${i}] empty`));
    }
});

test('the Minor Arcana are complete: four suits of fourteen', () => {
    for (const [lang, d] of Object.entries(T)) {
        assert.equal(d.tarot.length, 78, `${lang} deck size`);
        // names must be unique, or two different cards read as the same card
        const names = d.tarot.map((c) => c.n);
        assert.equal(new Set(names).size, 78, `${lang} has duplicate card names`);
        for (const suit of E.SUITS) {
            const start = 22 + E.SUITS.indexOf(suit) * 14;
            for (let i = 0; i < 14; i++) {
                const idx = start + i;
                assert.equal(E.ARCANA_META[idx].suit, suit, `meta[${idx}].suit`);
                assert.equal(E.ARCANA_META[idx].rank, i + 1, `meta[${idx}].rank`);
                assert.ok(d.tarot[idx].n.trim(), `${lang}.tarot[${idx}].n`);
                assert.ok(d.tarotKeys[idx].trim(), `${lang}.tarotKeys[${idx}]`);
                assert.ok(d.tarotPlain[idx].trim(), `${lang}.tarotPlain[${idx}]`);
            }
        }
    }
});

test('every spread declares as many positions as it draws cards', () => {
    for (const [lang, d] of Object.entries(T)) {
        for (const [id, spec] of Object.entries(E.SPREADS)) {
            const s = d.spreads[id];
            assert.ok(s, `${lang}.spreads.${id} missing`);
            assert.ok(s.name?.trim() && s.hint?.trim(), `${lang}.spreads.${id} unnamed`);
            assert.equal(s.positions.length, spec.count,
                `${lang}.spreads.${id}: ${s.positions.length} labels for ${spec.count} cards`);
            s.positions.forEach((p, i) =>
                assert.ok(p.trim(), `${lang}.spreads.${id}.positions[${i}] empty`));
        }
    }
});

test('only the crowded spreads are compacted on a narrow screen', () => {
    // three big cards and a single Yes/No card already fit a phone: shrinking
    // them would cost the drama and buy nothing
    assert.deepEqual(Object.keys(E.COMPACT_MQ).sort(), ['celtic', 'suits']);
    for (const [id, q] of Object.entries(E.COMPACT_MQ)) {
        assert.ok(E.SPREADS[id], `${id} is not a spread`);
        assert.match(q, /^\(max-width: \d+px\)$/, `${id} threshold: ${q}`);
    }
});

test('every suit the engine can draw is named and described', () => {
    for (const [lang, d] of Object.entries(T)) {
        for (const suit of E.SUITS) {
            const s = d.suits[suit];
            assert.ok(s?.n?.trim(), `${lang}.suits.${suit}.n`);
            assert.ok(s?.el?.trim(), `${lang}.suits.${suit}.el`);
            assert.ok(s?.d?.trim(), `${lang}.suits.${suit}.d`);
        }
    }
});

test('the reading templates account for every drawn card, once', () => {
    /* A spread may tell its reading in stages — the Celtic Cross writes the
       cross first and the staff when it is turned — but between them the
       stages must name every card exactly once: a card in no stage is drawn
       and never read, and a card in two is read twice. */
    const single = { ppf: 'readingTarot', suits: 'readingSuits', yesno: 'readingYesNo' };
    for (const [id, spec] of Object.entries(E.SPREADS)) {
        const templates = spec.templates || [single[id]];
        const stages = spec.stages || [spec.count];
        assert.equal(templates.length, stages.length, `${id}: a stage without a template`);
        assert.equal(stages[stages.length - 1], spec.count,
            `${id}: the last stage must cover the whole spread`);
        for (const [lang, d] of Object.entries(T)) {
            const seen = new Set();
            templates.forEach((key, s) => {
                const tpl = d.ui[key];
                assert.ok(tpl, `${lang}.ui.${key} missing`);
                const from = s === 0 ? 0 : stages[s - 1];
                for (let i = from; i < stages[s]; i++) {
                    assert.ok(tpl.includes(`{k${i}}`), `${lang}.ui.${key} never places {k${i}}`);
                    assert.ok(!seen.has(i), `${lang}: card ${i} is read twice in ${id}`);
                    seen.add(i);
                }
            });
            assert.equal(seen.size, spec.count, `${lang}: ${id} leaves a card unread`);
            for (const key of templates) {
                assert.ok(!d.ui[key].includes(`{k${spec.count}}`),
                    `${lang}.ui.${key} places more cards than ${id} draws`);
            }
        }
    }
});

test('Italian never glues a preposition onto an article-initial card key', () => {
    // the keys read "L'Alleanza", "La Prova" — "parla di {k1}" would print
    // "parla di l'alleanza". Every template must put a verb before the value.
    for (const key of ['readingSuits', 'readingCeltic', 'readingYesNo']) {
        assert.doesNotMatch(T.it.ui[key], /\b(di|a|da|in|su|con|del|della)\s+\{k/,
            `it.ui.${key}`);
    }
});

test('numerology entries cover every reachable number', () => {
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33];
    for (const [lang, d] of Object.entries(T)) {
        for (const n of numbers) {
            assert.ok(d.numero[n]?.arch, `${lang}.numero[${n}].arch`);
            assert.ok(d.numero[n]?.desc, `${lang}.numero[${n}].desc`);
            assert.ok(d.numeroPlain[n], `${lang}.numeroPlain[${n}]`);
            assert.ok(E.numeroData(d, n).arch, `${lang} numeroData(${n})`);
            assert.ok(E.numeroPlainText(d, n), `${lang} numeroPlainText(${n})`);
        }
        assert.ok(d.stones.def, `${lang}.stones.def`);
    }
});

test('every chakra and element referenced by the engine is translated', () => {
    for (const [lang, d] of Object.entries(T)) {
        for (const k of Object.values(E.CHAKRA_BY_SOUL)) {
            assert.ok(d.chakras[k], `${lang}.chakras.${k}`);
        }
        for (const k of Object.values(E.ELEMENT_BY_LIFEPATH)) {
            assert.ok(d.elements[k], `${lang}.elements.${k}`);
        }
        for (const k of E.ZODIAC_ELEMENT) {
            assert.ok(d.elements[k], `${lang}.elements.${k}`);
        }
        assert.ok(d.elements.ether, `${lang}.elements.ether fallback`);
        assert.ok(d.chakras.sacral, `${lang}.chakras.sacral fallback`);
    }
});

test('glossary and compatibility entries are complete', () => {
    for (const [lang, d] of Object.entries(T)) {
        d.glossary.forEach((g, i) => assert.ok(g.t && g.d, `${lang}.glossary[${i}]`));
        d.compatLevels.forEach((c, i) => assert.ok(c.label && c.desc, `${lang}.compatLevels[${i}]`));
        assert.equal(d.compatLevels.length, 4, `${lang}.compatLevels count`);
    }
});

test('Italian avoids the preposition + article collision', () => {
    // "parla di {k0}" with keys like "La Prova" produced "di la prova"
    const it = T.it.ui;
    for (const key of ['readingTarot', 'dailyDescUp', 'dailyDescRev']) {
        assert.doesNotMatch(it[key], /\b(di|a|da|in|su|con)\s+\{/,
            `it.ui.${key} glues a preposition onto an article-initial value`);
    }
});

test('every data-i18n attribute in the markup resolves to a string', () => {
    const html = readFileSync(INDEX, 'utf8');
    const keys = [...html.matchAll(/data-i18n(?:-ph)?="(\w+)"/g)].map((m) => m[1]);
    assert.ok(keys.length > 20, 'expected many translated nodes');
    for (const k of new Set(keys)) {
        for (const [lang, d] of Object.entries(T)) {
            assert.equal(typeof d.ui[k], 'string', `${lang}.ui.${k} used in markup but missing`);
        }
    }
});

test('every language button in the markup has a dictionary', () => {
    const html = readFileSync(INDEX, 'utf8');
    const langs = [...html.matchAll(/data-lang="(\w+)"/g)].map((m) => m[1]);
    assert.ok(langs.length >= 3, 'expected at least three language buttons');
    for (const l of new Set(langs)) {
        assert.ok(T[l], `button offers "${l}" but there is no dictionary`);
    }
});

test('browser language detection resolves to a supported language', () => {
    for (const langs of [['es-MX', 'en'], ['it'], ['en-GB'], ['de-DE'], ['pt-BR', 'es-ES']]) {
        const eng = loadEngine();
        eng.__sandbox.navigator.languages = langs;
        eng.__sandbox.navigator.language = langs[0];
        const got = eng.detectLang();
        assert.ok(T[got], `${langs} -> ${got}`);
    }
});

test('the privacy notes are present in every language', () => {
    for (const [lang, d] of Object.entries(T)) {
        assert.ok(d.ui.privacyNote?.trim(), `${lang}.ui.privacyNote`);
        assert.ok(d.ui.shareNote?.trim(), `${lang}.ui.shareNote`);
    }
});

test('every ui.* key referenced by the code exists in every dictionary', () => {
    // Parity checks cannot catch a key missing from ALL languages at once —
    // which is exactly how the theme toggle shipped with aria-label "undefined".
    const html = readFileSync(INDEX, 'utf8');
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    const refs = new Set(
        [...script.matchAll(/\b(?:d|dict|lang)\.ui\.(\w+)/g)].map((m) => m[1])
    );
    assert.ok(refs.size > 15, `only ${refs.size} ui references found`);
    for (const key of refs) {
        for (const [lang, d] of Object.entries(T)) {
            assert.equal(typeof d.ui[key], 'string',
                `code reads ui.${key} but ${lang} does not define it`);
        }
    }
});

test('the disclaimer names the domains it excludes, in every language', () => {
    // vague wording ("just for fun") does not carry the same weight as naming
    // medical / psychological / legal / financial advice explicitly
    const expected = {
        it: ['ricreativo', 'medica', 'psicologica', 'legale', 'finanziaria'],
        en: ['entertainment', 'medical', 'psychological', 'legal', 'financial'],
        es: ['recreativos', 'médico', 'psicológico', 'legal', 'financiero']
    };
    for (const [lang, words] of Object.entries(expected)) {
        const text = T[lang].ui.disclaimer;
        assert.ok(text && text.length > 60, `${lang} disclaimer too short`);
        for (const w of words) {
            assert.ok(text.toLowerCase().includes(w.toLowerCase()),
                `${lang} disclaimer does not mention "${w}"`);
        }
    }
});
