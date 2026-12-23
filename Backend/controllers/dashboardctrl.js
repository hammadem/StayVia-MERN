const Listing = require("../models/Listing");

// Only the authenticated user's listings and rating values are needed here.
let dashboard = async (req, res) => {
    const ownedListings = await Listing.find({ owner: req.user._id })
        .select("title image.url price location country reviews")
        .populate("reviews", "rating")
        .lean();

    let totalReviews = 0;
    let ratedListings = 0;
    let ratingSum = 0;
    const myListings = ownedListings.map(({ reviews = [], ...listing }) => {
        const ratings = reviews
            .map(review => review?.rating)
            .filter(rating => Number.isFinite(rating) && rating >= 1 && rating <= 5);
        const reviewCount = ratings.length;
        const averageRating = reviewCount
            ? ratings.reduce((sum, rating) => sum + rating, 0) / reviewCount
            : null;

        totalReviews += reviewCount;
        if (averageRating !== null) {
            ratedListings++;
            ratingSum += averageRating;
        }
        return { ...listing, reviewCount, averageRating };
    });

    res.page("dashboard", {
        stats: {
            listingCount: myListings.length,
            averageRating: ratedListings ? ratingSum / ratedListings : null,
            totalReviews,
            ratedListings,
        },
        myListings,
    });
};

module.exports = { dashboard };
