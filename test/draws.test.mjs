/* The card draws must be two things at once: reproducible (a shared permalink
   has to show the same reading) and uniform (no card may be favoured).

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
const CHI_95 = 32.7;   // 5% threshold, 21 degrees of freedom

// go through the app's own seed derivation, never a copy of it
const dailyFor = (date, name, dob) => E.dailyDraw(E.dailySeed(name, dob, date));
const sigilsFor = (name, dob) => E.drawCards(3, E.sigilSeed(name, dob));

test('the deck is the 22 Major Arcana', () => {
    assert.equal(DECK, 22);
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
        const idx = E.drawCards(3, E.hash32('seed' + s)).map((c) => c.idx);
        assert.equal(new Set(idx).size, 3, `duplicate at seed ${s}: ${idx}`);
    }
});

test('drawn indices always address a real card', () => {
    for (let s = 0; s < 5000; s++) {
        for (const c of E.drawCards(3, E.hash32('k' + s))) {
            assert.ok(Number.isInteger(c.idx) && c.idx >= 0 && c.idx < DECK);
            assert.equal(typeof c.rev, 'boolean');
        }
    }
});

test('each sigil position is uniform across the deck', () => {
    const N = 22000, expected = N / DECK;
    for (const pos of [0, 1, 2]) {
        const counts = new Array(DECK).fill(0);
        for (let s = 0; s < N; s++) {
            counts[E.drawCards(3, E.hash32('u' + s))[pos].idx]++;
        }
        const chi = chiSquare(counts, expected);
        assert.ok(chi < CHI_95,
            `position ${pos + 1}: chi-square ${chi.toFixed(1)} >= ${CHI_95}`);
    }
});

test('reversal rate matches the configured chance', () => {
    let rev = 0, total = 0;
    for (let s = 0; s < 20000; s++) {
        for (const c of E.drawCards(3, E.hash32('r' + s))) { total++; if (c.rev) rev++; }
    }
    const rate = rev / total;
    assert.ok(Math.abs(rate - E.REV_CHANCE_SIGIL) < 0.02,
        `sigil reversal ${(rate * 100).toFixed(2)}% vs ${E.REV_CHANCE_SIGIL * 100}%`);
});

test('the Card of the Day is uniform', () => {
    const N = 22000, counts = new Array(DECK).fill(0);
    for (let s = 0; s < N; s++) counts[E.dailyDraw(E.hash32('d' + s)).idx]++;
    const chi = chiSquare(counts, N / DECK);
    assert.ok(chi < CHI_95, `chi-square ${chi.toFixed(1)} >= ${CHI_95}`);
});

test('every Life Path sees the whole deck over a year', () => {
    // one representative person per life path, including the master numbers
    // that used to collapse to a single card
    const people = [
        ['Ada Lovelace', '1815-12-10'], ['Alan Turing', '1912-06-23'],
        ['Mario Rossi', '1990-05-15'], ['Bea Conti', '1978-11-29'],
        ['Ivo Neri', '1979-12-30'], ['Sofia Martinez', '1990-01-15'],
        ['Diego Ramirez', '1985-07-22'], ['Lea Fontana', '1966-03-08']
    ];
    for (const [name, dob] of people) {
        const seen = new Set();
        for (let i = 0; i < 365; i++) {
            const d = new Date(2026, 0, 1);
            d.setDate(d.getDate() + i);
            seen.add(dailyFor(d, name, dob).idx);
        }
        assert.equal(seen.size, DECK,
            `${name} saw only ${seen.size}/${DECK} cards in a year`);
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
    // expected collision rate is 1/22 ~= 4.5%
    assert.ok(same / 500 < 0.12, `${same}/500 collisions`);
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
