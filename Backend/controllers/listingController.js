const Listing = require("../models/Listing");
const mbxClient = require("@mapbox/mapbox-sdk");
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");
const ExpressError = require("../utils/ExpressError");

function geocoding() {
    if (!process.env.MAP_TOKEN) throw new ExpressError(503, "Mapbox geocoding is not configured");
    return mbxGeocoding(mbxClient({ accessToken: process.env.MAP_TOKEN }));
}
async function locationGeometry(location) {
    const response = await geocoding().forwardGeocode({ query: location, limit: 1 }).send();
    if (!response.body.features?.length) throw new ExpressError(400, "No location found. Please enter a valid location.");
    return response.body.features[0].geometry;
}
async function getListings(req, res) {
    const { destination, category } = req.query;
    const filter = {};
    if (category !== undefined) {
        if (typeof category !== "string" || !category.trim()) throw new ExpressError(400, "Invalid category");
        filter.category = category;
    }
    if (destination !== undefined) filter.$or = await searchFilters(destination);
    const listings = await Listing.find(filter);
    res.json({ listings });
}

async function createListing(req, res) {
    const listing = new Listing({ ...req.body, owner: req.user._id });
    if (req.file) listing.image = { url: req.file.path, filename: req.file.filename };
    listing.geometry = await locationGeometry(listing.location);
    await listing.save();
    res.status(201).json({ id: listing._id, message: "New Listing Created !" });
}

async function getListing(req, res) {
    const listing = await Listing.findById(req.params.id)
        .populate({ path: "reviews", populate: { path: "author", model: "User", select: "username" } })
        .populate("owner", "username");
    if (!listing) throw new ExpressError(404, "The listing you requested does not exist");

    // Only a public Mapbox token may be delivered to the browser.
    const token = process.env.MAP_PUBLIC_TOKEN || process.env.MAP_TOKEN || "";
    res.json({ listing, mapToken: token.startsWith("pk.") ? token : "" });
}

async function updateListing(req, res) {
    const { id } = req.params;
    const image = req.file ? { url: req.file.path, filename: req.file.filename } : req.listing.image;
    const sameLocation = req.body.location === req.listing.location && req.body.country === req.listing.country;
    const savedGeometry = req.listing.geometry;
    const geometry = sameLocation && savedGeometry?.coordinates?.length === 2
        ? savedGeometry
        : await locationGeometry(req.body.location);
    await Listing.findByIdAndUpdate(id, { ...req.body, image, geometry }, { runValidators: true });
    res.json({ id, message: "Listing Updated !" });
}

async function deleteListing(req, res) {
    await Listing.findByIdAndDelete(req.params.id);
    res.json({ message: "Listing Deleted !" });
}

async function searchFilters(destination) {
    if (typeof destination !== "string" || !destination.trim()) throw new ExpressError(400, "Enter an accommodation name or destination");
    const query = destination.trim();
    if (query.length > 200) throw new ExpressError(400, "Search must be 200 characters or fewer");

    // Treat the search as literal text, not as a user-supplied regular expression.
    const keyword = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const textMatch = { $regex: keyword, $options: "i" };
    const filters = [
        { title: textMatch },
        { location: textMatch },
        { country: textMatch },
    ];

    // Retain the original destination geocoding search. A missing or failing
    // Mapbox service must not prevent accommodation-name or text-location matches.
    if (process.env.MAP_TOKEN) {
        try {
            const response = await geocoding().forwardGeocode({ query, limit: 3 }).send();
            for (const feature of response.body.features || []) {
                if (feature.geometry) filters.push({ geometry: feature.geometry });
            }
        } catch {
            console.warn("Mapbox destination search unavailable; using listing text search.");
        }
    }

    return filters;
}

module.exports = { getListings, getListing, createListing, updateListing, deleteListing };
