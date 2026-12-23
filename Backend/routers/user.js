const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { redirectURL, isloggedin } = require("../middlewares");
const { signUpRender, createUser, loginRender, loginUser, logoutUser } = require("../controllers/userctrl");
const { dashboard } = require("../controllers/dashboardctrl");

router.route("/signup").get(signUpRender).post(wrapAsync(createUser));
router.route("/login").get(loginRender).post(redirectURL, (req, res, next) => {
    req.app.locals.passport.authenticate("local", (err, user, info) => {
        if (err) return next(err);
        if (!user) {
            req.flash("error", info?.message || "Invalid username or password");
            return res.navigate("/login", 401);
        }
        req.logIn(user, err => err ? next(err) : loginUser(req, res));
    })(req, res, next);
});
router.get("/logout", logoutUser);
router.get("/dashboard", isloggedin, wrapAsync(dashboard));
module.exports = router;
