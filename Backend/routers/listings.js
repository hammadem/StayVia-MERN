const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isloggedin, isOwner, validateSchema } = require("../middlewares");
const { index, renderNew, createNew, showListing, renderEdit, editListing, deleteListing, categoryFilter, searchListings } = require("../controllers/listingctrl");
const multer = require("multer");
const { storage, delImageCloudinary } = require("../Cloud_Config");
const upload = multer({ storage });

router.route("/")
    .get(wrapAsync(index))
    // Multipart fields are parsed by Multer before Joi validation.
    .post(isloggedin, upload.single("listing[image]"), validateSchema, wrapAsync(createNew));
router.route("/search")
    .get(wrapAsync(searchListings))
    .post(wrapAsync(searchListings)); // Legacy clients may still POST a search.
router.get("/new", isloggedin, renderNew);
router.route("/:id")
    .get(wrapAsync(showListing))
    .put(isloggedin, isOwner, upload.single("listing[image]"), validateSchema, wrapAsync(editListing))
    .delete(isloggedin, isOwner, delImageCloudinary, wrapAsync(deleteListing));
router.get("/:id/edit", isloggedin, isOwner, wrapAsync(renderEdit));
router.get("/category/:categoryName", wrapAsync(categoryFilter));

module.exports = router;
