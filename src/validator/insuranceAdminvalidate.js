const Joi = require('joi');
const CONST_KEY = require('../utils/constantKey');

exports.loginAdmin = {
  body: Joi.object().keys({
    email: Joi.string().required(),
    password: Joi.string().required(),
  }),
};

exports.addSubAdminRole = {
  body: Joi.object().keys({
    role: Joi.string().required(),
    module_permission: Joi.array()
      .items(
        Joi.object({
          module_id: Joi.string().required(),
          privilege_type: Joi.string().valid(CONST_KEY.PRIVILEGE_TYPE.ADD,
            CONST_KEY.PRIVILEGE_TYPE.EDIT, CONST_KEY.PRIVILEGE_TYPE.VIEW,
            CONST_KEY.PRIVILEGE_TYPE.DELETE).required()
        })
      )
      .required()
  }),
};


exports.deleteSubAdminRole = {
  body: Joi.object().keys({
    role_id: Joi.string().required()
  }),
};

exports.deleteSubAdmin = {
  body: Joi.object().keys({
    user_id: Joi.string().required()
  }),
};

exports.updateSubAdminRole = {
  body: Joi.object().keys({
    role: Joi.string().required(),
    module_permission: Joi.array()
      .items(
        Joi.object({
          module_id: Joi.string().required(),
          privilege_type: Joi.string().valid(
            CONST_KEY.PRIVILEGE_TYPE.ADD,
            CONST_KEY.PRIVILEGE_TYPE.EDIT,
            CONST_KEY.PRIVILEGE_TYPE.VIEW,
            CONST_KEY.PRIVILEGE_TYPE.DELETE
          ).required()
        })
      )
      .required()
  }),
  params: Joi.object().keys({
    role_id: Joi.string().required()
  })
};
