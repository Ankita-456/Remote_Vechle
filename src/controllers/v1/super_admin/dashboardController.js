const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const ERROR_MESSAGE = require("../../../helpers/error_messages");
const SUCCESS_MESSAGE = require("../../../helpers/success_messages");
const CONST_KEY = require("../../../utils/constantKey");
const moment = require("moment");
const dashboardDao = require("../../../dao/v1/super_admin/dashboardDao");

const getDashboardAssessmentCount = async (req, res) => {
    try {
        let { filterType, startDate, endDate } = req.query;
        if (!filterType) {
            filterType = CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.TODAY;
        }
        let start, end;
        switch (filterType) {
            case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.TODAY:
                start = moment().startOf("day").toDate();
                end = moment().endOf("day").toDate();
                break;

            case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.WEEK:
                start = moment().startOf("week").toDate();
                end = moment().endOf("week").toDate();
                break;

            case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.MONTH:
                start = moment().startOf("month").toDate();
                end = moment().endOf("month").toDate();
                break;

            case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.YEAR:
                start = moment().startOf("year").toDate();
                end = moment().endOf("year").toDate();
                break;

            case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.CUSTOM:
                if (!startDate || !endDate) {
                    return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.FROMDATE_TODATE_REQUIRED);
                }
                start = moment(startDate).startOf("day").toDate();
                end = moment(endDate).endOf("day").toDate();
                break;
        }
        const assessments = await dashboardDao.getDashboardCustomerAssessment({
            createdAt: { $gte: start, $lte: end },
        })
        //console.log('assessments ',assessments)
        const completedCount = assessments.filter(a => a.status === CONST_KEY.STATUS.COMPLETED).length;
        const pendingCount = assessments.filter(a => a.status === CONST_KEY.STATUS.PENDING).length;
        const expiredCount = assessments.filter(a => a.status === CONST_KEY.STATUS.EXPIRED).length;
        const flaggedCount = assessments.filter(a => a.status === CONST_KEY.STATUS.FLAGGED_FOR_REVIEW).length;
        const rejectedCount = assessments.filter(a => a.status === CONST_KEY.STATUS.REJECTED).length;
        const submittedCount = assessments.filter(a => a.status === CONST_KEY.STATUS.SUBMITTED).length;

        const total = assessments.length;

        const completedPercentage = total > 0 ? ((completedCount / total) * 100).toFixed(2) : 0;

        const result = {
            total,
            completed: completedCount,
            pending: pendingCount,
            expired: expiredCount,
            flaggedReview: flaggedCount,
            RejectedReview: rejectedCount,
            SubmittedReview: submittedCount,
            completedPercentage: `${completedPercentage}%`
        };

        return successResponse(req, res, result, httpStatus.OK, SUCCESS_MESSAGE.DASHBOARD_ASSESSMENT_SUCCESS);

    } catch (error) {
        console.log(error, "error");
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
    }
};

const getDashboardTanentList = async (req, res) => {
    try {
        const result = await dashboardDao.getTopTenants(req.query.statusFilter)

        return successResponse(req, res, result, httpStatus.OK, SUCCESS_MESSAGE.DASHBOARD_ASSESSMENT_SUCCESS);

    } catch (error) {
        console.log(error, "error");
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
    }
};

module.exports = {
    getDashboardAssessmentCount,
    getDashboardTanentList
}