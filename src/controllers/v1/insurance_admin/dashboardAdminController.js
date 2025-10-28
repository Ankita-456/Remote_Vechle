const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const ERROR_MESSAGE = require("../../../helpers/error_messages");
const SUCCESS_MESSAGE = require("../../../helpers/success_messages");
const CONST_KEY = require("../../../utils/constantKey");
const moment = require("moment");
const dashboardAdminDao = require("../../../dao/v1/insurance_admin/dashboardAdminDao");
const userDao = require("../../../dao/v1/user/userDao");

// Assessment count fetch 
exports.getDashboardAdminAssessmentCount = async (req, res) => {
  try {
    let { filterType, startDate, endDate } = req.query;

    let start, end;
    let dateFilter = {};

    if (!filterType && !startDate && !endDate) {
      dateFilter = {}; // no date restriction
    } else {
      switch (filterType) {
        case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.TODAY:
          start = startDate ? moment(startDate).startOf("day").toDate() : moment().startOf("day").toDate();
          end = endDate ? moment(endDate).endOf("day").toDate() : moment().endOf("day").toDate();
          break;

        case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.WEEK:
          start = startDate ? moment(startDate).startOf("day").toDate() : moment().startOf("week").toDate();
          end = endDate ? moment(endDate).endOf("day").toDate() : moment().endOf("week").toDate();
          break;

        case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.MONTH:
          start = startDate ? moment(startDate).startOf("day").toDate() : moment().startOf("month").toDate();
          end = endDate ? moment(endDate).endOf("day").toDate() : moment().endOf("month").toDate();
          break;

        case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.YEAR:
          start = startDate ? moment(startDate).startOf("day").toDate() : moment().startOf("year").toDate();
          end = endDate ? moment(endDate).endOf("day").toDate() : moment().endOf("year").toDate();
          break;

        case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.CUSTOM:
          if (!startDate || !endDate) {
            return errorResponse(
              req,
              res,
              httpStatus.BAD_REQUEST,
              ERROR_MESSAGE.FROMDATE_TODATE_REQUIRED
            );
          }
          start = moment(startDate).startOf("day").toDate();
          end = moment(endDate).endOf("day").toDate();
          break;

        default:
          if (startDate && endDate) {
            start = moment(startDate).startOf("day").toDate();
            end = moment(endDate).endOf("day").toDate();
          } else {
            dateFilter = {}; // return all
          }
          break;
      }
      if (start && end) {
        dateFilter.createdAt = { $gte: start, $lte: end };
      }
    }
    const assessments = await dashboardAdminDao.getDashboardAdminCustomerAssessment(dateFilter);
    let completedCount = 0;
    let pendingCount = 0;
    let expiredCount = 0;
    let flaggedCount = 0;

    if (Array.isArray(assessments) && assessments.length > 0) {
      assessments.forEach((a) => {
        switch (a.status) {
          case CONST_KEY.STATUS.COMPLETED:
            completedCount++;
            break;
          case CONST_KEY.STATUS.PENDING:
            pendingCount++;
            break;
          case CONST_KEY.STATUS.EXPIRED:
            expiredCount++;
            break;
          case CONST_KEY.STATUS.FLAGGED_FOR_REVIEW:
            flaggedCount++;
            break;
          default:
            break;
        }
      });
    }
    const total = assessments?.length || 0;
    const completedPercentage =
      total > 0 ? ((completedCount / total) * 100).toFixed(2) + "%" : "0.00%";

    const result = {
      total,
      completed: completedCount,
      pending: pendingCount,
      expired: expiredCount,
      flaggedReview: flaggedCount,
      completedPercentage,
    };

    return successResponse(
      req,
      res,
      result,
      httpStatus.OK,
      SUCCESS_MESSAGE.DASHBOARD_ASSESSMENT_SUCCESS
    );
  } catch (error) {
    console.error("Dashboard error:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      ERROR_MESSAGE.SERVER_ERROR
    );
  }
};

//Assessment list fetch all
exports.getAssessmentsList = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const insurance_admin_id = req.insurance_admin._id;
    const { data: assessments, pagination } = await dashboardAdminDao.getAllWithPagination(
      page,
      limit,
      insurance_admin_id
    );
    const enrichedAssessments = assessments?.length
      ? await Promise.all(
          assessments.map(async (assessment) => {
            let user = null;
            try {
              user = await userDao.getById(assessment.user_id);
            } catch (e) {
              console.error("Error fetching user for assessment:", assessment._id, e);
            }

            return {
              ...assessment.toObject(),
              user: user
                ? {
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    status: user.status,
                    phone_number: user.phone_number,
                  }
                : null,
            };
          })
        )
      : [];

    return successResponse(
      req,
      res,
      { assessments: enrichedAssessments, pagination },
      httpStatus.OK,
      SUCCESS_MESSAGE.ASSESSMENT_LIST
    );
  } catch (error) {
    console.error("Error fetching assessments:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      ERROR_MESSAGE.SERVER_ERROR
    );
  }
};
