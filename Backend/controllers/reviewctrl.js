const Review = require("../models/Review");
const Listing = require("../models/Listing");
const ExpressError = require("../utils/ExpressError");

let createReview = async (req, res) => {
    const { review } = req.body;
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) throw new ExpressError(404, "The listing you requested does not exist");
    if (listing.owner && listing.owner.equals(req.user._id)) throw new ExpressError(403, "You cannot review your own listing");
    const newReview = new Review({ ...review, author: req.user._id });
    await newReview.save();
    await Listing.findByIdAndUpdate(id, { $push: { reviews: newReview._id } });
    req.flash("success", "Review Posted !");
    res.navigate(`/listings/${id}/`, 201);
};
let deleteReview = async (req, res) => {
    const { id, reviewId } = req.params;
    await Review.findByIdAndDelete(reviewId);
    await Listing.findByIdAndUpdate(id, { $pull: { reviews: reviewId } });
    res.navigate(`/listings/${id}/`);
};

module.exports = { createReview, deleteReview };
