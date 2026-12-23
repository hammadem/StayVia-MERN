const Listing = require("../models/Listing");

// Only the authenticated user's listings and rating values are needed here.
let dashboard = async (req, res) => {
    const ownedListings = await Listing.find({ owner: req.user._id })
        .select("title image.url price location country reviews")
        .populate("reviews", "rating")
        .lean();

    const myListings = ownedListings.map(({ reviews = [], ...listing }) => {
        const ratings = reviews
            .map(review => review?.rating)
            .filter(rating => Number.isFinite(rating) && rating >= 1 && rating <= 5);
        const reviewCount = ratings.length;
        const averageRating = reviewCount
            ? ratings.reduce((sum, rating) => sum + rating, 0) / reviewCount
            : null;

        return { ...listing, reviewCount, averageRating };
    });

    const rated = myListings.filter(listing => listing.averageRating !== null);
    const totalReviews = myListings.reduce((sum, listing) => sum + listing.reviewCount, 0);
    const averageRating = rated.length
        ? rated.reduce((sum, listing) => sum + listing.averageRating, 0) / rated.length
        : null;

    res.json({
        stats: {
            listingCount: myListings.length,
            averageRating,
            totalReviews,
            ratedListings: rated.length,
        },
        listings: myListings,
    });
};

module.exports = { dashboard };
