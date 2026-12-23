import test from 'node:test';
import assert from 'node:assert/strict';
import { api, formBody } from '../src/utils/api.js';

test('API client sends JSON, multipart, and native HTTP methods', async t => {
    const responses = [
        { listings: [] },
        { user: { username: 'owner' } },
        { id: 'home', message: 'Listing updated' },
        { message: 'Not allowed' },
    ];
    const requests = [];
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        requests.push({ url, options });
        const status = responses.length === 1 ? 403 : 200;
        return new Response(JSON.stringify(responses.shift()), { status });
    });
    assert.deepEqual(await api('/listings?destination=Islamabad'), { listings: [] });
    await api('/auth/login', { method: 'POST', body: { username: 'owner', password: 'test' } });
    const body = new FormData();
    body.append('title', 'New home');
    assert.equal((await api('/listings/home', { method: 'PUT', body })).id, 'home');
    await assert.rejects(api('/listings/home', { method: 'DELETE' }), { message: 'Not allowed', status: 403 });
    assert.deepEqual(requests.map(request => request.url), [
        '/api/listings?destination=Islamabad', '/api/auth/login', '/api/listings/home', '/api/listings/home',
    ]);
    assert.equal(requests[1].options.headers.get('Content-Type'), 'application/json');
    assert.deepEqual(JSON.parse(requests[1].options.body), { username: 'owner', password: 'test' });
    assert.equal(requests[2].options.method, 'PUT');
    assert.equal(requests[2].options.body, body);
    assert.equal(requests[2].options.headers.has('Content-Type'), false);
    assert.equal(requests[3].options.method, 'DELETE');
    assert.ok(requests.every(request => request.options.credentials === 'same-origin'));
});

test('unexpected non-JSON responses become errors', async t => {
    t.mock.method(globalThis, 'fetch', async () => new Response('<html>Error</html>', { status: 500 }));
    await assert.rejects(api('/listings'), /Something went wrong/);
});

test('formBody keeps uploads and converts ordinary forms to plain objects', t => {
    const fields = new FormData();
    fields.append('username', 'test user');
    const ordinary = { enctype: 'application/x-www-form-urlencoded' };
    const upload = { enctype: 'multipart/form-data' };
    t.mock.method(globalThis, 'FormData', function (form) {
        assert.ok(form === ordinary || form === upload);
        return fields;
    });
    assert.deepEqual(formBody(ordinary), { username: 'test user' });
    assert.equal(formBody(upload), fields);
});
