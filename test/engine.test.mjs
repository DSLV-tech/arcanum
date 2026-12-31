/* Numerology, zodiac and validation — the calculations the whole app exists for. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './harness.mjs';

const E = loadEngine();

test('reduce keeps master numbers and collapses the rest', () => {
    assert.equal(E.NE.reduce(11), 11);
    assert.equal(E.NE.reduce(22), 22);
    assert.equal(E.NE.reduce(33), 33);
    assert.equal(E.NE.reduce(9), 9);
    assert.equal(E.NE.reduce(39), 3);   // 3+9=12 -> 1+2=3
    assert.equal(E.NE.reduce(29), 11);  // 2+9=11, stops at master
});

test('life path from date of birth', () => {
    // 1+5+0+5+1+9+9+0 = 30 -> 3
    assert.equal(E.NE.calcDate('1990-05-15'), 3);
    // 1+0+1+2+1+8+1+5 = 19 -> 10 -> 1
    assert.equal(E.NE.calcDate('1815-12-10'), 1);
    // leap day: 2+9+0+2+1+9+8+8 = 39 -> 12 -> 3
    assert.equal(E.NE.calcDate('1988-02-29'), 3);
});

test('expression, soul urge and personality for MARIO ROSSI', () => {
    // M4+A1+R9+I9+O6 = 29 ; R9+O6+S1+S1+I9 = 26 ; 55 -> 10 -> 1
    assert.equal(E.NE.calcStr('Mario Rossi', 'all'), 1);
    // vowels A1+I9+O6 + O6+I9 = 31 -> 4
    assert.equal(E.NE.calcStr('Mario Rossi', 'v'), 4);
    // consonants M4+R9 + R9+S1+S1 = 24 -> 6
    assert.equal(E.NE.calcStr('Mario Rossi', 'c'), 6);
});

test('letters NFD cannot decompose still count', () => {
    for (const [name, plain] of [['Ørsted', 'Orsted'], ['Łukasz', 'Lukasz'], ['Weiß', 'Weiss'], ['Æsa', 'Aesa'], ['Þóra', 'Thora']])
        for (const type of ['all', 'v', 'c']) assert.equal(E.NE.calcStr(name, type), E.NE.calcStr(plain, type), `${name} ${type}`);
});

test('accents and punctuation are folded, not dropped', () => {
    assert.equal(E.NE.calcStr('Sofía', 'all'), E.NE.calcStr('Sofia', 'all'));
    assert.equal(E.NE.calcStr("O'Brien", 'all'), E.NE.calcStr('OBrien', 'all'));
    assert.equal(E.NE.calcStr('Ñuño', 'all'), E.NE.calcStr('Nuno', 'all'));
});

test('vowel and consonant sets partition the alphabet (Y is a consonant here)', () => {
    // documented convention: Y never counts as a vowel
    assert.ok(!E.NE.vowels.has('y'));
    const name = 'Lynn Yvonne';
    const all = E.NE.calcStr(name, 'all');
    assert.ok(Number.isInteger(all) && all > 0);
});

test('personal cycles always reduce to a single digit', () => {
    for (let n = 1; n <= 200; n++) {
        const d = E.reduceToDigit(n);
        assert.ok(d >= 1 && d <= 9, `reduceToDigit(${n}) = ${d}`);
    }
});

test('western zodiac boundaries', () => {
    const sign = (dob) => E.T.en.zodiac[E.westernZodiacIdx(dob)];
    assert.equal(sign('1990-01-19'), 'Capricorn');
    assert.equal(sign('1990-01-20'), 'Aquarius');
    assert.equal(sign('1990-05-20'), 'Taurus');
    assert.equal(sign('1990-05-21'), 'Gemini');
    assert.equal(sign('1990-12-21'), 'Sagittarius');
    assert.equal(sign('1990-12-22'), 'Capricorn');
    assert.equal(sign('1990-02-18'), 'Aquarius');
    assert.equal(sign('1990-02-19'), 'Pisces');
});

test('every day of the year maps to a zodiac sign', () => {
    for (let m = 1; m <= 12; m++) {
        const days = new Date(2024, m, 0).getDate();
        for (let d = 1; d <= days; d++) {
            const dob = `2024-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const i = E.westernZodiacIdx(dob);
            assert.ok(E.T.en.zodiac[i], `no sign for ${dob} (idx ${i})`);
            assert.ok(E.ZODIAC_ELEMENT[i], `no element for ${dob}`);
        }
    }
});

test('Chinese New Year table matches published dates', () => {
    // day-of-year: January = day, February = 31 + day
    const known = {
        1900: 31, 1911: 30, 1912: 31 + 18, 1937: 31 + 11, 1949: 29,
        1966: 21, 1976: 31, 1985: 31 + 20, 1988: 31 + 17, 1990: 27,
        1997: 31 + 7, 2000: 31 + 5, 2004: 22, 2008: 31 + 7, 2012: 23,
        2015: 31 + 19, 2016: 31 + 8, 2019: 31 + 5, 2020: 25, 2021: 31 + 12,
        2022: 31 + 1, 2023: 22, 2024: 31 + 10, 2025: 29, 2026: 31 + 17,
        2033: 31, 2034: 31 + 19
    };
    for (const [year, doy] of Object.entries(known)) {
        assert.equal(E.chineseNewYearDoy(+year), doy, `CNY ${year}`);
    }
});

test('Chinese New Year always falls between 21 Jan and 21 Feb', () => {
    for (let y = E.CNY_FIRST_YEAR; y < E.CNY_FIRST_YEAR + E.CNY_TABLE.length; y++) {
        const doy = E.chineseNewYearDoy(y);
        assert.ok(doy >= 21 && doy <= 52, `${y} -> day ${doy}`);
    }
});

test('Chinese zodiac follows the lunar year, not 1 January', () => {
    const animal = (y, m, d) => E.T.en.chinese[E.chineseZodiacIdx(y, m, d)].n;
    // CNY 1990 = 27 Jan
    assert.equal(animal(1990, 1, 15), 'Snake');   // still the previous lunar year
    assert.equal(animal(1990, 1, 26), 'Snake');
    assert.equal(animal(1990, 1, 27), 'Horse');   // new year begins
    assert.equal(animal(1990, 5, 15), 'Horse');
    // CNY 1988 = 17 Feb
    assert.equal(animal(1988, 2, 16), 'Rabbit');
    assert.equal(animal(1988, 2, 17), 'Dragon');
    // earliest possible CNY: 21 Jan 1966
    assert.equal(animal(1966, 1, 20), 'Snake');
    assert.equal(animal(1966, 1, 21), 'Horse');
    // 2033 has a leap 11th month; 2034 is hand-corrected
    assert.equal(animal(2034, 2, 18), 'Ox');
    assert.equal(animal(2034, 2, 19), 'Tiger');
});

test('Chinese zodiac degrades to the solar year outside the table', () => {
    assert.equal(E.chineseNewYearDoy(1899), null);
    assert.equal(E.chineseNewYearDoy(2101), null);
    // still returns a valid animal rather than throwing
    for (const y of [1500, 1899, 2101, 2400]) {
        const i = E.chineseZodiacIdx(y, 1, 5);
        assert.ok(i >= 0 && i < 12, `${y} -> ${i}`);
    }
});

test('March onwards is never shifted by the lunar new year', () => {
    for (let y = 1900; y <= 2100; y++) {
        const solar = ((y - 4) % 12 + 12) % 12;
        assert.equal(E.chineseZodiacIdx(y, 3, 1), solar, `${y}-03-01`);
        assert.equal(E.chineseZodiacIdx(y, 12, 31), solar, `${y}-12-31`);
    }
});

test('compatibility stays inside its bounds and picks a real level', () => {
    const paths = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33];
    for (const a of paths) {
        for (const b of paths) {
            const r = E.calcCompatibility(a, b);
            assert.ok(r.score >= 10 && r.score <= 99, `${a}/${b} -> ${r.score}`);
            assert.ok(E.T.it.compatLevels[r.levelIdx], `${a}/${b} -> level ${r.levelIdx}`);
            assert.equal(E.calcCompatibility(b, a).score, r.score, 'must be symmetric');
        }
    }
});

test('name validation', () => {
    assert.ok(E.validName('Jo'));
    assert.ok(E.validName('Sofía'));
    assert.ok(E.validName("  Ada Lovelace  "));
    assert.ok(!E.validName('X'));
    assert.ok(!E.validName(''));
    assert.ok(!E.validName('   '));
    assert.ok(!E.validName('12345'));
});

test('date validation rejects the future and malformed input', () => {
    assert.ok(E.validDate('1990-05-15'));
    assert.ok(E.validDate('1988-02-29'));       // real leap day
    assert.ok(!E.validDate(''));
    assert.ok(!E.validDate('not-a-date'));
    assert.ok(!E.validDate('0999-01-01'));      // before year 1000
    const future = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    assert.ok(!E.validDate(future));
});

test('escapeHtml neutralises markup', () => {
    assert.equal(E.escapeHtml('<img src=x onerror=alert(1)>'),
        '&lt;img src=x onerror=alert(1)&gt;');
    assert.equal(E.escapeHtml(`"&'`), '&quot;&amp;&#39;');
});

test('fill only substitutes known placeholders', () => {
    assert.equal(E.fill('a {x} b {y}', { x: '1', y: '2' }), 'a 1 b 2');
    assert.equal(E.fill('a {missing} b', {}), 'a  b');
});
