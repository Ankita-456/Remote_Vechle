const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const ERROR_MESSAGE = require("../../../helpers/error_messages");
const SUCCESS_MESSAGE = require("../../../helpers/success_messages");
const CONST_KEY = require("../../../utils/constantKey");
const moment = require("moment");
const dashboardAdminDao = require("../../../dao/v1/insurance_admin/dashboardAdminDao");
const userDao = require("../../../dao/v1/user/userDao");
const insuranceAdminAuthDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthDao");

// Assessment count fetch 
// exports.getDashboardAdminAssessmentCount = async (req, res) => {
//   try {
//     let { filterType, fromDate, toDate } = req.query;
//     const loggedInAdmin = req.insurance_admin;
//     const adminId = loggedInAdmin?._id;

//     let start, end;
//     let dateFilter = {};
//     if (filterType) {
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

//     if (adminId) {
//       dateFilter.insurance_admin_id = adminId; 
//     }

//     const assessments = await dashboardAdminDao.getDashboardAdminCustomerAssessment(dateFilter);
//     let completedCount = 0;
//     let pendingCount = 0;
//     let expiredCount = 0;
//     let flaggedCount = 0;
//     let submittedCount = 0;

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
//             submittedCount++;
//             break;
//           default:
//             break;
//         }
//       });
//     }

//     const total =
//       completedCount + pendingCount + expiredCount + flaggedCount + submittedCount;
//     const completedPercentage =
//       total > 0 ? ((completedCount / total) * 100).toFixed(2) + "%" : "0.00%";

//     const result = {
//       total,
//       completed: completedCount,
//       pending: pendingCount,
//       expired: expiredCount,
//       flaggedReview: flaggedCount,
//       submitted: submittedCount,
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
    const loggedInAdmin = req.insurance_admin;
    const adminId = loggedInAdmin?._id;
    const roleType = (loggedInAdmin.role_type || "").toLowerCase();
    const isSubAdmin =
      roleType === "sub_admin" || !!loggedInAdmin.created_by;

    let { filterType, fromDate, toDate } = req.query;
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
          if (!fromDate || !toDate)
            return errorResponse(req, res, 400, "FromDate and ToDate required");
          start = moment(fromDate, "YYYY-MM-DD").startOf("day").toDate();
          end = moment(toDate, "YYYY-MM-DD").endOf("day").toDate();
          break;
      }
      if (start && end) dateFilter.createdAt = { $gte: start, $lte: end };
    }

    let insuranceAdminIds = [];

    if (isSubAdmin) {
      insuranceAdminIds = [loggedInAdmin._id];
      if (loggedInAdmin.created_by)
        insuranceAdminIds.push(loggedInAdmin.created_by);

      console.log(" insuranceAdminIds:", insuranceAdminIds);
    } else {
      const subAdmins = await insuranceAdminAuthDao.find({
        created_by: adminId,
      });

      insuranceAdminIds = [adminId, ...subAdmins.map((s) => s._id)];
      console.log("MODE: MAIN ADMIN");
      console.log("→ insuranceAdminIds:", insuranceAdminIds);
    }

    const query = {
      $and: [
        dateFilter,
        {
          $or: [
            { insurance_admin_id: { $in: insuranceAdminIds } },
            { created_by: { $in: insuranceAdminIds } },
          ],
        },
      ],
    };

    const assessments = await dashboardAdminDao.getDashboardAdminCustomerAssessment(query);
    let completed = 0, pending = 0, expired = 0, flagged = 0, submitted = 0, rejected = 0;

    assessments.forEach((a) => {
      switch (a.status) {
        case CONST_KEY.STATUS.COMPLETED: completed++; break;
        case CONST_KEY.STATUS.PENDING: pending++; break;
        case CONST_KEY.STATUS.EXPIRED: expired++; break;
        case CONST_KEY.STATUS.FLAGGED_FOR_REVIEW: flagged++; break;
        case CONST_KEY.STATUS.SUBMITTED: submitted++; break;
        case CONST_KEY.STATUS.REJECTED: rejected++; break;

      }
    });

    const total = completed + pending + expired + flagged + submitted + rejected;
    const completedPercentage =
      total > 0 ? ((completed / total) * 100).toFixed(2) + "%" : "0.00%";

    const result = {
      total,
      completed,
      pending,
      expired,
      flaggedReview: flagged,
      submitted,
      completedPercentage,
      rejected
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
  };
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
// exports.getAssessmentsList = async (req, res) => {
//   try {
//     const { page = 1, limit = 10, status, search = "" } = req.query;
//     const insurance_admin_id = req.insurance_admin._id;

//     const filter = { insurance_admin_id };

//     if (status && !isNaN(Number(status))) {
//       filter.status = Number(status);
//     }
//     const pageNumber = parseInt(page, 10);
//     const limitNumber = parseInt(limit, 10);

//     const { data: assessments, pagination } =
//       await dashboardAdminDao.getAllWithPagination(pageNumber, limitNumber, filter);

//     let enrichedAssessments = [];

//     if (assessments?.length) {
//       enrichedAssessments = await Promise.all(
//         assessments.map(async (assessment) => {
//           let user = null;
//           try {
//             user = await userDao.getById(assessment.user_id);
//           } catch (e) {
//             console.error("Error fetching user:", assessment._id, e);
//           }

//           return {
//             ...assessment,
//             user: user
//               ? {
//                 _id: user._id,
//                 name: user.name,
//                 email: user.email,
//                 status: user.status,
//                 phone_number: user.phone_number,
//               }
//               : null,
//           };
//         })
//       );
//       if (search) {
//         const regex = new RegExp(search, "i");
//         enrichedAssessments = enrichedAssessments.filter(
//           (a) =>
//             a.user &&
//             (regex.test(a.user.name || "") || regex.test(a.user.email || ""))
//         );
//       }
//     }
//     return successResponse(
//       req,
//       res,
//       { assessments: enrichedAssessments, pagination },
//       httpStatus.OK,
//       SUCCESS_MESSAGE.ASSESSMENT_LIST
//     );
//   } catch (error) {
//     console.error("Error fetching assessments:", error);
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       ERROR_MESSAGE.SERVER_ERROR
//     );
//   }
// };


exports.getAssessmentsList = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search = "" } = req.query;
    const loggedInAdmin = req.insurance_admin;

    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);

    const roleType = (loggedInAdmin.role_type || "").toLowerCase();
    const isSubAdmin = roleType === "sub_admin" || !!loggedInAdmin.created_by;

    let insuranceAdminIds = [];

    if (isSubAdmin) {
      insuranceAdminIds = [loggedInAdmin._id];
      if (loggedInAdmin.created_by) insuranceAdminIds.push(loggedInAdmin.created_by);

      console.log("MODE: SUB ADMIN");
    } else {
      const subAdmins = await insuranceAdminAuthDao.find({ created_by: loggedInAdmin._id });
      insuranceAdminIds = [loggedInAdmin._id, ...subAdmins.map((s) => s._id)];

      console.log("MODE: MAIN ADMIN");
      console.log(" insuranceAdminIds:", insuranceAdminIds);
    }

    const filter = { insurance_admin_id: { $in: insuranceAdminIds } };

    if (status && !isNaN(Number(status))) {
      filter.status = Number(status);
    }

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
        const isPhoneNumber = /^\d+$/.test(search);
        if (isPhoneNumber) {
          return errorResponse(
            req,
            res,
            httpStatus.BAD_REQUEST,
            ERROR_MESSAGE.PHONE_NUMBER_NOT_ALLOWED
          );
        }

        const regex = new RegExp(search, "i");
        enrichedAssessments = enrichedAssessments.filter(
          (a) => a.user && (regex.test(a.user.name || "") || regex.test(a.user.email || ""))
        );

        if (enrichedAssessments.length === 0) {
          return successResponse(
            req,
            res,
            { assessments: [], pagination },
            httpStatus.OK,
            "No assessments found for this search term"
          );
        }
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
