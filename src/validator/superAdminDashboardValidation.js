const Joi = require('joi');
const CONST_KEY = require('../utils/constantKey');

exports.dashboardAssessmentCount = {
    query: Joi.object().keys({
        filterType : Joi.string().valid(CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.TODAY,
            CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.WEEK,
            CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.MONTH,
            CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.YEAR,
            CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.CUSTOM).optional(),
        startDate: Joi.string().optional(),
        endDate: Joi.string().optional(),
    }),
};

exports.dashboardTanentList = {
    query: Joi.object().keys({
        statusFilter : Joi.number().valid(CONST_KEY.STATUS.ACTIVE,
            CONST_KEY.STATUS.SUSPENDED).optional(),
    }),
};
