const Joi = require("joi");
const CONST_KEY = require("../utils/constantKey");

exports.sendAssessmentLinkValidation = {
    body: Joi.object().keys({
        name: Joi.string().trim().min(1).required().messages({
            "string.empty": "Name is required",
            "string.min": "Name cannot be empty",
        }),
        email: Joi.string().email().required().messages({
            "string.email": "Please enter a valid email address",
            "string.empty": "Email is required",
        }),
        phone_number: Joi.string()
            .pattern(/^\+?[0-9]{10,15}$/)
            .required()
            .messages({
                "string.pattern.base": "Phone number must be 10 to 15 digits and may start with +",
                "string.empty": "Phone number is required",
            }),
        country_code: Joi.string()
            .pattern(/^\+\d{1,4}$/)
            .required()
            .messages({
                "string.empty": "Country code is required",
                "string.pattern.base": "Country code must start with + and be 1 to 4 digits (e.g., +91, +1)",
                "any.required": "Country code is required",
            }),
        policy_number: Joi.string().trim().optional().invalid("").messages({
            "any.required": "Policy number is required",
            "any.invalid": "Policy number cannot be empty",
        }),
        preferred_language: Joi.string().trim().optional().invalid("").messages({
            "any.required": "Preferred language is required",
            "any.invalid": "Preferred language cannot be empty",
        }),
        license_plate: Joi.string().trim().optional().invalid("").messages({
            "any.required": "License plate is required",
            "any.invalid": "License plate cannot be empty",
        }),
        status: Joi.string().optional().valid(CONST_KEY.STATUS.PENDING),
    }),
};

exports.resendAssessmentLinkValidation = {
    body: Joi.object().keys({
        phone_number: Joi.string()
            .pattern(/^\+?[0-9]{10,15}$/)
            .required()
            .messages({
                "string.empty": "Phone number is required",
                "string.pattern.base": "Phone number must be 10 to 15 digits and may start with +",
            }),
    }),
};

exports.flagForReviewValidation = {
    body: Joi.object().keys({
        description: Joi.string().trim().min(1).required().messages({
            "string.empty": "Description is required",
            "string.min": "Description cannot be empty",
        }),
    }),
};

exports.updateAssessmentActionValidation = {
    body: Joi.object().keys({
        action: Joi.string()
            .valid("Accept", "Reject", "Resend")
            .optional()
            .messages({
                "any.only": "Action must be one of Accept, Reject, Resend",
                "any.required": "Action is required",
                "string.empty": "Action cannot be empty",
            }),
    }),
};