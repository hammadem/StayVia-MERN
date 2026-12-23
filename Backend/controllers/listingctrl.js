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
let index = async (req, res) => {
    const listPresent = await Listing.find({});
    res.page("index", { listPresent });
};
let renderNew = (req, res) => res.page("new");

let createNew = async (req, res) => {
    const { listing } = req.body;
    const newListing = new Listing({ ...listing, owner: req.user._id });
    if (req.file) newListing.image = { url: req.file.path, filename: req.file.filename };
    newListing.geometry = await locationGeometry(newListing.location);
    await newListing.save();
    req.flash("success", "New Listing Created !");
    res.navigate("/listings", 201);
};
let showListing = async (req, res) => {
    const { id } = req.params;
    const listingDet = await Listing.findById(id)
        .populate({ path: "reviews", populate: { path: "author", model: "User", select: "username" } })
        .populate("owner", "username");
    if (!listingDet) {
        req.flash("error", "The listing you requested does not exist");
        return res.navigate("/listings", 404);
    }
    // Only a public Mapbox token may be delivered to the browser.
    const token = process.env.MAP_PUBLIC_TOKEN || process.env.MAP_TOKEN || "";
    res.page("show", { listingDet, mapToken: token.startsWith("pk.") ? token : "" });
};
let renderEdit = async (req, res) => {
    const listing = req.listing || await Listing.findById(req.params.id);
    if (!listing) {
        req.flash("error", "The listing you requested does not exist");
        return res.navigate("/listings", 404);
    }
    const originalURl = listing.image.url.replace("/upload/", "/upload/h_200,w_250/e_blur:10/");
    const categories = ["Homestays", "Beachfront", "Resorts", "Mountains", "City Apartments", "Amazing Pools", "Farms", "Arctic", "Camping"];
    res.page("edit", { listing, originalURl, categories });
};
let editListing = async (req, res) => {
    const { id } = req.params;
    const initialListing = req.listing || await Listing.findById(id);
    const image = req.file ? { url: req.file.path, filename: req.file.filename } : initialListing.image;
    const updatedGeometry = await locationGeometry(req.body.listing.location);
    await Listing.findByIdAndUpdate(id, { ...req.body.listing, image, geometry: updatedGeometry }, { runValidators: true });
    req.flash("success", "Listing Updated !");
    res.navigate(`/listings/${id}`);
};
let deleteListing = async (req, res) => {
    await Listing.findByIdAndDelete(req.params.id);
    req.flash("success", "Listing Deleted !");
    res.navigate("/listings");
};
let categoryFilter = async (req, res) => {
    const listPresent = await Listing.find({ category: req.params.categoryName });
    if (listPresent.length === 0) {
        req.flash("error", "No Listing in this Category");
        return res.navigate("/listings");
    }
    res.page("index", { listPresent });
};
let searchListings = async (req, res) => {
    const destination = req.method === "GET" ? req.query.destination : req.body?.destination;
    if (req.method === "GET" && destination === undefined) return res.navigate("/listings");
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

    // One OR query returns matching listings once, even if several fields match.
    const listPresent = await Listing.find({ $or: filters });
    if (listPresent.length === 0) {
        req.flash("error", "Sorry, we couldn’t find any matching listings. Try another accommodation name or destination.");
        return res.navigate("/listings");
    }
    res.page("index", { listPresent });
};

module.exports = { index, renderNew, createNew, showListing, renderEdit, editListing, deleteListing, categoryFilter, searchListings };
