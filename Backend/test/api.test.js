const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const Review = require("../models/Review");
const User = require("../models/User");

// Mock Mapbox before requiring controllers. This test never calls external services.
const clientPath = require.resolve("@mapbox/mapbox-sdk");
require(clientPath);
require.cache[clientPath].exports = () => ({});
const geocodingPath = require.resolve("@mapbox/mapbox-sdk/services/geocoding");
require(geocodingPath);
const geometry = { type: "Point", coordinates: [73.05, 33.69] };
const changedGeometry = { type: "Point", coordinates: [74.35, 31.55] };
const geocodeQueries = [];
require.cache[geocodingPath].exports = () => ({
    forwardGeocode: ({ query }) => ({
        send: async () => {
            geocodeQueries.push(query);
            if (query === "Lahore") return { body: { features: [{ geometry: changedGeometry }] } };
            if (query === "stayvia") throw new Error("Mock Mapbox outage");
            return { body: { features: ["Islamabad", "Capital Area"].includes(query) ? [{ geometry }] : [] } };
        }
    })
});
process.env.MAP_TOKEN = "pk.test.token";

const { createApp } = require("../app");

test("StayVia resource API, session auth, validation and listing/review operations", async (t) => {
    const id = new mongoose.Types.ObjectId();
    const reviewId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const visitorId = new mongoose.Types.ObjectId();
    const owner = { _id: ownerId, username: "owner", email: "owner@example.test" };
    const visitor = { _id: visitorId, username: "visitor", email: "visitor@example.test" };
    const users = { owner, visitor };
    const listing = {
        _id: id, title: "StayVia test home (Suite 2)", description: "A test home", price: 5000,
        country: "Pakistan", location: "Islamabad", category: "Homestays",
        geometry, owner: ownerId, image: { url: "https://example.test/home.png", filename: "Default" },
        reviews: [reviewId],
    };
    const review = { _id: reviewId, author: visitorId, rating: 5, comment: "Great" };
    assert.equal(Review.schema.path("datePosted").defaultValue, Date.now);
    const dashboardListings = [
        { _id: id, owner: ownerId, title: listing.title, image: listing.image, price: 5000, location: "Islamabad", country: "Pakistan", reviews: [{ rating: 5 }, { rating: 3 }] },
        { _id: new mongoose.Types.ObjectId(), owner: ownerId, title: "Mountain cabin", price: 6000, reviews: [{ rating: 3 }] },
        { _id: new mongoose.Types.ObjectId(), owner: ownerId, title: "Unrated homestay", price: 4000, reviews: [] },
        { _id: new mongoose.Types.ObjectId(), owner: visitorId, title: "Visitor’s listing", price: 4500, reviews: [] },
    ];
    const operations = [];
    t.mock.method(Listing, "find", (filter) => {
        operations.push({ find: filter });
        if (filter.owner) {
            return {
                select(fields) {
                    assert.equal(fields, "title image.url price location country reviews");
                    return this;
                },
                populate(path, fields) {
                    assert.equal(path, "reviews");
                    assert.equal(fields, "rating");
                    return this;
                },
                async lean() {
                    return dashboardListings.filter(l => String(l.owner) === String(filter.owner))
                        .map(({ owner, ...listing }) => listing);
                },
            };
        }
        if (filter.category && filter.category !== listing.category) return [];
        if (filter.$or) {
            const matches = filter.$or.some(condition => Object.entries(condition).every(([field, value]) => {
                if (value.$regex !== undefined) return new RegExp(value.$regex, value.$options).test(listing[field]);
                return JSON.stringify(listing[field]) === JSON.stringify(value);
            }));
            return matches ? [listing] : [];
        }
        return filter.category === "Arctic" ? [] : [listing];
    });
    t.mock.method(Listing, "findById", (requested) => {
        let populated = false;
        return {
            populate(...args) {
                populated = true;
                operations.push({ populate: args });
                return this;
            },
            then(resolve, reject) {
                const result = String(requested) === String(id)
                    ? populated ? { ...listing, owner, reviews: [{ ...review, author: visitor }] } : listing
                    : null;
                return Promise.resolve(result).then(resolve, reject);
            },
        };
    });
    t.mock.method(Listing.prototype, "save", async function () {
        await this.validate();
        operations.push({ created: this.toObject() });
        return this;
    });
    t.mock.method(Listing, "findByIdAndUpdate", async (listingId, update) => {
        operations.push({ listingId, update });
        return listing;
    });
    t.mock.method(Listing, "findByIdAndDelete", async (listingId) => {
        operations.push({ deletedListing: listingId });
        return listing;
    });
    t.mock.method(Review.prototype, "save", async function () {
        await this.validate();
        operations.push({ createdReview: this.toObject() });
        return this;
    });
    t.mock.method(Review, "findById", async requested => String(requested) === String(reviewId) ? review : null);
    t.mock.method(Review, "findByIdAndDelete", async (requested) => {
        operations.push({ deletedReview: requested });
        return review;
    });
    t.mock.method(User, "authenticate", () => (username, password, done) => {
        const user = users[username];
        if (!user || password !== "test-password") return done(null, false, { message: "Invalid username or password" });
        done(null, user);
    });
    t.mock.method(User, "serializeUser", () => (user, done) => done(null, user.username));
    t.mock.method(User, "deserializeUser", () => (username, done) => done(null, users[username]));
    t.mock.method(User, "register", async (user) => {
        operations.push({ registered: user.username });
        users[user.username] = user;
        return user;
    });

    const { storage } = require("../Cloud_Config");
    t.mock.method(storage, "_handleFile", (req, file, callback) => {
        assert.equal(file.fieldname, "image");
        file.stream.resume();
        callback(null, { path: "https://example.test/upload.jpg", filename: "mock-upload" });
    });

    const app = createApp({ sessionSecret: "temporary-test-secret", serveFrontend: false });
    const server = app.listen(0, "127.0.0.1");
    await new Promise(resolve => server.once("listening", resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const base = `http://127.0.0.1:${server.address().port}`;
    let cookie = "";
    async function api(path, options = {}) {
        const headers = { ...options.headers };
        if (cookie) headers.cookie = cookie;
        const res = await fetch(base + path, { ...options, headers });
        const setCookie = res.headers.get("set-cookie");
        if (setCookie) cookie = setCookie.split(";")[0];
        const data = await res.json();
        for (const key of ["view", "redirectTo", "reqPath", "currUser", "success", "error"]) {
            assert.ok(!Object.hasOwn(data, key), "API must not return page-specific metadata: " + key);
        }
        return { status: res.status, data };
    }
    const post = fields => ({
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fields),
    });
    function listingForm(method = "POST", withImage = false, location = "Islamabad") {
        const form = new FormData();
        for (const [key, value] of Object.entries({
            title: "New home", description: "Beautiful home", price: "6500",
            country: "Pakistan", location, category: "Homestays"
        })) form.append(key, value);
        if (withImage) form.append("image", new Blob(["test-image"], { type: "image/jpeg" }), "home.jpg");
        return { method, body: form };
    }
    const search = destination => api("/api/listings?" + new URLSearchParams({ destination }));
    const listingPath = "/api/listings/" + id;
    const reviewsPath = listingPath + "/reviews";

    // Browsing routes return resources, independent of the user's session.
    let r = await api("/api/listings");
    assert.equal(r.status, 200);
    assert.deepEqual(Object.keys(r.data), ["listings"]);
    assert.equal(r.data.listings[0].title, listing.title);
    assert.deepEqual((await api("/api/auth/session")).data, { user: null });
    assert.equal((await api("/listings")).status, 404); // Not an API route.

    assert.equal((await api("/api/listings?category=Homestays")).data.listings.length, 1);
    assert.deepEqual((await api("/api/listings?category=Arctic")).data.listings, []);
    assert.deepEqual((await api("/api/listings?category=Arctic&destination=Islamabad")).data.listings, []);
    assert.equal((await api("/api/listings?category=Homestays&destination=Islamabad")).data.listings.length, 1);

    r = await search("Islamabad");
    assert.equal(r.data.listings[0].title, listing.title);
    assert.ok(operations.at(-1).find.$or.some(condition => condition.geometry));
    assert.equal((await search("Capital Area")).data.listings[0].title, listing.title);
    for (const destination of [listing.title, "  TEST HOME  ", "SUITE 2)", "pakistan", "stayvia"]) {
        r = await search(destination);
        assert.equal(r.status, 200);
        assert.equal(r.data.listings.length, 1);
        assert.equal(r.data.listings[0].title, listing.title);
    }
    const mapToken = process.env.MAP_TOKEN;
    try {
        delete process.env.MAP_TOKEN;
        assert.equal((await search("test home")).data.listings[0].title, listing.title);
        assert.equal(operations.at(-1).find.$or.length, 3);
    } finally {
        process.env.MAP_TOKEN = mapToken;
    }
    assert.deepEqual((await search(".*")).data.listings, []);
    assert.equal(operations.at(-1).find.$or[0].title.$regex, "\\.\\*");
    assert.equal((await search("   ")).status, 400);
    assert.equal((await search("x".repeat(201))).status, 400);
    assert.equal((await api("/api/listings?destination=a&destination=b")).status, 400);
    assert.deepEqual((await search("none")).data.listings, []);

    r = await api(listingPath);
    assert.equal(r.data.listing.owner.username, "owner");
    assert.equal(r.data.listing.reviews[0].author.username, "visitor");
    assert.equal(r.data.mapToken, process.env.MAP_TOKEN);
    assert.ok(operations.some(op => op.populate?.[1] === "username"));
    assert.equal((await api("/api/listings/" + new mongoose.Types.ObjectId())).status, 404);

    // Authorization errors are JSON statuses, not redirects.
    assert.deepEqual(await api("/api/dashboard"), { status: 401, data: { message: "You must be logged in" } });
    assert.equal((await api("/api/listings", listingForm())).status, 401);
    r = await api("/api/auth/login", post({ username: "owner", password: "wrong" }));
    assert.equal(r.status, 401);
    assert.equal(r.data.message, "Invalid username or password");
    r = await api("/api/auth/login", post({ username: "owner", password: "test-password" }));
    assert.equal(r.data.user.username, "owner");
    assert.equal(r.data.message, "Welcome Back !");
    assert.equal((await api("/api/auth/session")).data.user.username, "owner");
    assert.deepEqual(Object.keys((await api("/api/auth/session")).data.user).sort(), ["_id", "email", "username"]);

    r = await api("/api/dashboard?owner=" + visitorId);
    assert.equal(r.status, 200);
    assert.deepEqual(r.data.stats, { listingCount: 3, averageRating: 3.5, totalReviews: 3, ratedListings: 2 });
    assert.ok(operations.some(op => op.find?.owner?.equals(ownerId)));
    assert.deepEqual(r.data.listings.map(l => l.title), [listing.title, "Mountain cabin", "Unrated homestay"]);
    assert.deepEqual(r.data.listings.map(l => l.averageRating), [4, 3, null]);
    assert.deepEqual(r.data.listings.map(l => l.reviewCount), [2, 1, 0]);
    assert.ok(r.data.listings.every(l => !Object.hasOwn(l, "reviews")));

    r = await api("/api/listings", listingForm("POST", true));
    assert.equal(r.status, 201);
    assert.equal(r.data.message, "New Listing Created !");
    assert.ok(r.data.id);
    assert.equal(operations.at(-1).created.title, "New home");
    assert.equal(operations.at(-1).created.image.filename, "mock-upload");
    assert.equal(String(operations.at(-1).created.owner), String(ownerId));
    assert.deepEqual(operations.at(-1).created.geometry.coordinates, geometry.coordinates);
    assert.equal((await api("/api/listings", post({ title: "Incomplete" }))).status, 400);
    const beforeEdit = geocodeQueries.length;
    // A text/price-only update can succeed without Mapbox.
    const originalToken = process.env.MAP_TOKEN;
    delete process.env.MAP_TOKEN;
    try {
        r = await api(listingPath, listingForm("PUT"));
        assert.equal(r.status, 200);
    } finally {
        process.env.MAP_TOKEN = originalToken;
    }
    assert.equal(geocodeQueries.length, beforeEdit);
    assert.deepEqual(operations.at(-1).update.geometry, geometry);
    assert.equal(r.data.id, String(id));
    assert.equal(operations.at(-1).update.title, "New home");
    assert.equal(operations.at(-1).update.image.url, listing.image.url);
    r = await api(listingPath, listingForm("PUT", true));
    assert.equal(r.status, 200);
    assert.equal(operations.at(-1).update.image.filename, "mock-upload");
    assert.equal(geocodeQueries.length, beforeEdit);
    r = await api(listingPath, listingForm("PUT", false, "Lahore"));
    assert.equal(r.status, 200);
    assert.equal(geocodeQueries.at(-1), "Lahore");
    assert.deepEqual(operations.at(-1).update.geometry, changedGeometry);
    assert.equal((await api(listingPath + "?_method=PUT", listingForm())).status, 404);

    assert.equal((await api(reviewsPath, post({ comment: "owner review", rating: 5 }))).status, 403);
    assert.equal((await api(reviewsPath + "/" + reviewId, { method: "DELETE" })).status, 403);

    r = await api("/api/auth/logout", post({}));
    assert.equal(r.data.message, "You are logged out !");
    assert.deepEqual((await api("/api/auth/session")).data, { user: null });
    assert.equal((await api("/api/dashboard")).status, 401);
    await api("/api/auth/login", post({ username: "visitor", password: "test-password" }));
    r = await api("/api/dashboard");
    assert.equal(r.data.listings.length, 1);
    assert.equal(r.data.listings[0].title, "Visitor’s listing");
    assert.deepEqual(r.data.stats, { listingCount: 1, averageRating: null, totalReviews: 0, ratedListings: 0 });
    assert.equal((await api(listingPath, listingForm("PUT"))).status, 403);
    assert.equal((await api(listingPath, { method: "DELETE" })).status, 403);
    assert.equal((await api(reviewsPath, post({ comment: "Bad rating", rating: 6 }))).status, 400);
    r = await api(reviewsPath, post({ comment: "Nice place", rating: 4 }));
    assert.equal(r.status, 201);
    assert.ok(operations.some(op => op.createdReview?.comment === "Nice place"));
    r = await api(reviewsPath + "/" + reviewId, { method: "DELETE" });
    assert.equal(r.status, 200);
    assert.ok(operations.some(op => String(op.deletedReview) === String(reviewId)));

    await api("/api/auth/logout", post({}));
    assert.equal((await api(reviewsPath + "/" + reviewId, { method: "DELETE" })).status, 401);
    await api("/api/auth/login", post({ username: "owner", password: "test-password" }));
    r = await api(listingPath, { method: "DELETE" });
    assert.equal(r.data.message, "Listing Deleted !");
    assert.ok(operations.some(op => String(op.deletedListing) === String(id)));

    await api("/api/auth/logout", post({}));
    const validSignup = { username: "newuser", email: "new@example.com", password: "Strong1!" };
    for (const email of ["not-an-email", "name@domain", "name@@example.com", "name@example.invalid", ""]) {
        r = await api("/api/auth/signup", post({ ...validSignup, email }));
        assert.equal(r.status, 400);
        assert.match(r.data.message, /valid email address/);
        assert.deepEqual((await api("/api/auth/session")).data, { user: null });
    }
    for (const password of ["Short1!", "lowercase1!", "UPPERCASE1!", "NoNumber!", "MissingSymbol1", "SpaceOnly1 ", ""]) {
        r = await api("/api/auth/signup", post({ ...validSignup, password }));
        assert.equal(r.status, 400);
        assert.match(r.data.message, /Password must be at least 8 characters/);
        assert.deepEqual((await api("/api/auth/session")).data, { user: null });
    }
    assert.equal(operations.filter(op => op.registered).length, 0);
    r = await api("/api/auth/signup", post(validSignup));
    assert.equal(r.status, 201);
    assert.equal(r.data.user.username, "newuser");
    assert.equal(r.data.message, "Welcome to StayVia !");
    assert.deepEqual(operations.filter(op => op.registered), [{ registered: "newuser" }]);
    assert.equal((await api("/api/auth/session")).data.user.username, "newuser");

    r = await api("/api/dashboard");
    assert.deepEqual(r.data.stats, { listingCount: 0, averageRating: null, totalReviews: 0, ratedListings: 0 });
    assert.deepEqual(r.data.listings, []);

    assert.equal((await api("/api/login")).status, 404);
    assert.equal((await api("/api/listings/new")).status, 404);
    assert.equal((await api(listingPath + "/edit")).status, 404);
    assert.deepEqual(await api("/api/no-such-page"), { status: 404, data: { message: "API endpoint not found" } });
});
