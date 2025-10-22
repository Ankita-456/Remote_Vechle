const Joi = require('joi');
const CONST_KEY = require('../utils/constantKey');

exports.loginSuperAdmin = {
    body: Joi.object().keys({
        email: Joi.string().email().required().messages({
            'string.empty': 'Email is required',
            'string.email': 'Email must be a valid email'
        }),
        password: Joi.string().required().messages({
            'string.empty': 'Password is required'
        }),
    }),
};
exports.forgotPswdSuperAdmin = {
    body: Joi.object().keys({
        email: Joi.string().email().required().messages({
            'string.empty': 'Email is required',
            'string.email': 'Email must be a valid email'
        }),
    }),
};
exports.resetPswdSuperAdmin = {
    body: Joi.object().keys({
        token: Joi.string().required(),
        newPassword: Joi.string().required(),
        confirmPassword: Joi.string().required()
    }),
};
exports.changePswdSuperAdmin = {
    body: Joi.object().keys({
        oldPassword: Joi.string().required(),
        newPassword: Joi.string().required(),
        confirmPassword: Joi.string().required()
    }),
};