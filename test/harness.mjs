/* Loads the real <script> out of index.html and runs it against a minimal DOM
   stub, then hands back the pure functions for testing.

   Executing the actual shipped script (rather than re-implementing or
   regex-scraping it) means the tests can never drift from the app, and a
   script that throws on load fails the suite immediately. */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const HERE = dirname(fileURLToPath(import.meta.url));
// ARCANUM_INDEX lets the suite run against a mutated copy, which is how the
// tests themselves are checked for teeth (see test/mutation-check.mjs).
export const INDEX = process.env.ARCANUM_INDEX || join(HERE, '..', 'index.html');

function stubCanvasContext() {
    const noop = () => {};
    return {
        canvas: null,
        clearRect: noop, beginPath: noop, moveTo: noop, lineTo: noop,
        closePath: noop, stroke: noop, arc: noop, fill: noop,
        save: noop, restore: noop, translate: noop, rotate: noop,
        scale: noop, setTransform: noop, fillRect: noop,
        strokeStyle: '', fillStyle: '', lineWidth: 0,
        globalAlpha: 1, shadowBlur: 0, shadowColor: ''
    };
}

function stubElement(id = '') {
    const ctx = stubCanvasContext();
    const el = {
        id, tagName: 'DIV', hidden: false,
        textContent: '', innerHTML: '', value: '', max: '', placeholder: '',
        lang: '', title: '', content: '',
        style: {}, dataset: {}, children: [],
        offsetLeft: 0, offsetWidth: 0, offsetHeight: 0, offsetParent: null,
        clientWidth: 0, clientHeight: 0, scrollLeft: 0, width: 0, height: 0,
        classList: {
            add() {}, remove() {}, toggle() {}, contains() { return false; }
        },
        setAttribute() {}, removeAttribute() {}, getAttribute() { return null; },
        addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
        appendChild() {}, removeChild() {}, insertBefore() {},
        focus() {}, blur() {}, click() {}, select() {}, scrollIntoView() {},
        requestSubmit() {},
        getBoundingClientRect() {
            return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 };
        },
        getContext() { return ctx; },
        querySelector() { return stubElement(); },
        querySelectorAll() { return []; }
    };
    return el;
}

/* Runs index.html's script and returns the named top-level bindings.
   `location` fields can be overridden to exercise permalink parsing. */
export function loadEngine(locationOverrides = {}) {
    const html = readFileSync(INDEX, 'utf8');
    const m = html.match(/<script>([\s\S]*?)<\/script>/);
    if (!m) throw new Error('no <script> block found in index.html');
    const source = m[1];

    const documentElement = stubElement('html');
    const document = {
        documentElement,
        title: '',
        hidden: false,
        body: stubElement('body'),
        getElementById: (id) => stubElement(id),
        querySelector: () => stubElement(),
        querySelectorAll: () => [],
        createElement: (tag) => {
            const el = stubElement();
            el.tagName = String(tag).toUpperCase();
            return el;
        },
        addEventListener() {}, removeEventListener() {}, dispatchEvent() {}
    };

    const storage = new Map();
    const sandbox = {
        document,
        console,
        URLSearchParams,
        CustomEvent: class CustomEvent { constructor(t) { this.type = t; } },
        Event: class Event { constructor(t) { this.type = t; } },
        setTimeout: () => 0,
        clearTimeout: () => {},
        setInterval: () => 0,
        clearInterval: () => {},
        requestAnimationFrame: () => 1,
        cancelAnimationFrame: () => {},
        Math, Date, JSON, String, Number, Array, Object, Set, Map, WeakMap,
        Infinity, NaN, parseInt, parseFloat, isNaN,
        navigator: {
            language: 'it-IT',
            languages: ['it-IT', 'it'],
            clipboard: undefined,
            share: undefined
        },
        localStorage: {
            getItem: (k) => (storage.has(k) ? storage.get(k) : null),
            setItem: (k, v) => storage.set(k, String(v)),
            removeItem: (k) => storage.delete(k)
        },
        location: {
            href: 'https://example.test/arcanum/index.html',
            origin: 'https://example.test',
            pathname: '/arcanum/index.html',
            search: '',
            hash: '',
            reload() {},
            ...locationOverrides
        },
        matchMedia: () => ({ matches: false, addEventListener() {} }),
        addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
        innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
        scrollX: 0, scrollY: 0, scrollTo() {}
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;

    const context = vm.createContext(sandbox);
    vm.runInContext(source, context, { filename: 'index.html<script>' });

    // top-level `const`/`function` bindings live in the context's lexical scope
    const names = [
        'NE', 'ARCANA_META', 'MAJOR_META', 'SUITS', 'SUIT_ELEMENT', 'SPREADS',
        'SPREAD_IDS', 'SPREAD_DEFAULT', 'COMPACT_MQ', 'DECK_SIZE', 'DECK_DEFAULT', 'deckCount',
        'MAJOR_COUNT', 'SUIT_SYM', 'RANK_ID', 'yesNoVerdict',
        'T', 'ZODIAC_ELEMENT', 'ZODIAC_BOUNDARIES',
        'ELEMENT_BY_LIFEPATH', 'CHAKRA_BY_SOUL', 'CNY_FIRST_YEAR', 'CNY_TABLE',
        'REV_CHANCE_SIGIL', 'REV_CHANCE_DAILY',
        'hash32', 'mulberry32', 'personKey', 'sigilSeed', 'dailySeed',
        'drawCards', 'dailyDraw',
        'westernZodiacIdx', 'chineseZodiacIdx', 'chineseNewYearDoy',
        'calcCompatibility', 'reduceToDigit', 'numeroData', 'numeroPlainText',
        'fill', 'validName', 'validDate', 'escapeHtml', 'detectLang', 'baseURL',
        'buildShareURL', 'readParams', 'state'
    ];
    const api = vm.runInContext(`({${names.join(',')}})`, context);
    api.__sandbox = sandbox;
    return api;
}

/* chi-square statistic against a uniform expectation */
export function chiSquare(counts, expected) {
    return counts.reduce((a, c) => a + (c - expected) ** 2 / expected, 0);
}
