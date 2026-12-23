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
require.cache[geocodingPath].exports = () => ({
    forwardGeocode: ({ query }) => ({
        send: async () => {
            if (query === "stayvia") throw new Error("Mock Mapbox outage");
            return { body: { features: ["Islamabad", "Capital Area"].includes(query) ? [{ geometry }] : [] } };
        }
    })
});
process.env.MAP_TOKEN = "pk.test.token";

const { createApp } = require("../app");

test("StayVia JSON pages, flash/session behavior and existing route methods", async (t) => {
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
    t.mock.method(Review, "findById", async () => review);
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
        return { status: res.status, data: await res.json() };
    }
    const post = (fields) => ({ method: "POST", body: new URLSearchParams(fields) });
    function listingForm(method = "POST") {
        const form = new FormData();
        for (const [key, value] of Object.entries({
            title: "New home", description: "Beautiful home", price: "6500",
            country: "Pakistan", location: "Islamabad", category: "Homestays"
        })) form.append(`listing[${key}]`, value);
        return { method, body: form };
    }

    let r = await api("/api/listings");
    assert.equal(r.status, 200);
    assert.equal(r.data.view, "index");
    assert.equal(r.data.listPresent[0].title, listing.title);
    assert.equal(r.data.currUser, null);
    assert.deepEqual(r.data.success, []);
    assert.equal((await api("/listings")).data.view, "index");

    r = await api("/api/listings/category/Homestays");
    assert.equal(r.data.listPresent.length, 1);
    r = await api("/api/listings/category/Arctic");
    assert.equal(r.data.redirectTo, "/listings");
    assert.deepEqual((await api("/api/listings")).data.error, ["No Listing in this Category"]);

    // The React navbar now uses a bookmarkable URL; the legacy POST remains supported.
    r = await api("/api/listings/search?" + new URLSearchParams({ destination: "Islamabad" }));
    assert.equal(r.data.view, "index");
    assert.equal(r.data.listPresent[0].title, listing.title);
    assert.equal((await api("/api/listings/search")).data.redirectTo, "/listings");
    assert.equal((await api("/api/listings/search?destination=%20")).status, 400);
    r = await api("/api/listings/search", post({ destination: "Islamabad" }));
    assert.equal(r.data.view, "index");
    assert.equal(r.data.listPresent.length, 1);
    assert.ok(operations.at(-1).find.$or.some(condition => condition.geometry));
    // Geometry-only destination match remains supported.
    r = await api("/api/listings/search", post({ destination: "Capital Area" }));
    assert.equal(r.data.listPresent[0].title, listing.title);
    // Full and partial accommodation names match case-insensitively; punctuation is literal.
    for (const destination of [listing.title, "  TEST HOME  ", "SUITE 2)", "pakistan", "stayvia"]) {
        r = await api("/api/listings/search", post({ destination }));
        assert.equal(r.status, 200);
        assert.equal(r.data.view, "index");
        assert.equal(r.data.listPresent.length, 1);
        assert.equal(r.data.listPresent[0].title, listing.title);
    }
    // Accommodation names work without a Mapbox credential as well.
    const mapToken = process.env.MAP_TOKEN;
    try {
        delete process.env.MAP_TOKEN;
        r = await api("/api/listings/search", post({ destination: "test home" }));
        assert.equal(r.data.listPresent[0].title, listing.title);
        assert.equal(operations.at(-1).find.$or.length, 3);
    } finally {
        process.env.MAP_TOKEN = mapToken;
    }
    r = await api("/api/listings/search", post({ destination: ".*" }));
    assert.equal(r.data.redirectTo, "/listings");
    assert.equal(operations.at(-1).find.$or[0].title.$regex, "\\.\\*");
    await api("/api/listings");
    r = await api("/api/listings/search", post({ destination: "   " }));
    assert.equal(r.status, 400);
    r = await api("/api/listings/search", post({ destination: "x".repeat(201) }));
    assert.equal(r.status, 400);
    r = await api("/api/listings/search", post({ destination: "none" }));
    assert.equal(r.data.redirectTo, "/listings");
    await api("/api/listings");

    r = await api("/api/listings/" + id);
    assert.equal(r.data.view, "show");
    assert.equal(r.data.listingDet.owner.username, "owner");
    assert.equal(r.data.listingDet.reviews[0].author.username, "visitor");
    assert.equal(r.data.mapToken, process.env.MAP_TOKEN);
    assert.ok(operations.some(op => op.populate?.[1] === "username"));

    r = await api("/api/dashboard");
    assert.deepEqual(r, { status: 401, data: { redirectTo: "/login" } });
    // Opening another protected page updates the existing post-login redirect.
    await api("/api/login");
    r = await api("/api/listings/new");
    assert.deepEqual(r, { status: 401, data: { redirectTo: "/login" } });
    r = await api("/api/login");
    assert.equal(r.data.view, "signin");
    assert.deepEqual(r.data.error, ["you must be logged in to perform this action"]);
    r = await api("/api/login", post({ username: "owner", password: "wrong" }));
    assert.equal(r.status, 401);
    assert.equal(r.data.redirectTo, "/login");
    assert.ok((await api("/api/login")).data.error.length);
    r = await api("/api/login", post({ username: "owner", password: "test-password" }));
    assert.equal(r.data.redirectTo, "/listings/new");
    r = await api("/api/listings/new");
    assert.equal(r.data.view, "new");
    assert.equal(r.data.currUser.username, "owner");
    assert.deepEqual(r.data.success, ["Welcome Back !"]);

    r = await api("/api/dashboard?owner=" + visitorId);
    assert.equal(r.status, 200);
    assert.equal(r.data.view, "dashboard");
    assert.equal(r.data.currUser.username, "owner");
    assert.deepEqual(r.data.stats, { listingCount: 3, averageRating: 3.5, totalReviews: 3, ratedListings: 2 });
    assert.ok(operations.some(op => op.find?.owner?.equals(ownerId)));
    assert.deepEqual(r.data.myListings.map(l => l.title), [listing.title, "Mountain cabin", "Unrated homestay"]);
    assert.deepEqual(r.data.myListings.map(l => l.averageRating), [4, 3, null]);
    assert.deepEqual(r.data.myListings.map(l => l.reviewCount), [2, 1, 0]);
    assert.ok(r.data.myListings.every(l => !Object.hasOwn(l, "reviews")));

    r = await api("/api/listings", listingForm());
    assert.equal(r.status, 201);
    assert.equal(r.data.redirectTo, "/listings");
    assert.equal(operations.at(-1).created.title, "New home");
    assert.equal(String(operations.at(-1).created.owner), String(ownerId));
    assert.deepEqual(operations.at(-1).created.geometry.coordinates, geometry.coordinates);
    assert.deepEqual((await api("/api/listings")).data.success, ["New Listing Created !"]);

    r = await api("/api/listings/" + id + "/edit");
    assert.equal(r.data.view, "edit");
    assert.equal(r.data.listing.title, listing.title);
    assert.equal(r.data.originalURl, listing.image.url);
    assert.equal(r.data.categories.length, 9);
    r = await api("/api/listings/" + id, listingForm("PUT"));
    assert.equal(r.data.redirectTo, "/listings/" + id);
    assert.equal(operations.at(-1).update.title, "New home");
    r = await api("/api/listings/" + id + "?_method=PUT", listingForm());
    assert.equal(r.data.redirectTo, "/listings/" + id);
    assert.equal(operations.at(-1).update.title, "New home");
    assert.equal(operations.at(-1).update.image.url, listing.image.url);

    r = await api("/api/listings/" + id + "/review", post({ "review[comment]": "owner review", "review[rating]": "5" }));
    assert.equal(r.status, 403);
    assert.equal(r.data.view, "error");

    r = await api("/api/logout");
    assert.equal(r.data.redirectTo, "/listings");
    r = await api("/api/listings");
    assert.equal(r.data.currUser, null);
    assert.deepEqual(r.data.success, ["You are logged out !"]);

    r = await api("/api/login", post({ username: "visitor", password: "test-password" }));
    assert.equal(r.data.redirectTo, "/listings");
    await api("/api/listings");
    r = await api("/api/dashboard");
    assert.equal(r.data.myListings.length, 1);
    assert.equal(r.data.myListings[0].title, "Visitor’s listing");
    assert.deepEqual(r.data.stats, { listingCount: 1, averageRating: null, totalReviews: 0, ratedListings: 0 });
    r = await api("/api/listings/" + id + "/edit");
    assert.equal(r.status, 403);
    assert.equal(r.data.redirectTo, "/listings/" + id);

    r = await api("/api/listings/" + id + "/review", post({ "review[comment]": "Nice place", "review[rating]": "4" }));
    assert.equal(r.status, 201);
    assert.ok(operations.some(op => op.createdReview?.comment === "Nice place"));
    r = await api("/api/listings/" + id + "/reviews/" + reviewId, { method: "DELETE" });
    assert.equal(r.data.redirectTo, "/listings/" + id + "/");
    assert.ok(operations.some(op => String(op.deletedReview) === String(reviewId)));
    r = await api("/api/listings/" + id + "/reviews/" + reviewId + "?_method=DELETE", post({}));
    assert.equal(r.data.redirectTo, "/listings/" + id + "/");
    assert.ok(operations.some(op => String(op.deletedReview) === String(reviewId)));

    await api("/api/logout");
    r = await api("/api/listings/" + id + "/reviews/" + reviewId, { method: "DELETE" });
    assert.deepEqual(r, { status: 401, data: { redirectTo: "/login" } });
    r = await api("/api/login", post({ username: "owner", password: "test-password" }));
    assert.equal(r.data.redirectTo, "/listings/" + id);
    r = await api("/api/listings/" + id, { method: "DELETE" });
    assert.equal(r.data.redirectTo, "/listings");
    r = await api("/api/listings/" + id + "?_method=DELETE", post({ imageFilename: "untrusted" }));
    assert.equal(r.data.redirectTo, "/listings");
    assert.ok(operations.some(op => String(op.deletedListing) === String(id)));

    await api("/api/logout");
    r = await api("/api/signup");
    assert.equal(r.data.view, "signup");

    // Client-side constraints can be bypassed, so reject bad registrations at the API.
    const validSignup = { username: "newuser", email: "new@example.com", password: "Strong1!" };
    for (const email of ["not-an-email", "name@domain", "name@@example.com", "name@example.invalid", ""]) {
        r = await api("/api/signup", post({ ...validSignup, email }));
        assert.deepEqual(r, { status: 400, data: { redirectTo: "/signup" } });
        r = await api("/api/signup");
        assert.ok(r.data.error.some(message => message.includes("valid email address")));
        assert.equal(r.data.currUser, null);
    }
    for (const password of ["Short1!", "lowercase1!", "UPPERCASE1!", "NoNumber!", "MissingSymbol1", "SpaceOnly1 ", ""]) {
        r = await api("/api/signup", post({ ...validSignup, password }));
        assert.deepEqual(r, { status: 400, data: { redirectTo: "/signup" } });
        r = await api("/api/signup");
        assert.ok(r.data.error.some(message => message.includes("Password must be at least 8 characters")));
        assert.equal(r.data.currUser, null);
    }
    assert.equal(operations.filter(op => op.registered).length, 0);
    r = await api("/api/signup", post(validSignup));
    assert.equal(r.status, 201);
    assert.deepEqual(operations.filter(op => op.registered), [{ registered: "newuser" }]);
    r = await api("/api/listings");
    assert.equal(r.data.currUser.username, "newuser");
    assert.deepEqual(r.data.success, ["Welcome to StayVia !"]);

    r = await api("/api/dashboard");
    assert.deepEqual(r.data.stats, { listingCount: 0, averageRating: null, totalReviews: 0, ratedListings: 0 });
    assert.deepEqual(r.data.myListings, []);

    r = await api("/api/no-such-page");
    assert.equal(r.status, 404);
    assert.equal(r.data.view, "error");
    assert.equal(r.data.err.message, "page not found");
});
