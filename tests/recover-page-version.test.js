import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recoverPageVersion } from '../src/shared/infrastructure/recover-page-version.js';

test('a missing deployment asset reloads the page while retaining the session', () => {
    const values = new Map([['kinemo-session', 'existing-session']]);
    const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
    let reloads = 0;
    let prevented = 0;
    const event = { preventDefault: () => prevented++ };
    recoverPageVersion(event, storage, () => reloads++, 100000);
    assert.equal(reloads, 1);
    assert.equal(prevented, 1);
    assert.equal(values.get('kinemo-session'), 'existing-session');
    recoverPageVersion(event, storage, () => reloads++, 100001);
    assert.equal(reloads, 1);
    assert.equal(prevented, 1);
    recoverPageVersion(event, storage, () => reloads++, 160001);
    assert.equal(reloads, 2);
});
