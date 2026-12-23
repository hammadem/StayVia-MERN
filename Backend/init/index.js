require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Listing = require('../models/Listing');
const User = require('../models/User');
const { data } = require('./data');

async function seed() {
    const { ATLAS_DB, SEED_OWNER_ID, NODE_ENV } = process.env;
    if (NODE_ENV === 'production') throw new Error('Do not seed a production database');
    if (!ATLAS_DB || !mongoose.isValidObjectId(SEED_OWNER_ID)) {
        throw new Error('Set ATLAS_DB and SEED_OWNER_ID to a development database and existing user');
    }

    await mongoose.connect(ATLAS_DB);
    try {
        if (!await User.exists({ _id: SEED_OWNER_ID })) throw new Error('Seed owner does not exist');
        if (await Listing.exists({})) throw new Error('Seed requires an empty listings collection; existing data was not changed');
        // Seed only an empty development database. Sample images are external URLs, not owned Cloudinary assets.
        const listings = data.map(listing => ({
            ...listing,
            image: { ...listing.image, filename: 'Default' },
            owner: SEED_OWNER_ID,
        }));
        await Listing.insertMany(listings);
        console.log('Sample listings added');
    } finally {
        await mongoose.disconnect();
    }
}

if (require.main === module) {
    seed().catch(error => {
        console.error(error.message);
        process.exitCode = 1;
    });
}
module.exports = seed;
