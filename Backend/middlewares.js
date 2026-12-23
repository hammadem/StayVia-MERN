const Listing = require("./models/Listing");
const Review = require("./models/Review");
const { reviewSchema, listingSchema } = require("./schema");
const ExpressError = require("./utils/ExpressError");

function requireLogin(req, res, next) {
    if (!req.isAuthenticated()) throw new ExpressError(401, "You must be logged in");
    next();
}

async function requireOwner(req, res, next) {
    const listing = await Listing.findById(req.params.id);
    if (!listing) throw new ExpressError(404, "The listing you requested does not exist");
    if (!listing.owner?.equals(req.user._id)) throw new ExpressError(403, "You're not the owner of this listing");
    req.listing = listing;
    next();
}

async function requireReviewAuthor(req, res, next) {
    const { id, reviewId } = req.params;
    const review = await Review.findById(reviewId);
    if (!review) throw new ExpressError(404, "The review you requested does not exist");
    if (!review.author?.equals(req.user._id)) throw new ExpressError(403, "You're not the author of this review");

    const listing = await Listing.findById(id);
    if (!listing || !listing.reviews.some(review => review.equals(reviewId))) {
        throw new ExpressError(404, "The review does not belong to this listing");
    }
    next();
}

function validate(schema) {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body, { abortEarly: false });
        if (error) throw new ExpressError(400, [...new Set(error.details.map(detail => detail.message))].join(" "));
        req.body = value;
        next();
    };
}

module.exports = {
    requireLogin, requireOwner, requireReviewAuthor, validate,
    validateListing: validate(listingSchema),
    validateReview: validate(reviewSchema),
};
