/* A shared reading must round-trip, and it must not leak the subject's name and
   date of birth to any server. Parameters therefore live in the fragment, which
   browsers never transmit. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './harness.mjs';

const BASE = 'https://example.test/arcanum/index.html';

test('the share URL puts parameters in the fragment, not the query', () => {
    const E = loadEngine({ href: BASE });
    E.state.lang = 'es';
    E.state.result = { name: 'Mario Rossi', dob: '1990-05-15', compat: null };
    const url = E.buildShareURL();

    assert.ok(url.includes('#'), `no fragment: ${url}`);
    assert.equal(url.split('#')[0], BASE, 'base must be clean');
    assert.ok(!url.split('#')[0].includes('?'), 'no query string may remain');
    // the sensitive values must sit after the '#'
    const frag = url.slice(url.indexOf('#') + 1);
    const p = new URLSearchParams(frag);
    assert.equal(p.get('n'), 'Mario Rossi');
    assert.equal(p.get('d'), '1990-05-15');
    assert.equal(p.get('lang'), 'es');
});

test('a compatibility reading carries both subjects in the fragment', () => {
    const E = loadEngine({ href: BASE });
    E.state.lang = 'it';
    E.state.result = {
        name: 'Mario Rossi', dob: '1990-05-15',
        compat: { score: 52 }, name2: 'Giulia Bianchi', dob2: '1992-11-03'
    };
    const p = new URLSearchParams(E.buildShareURL().split('#')[1]);
    assert.equal(p.get('n2'), 'Giulia Bianchi');
    assert.equal(p.get('d2'), '1992-11-03');
});

test('a built link parses back to the same reading', () => {
    const E = loadEngine({ href: BASE });
    E.state.lang = 'en';
    E.state.result = { name: 'Sofía Martínez', dob: '1990-01-15', compat: null };
    const url = E.buildShareURL();

    const R = loadEngine({ href: url, hash: '#' + url.split('#')[1] });
    const p = R.readParams();
    assert.equal(p.get('n'), 'Sofía Martínez');
    assert.equal(p.get('d'), '1990-01-15');
    assert.equal(p.get('lang'), 'en');
});

test('baseURL strips both query and fragment', () => {
    for (const href of [
        BASE,
        BASE + '?n=Mario&d=1990-05-15',
        BASE + '#n=Mario&d=1990-05-15',
        BASE + '?a=1#b=2'
    ]) {
        const E = loadEngine({ href });
        assert.equal(E.baseURL(), BASE, href);
    }
});

test('baseURL works on file:// where location.origin is the string "null"', () => {
    const href = 'file:///Users/someone/arcanum/index.html';
    const E = loadEngine({ href, origin: 'null', pathname: '/Users/someone/arcanum/index.html' });
    assert.equal(E.baseURL(), href);
    assert.doesNotMatch(E.baseURL(), /null/);
});

test('a fragment permalink selects the shared language', () => {
    const E = loadEngine({ href: BASE + '#n=Mario&d=1990-05-15&lang=es', hash: '#n=Mario&d=1990-05-15&lang=es' });
    assert.equal(E.__sandbox.document.documentElement.lang, 'es');
});

test('a legacy query-string permalink still selects the language', () => {
    const E = loadEngine({ href: BASE + '?lang=en', search: '?lang=en' });
    assert.equal(E.__sandbox.document.documentElement.lang, 'en');
});

test('the fragment wins when both are present', () => {
    const E = loadEngine({
        href: BASE + '?lang=en#lang=es',
        search: '?lang=en', hash: '#lang=es'
    });
    assert.equal(E.__sandbox.document.documentElement.lang, 'es');
});

test('an unknown language in the link falls back to detection', () => {
    const E = loadEngine({ href: BASE + '#lang=zz', hash: '#lang=zz' });
    assert.ok(['it', 'en', 'es'].includes(E.__sandbox.document.documentElement.lang));
});
