import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { createServer } from 'vite';

const storage = () => {
    const values = new Map();
    return {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: key => values.delete(key)
    };
};
globalThis.sessionStorage = storage();
globalThis.localStorage = storage();
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
const { AuthenticationApi } = await server.ssrLoadModule('/src/iam/infrastructure/authentication-api.js');
after(() => server.close());
beforeEach(() => sessionStorage.removeItem('kinemo-session'));

const account = { id: 1, username: 'test', role: 'Technician', token: 'test-token', expiresAt: '2099-01-01T00:00:00Z' };

test('sign-in allows the service to start and saves a successful session', async () => {
    const api = new AuthenticationApi();
    api.http.post = async (path, body, config) => {
        assert.equal(path, '/tokens');
        assert.equal(config.timeout, 90000);
        return { data: account };
    };
    assert.deepEqual(await api.signIn('test', 'test-password'), account);
    assert.equal(JSON.parse(sessionStorage.getItem('kinemo-session')).username, 'test');
});

test('registration and sign-in each run once with the startup timeout', async () => {
    const api = new AuthenticationApi();
    const paths = [];
    api.http.post = async (path, body, config) => {
        paths.push(path);
        assert.equal(config.timeout, 90000);
        return { data: account };
    };
    await api.signUp('test', 'test-password');
    assert.deepEqual(paths, ['/users', '/tokens']);
});

test('a saved account is distinguished from a failed automatic sign-in', async () => {
    const api = new AuthenticationApi();
    const paths = [];
    api.http.post = async path => {
        paths.push(path);
        if (path === '/tokens') throw new Error('timeout');
        return { data: account };
    };
    await assert.rejects(api.signUp('test', 'test-password'), error => error.accountCreated === true);
    assert.deepEqual(paths, ['/users', '/tokens']);
    assert.equal(sessionStorage.getItem('kinemo-session'), null);
});

test('an unconfirmed registration is never automatically repeated or marked created', async () => {
    const api = new AuthenticationApi();
    const paths = [];
    api.http.post = async path => {
        paths.push(path);
        throw new Error('timeout');
    };
    await assert.rejects(api.signUp('test', 'test-password'), error => !error.accountCreated);
    assert.deepEqual(paths, ['/users']);
});
