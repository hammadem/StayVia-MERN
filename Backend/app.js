if (process.env.NODE_ENV !== "production") require("dotenv").config({ quiet: true });

const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
const ExpressError = require("./utils/ExpressError");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const User = require("./models/User");
const { Passport } = require("passport");
const LocalStrategy = require("passport-local");

const listings = require("./routers/listings.js");
const users = require("./routers/auth.js");
const { requireLogin } = require("./middlewares");
const { dashboard } = require("./controllers/dashboardController");

// Export the Express app factory so the HTTP contract can be tested without a live DB.
function createApp({ sessionStore, sessionSecret = process.env.SECRET, serveFrontend = true } = {}) {
    if (!sessionSecret) throw new Error("SECRET environment variable is required");
    const app = express();
    if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
    app.use(express.json());

    const passport = new Passport();
    const sessionOptions = {
        secret: sessionSecret,
        resave: false,
        saveUninitialized: false,
        cookie: {
            maxAge: 7 * 24 * 60 * 60 * 1000,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
        },
    };
    if (sessionStore) sessionOptions.store = sessionStore;
    app.use(session(sessionOptions));
    app.use(passport.initialize());
    app.use(passport.session());
    passport.use(new LocalStrategy(User.authenticate()));
    passport.serializeUser(User.serializeUser());
    passport.deserializeUser(User.deserializeUser());
    app.locals.passport = passport;

    const api = express.Router();
    api.use((req, res, next) => {
        res.set("Cache-Control", "no-store");
        next();
    });
    api.use("/auth", users);
    api.use("/listings", listings);
    api.get("/dashboard", requireLogin, dashboard);
    api.use((req, res, next) => next(new ExpressError(404, "API endpoint not found")));
    app.use("/api", api);

    // Only serve the React build for browser routes, never as an API response.
    const frontendDist = path.resolve(__dirname, "../Frontend/dist");
    if (serveFrontend && fs.existsSync(path.join(frontendDist, "index.html"))) {
        app.use(express.static(frontendDist));
        app.get("/{*path}", (req, res) => res.sendFile(path.join(frontendDist, "index.html")));
    }
    app.use((req, res, next) => next(new ExpressError(404, "Not found")));
    app.use((err, req, res, next) => {
        if (err.name === "AuthenticationError") {
            return res.status(401).json({ message: "Invalid username or password" });
        }
        const status = err.status || err.statusCode || (err.name === "CastError" ? 404 : 500);
        if (status >= 500) console.error(err);
        res.status(status).json({ message: status >= 500 ? "Something went wrong" : err.message });
    });
    return app;
}

async function start() {
    if (!process.env.ATLAS_DB || !process.env.SECRET) {
        throw new Error("Set ATLAS_DB and SECRET in Backend/.env before starting StayVia");
    }
    await mongoose.connect(process.env.ATLAS_DB);
    console.log("connected to DB");
    const store = MongoStore.create({ mongoUrl: process.env.ATLAS_DB, touchAfter: 24 * 3600 });
    const app = createApp({ sessionStore: store });
    if (process.env.KEEP_ALIVE_URL) require("./keep-alive")(process.env.KEEP_ALIVE_URL);
    const port = process.env.PORT || 8080;
    return app.listen(port, () => console.log(`Connected at ${port}`));
}

if (require.main === module) {
    start().catch(err => { console.error(err.message); process.exit(1); });
}
module.exports = { createApp, start };
