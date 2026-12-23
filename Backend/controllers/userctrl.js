const User = require("../models/User");
const ExpressError = require("../utils/ExpressError");

function publicUser(user) {
    return user ? { _id: user._id, username: user.username, email: user.email } : null;
}

function getSession(req, res) {
    res.json({ user: publicUser(req.user) });
}

async function signup(req, res, next) {
    const { username, email, password } = req.body;
    const newUser = new User({ email, username });
    let user;
    try {
        user = await User.register(newUser, password);
    } catch (error) {
        if (error.name === "UserExistsError" || error.name === "ValidationError" || error.code === 11000) {
            throw new ExpressError(400, "That username or email is already in use");
        }
        throw error;
    }

    req.logIn(user, error => {
        if (error) return next(error);
        res.status(201).json({ user: publicUser(user), message: "Welcome to StayVia !" });
    });
}

function login(req, res, next) {
    req.app.locals.passport.authenticate("local", (error, user, info) => {
        if (error) return next(error);
        if (!user) return next(new ExpressError(401, info?.message || "Invalid username or password"));
        req.logIn(user, error => {
            if (error) return next(error);
            res.json({ user: publicUser(user), message: "Welcome Back !" });
        });
    })(req, res, next);
}

function logout(req, res, next) {
    req.logout(error => {
        if (error) return next(error);
        res.json({ message: "You are logged out !" });
    });
}

module.exports = { getSession, signup, login, logout };
