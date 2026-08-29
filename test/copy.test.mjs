/* The reading is assembled at runtime: a template with {placeholders} and a
   value that depends on which card fell where. The parity tests prove every
   language has every string; they say nothing about whether the sentence that
   comes out is *writable Italian*.

   That gap already cost us once. "Il Presente parla di {k1}" reads fine in the
   source and prints "parla di l'alleanza" the moment the Two of Cups lands in
   the middle — a preposition glued onto an article, in a paying-attention
   language. One template, 78 possible values, and only some of them wrong.

   So this file builds every sentence the app can actually produce — each
   placeholder filled with each of the 78 card keys in turn, upright and
   reversed, in all three languages — and reads them the way a proofreader
   would. It is cheap: a few thousand strings, well under a second. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './harness.mjs';

const E = loadEngine();
const T = E.T;

/* ── the proofreading rules ──────────────────────────────────────────────
   Each rule is a pattern that must NEVER appear, plus what it means when it
   does. `langs` limits a rule to the languages where it is actually a rule. */
const RULES = [
    { name: 'an unsubstituted placeholder', re: /\{\w+\}/ },
    { name: 'a doubled space', re: /  / },
    { name: 'a space before punctuation', re: /\s+[.,;:!?]/ },
    { name: 'doubled punctuation', re: /([.,;:])\1/ },
    { name: 'an empty value between separators', re: /(^|[;.,])\s*[;.,]/ },
    { name: 'a dangling middle dot', re: /(^\s*·|·\s*$|·\s*[.,;])/ },
    { name: 'a doubled word', re: /(?<!\p{L})(\p{L}+)\s+\1(?!\p{L})/iu },

    /* Italian and Spanish contract a preposition with a following article.
       The card keys all begin with one — "La Prova", "L'Alleanza", "Il Peso" —
       so any template that puts one of these prepositions in front of a
       placeholder is broken for most of the deck.

       The word boundary has to be \p{L}-aware, not \b: JavaScript's \w stops
       at ASCII, so "actúa el triunfo" contains a \b right before its final
       "a" and a \b-based rule reads a preposition that is not there. The same
       blindness works the other way round — "porta la" would match too. Both
       directions are wrong, and the accented one is the sneakier. */
    {
        name: 'a preposition that should have contracted with the article',
        re: /(?<!\p{L})(di|a|da|in|su)\s+(il|lo|la|i|gli|le|l')(?!\p{L})/iu,
        langs: ['it']
    },
    {
        name: 'a preposition that should have contracted with the article',
        re: /(?<!\p{L})(de|a)\s+el(?!\p{L})/iu,
        langs: ['es']
    },
    /* English has no contraction, but it does have a/an, and a template that
       hard-codes "a {k0}" breaks on every vowel-initial key. */
    {
        name: 'the article "a" in front of a vowel',
        re: /(?<!\p{L})a\s+[aeiou]/iu,
        langs: ['en']
    }
];

function proofread(lang, where, text) {
    for (const rule of RULES) {
        if (rule.langs && !rule.langs.includes(lang)) continue;
        const m = text.match(rule.re);
        assert.ok(!m, `${lang} · ${where}: ${rule.name} — "${m && m[0]}"\n    in: ${text}`);
    }
    assert.ok(text.trim().length > 0, `${lang} · ${where}: empty sentence`);
    assert.match(text.trim()[0], /[A-ZÀ-ÖØ-Þ¿¡"“«]/u,
        `${lang} · ${where}: the sentence does not open with a capital: ${text.slice(0, 60)}`);
}

/* The reading lowercases a card key before dropping it into the sentence, and
   appends the reversal clause. Reproduce that exactly, through the app's own
   strings, so the test proofreads what a reader would actually see. */
const cardValue = (d, idx, rev) =>
    d.tarotKeys[idx].toLowerCase() + (rev ? d.ui.readingRev : '');

const SINGLE_TEMPLATE = { ppf: 'readingTarot', suits: 'readingSuits', yesno: 'readingYesNo' };

/* A spread may tell its reading in stages, and the reader sees the stages run
   together as one paragraph — so that joined paragraph is what gets proofread,
   not each fragment on its own. */
const templatesOf = (spec, id) => spec.templates || [SINGLE_TEMPLATE[id]];

test('every spread sentence holds together for every card in every slot', () => {
    let checked = 0;
    for (const [lang, d] of Object.entries(T)) {
        for (const [spread, spec] of Object.entries(E.SPREADS)) {
            const n = spec.count;
            const keys = templatesOf(spec, spread);
            for (let slot = 0; slot < n; slot++) {
                for (let idx = 0; idx < E.ARCANA_META.length; idx++) {
                    for (const rev of [false, true]) {
                        const vals = {};
                        for (let i = 0; i < n; i++) {
                            // the slot under test gets the card; the rest get a
                            // fixed one, so a failure names a single culprit
                            vals['k' + i] = cardValue(d, i === slot ? idx : 0, i === slot && rev);
                        }
                        if (spec.asks) vals.verdict = d.ui.yesNoYes;
                        const joined = keys.map((k) => E.fill(d.ui[k], vals)).join(' ');
                        proofread(lang, `${spread}[${slot}] card ${idx}${rev ? ' reversed' : ''}`, joined);
                        // each stage must also stand alone: it is shown by itself
                        keys.forEach((k, si) =>
                            proofread(lang, `${spread} stage ${si} card ${idx}`, E.fill(d.ui[k], vals)));
                        checked++;
                    }
                }
            }
        }
    }
    assert.ok(checked > 4000, `only ${checked} sentences proofread`);
});

test('the Yes/No sentence holds for all three verdicts', () => {
    for (const [lang, d] of Object.entries(T)) {
        for (const verdict of [d.ui.yesNoYes, d.ui.yesNoNo, d.ui.yesNoMaybe]) {
            for (let idx = 0; idx < E.ARCANA_META.length; idx++) {
                proofread(lang, `yesno verdict card ${idx}`,
                    E.fill(d.ui.readingYesNo, { verdict, k0: cardValue(d, idx, false) }));
            }
        }
    }
});

test('the Card of the Day reads correctly for every keyword', () => {
    for (const [lang, d] of Object.entries(T)) {
        for (const tpl of [d.ui.dailyDescUp, d.ui.dailyDescRev]) {
            for (let idx = 0; idx < E.ARCANA_META.length; idx++) {
                // the app lowercases the keyword before substituting it
                const text = E.fill(tpl, { kw: d.tarot[idx].kw.toLowerCase() })
                    .replace(/<\/?em>/g, '');
                proofread(lang, `daily card ${idx}`, text);
            }
        }
    }
});

test('the numerology reading holds for every pair of archetypes', () => {
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33];
    for (const [lang, d] of Object.entries(T)) {
        for (const a of numbers) {
            for (const b of numbers) {
                const archA = E.numeroData(d, a).arch, archB = E.numeroData(d, b).arch;
                for (const bridge of [d.ui.readingBridgeSame, d.ui.readingBridgeDiff]) {
                    const soul = a === b
                        ? d.ui.readingSoulSame
                        : E.fill(d.ui.readingSoulDiff, { archSoul: archA, archPers: archB });
                    const text = E.fill(d.ui.readingNum, {
                        dest: a, expr: b, archDest: archA, archExpr: archB, bridge, soul
                    }).replace(/<\/?b>/g, '');
                    proofread(lang, `readingNum ${a}/${b}`, text);
                }
            }
        }
    }
});

test('the Codice sub-heading of each suit reads correctly', () => {
    // built as "Elemento: 🔥 Fuoco — Azione, volontà…" out of three sources
    for (const [lang, d] of Object.entries(T)) {
        for (const suit of E.SUITS) {
            const info = d.suits[suit];
            const el = d.elements[E.SUIT_ELEMENT[suit]] || info.el;
            proofread(lang, `suit ${suit}`, `${d.ui.suitElementLabel}: ${el} — ${info.d}`);
        }
    }
});

test('every card key survives being lowercased into a sentence', () => {
    /* A key that is a bare acronym, or that starts with a quote or a digit,
       would read as a typo once the sentence lowercases it. */
    for (const [lang, d] of Object.entries(T)) {
        d.tarotKeys.forEach((k, i) => {
            assert.match(k, /^[A-ZÀ-ÖØ-Þ¡¿]/u, `${lang}.tarotKeys[${i}] "${k}" does not start with a capital`);
            assert.doesNotMatch(k, /\s{2}|·\s*$|^\s|\s$/, `${lang}.tarotKeys[${i}] "${k}" has stray spacing`);
            assert.ok(k.length < 60, `${lang}.tarotKeys[${i}] is too long for a sentence: "${k}"`);
        });
        d.tarot.forEach((c, i) => {
            assert.doesNotMatch(c.n, /\s{2}|^\s|\s$/, `${lang}.tarot[${i}].n has stray spacing`);
            assert.doesNotMatch(c.e, /\s{2}|^\s|\s$/, `${lang}.tarot[${i}].e has stray spacing`);
            assert.doesNotMatch(c.kw, /\s{2}|^\s|\s$/, `${lang}.tarot[${i}].kw has stray spacing`);
        });
    }
});
