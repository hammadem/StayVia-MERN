const express = require("express");
const multer = require("multer");
const { storage, delImageCloudinary } = require("../Cloud_Config");
const { requireLogin, requireOwner, validateListing } = require("../middlewares");
const { getListings, getListing, createListing, updateListing, deleteListing } = require("../controllers/listingController");
const reviews = require("./reviews");

const router = express.Router();
const upload = multer({ storage });

router.route("/")
    .get(getListings)
    .post(requireLogin, upload.single("image"), validateListing, createListing);

router.route("/:id")
    .get(getListing)
    .put(requireLogin, requireOwner, upload.single("image"), validateListing, updateListing)
    .delete(requireLogin, requireOwner, delImageCloudinary, deleteListing);

router.use("/:id/reviews", reviews);
module.exports = router;
