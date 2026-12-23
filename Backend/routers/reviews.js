const express = require("express");
const { requireLogin, requireReviewAuthor, validateReview } = require("../middlewares");
const { createReview, deleteReview } = require("../controllers/reviewController");

const router = express.Router({ mergeParams: true });
router.post("/", requireLogin, validateReview, createReview);
router.delete("/:reviewId", requireLogin, requireReviewAuthor, deleteReview);

module.exports = router;
