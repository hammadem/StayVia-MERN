const express = require("express");
const { requireLogin, requireReviewAuthor, validateReview } = require("../middlewares");
const { createReview, deleteReview } = require("../controllers/reviewctrl");

const router = express.Router({ mergeParams: true });
router.post("/", requireLogin, validateReview, createReview);
router.delete("/:reviewId", requireLogin, requireReviewAuthor, deleteReview);

module.exports = router;
