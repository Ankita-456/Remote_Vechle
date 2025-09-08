const Joi = require('joi');

exports.addSurveyQuestion = {
    body: Joi.object().keys({
        survey_id : Joi.string().required(),
        question: Joi.object().required(),
    }),
};


exports.addUserSurveyQuestion = {
    body: Joi.object().keys({
        survey_id : Joi.string().required(),
        question: Joi.object().required(),
        email :  Joi.string().required(),
        name :  Joi.string().required(),
    }),
};
