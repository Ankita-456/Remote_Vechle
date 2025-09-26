const Joi = require('joi');
const CONST_KEY = require('../utils/constantKey');

exports.loginSuperAdmin = {
    body: Joi.object().keys({
        email : Joi.string().required(),
        password: Joi.string().required(),
    }),
};
exports.forgotPswdSuperAdmin = {
    body: Joi.object().keys({
        email : Joi.string().required()
    }),
};
exports.resetPswdSuperAdmin = {
    body: Joi.object().keys({
        token : Joi.string().required(),
        newPassword : Joi.string().required(),
        confirmPassword : Joi.string().required()
    }),
};
exports.changePswdSuperAdmin = {
    body: Joi.object().keys({
        oldPassword : Joi.string().required(),
        newPassword : Joi.string().required(),
        confirmPassword : Joi.string().required()
    }),
};