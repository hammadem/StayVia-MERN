const express = require("express");
const { getSession, signup, login, logout } = require("../controllers/userctrl");
const { validate } = require("../middlewares");
const { signupSchema } = require("../schema");

const router = express.Router();
router.get("/session", getSession);
router.post("/signup", validate(signupSchema), signup);
router.post("/login", login);
router.post("/logout", logout);

module.exports = router;
