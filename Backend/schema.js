const Joi = require ('joi');

const listingSchema = Joi.object ({
    listing: {
        title: Joi.string().required(),
        description: Joi.string().required(),
        image: Joi.allow("",null),
        price: Joi.number().min(0).required(),
        location: Joi.string().required(),
        country:  Joi.string().required(),
        category:  Joi.string().min(1).required(),
    }
});

const reviewSchema = Joi.object ({
    review: {
        comment: Joi.string().required(),
        rating: Joi.number().min(1).max(5).required(),
        datePosted: Joi.allow("",null),
    }
});

const emailMessage = "Enter a valid email address.";
const passwordMessage = "Password must be at least 8 characters and include a lowercase letter, an uppercase letter, a number, and a special character.";

const signupSchema = Joi.object({
    username: Joi.string().required(),
    email: Joi.string().trim().email({ minDomainSegments: 2 }).required().messages({
        "string.email": emailMessage,
        "string.empty": emailMessage,
        "string.base": emailMessage,
        "any.required": emailMessage,
    }),
    password: Joi.string().min(8)
        .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[\p{P}\p{S}]).{8,}$/u)
        .required().messages({
            "string.min": passwordMessage,
            "string.pattern.base": passwordMessage,
            "string.empty": passwordMessage,
            "string.base": passwordMessage,
            "any.required": passwordMessage,
        }),
}).required();

module.exports = {listingSchema,reviewSchema,signupSchema};
