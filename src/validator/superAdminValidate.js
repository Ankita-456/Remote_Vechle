const Joi = require("joi");
const CONST_KEY = require('../utils/constantKey');

const addTenantSchema = {
  body: Joi.object({
    companyName: Joi.string().required(),
    companyAdminEmail: Joi.string().required(),
    phoneNumber: Joi.string()
      .pattern(/^\+?[0-9]{10,15}$/)
      .required()
      .messages({
        "string.pattern.base": "Phone number must be 10 to 15 digits and may start with +",
        "string.empty": "Phone number is required",
        "any.required": "Phone number is required",
      }),
    enableBranding: Joi.boolean().required(),
    footer: Joi.string().allow("").optional(),
    primaryColor: Joi.string().allow("").optional(),
    secondaryColor: Joi.string().allow("").optional(),
    textAlignment: Joi.string().allow("").optional(),
    contactPerson: Joi.string().allow("").optional(),
    defaultLanguages: Joi.string().required().valid(CONST_KEY.TENANT_LANGUAGE.ENGLISH,
      CONST_KEY.TENANT_LANGUAGE.RUSSIAN, CONST_KEY.TENANT_LANGUAGE.GREEK, CONST_KEY.TENANT_LANGUAGE.HIBRU),
    maxAgentLimit: Joi.number().min(0).optional(),
    assessment_volume: Joi.number().min(0).optional()
  }),
};


const updateTenantSchema = {
  body: Joi.object({
    tenantId: Joi.string().required(),
    companyName: Joi.string().optional(),
    companyAdminEmail: Joi.string().optional(),
    phoneNumber: Joi.string()
      .pattern(/^\+?[0-9]{10,15}$/)
      .optional()
      .messages({
        "string.pattern.base": "Phone number must be 10 to 15 digits and may start with +",
        "string.empty": "Phone number is required",
        "any.required": "Phone number is required",
      }),
    enableBranding: Joi.boolean().optional(),
    footer: Joi.string().allow("").optional(),
    primaryColor: Joi.string().allow("").optional(),
    secondaryColor: Joi.string().allow("").optional(),
    textAlignment: Joi.string().allow("").optional(),
    contactPerson: Joi.string().allow("").optional(),
    defaultLanguages: Joi.string().required().valid(CONST_KEY.TENANT_LANGUAGE.ENGLISH,
      CONST_KEY.TENANT_LANGUAGE.RUSSIAN, CONST_KEY.TENANT_LANGUAGE.GREEK, CONST_KEY.TENANT_LANGUAGE.HIBRU),
    maxAgentLimit: Joi.number().min(0).optional(),
    assessment_volume: Joi.number().min(0).optional()
  }),
};


const updateTenantStatus = {
  body: Joi.object({
    tenantId: Joi.string().required(),
    status: Joi.string().required().valid(CONST_KEY.STATUS.ACTIVE,
      CONST_KEY.STATUS.INACTIVE,),
  }),
};


module.exports = {
  addTenantSchema,
  updateTenantSchema,
  updateTenantStatus
};
