const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const ERROR_MESSAGE = require("../../../helpers/error_messages");
const SUCCESS_MESSAGE = require("../../../helpers/success_messages");
const CONST_KEY = require("../../../utils/constantKey");
const moment = require("moment");
const dashboardAdminDao = require("../../../dao/v1/insurance_admin/dashboardAdminDao");
const userDao = require("../../../dao/v1/user/userDao");

// Assessment count fetch 
// exports.getDashboardAdminAssessmentCount = async (req, res) => {
//   try {
//     let { filterType } = req.query;

//     let start, end;
//     let dateFilter = {};
//     if (!filterType) {
//       dateFilter = {};
//     } else {
//       switch (filterType) {
//         case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.TODAY:
//           start = moment().startOf("day").toDate();
//           end = moment().endOf("day").toDate();
//           break;

//         case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.WEEK:
//           start = moment().startOf("week").toDate();
//           end = moment().endOf("week").toDate();
//           break;

//         case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.MONTH:
//           start = moment().startOf("month").toDate();
//           end = moment().endOf("month").toDate();
//           break;

//         case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.YEAR:
//           start = moment().startOf("year").toDate();
//           end = moment().endOf("year").toDate();
//           break;

//         default:
//           return errorResponse(
//             req,
//             res,
//             httpStatus.BAD_REQUEST,
//             ERROR_MESSAGE.INVALID_FILTER_TYPE
//           );
//       }

//       if (start && end) {
//         dateFilter.createdAt = { $gte: start, $lte: end };
//       }
//     }

//     // Fetch assessments
//     const assessments = await dashboardAdminDao.getDashboardAdminCustomerAssessment(dateFilter);
//     let completedCount = 0;
//     let pendingCount = 0;
//     let expiredCount = 0;
//     let flaggedCount = 0;
//     let SubmittedCount = 0;

//     if (Array.isArray(assessments) && assessments.length > 0) {
//       assessments.forEach((a) => {
//         switch (a.status) {
//           case CONST_KEY.STATUS.COMPLETED:
//             completedCount++;
//             break;
//           case CONST_KEY.STATUS.PENDING:
//             pendingCount++;
//             break;
//           case CONST_KEY.STATUS.EXPIRED:
//             expiredCount++;
//             break;
//           case CONST_KEY.STATUS.FLAGGED_FOR_REVIEW:
//             flaggedCount++;
//             break;
//           case CONST_KEY.STATUS.SUBMITTED:
//             SubmittedCount++;
//             break;
//           default:
//             break;
//         }
//       });
//     }

//     const total = assessments?.length || 0;
//     const completedPercentage =
//       total > 0 ? ((completedCount / total) * 100).toFixed(2) + "%" : "0.00%";

//     const result = {
//       total,
//       completed: completedCount,
//       pending: pendingCount,
//       expired: expiredCount,
//       flaggedReview: flaggedCount,
//       submitted: SubmittedCount,
//       completedPercentage,
//     };

//     return successResponse(
//       req,
//       res,
//       result,
//       httpStatus.OK,
//       SUCCESS_MESSAGE.DASHBOARD_ASSESSMENT_SUCCESS
//     );

//   } catch (error) {
//     console.error("Dashboard error:", error);
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       ERROR_MESSAGE.SERVER_ERROR
//     );
//   }
// };


exports.getDashboardAdminAssessmentCount = async (req, res) => {
  try {
    let { filterType, fromDate, toDate } = req.query;
    const loggedInAdmin = req.insurance_admin;
    const adminId = loggedInAdmin?._id;

    let start, end;
    let dateFilter = {};
    if (filterType) {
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
        case "custom":
          if (!fromDate || !toDate) {
            return errorResponse(
              req,
              res,
              httpStatus.BAD_REQUEST,
              ERROR_MESSAGE.FROMDATE_TODATE_REQUIRED
            );
          }
          start = moment(fromDate, "YYYY-MM-DD").startOf("day").toDate();
          end = moment(toDate, "YYYY-MM-DD").endOf("day").toDate();
          break;

        default:
          return errorResponse(
            req,
            res,
            httpStatus.BAD_REQUEST,
            ERROR_MESSAGE.INVALID_FILTER_TYPE
          );
      }

      if (start && end) {
        dateFilter.createdAt = { $gte: start, $lte: end };
      }
    }

    if (adminId) {
      dateFilter.insurance_admin_id = adminId; 
    }

    const assessments = await dashboardAdminDao.getDashboardAdminCustomerAssessment(dateFilter);
    let completedCount = 0;
    let pendingCount = 0;
    let expiredCount = 0;
    let flaggedCount = 0;
    let submittedCount = 0;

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
          case CONST_KEY.STATUS.SUBMITTED:
            submittedCount++;
            break;
          default:
            break;
        }
      });
    }

    const total =
      completedCount + pendingCount + expiredCount + flaggedCount + submittedCount;
    const completedPercentage =
      total > 0 ? ((completedCount / total) * 100).toFixed(2) + "%" : "0.00%";

    const result = {
      total,
      completed: completedCount,
      pending: pendingCount,
      expired: expiredCount,
      flaggedReview: flaggedCount,
      submitted: submittedCount,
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

// exports.getDashboardAdminAssessmentCount = async (req, res) => {
//   try {
//     let { filterType, fromDate, toDate } = req.query;

//     let start, end;
//     let dateFilter = {};

//     if (!filterType) {
//       dateFilter = {};
//     } else {
//       switch (filterType) {
//         case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.TODAY:
//           start = moment().startOf("day").toDate();
//           end = moment().endOf("day").toDate();
//           break;

//         case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.WEEK:
//           start = moment().startOf("week").toDate();
//           end = moment().endOf("week").toDate();
//           break;

//         case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.MONTH:
//           start = moment().startOf("month").toDate();
//           end = moment().endOf("month").toDate();
//           break;

//         case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.YEAR:
//           start = moment().startOf("year").toDate();
//           end = moment().endOf("year").toDate();
//           break;

//         case CONST_KEY.ASSESSMENT_FILTER_SUPERADMIN.CUSTOM:
//         case "custom":
//           if (!fromDate || !toDate) {
//             return errorResponse(
//               req,
//               res,
//               httpStatus.BAD_REQUEST,
//               ERROR_MESSAGE.FROMDATE_TODATE_REQUIRED
//             );
//           }
//           start = moment(fromDate, "YYYY-MM-DD").startOf("day").toDate();
//           end = moment(toDate, "YYYY-MM-DD").endOf("day").toDate();
//           break;

//         default:
//           return errorResponse(
//             req,
//             res,
//             httpStatus.BAD_REQUEST,
//             ERROR_MESSAGE.INVALID_FILTER_TYPE
//           );
//       }

//       if (start && end) {
//         dateFilter.createdAt = { $gte: start, $lte: end };
//       }
//     }

//     const assessments = await dashboardAdminDao.getDashboardAdminCustomerAssessment(dateFilter);

//     let completedCount = 0;
//     let pendingCount = 0;
//     let expiredCount = 0;
//     let flaggedCount = 0;
//     let SubmittedCount = 0;

//     if (Array.isArray(assessments) && assessments.length > 0) {
//       assessments.forEach((a) => {
//         switch (a.status) {
//           case CONST_KEY.STATUS.COMPLETED:
//             completedCount++;
//             break;
//           case CONST_KEY.STATUS.PENDING:
//             pendingCount++;
//             break;
//           case CONST_KEY.STATUS.EXPIRED:
//             expiredCount++;
//             break;
//           case CONST_KEY.STATUS.FLAGGED_FOR_REVIEW:
//             flaggedCount++;
//             break;
//           case CONST_KEY.STATUS.SUBMITTED:
//             SubmittedCount++;
//             break;
//           default:
//             break;
//         }
//       });
//     }

//     const total = assessments?.length || 0;
//     const completedPercentage =
//       total > 0 ? ((completedCount / total) * 100).toFixed(2) + "%" : "0.00%";

//     const result = {
//       total,
//       completed: completedCount,
//       pending: pendingCount,
//       expired: expiredCount,
//       flaggedReview: flaggedCount,
//       submitted: SubmittedCount,
//       completedPercentage,
//     };

//     return successResponse(
//       req,
//       res,
//       result,
//       httpStatus.OK,
//       SUCCESS_MESSAGE.DASHBOARD_ASSESSMENT_SUCCESS
//     );

//   } catch (error) {
//     console.error("Dashboard error:", error);
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       ERROR_MESSAGE.SERVER_ERROR
//     );
//   }
// };

//Assessment list fetch all
exports.getAssessmentsList = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search = "" } = req.query;
    const insurance_admin_id = req.insurance_admin._id;

    const filter = { insurance_admin_id };

    if (status && !isNaN(Number(status))) {
      filter.status = Number(status);
    }
    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);

    const { data: assessments, pagination } =
      await dashboardAdminDao.getAllWithPagination(pageNumber, limitNumber, filter);

    let enrichedAssessments = [];

    if (assessments?.length) {
      enrichedAssessments = await Promise.all(
        assessments.map(async (assessment) => {
          let user = null;
          try {
            user = await userDao.getById(assessment.user_id);
          } catch (e) {
            console.error("Error fetching user:", assessment._id, e);
          }

          return {
            ...assessment,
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
      );
      if (search) {
        const regex = new RegExp(search, "i");
        enrichedAssessments = enrichedAssessments.filter(
          (a) =>
            a.user &&
            (regex.test(a.user.name || "") || regex.test(a.user.email || ""))
        );
      }
    }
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
