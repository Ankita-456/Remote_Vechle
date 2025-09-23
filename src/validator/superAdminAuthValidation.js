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