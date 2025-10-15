const Joi = require('joi');
const CONST_KEY = require('../utils/constantKey');

const createSupportSchema = Joi.object({
  type: Joi.string().required().messages({
    'any.required': 'Type is required',
    'string.empty': 'Type cannot be empty'
  }),
  issue: Joi.string().required().messages({
    'any.required': 'Issue is required',
    'string.empty': 'Issue cannot be empty'
  }),
  ticket_status: Joi.number().optional() 
});

const updateSupportSchema = Joi.object({
  type: Joi.string().optional(),
  issue: Joi.string().optional(),
  ticket_status: Joi.number().valid(
    CONST_KEY.TICKET_STATUS.IN_PROGRESS,
    CONST_KEY.TICKET_STATUS.RESOLVED,
  ).optional()
}).min(1).messages({
  "object.min": "At least one field must be provided to update"
});

module.exports = {
  createSupportSchema,
  updateSupportSchema
};
