import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import api from '../src/utils/api.js';
import { categories } from '../src/constants/categories.js';

test('Axios client handles query parameters, JSON, uploads and HTTP errors', async t => {
    const requests = [];
    const server = createServer(async (req, res) => {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        requests.push({ method: req.method, url: req.url, headers: req.headers, body: Buffer.concat(chunks).toString() });
        res.setHeader('Content-Type', 'application/json');
        if (req.method === 'DELETE') res.statusCode = 403;
        res.end(JSON.stringify(req.method === 'DELETE' ? { message: 'Not allowed' } : { ok: true }));
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const baseURL = `http://127.0.0.1:${server.address().port}/api`;
    assert.equal(api.defaults.baseURL, '/api');
    await api.get('/listings', { baseURL, params: { destination: 'Islamabad', category: 'Homestays' } });
    await api.post('/auth/login', { username: 'owner', password: 'test' }, { baseURL });
    const form = new FormData();
    form.append('title', 'New home');
    form.append('image', new Blob(['test'], { type: 'image/jpeg' }), 'home.jpg');
    await api.put('/listings/home', form, { baseURL });
    await assert.rejects(api.delete('/listings/home', { baseURL }), error => {
        assert.equal(error.response.status, 403);
        assert.equal(error.response.data.message, 'Not allowed');
        return true;
    });
    assert.match(requests[0].url, /^\/api\/listings\?destination=Islamabad&category=Homestays$/);
    assert.match(requests[1].headers['content-type'], /application\/json/);
    assert.deepEqual(JSON.parse(requests[1].body), { username: 'owner', password: 'test' });
    assert.equal(requests[2].method, 'PUT');
    assert.match(requests[2].headers['content-type'], /multipart\/form-data;.*boundary=/);
    assert.match(requests[2].body, /name="image"; filename="home.jpg"/);
    assert.equal(requests[3].method, 'DELETE');
});

test('frontend categories match backend validation categories', () => {
    const require = createRequire(import.meta.url);
    const backendCategories = require('../../Backend/constants/categories.js');
    assert.deepEqual(categories.map(category => category.name), backendCategories);
});
