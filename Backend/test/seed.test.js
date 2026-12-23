const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Listing = require('../models/Listing');
const User = require('../models/User');
const seed = require('../init/index');

test('seed refuses production, missing owners and existing listings, then inserts only into an empty collection', async t => {
    const ownerId = new mongoose.Types.ObjectId().toString();
    const original = { ATLAS_DB: process.env.ATLAS_DB, SEED_OWNER_ID: process.env.SEED_OWNER_ID, NODE_ENV: process.env.NODE_ENV };
    t.after(() => {
        for (const [name, value] of Object.entries(original)) {
            if (value === undefined) delete process.env[name];
            else process.env[name] = value;
        }
    });
    process.env.ATLAS_DB = 'mongodb://localhost/test';
    process.env.SEED_OWNER_ID = ownerId;
    process.env.NODE_ENV = 'production';
    const connect = t.mock.method(mongoose, 'connect', async () => {});
    const disconnect = t.mock.method(mongoose, 'disconnect', async () => {});
    let ownerExists = false;
    let listingsExist = true;
    t.mock.method(User, 'exists', async () => ownerExists);
    t.mock.method(Listing, 'exists', async () => listingsExist);
    const insert = t.mock.method(Listing, 'insertMany', async listings => {
        assert.ok(listings.length);
        assert.ok(listings.every(listing => listing.owner === ownerId && listing.image.filename === 'Default'));
    });
    const remove = t.mock.method(Listing, 'deleteMany', async () => assert.fail('seed must never delete data'));
    await assert.rejects(seed(), /production/);
    assert.equal(connect.mock.callCount(), 0);
    process.env.NODE_ENV = 'development';
    await assert.rejects(seed(), /owner does not exist/);
    ownerExists = true;
    await assert.rejects(seed(), /empty listings collection/);
    assert.equal(insert.mock.callCount(), 0);
    listingsExist = false;
    await seed();
    assert.equal(insert.mock.callCount(), 1);
    assert.equal(remove.mock.callCount(), 0);
    assert.equal(disconnect.mock.callCount(), 3);
});
