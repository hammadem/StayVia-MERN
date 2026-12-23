import test from 'node:test';
import assert from 'node:assert/strict';
import { requestPage, formBody } from '../src/utils/api.js';

test('API helper sends native HTTP methods and preserves page/redirect responses', async t => {
    const responses = [
        { view: 'index', listPresent: [] },
        { redirectTo: '/listings/home' },
        { view: 'error', err: { message: 'Not allowed' } },
    ];
    const requests = [];
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        requests.push({ url, options });
        const status = responses.length === 1 ? 403 : 200;
        return new Response(JSON.stringify(responses.shift()), { status });
    });

    assert.equal((await requestPage('/listings/search?destination=Islamabad')).view, 'index');
    const body = new FormData();
    body.append('listing[title]', 'New home');
    assert.deepEqual(await requestPage('/listings/home', { method: 'PUT', body }), { redirectTo: '/listings/home' });
    assert.equal((await requestPage('/listings/home', { method: 'DELETE' })).err.message, 'Not allowed');
    assert.deepEqual(requests.map(request => request.url), [
        '/api/listings/search?destination=Islamabad', '/api/listings/home', '/api/listings/home',
    ]);
    assert.equal(requests[1].options.method, 'PUT');
    assert.equal(requests[1].options.body, body);
    assert.equal(requests[2].options.method, 'DELETE');
    assert.ok(requests.every(request => request.options.credentials === 'same-origin'));
});

test('unexpected non-JSON responses become errors', async t => {
    t.mock.method(globalThis, 'fetch', async () => new Response('<html>Error</html>', { status: 500 }));
    await assert.rejects(requestPage('/listings'), /something went wrong/);
});

test('formBody keeps files for uploads and URL-encodes ordinary forms', t => {
    const fields = new FormData();
    fields.append('username', 'test user');
    const ordinary = { enctype: 'application/x-www-form-urlencoded' };
    const upload = { enctype: 'multipart/form-data' };
    t.mock.method(globalThis, 'FormData', function (form) {
        assert.ok(form === ordinary || form === upload);
        return fields;
    });

    assert.equal(formBody(ordinary).toString(), 'username=test+user');
    assert.equal(formBody(upload), fields);
});
