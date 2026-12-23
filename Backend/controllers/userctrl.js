const User = require("../models/User");
const { signupSchema } = require("../schema");

let signUpRender = (req, res) => res.page("signup");
let createUser = async (req, res, next) => {
    try {
        const { error, value } = signupSchema.validate(req.body, { abortEarly: false });
        if (error) {
            const messages = [...new Set(error.details.map(detail => detail.message))];
            req.flash("error", messages.join(" "));
            return res.navigate("/signup", 400);
        }
        const { username, email, password } = value;
        const newUser = new User({ email, username });
        const addedUser = await User.register(newUser, password);
        req.login(addedUser, err => {
            if (err) return next(err);
            req.flash("success", "Welcome to StayVia !");
            res.navigate("/listings", 201);
        });
    } catch (err) {
        req.flash("error", err.message);
        res.navigate("/signup", 400);
    }
};
let loginRender = (req, res) => res.page("signin");
let loginUser = (req, res) => {
    req.flash("success", "Welcome Back !");
    const redirect = res.locals.prepath === "/review" ? res.locals.baseUrl : res.locals.path;
    delete req.session.path;
    delete req.session.prepath;
    delete req.session.baseUrl;
    // The stored redirect is derived from a local request path, not user-supplied URLs.
    // A previous mutation path must never cause an external navigation.
    res.navigate(redirect && redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/listings");
};
let logoutUser = (req, res, next) => {
    req.logout(err => {
        if (err) return next(err);
        req.flash("success", "You are logged out !");
        res.navigate("/listings");
    });
};

module.exports = { signUpRender, createUser, loginRender, loginUser, logoutUser };
