const Listing = require("./models/Listing");
const Review = require("./models/Review");
const { reviewSchema, listingSchema } = require("./schema");
const ExpressError = require("./utils/ExpressError");

const clientPath = (path) => path.replace(/^\/api(?=\/|$)/, "") || "/";

let isloggedin = (req, res, next) => {
    if (!req.isAuthenticated()) {
        // After login, return to a page rather than replaying a write request.
        req.session.returnTo = req.method === "GET"
            ? clientPath(req.originalUrl)
            : req.params.id ? "/listings/" + encodeURIComponent(req.params.id) : "/listings";
        req.flash("error", "you must be logged in to perform this action");
        return res.navigate("/login", 401);
    }
    next();
};

let redirectURL = (req, res, next) => {
    res.locals.returnTo = req.session.returnTo;
    next();
};

let isOwner = async (req, res, next) => {
    const { id } = req.params;
    const listingFound = await Listing.findById(id);
    if (!listingFound) throw new ExpressError(404, "The listing you requested does not exist");
    if (!listingFound.owner || !listingFound.owner.equals(req.user._id)) {
        req.flash("error", "you're not the owner of this Listing");
        return res.navigate(`/listings/${id}`, 403);
    }
    req.listing = listingFound;
    next();
};

let validateReview = (req, res, next) => {
    const { error } = reviewSchema.validate(req.body);
    if (error || !req.body?.review) throw new ExpressError(400, error ? error.details.map(el => el.message).join(",") : "send valid & complete data");
    next();
};

let validateSchema = (req, res, next) => {
    const { error } = listingSchema.validate(req.body);
    if (error || !req.body?.listing) throw new ExpressError(400, error ? error.details.map(el => el.message).join(",") : "send valid & complete data");
    next();
};

let isAuthor = async (req, res, next) => {
    const { reviewId, id } = req.params;
    const reviewFound = await Review.findById(reviewId);
    if (!reviewFound) throw new ExpressError(404, "The review you requested does not exist");
    if (!reviewFound.author || !reviewFound.author.equals(req.user._id)) {
        req.flash("error", "you're not the author of this Review");
        return res.navigate(`/listings/${id}`, 403);
    }
    const listing = await Listing.findById(id);
    if (!listing || !listing.reviews.some(review => review.equals(reviewId))) {
        throw new ExpressError(404, "The review does not belong to this listing");
    }
    next();
};

module.exports = { isloggedin, redirectURL, isOwner, validateReview, validateSchema, isAuthor };
