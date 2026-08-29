/* The card draws must be three things at once: reproducible (a shared permalink
   has to show the same reading), uniform (no card may be favoured), and
   backwards compatible (a link shared before the Minor Arcana existed must
   still deal the cards its sender saw).

   Every assertion here corresponds to a bug that actually shipped: an LCG whose
   low bits were used for `% n` skewed the shuffle badly, and a daily seed that
   was linear in the date turned the Card of the Day into an arithmetic
   progression whose cycle was 22/gcd(lifePath, 22) — a Life Path 22 saw one
   single card forever. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine, chiSquare } from './harness.mjs';

const E = loadEngine();
const DECK = E.ARCANA_META.length;
const MAJOR = E.MAJOR_COUNT;
// 5% threshold: 21 degrees of freedom for the old deck, 77 for the full one
const CHI_95 = 32.7, CHI_95_FULL = 98.5;

// go through the app's own seed derivation, never a copy of it
const dailyFor = (date, name, dob) => E.dailyDraw(E.dailySeed(name, dob, date), 'full');
const sigilsFor = (name, dob) => E.drawCards(3, E.sigilSeed(name, dob), 'full');

test('the deck is 22 Major Arcana plus 56 Minor', () => {
    assert.equal(MAJOR, 22);
    assert.equal(DECK, 78);
    assert.equal(E.DECK_SIZE.major, 22);
    assert.equal(E.DECK_SIZE.full, 78);
    assert.equal(E.deckCount('major'), 22);
    assert.equal(E.deckCount('full'), 78);
    assert.equal(E.deckCount(undefined), 78, 'an unnamed deck must be the full one');
});

test('every card in the deck is addressable and answers Yes/No', () => {
    for (let i = 0; i < DECK; i++) {
        const m = E.ARCANA_META[i];
        assert.ok(m.id && m.sym, `meta[${i}] incomplete`);
        assert.ok([-1, 0, 1].includes(m.pol), `meta[${i}].pol is ${m.pol}`);
        assert.ok(['yes', 'no', 'maybe'].includes(E.yesNoVerdict({ idx: i, rev: false })));
    }
    // the ids must be unique or two cards read as the same card
    assert.equal(new Set(E.ARCANA_META.map((m) => m.id)).size, DECK);
});

test('a reversal flips the verdict, except where it is conditional', () => {
    for (let i = 0; i < DECK; i++) {
        const up = E.yesNoVerdict({ idx: i, rev: false });
        const rev = E.yesNoVerdict({ idx: i, rev: true });
        if (up === 'maybe') assert.equal(rev, 'maybe', `card ${i} should stay conditional`);
        else assert.equal(rev, up === 'yes' ? 'no' : 'yes', `card ${i} does not flip`);
    }
    // all three verdicts must be reachable, or the spread is a coin with one face
    const seen = new Set(E.ARCANA_META.map((_, i) => E.yesNoVerdict({ idx: i, rev: false })));
    assert.deepEqual([...seen].sort(), ['maybe', 'no', 'yes']);
});

test('a permalink from before the Minor Arcana deals its original cards', () => {
    /* Recorded from the 22-card build. These numbers may never change: each one
       is a link someone has already shared. */
    const GOLDEN = {
        'Mario Rossi': {
            dob: '1990-05-15',
            sigils: [{ idx: 14, rev: false }, { idx: 5, rev: false }, { idx: 0, rev: false }],
            daily: { idx: 18, rev: false }
        },
        'Ada Lovelace': {
            dob: '1815-12-10',
            sigils: [{ idx: 7, rev: false }, { idx: 20, rev: false }, { idx: 14, rev: true }],
            daily: { idx: 4, rev: false }
        },
        'Sofía Martínez': {
            dob: '1990-01-15',
            sigils: [{ idx: 11, rev: false }, { idx: 4, rev: true }, { idx: 18, rev: false }],
            daily: { idx: 9, rev: true }
        }
    };
    const day = new Date(2026, 6, 14);
    // JSON, not deepEqual: the engine runs in its own realm, so its objects do
    // not share this file's Object.prototype and a strict compare would fail on
    // identical values.
    for (const [name, g] of Object.entries(GOLDEN)) {
        assert.equal(JSON.stringify(E.drawCards(3, E.sigilSeed(name, g.dob), 'major')),
            JSON.stringify(g.sigils), name);
        assert.equal(JSON.stringify(E.dailyDraw(E.dailySeed(name, g.dob, day), 'major')),
            JSON.stringify(g.daily), name);
    }
});

test('the legacy deck never reaches a Minor Arcanum', () => {
    for (let s = 0; s < 4000; s++) {
        for (const c of E.drawCards(3, E.hash32('legacy' + s), 'major')) {
            assert.ok(c.idx < MAJOR, `major-only draw produced index ${c.idx}`);
        }
        assert.ok(E.dailyDraw(E.hash32('legacyd' + s), 'major').idx < MAJOR);
    }
});

test('the three-card spread keeps its original seed', () => {
    // prefixing the seed with the spread name would have changed every reading
    // ever shared; only the new spreads take the qualified form
    assert.equal(E.sigilSeed('Mario Rossi', '1990-05-15'),
        E.sigilSeed('Mario Rossi', '1990-05-15', E.SPREAD_DEFAULT));
    for (const id of E.SPREAD_IDS.filter((s) => s !== E.SPREAD_DEFAULT)) {
        assert.notEqual(E.sigilSeed('Mario Rossi', '1990-05-15', id),
            E.sigilSeed('Mario Rossi', '1990-05-15'), `${id} reuses the default seed`);
    }
});

test('a Yes/No answer belongs to the question, not to the person', () => {
    /* Without the question in the seed, one person drew one card for life and
       every question they ever asked got the same answer. */
    const [n, d] = ['Mario Rossi', '1990-05-15'];
    const one = E.sigilSeed(n, d, 'yesno', 'devo accettare quel lavoro?');
    const two = E.sigilSeed(n, d, 'yesno', 'devo trasferirmi?');
    assert.notEqual(one, two, 'two different questions draw the same card');
    // and the same question is the same question, however it is typed
    for (const variant of ['Devo accettare quel lavoro?', '  devo   accettare quel lavoro  ',
                           '«Devo accettare quel lavoro»', 'devo accettare quel lavoro!']) {
        assert.equal(E.sigilSeed(n, d, 'yesno', variant), one, variant);
    }
    // asking nothing keeps the plain, question-less draw
    assert.equal(E.sigilSeed(n, d, 'yesno', ''), E.sigilSeed(n, d, 'yesno'));
    assert.equal(E.sigilSeed(n, d, 'yesno', '   '), E.sigilSeed(n, d, 'yesno'));
    // and the answer is still fixed: a shared link must reproduce it
    assert.equal(E.sigilSeed(n, d, 'yesno', 'devo partire?'),
        E.sigilSeed(n, d, 'yesno', 'devo partire?'));
});

test('a question never leaks into another spread', () => {
    // only Yes/No asks one; the others must be untouched by whatever is typed
    for (const id of E.SPREAD_IDS) {
        if (id === 'yesno') continue;
        assert.equal(E.sigilSeed('Mario Rossi', '1990-05-15', id, 'una domanda'),
            E.sigilSeed('Mario Rossi', '1990-05-15', id), id);
    }
});

test('the oracle is not systematically optimistic', () => {
    /* Reading the Hierophant, the Lovers and the Wheel as assent, and every
       court card as a verdict, once tilted this to 47% yes against 22% "it
       depends". No target distribution is enforced — each card's polarity is
       argued on its own — but a deck that says yes half the time is not
       answering, and one that never says it is not either. */
    const counts = { yes: 0, no: 0, maybe: 0 };
    const N = 40000;
    for (let i = 0; i < N; i++) {
        counts[E.yesNoVerdict(E.drawCards(1, E.hash32('v' + i), 'full')[0])]++;
    }
    for (const [verdict, n] of Object.entries(counts)) {
        const pct = n / N;
        assert.ok(pct > 0.2 && pct < 0.45,
            `"${verdict}" comes up ${(pct * 100).toFixed(1)}% of the time`);
    }
});

test('every spread draws as many distinct cards as it declares', () => {
    for (const [id, spec] of Object.entries(E.SPREADS)) {
        for (let s = 0; s < 2000; s++) {
            const cards = E.drawCards(spec.count, E.hash32(id + s), 'full');
            assert.equal(cards.length, spec.count, id);
            assert.equal(new Set(cards.map((c) => c.idx)).size, spec.count,
                `${id} dealt the same card twice at seed ${s}`);
        }
    }
});

test('a reading is reproducible — permalinks depend on it', () => {
    const a = JSON.stringify(sigilsFor('Mario Rossi', '1990-05-15'));
    for (let i = 0; i < 5; i++) {
        assert.equal(JSON.stringify(sigilsFor('Mario Rossi', '1990-05-15')), a);
    }
});

test('the same person is recognised despite spacing and case', () => {
    const canonical = JSON.stringify(sigilsFor('Mario Rossi', '1990-05-15'));
    for (const variant of ['  Mario Rossi  ', 'mario rossi', 'MARIO  ROSSI']) {
        assert.equal(JSON.stringify(sigilsFor(variant, '1990-05-15')), canonical, variant);
    }
});

test('anagrams and reordered names do not collide', () => {
    const pairs = [
        ['Mario Rossi', 'Rossi Mario'],
        ['Ada Lovelace', 'Adal Ovelace'],
        ['Elvis', 'Lives']
    ];
    for (const [a, b] of pairs) {
        assert.notEqual(
            JSON.stringify(sigilsFor(a, '1990-05-15')),
            JSON.stringify(sigilsFor(b, '1990-05-15')),
            `${a} vs ${b}`
        );
    }
});

test('date of birth changes the draw for an identical name', () => {
    assert.notEqual(
        JSON.stringify(sigilsFor('Mario Rossi', '1990-05-15')),
        JSON.stringify(sigilsFor('Mario Rossi', '1991-05-15'))
    );
});

test('the three sigils are always distinct cards', () => {
    for (let s = 0; s < 20000; s++) {
        const idx = E.drawCards(3, E.hash32('seed' + s), 'full').map((c) => c.idx);
        assert.equal(new Set(idx).size, 3, `duplicate at seed ${s}: ${idx}`);
    }
});

test('drawn indices always address a real card', () => {
    for (let s = 0; s < 5000; s++) {
        for (const c of E.drawCards(3, E.hash32('k' + s), 'full')) {
            assert.ok(Number.isInteger(c.idx) && c.idx >= 0 && c.idx < DECK);
            assert.equal(typeof c.rev, 'boolean');
        }
    }
});

test('each sigil position is uniform across the deck', () => {
    const N = 23400, expected = N / DECK;   // 300 draws expected per card
    for (const pos of [0, 1, 2]) {
        const counts = new Array(DECK).fill(0);
        for (let s = 0; s < N; s++) {
            counts[E.drawCards(3, E.hash32('u' + s), 'full')[pos].idx]++;
        }
        const chi = chiSquare(counts, expected);
        assert.ok(chi < CHI_95_FULL,
            `position ${pos + 1}: chi-square ${chi.toFixed(1)} >= ${CHI_95_FULL}`);
    }
});

test('the legacy deck is still uniform over its 22 cards', () => {
    const N = 22000, counts = new Array(MAJOR).fill(0);
    for (let s = 0; s < N; s++) counts[E.drawCards(3, E.hash32('L' + s), 'major')[0].idx]++;
    const chi = chiSquare(counts, N / MAJOR);
    assert.ok(chi < CHI_95, `chi-square ${chi.toFixed(1)} >= ${CHI_95}`);
});

test('the tenth card of the Celtic Cross is as uniform as the first', () => {
    // a shuffle that degrades along the deal would show up here and nowhere else
    const N = 23400, counts = new Array(DECK).fill(0);
    for (let s = 0; s < N; s++) counts[E.drawCards(10, E.hash32('c' + s), 'full')[9].idx]++;
    const chi = chiSquare(counts, N / DECK);
    assert.ok(chi < CHI_95_FULL, `chi-square ${chi.toFixed(1)} >= ${CHI_95_FULL}`);
});

test('reversal rate matches the configured chance', () => {
    let rev = 0, total = 0;
    for (let s = 0; s < 20000; s++) {
        for (const c of E.drawCards(3, E.hash32('r' + s), 'full')) { total++; if (c.rev) rev++; }
    }
    const rate = rev / total;
    assert.ok(Math.abs(rate - E.REV_CHANCE_SIGIL) < 0.02,
        `sigil reversal ${(rate * 100).toFixed(2)}% vs ${E.REV_CHANCE_SIGIL * 100}%`);
});

test('the Card of the Day is uniform', () => {
    const N = 23400, counts = new Array(DECK).fill(0);
    for (let s = 0; s < N; s++) counts[E.dailyDraw(E.hash32('d' + s), 'full').idx]++;
    const chi = chiSquare(counts, N / DECK);
    assert.ok(chi < CHI_95_FULL, `chi-square ${chi.toFixed(1)} >= ${CHI_95_FULL}`);
});

test('every Life Path keeps seeing a wide spread of cards over a year', () => {
    /* With 78 cards a full sweep needs about 388 days, so a year cannot cover
       the deck — but it must come close, and three years must be exhaustive.
       This is the test that caught the Life Path 22 who saw one card forever. */
    const people = [
        ['Ada Lovelace', '1815-12-10'], ['Alan Turing', '1912-06-23'],
        ['Mario Rossi', '1990-05-15'], ['Bea Conti', '1978-11-29'],
        ['Ivo Neri', '1979-12-30'], ['Sofia Martinez', '1990-01-15'],
        ['Diego Ramirez', '1985-07-22'], ['Lea Fontana', '1966-03-08']
    ];
    for (const [name, dob] of people) {
        const year = new Set(), three = new Set();
        for (let i = 0; i < 1095; i++) {
            const d = new Date(2026, 0, 1);
            d.setDate(d.getDate() + i);
            const idx = dailyFor(d, name, dob).idx;
            three.add(idx);
            if (i < 365) year.add(idx);
        }
        assert.ok(year.size >= 55, `${name} saw only ${year.size}/${DECK} cards in a year`);
        assert.equal(three.size, DECK, `${name} saw only ${three.size}/${DECK} in three years`);
    }
});

test('the Card of the Day does not walk the deck in a fixed step', () => {
    const seq = [];
    for (let day = 1; day <= 28; day++) {
        seq.push(dailyFor(new Date(2026, 6, day), 'Ada Lovelace', '1815-12-10').idx);
    }
    const steps = seq.slice(1).map((v, i) => ((v - seq[i]) % DECK + DECK) % DECK);
    assert.ok(new Set(steps).size > 5,
        `daily card advances by a near-constant step: ${[...new Set(steps)]}`);
});

test('the reversal flag is not stuck or alternating', () => {
    for (const [name, dob] of [['Ada Lovelace', '1815-12-10'], ['Bea Conti', '1978-11-29']]) {
        const flags = [];
        for (let i = 0; i < 120; i++) {
            const d = new Date(2026, 0, 1);
            d.setDate(d.getDate() + i);
            flags.push(dailyFor(d, name, dob).rev);
        }
        assert.ok(new Set(flags).size === 2, `${name}: reversal never changes`);
        const alternating = flags.every((f, i) => i === 0 || f !== flags[i - 1]);
        assert.ok(!alternating, `${name}: reversal strictly alternates`);
        const rate = flags.filter(Boolean).length / flags.length;
        assert.ok(Math.abs(rate - E.REV_CHANCE_DAILY) < 0.12,
            `${name}: reversal rate ${(rate * 100).toFixed(0)}%`);
    }
});

test('two different people usually get different daily cards', () => {
    const d = new Date(2026, 6, 14);
    let same = 0;
    for (let i = 0; i < 500; i++) {
        const a = dailyFor(d, 'Person ' + i, '1990-05-15').idx;
        const b = dailyFor(d, 'Other ' + i, '1990-05-15').idx;
        if (a === b) same++;
    }
    // expected collision rate is 1/78 ~= 1.3%
    assert.ok(same / 500 < 0.06, `${same}/500 collisions`);
});

test('hash32 avalanches on a one-character change', () => {
    const base = E.hash32('Mario Rossi|1990-05-15');
    const near = E.hash32('Mario Rossj|1990-05-15');
    const bitsDiffer = ((base ^ near) >>> 0).toString(2).split('1').length - 1;
    assert.ok(bitsDiffer > 8, `only ${bitsDiffer} bits changed`);
});

test('mulberry32 output stays in [0,1)', () => {
    const rnd = E.mulberry32(E.hash32('range'));
    for (let i = 0; i < 100000; i++) {
        const v = rnd();
        assert.ok(v >= 0 && v < 1, `out of range: ${v}`);
    }
});
