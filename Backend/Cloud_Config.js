const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.CLOUD_API,
    api_secret: process.env.CLOUD_API_SECRET,
});
const storage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "StayVia DEV",
        allowed_formats: ["png", "jpg", "jpeg"],
    },
});
let delImageCloudinary = async (req, res, next) => {
    // Never delete an arbitrary Cloudinary asset supplied by a client.
    const filename = req.listing?.image?.filename;
    if (filename && filename !== "Default") {
        await cloudinary.uploader.destroy(filename, { resource_type: "image", invalidate: true });
    }
    next();
};
module.exports = { cloudinary, storage, delImageCloudinary };
