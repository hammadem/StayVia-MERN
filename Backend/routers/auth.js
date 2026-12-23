const express = require("express");
const { getSession, signup, login, logout } = require("../controllers/authController");
const { validate } = require("../middlewares");
const { signupSchema } = require("../schema");

const router = express.Router();
router.get("/session", getSession);
router.post("/signup", validate(signupSchema), signup);
router.post("/login", (req, res, next) =>
    req.app.locals.passport.authenticate("local", { failWithError: true })(req, res, next), login);
router.post("/logout", logout);

module.exports = router;
