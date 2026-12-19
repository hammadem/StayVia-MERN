if (process.env.NODE_ENV !== "production") require("dotenv").config({ quiet: true });

const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
const methodOverride = require("method-override");
const ExpressError = require("./utils/ExpressError");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const flash = require("connect-flash");
const User = require("./models/User");
const { Passport } = require("passport");
const LocalStrategy = require("passport-local");

const listings = require("./routers/listings.js");
const reviews = require("./routers/reviews.js");
const users = require("./routers/user.js");

// Export the Express app factory so the HTTP contract can be tested without a live DB.
function createApp({ sessionStore, sessionSecret = process.env.SECRET, serveFrontend = true } = {}) {
    if (!sessionSecret) throw new Error("SECRET environment variable is required");
    const app = express();
    if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
    app.use(express.urlencoded({ extended: true }));
    app.use(express.json());
    app.use(methodOverride("_method"));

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
    app.use(flash());
    app.use(passport.initialize());
    app.use(passport.session());
    passport.use(new LocalStrategy(User.authenticate()));
    passport.serializeUser(User.serializeUser());
    passport.deserializeUser(User.deserializeUser());
    app.locals.passport = passport;

    const api = express.Router();
    api.use((req, res, next) => {
        const currUser = req.user
            ? { _id: req.user._id, username: req.user.username, email: req.user.email }
            : null;
        res.locals.success = req.flash("success");
        res.locals.error = req.flash("error");
        res.locals.currUser = currUser;
        res.locals.reqPath = req.originalUrl.replace(/^\/api(?=\/|$)/, "") || "/";
        res.set("Cache-Control", "no-store");

        // These are the exact variables previously supplied by Express to EJS.
        // The React layout receives the common locals; the matching page receives props.
        res.page = (view, props = {}, status = 200) => res.status(status).json({
            view,
            success: res.locals.success,
            error: res.locals.error,
            currUser,
            reqPath: res.locals.reqPath,
            ...props,
        });
        // A browser navigation is now the React client's responsibility.
        // Flash messages remain in the session and are consumed by the next page GET.
        res.navigate = (redirectTo, status = 200) => res.status(status).json({ redirectTo });
        next();
    });

    api.use("/listings", listings);
    api.use("/listings/:id/", reviews);
    api.use("/", users);
    api.get("/", (req, res) => res.navigate("/listings"));
    api.use((req, res, next) => next(new ExpressError(404, "page not found")));
    api.use((err, req, res, next) => {
        const status = err.status || err.statusCode || (err.name === "CastError" ? 404 : 500);
        if (status >= 500) console.error(err);
        res.page("error", { err: { status, message: status >= 500 ? "something went wrong" : err.message } }, status);
    });

    // Namespace requests from React without changing the listing/review/user route definitions.
    app.use("/api", api);
    const frontendDist = path.resolve(__dirname, "../Frontend/dist");
    if (serveFrontend && fs.existsSync(path.join(frontendDist, "index.html"))) {
        app.use(express.static(frontendDist));
        app.get("/{*path}", (req, res) => res.sendFile(path.join(frontendDist, "index.html")));
    } else {
        // The original backend URLs remain accessible when the backend runs alone.
        app.use("/", api);
    }
    // Body-parser failures occur before the API router is reached.
    app.use((err, req, res, next) => {
        const status = err.status || err.statusCode || 500;
        res.status(status).json({
            view: "error", success: [], error: [], currUser: null,
            reqPath: req.originalUrl.replace(/^\/api(?=\/|$)/, "") || "/",
            err: { status, message: status >= 500 ? "something went wrong" : err.message },
        });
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
    // The original 14-minute keep-alive is opt-in for the new deployment.
    if (process.env.KEEP_ALIVE_URL) require("./cron-refresher.js").job.start();
    const port = process.env.PORT || 8080;
    return app.listen(port, () => console.log(`Connected at ${port}`));
}

if (require.main === module) {
    start().catch(err => { console.error(err.message); process.exit(1); });
}
module.exports = { createApp, start };
