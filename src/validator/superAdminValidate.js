const Joi = require("joi");

const addTenantSchema = Joi.object({
    companyName: Joi.string()
        .min(2)
        .max(100)
        .required()
        .messages({
            "string.base": "Company name must be a text",
            "string.empty": "Company name is required",
            "string.min": "Company name must be at least 2 characters",
            "string.max": "Company name must not exceed 100 characters",
            "any.required": "Company name is required",
        }),

    companyAdminEmail: Joi.string()
        .email()
        .required()
        .messages({
            "string.base": "Admin email must be a valid string",
            "string.empty": "Admin email is required",
            "string.email": "Admin email must be a valid email address",
            "any.required": "Admin email is required",
        }),

    phoneNumber: Joi.string()
        .pattern(/^\+?[0-9]{10,15}$/) 
        .required()
        .messages({
            "string.pattern.base":
                "Phone number must be 10 to 15 digits and may start with +",
            "string.empty": "Phone number is required",
            "any.required": "Phone number is required",
        }),
    defaultLanguages: Joi.string()
        .messages({
            "string.base": "Each language must be a string",
        }),

    maxAgentLimit: Joi.number()
        .messages({
            "number.base": "Max agent limit must be a number",
            "number.min": "Max agent limit must be at least 1",
        }),

    enableBranding: Joi.boolean()
        .default(false)
        .messages({
            "boolean.base": "Enable branding must be true or false",
        }),

    footer: Joi.string().allow("").messages({
        "string.base": "Footer must be a text",
    }),

    primaryColor: Joi.string()
        .pattern(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
        .allow(null, "")
        .messages({
            "string.pattern.base":
                "Primary color must be a valid HEX code (e.g., #1E90FF)",
        }),

    secondaryColor: Joi.string()
        .pattern(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
        .allow(null, "")
        .messages({
            "string.pattern.base":
                "Secondary color must be a valid HEX code (e.g., #FFA500)",
        }),

    status: Joi.string()
        .valid("Active", "Suspend")
        .default("Active")
        .messages({
            "any.only": "Status must be either Active or Inactive",
        }),

    textAlignment: Joi.string()
        .valid("Left", "Right", "Center")
        .default("Left")
        .messages({
            "any.only": "Text alignment must be Left, Right, or Center",
        }),
});

module.exports = {
    addTenantSchema,
};
