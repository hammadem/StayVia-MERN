const Joi = require ('joi');

const listingSchema = Joi.object({
    title: Joi.string().required(),
    description: Joi.string().required(),
    price: Joi.number().min(0).required(),
    location: Joi.string().required(),
    country: Joi.string().required(),
    category: Joi.string().valid("Homestays", "Beachfront", "Resorts", "Mountains", "City Apartments",
        "Amazing Pools", "Farms", "Arctic", "Camping").required(),
}).required();

const reviewSchema = Joi.object({
    comment: Joi.string().required(),
    rating: Joi.number().integer().min(1).max(5).required(),
}).required();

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
