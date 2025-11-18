const httpStatus = require('http-status');
const customerAssessmentDao = require('../../../dao/v1/insurance_admin/customer_assessment');
const { successResponse, errorResponse } = require('../../../utils/apiResponse');
const axios = require("axios");
const success_messages = require('../../../helpers/success_messages');
const error_messages = require('../../../helpers/error_messages');
const userDao = require("../../../dao/v1/user/userDao");
const { STATUS } = require('../../../utils/constantKey');
const CONST_KEY = require('../../../utils/constantKey');
const customerAssessmentDetailsDao = require("../../../dao/v1/user/customer_assessment_details");
const crypto = require("crypto");
const roleDao = require("../../../dao/v1/insurance_admin/roleDao");
const mongoose = require("mongoose");
const pdfGenerator = require('../../../utils/pdfGenrator');
const path = require("path");
const { getSuccessMessages, getErrorMessages } = require('../../../helpers/helperFunction');

// Create assessment & send SMS link
// exports.sendAssessmentLink = async (req, res) => {
//   try {
//     const { name, status, phone_number, email, country_code, policy_number,
//       preferred_language, license_plate } = req.body;
//     const adminId = req.insurance_admin?._id || null;

//     const assessmentExpiry = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
//     let existingUser = await userDao.findByPhoneNumber(phone_number);

//     // BLOCKED user check
//     if (existingUser && existingUser.status === CONST_KEY.STATUS.BLOCKED) {
//       return errorResponse(
//         req,
//         res,
//         httpStatus.FORBIDDEN,
//         error_messages.CUSTOMER_BLOCKED
//       );
//     }

//     if (!existingUser) {
//       const userRole = await userDao.findRoleByName("User");
//       if (!userRole) {
//         return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ROLE_NOT_FOUND);
//       }
//       existingUser = await userDao.create({
//         name,
//         email,
//         phone_number,
//         status,
//         country_code,
//         role_id: userRole._id,
//       });
//       console.log(`user created: ${existingUser._id}`);
//     } else {
//       existingUser = await userDao.update(existingUser._id, {
//         name,
//         email,
//         status,
//       });
//       console.log(`Existing user updated: ${existingUser._id}`);
//     }
//     // assessment create
//     let newAssessment = await customerAssessmentDao.create({
//       user_id: existingUser._id,
//       insurance_admin_id: adminId,
//       policy_number,
//       preferred_language: [preferred_language],
//       license_plate,
//       status: CONST_KEY.STATUS.PENDING,
//       expiresAt: assessmentExpiry,
//     });
//     // genrate link
//     const sharedLink = `${process.env.ASSESSMENT_BASE_URL}/${newAssessment._id}`;
//     newAssessment = await customerAssessmentDao.updateAssessment(newAssessment._id, {
//       shared_link: sharedLink,
//     });
//     const smsMessage = `Hello ${name}, please complete your vehicle assessment here: ${sharedLink}`;
//     const smsUrl = `${process.env.WEBSMS_BASE_URL}?to=${phone_number}&from=${process.env.WEBSMS_SENDER}&key=${process.env.WEBSMS_API_KEY}&encoding=GSM&message=${encodeURIComponent(smsMessage)}`;

//     await axios.get(smsUrl);
//     return successResponse(req, res, newAssessment, httpStatus.OK, success_messages.ASSESSMENT_CREATED);
//   } catch (error) {
//     console.error("Error in sendAssessmentLink:", error.message);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_LINK_FAILED, error);
//   }
// };

exports.sendAssessmentLink = async (req, res) => {
  try {
    // ===== Load multilanguage messages =====
    const successMessages = await getSuccessMessages(req);
    const errorMessages = await getErrorMessages(req);
    const SUCCESS_MESSAGE = successMessages.SUCCESS;
    const ERROR_MESSAGE = errorMessages.ERROR;

    const {
      name,
      status,
      phone_number,
      email,
      country_code,
      policy_number,
      preferred_language,
      license_plate,
    } = req.body;

    const adminId = req.insurance_admin?._id || null;
    const assessmentExpiry = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days

    let existingUser = await userDao.findByPhoneNumber(phone_number);

    // ===== BLOCKED user check =====
    if (existingUser && existingUser.status === CONST_KEY.STATUS.BLOCKED) {
      return errorResponse(
        req,
        res,
        httpStatus.FORBIDDEN,
        ERROR_MESSAGE.CUSTOMER_BLOCKED
      );
    }

    // ===== Create new user if not exists =====
    if (!existingUser) {
      const userRole = await userDao.findRoleByName("User");
      if (!userRole) {
        return errorResponse(
          req,
          res,
          httpStatus.NOT_FOUND,
          ERROR_MESSAGE.ROLE_NOT_FOUND
        );
      }

      existingUser = await userDao.create({
        name,
        email,
        phone_number,
        status,
        country_code,
        role_id: userRole._id,
       // created_by: adminId,
      });
      console.log(`User created: ${existingUser._id}`);
    } else {
      existingUser = await userDao.update(existingUser._id, {
        name,
        email,
        status,
      });
      console.log(`Existing user updated: ${existingUser._id}`);
    }

    // ===== Assessment create =====
    let newAssessment = await customerAssessmentDao.create({
      user_id: existingUser._id,
      insurance_admin_id: adminId,
      policy_number,
      preferred_language: [preferred_language],
      license_plate,
      status: CONST_KEY.STATUS.PENDING,
      expiresAt: assessmentExpiry,
    });

    // ===== Generate link =====
    const sharedLink = `${process.env.ASSESSMENT_BASE_URL}/${newAssessment._id}`;
    newAssessment = await customerAssessmentDao.updateAssessment(newAssessment._id, {
      shared_link: sharedLink,
    });

    const smsMessage = `Hello ${name}, please complete your vehicle assessment here: ${sharedLink}`;
    const smsUrl = `${process.env.WEBSMS_BASE_URL}?to=${phone_number}&from=${process.env.WEBSMS_SENDER}&key=${process.env.WEBSMS_API_KEY}&encoding=GSM&message=${encodeURIComponent(
      smsMessage
    )}`;
    await axios.get(smsUrl);

    const assessmentLanguage = preferred_language || "en";
    req.insurance_admin = { language: assessmentLanguage };

    const langSuccessMessages = await getSuccessMessages(req);
    const LANG_SUCCESS_MESSAGE = langSuccessMessages.SUCCESS;

    return successResponse(
      req,
      res,
      newAssessment,
      httpStatus.OK,
      LANG_SUCCESS_MESSAGE.ASSESSMENT_CREATED
    );
  } catch (error) {
    console.error("Error in sendAssessmentLink:", error.message);

    const errorMessages = await getErrorMessages(req);
    const ERROR_MESSAGE = errorMessages.ERROR;

    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      ERROR_MESSAGE.ASSESSMENT_LINK_FAILED,
      error
    );
  }
};

// resend - assessment link
// exports.resendAssessmentLink = async (req, res) => {
//   try {
//     const { phone_number } = req.body;

//     const existingUser = await userDao.findByPhoneNumber(phone_number);
//     if (!existingUser) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.CUSTOMER_DOESNOT_EXIST);
//     }
//     // BLOCKED user check
//     if (existingUser.status === CONST_KEY.STATUS.BLOCKED) {
//       return errorResponse(
//         req,
//         res,
//         httpStatus.FORBIDDEN,
//         error_messages.CUSTOMER_BLOCKED
//       );
//     }
//     const latestAssessment = await customerAssessmentDao.findLatestByUserId(existingUser._id);
//     if (!latestAssessment) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_EXIST_LINK);
//     }

//     // Handle status-wise 
//     if (latestAssessment.status === CONST_KEY.STATUS.EXPIRED) {
//       // EXPIRED -- same link, extend expiry 3 days
//       latestAssessment.expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
//       await latestAssessment.save();
//     }
//     else if (latestAssessment.status === CONST_KEY.STATUS.REJECTED) {
//       // REJECTED -- generate new  link, keep status REJECTED
//       latestAssessment.shared_link = `${process.env.ASSESSMENT_BASE_URL}/${latestAssessment._id}?t=${Date.now()}`;
//       latestAssessment.expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
//       await latestAssessment.save();
//     }
//     // Send SMS  link
//     const smsMessage = `Hello ${existingUser.name}, please complete your vehicle assessment here: ${latestAssessment.shared_link}`;
//     const smsUrl = `${process.env.WEBSMS_BASE_URL}?to=${phone_number}&from=${process.env.WEBSMS_SENDER}&key=${process.env.WEBSMS_API_KEY}&encoding=GSM&message=${encodeURIComponent(smsMessage)}`;

//     await axios.get(smsUrl);
//     return successResponse(req, res, latestAssessment, httpStatus.OK, success_messages.ASSESSMENT_RESEND_LINK);

//   } catch (error) {
//     console.error("Error in resendAssessmentLink:", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_LINK_FAILED, error);
//   }
// };

exports.resendAssessmentLink = async (req, res) => {
  try {
    const { phone_number } = req.body;

    // ===== Load multilanguage messages =====
    const successMessages = await getSuccessMessages(req);
    const errorMessages = await getErrorMessages(req);

    const existingUser = await userDao.findByPhoneNumber(phone_number);

    if (!existingUser) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, errorMessages.ERROR.CUSTOMER_DOESNOT_EXIST);
    }

    if (existingUser.status === CONST_KEY.STATUS.BLOCKED) {
      return errorResponse(req, res, httpStatus.FORBIDDEN, errorMessages.ERROR.CUSTOMER_BLOCKED);
    }

    // Fetch latest assessment
    const latestAssessment = await customerAssessmentDao.findLatestByUserId(existingUser._id);

    if (!latestAssessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, errorMessages.ERROR.NOT_EXIST_LINK);
    }

    console.log("Latest assessment before update:", latestAssessment.shared_link, latestAssessment.status);

    // ===== Status-wise handling =====
    if (latestAssessment.status === CONST_KEY.STATUS.EXPIRED) {
      // EXPIRED → Same link but expiry updated
      latestAssessment.expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

      await latestAssessment.save();
      console.log("EXPIRED updated (same link):", latestAssessment.shared_link);
    }
    else if (latestAssessment.status === CONST_KEY.STATUS.REJECTED) {
      // REJECTED → Generate NEW link same as sendAssessmentLink logic
      const newSharedLink = `${process.env.ASSESSMENT_BASE_URL}/${latestAssessment._id}`;

      latestAssessment.shared_link = newSharedLink;
      latestAssessment.status = CONST_KEY.STATUS.PENDING;
      latestAssessment.expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

      await latestAssessment.save();

      console.log("REJECTED updated to PENDING");
      console.log("New link:", newSharedLink);
    }

    // SMS sending
    const smsMessage = `Hello ${existingUser.name}, please complete your vehicle assessment here: ${latestAssessment.shared_link}`;
    const smsUrl = `${process.env.WEBSMS_BASE_URL}?to=${phone_number}&from=${process.env.WEBSMS_SENDER}&key=${process.env.WEBSMS_API_KEY}&encoding=GSM&message=${encodeURIComponent(smsMessage)}`;

    await axios.get(smsUrl);
    console.log("SMS sent successfully.");

    return successResponse(
      req,
      res,
      latestAssessment,
      httpStatus.OK,
      successMessages.SUCCESS.ASSESSMENT_RESEND_LINK
    );

  } catch (error) {
    console.error("Error in resendAssessmentLink:", error);
    const errorMessages = await getErrorMessages(req);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, errorMessages.ERROR.ASSESSMENT_LINK_FAILED, error);
  }
};


// Get all assessments
exports.getAllAssessments = async (req, res) => {
  try {
    const { page = 1, limit = 10, searchQuery = "" } = req.query;

    const { data: assessments, pagination } = await customerAssessmentDao.getAll({ page, limit, searchQuery });

    if (!assessments || assessments.length === 0) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
    }

    // Enrich each assessment with user info (without changing assessment_status)
    const enrichedAssessments = await Promise.all(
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
            ? { name: user.name, email: user.email, status: user.status }
            : null,
        };
      })
    );

    return successResponse(
      req,
      res,
      { assessments: enrichedAssessments, pagination },
      httpStatus.OK,
      success_messages.ASSESSMENT_LIST
    );
  } catch (error) {
    console.error("Error - getAllAssessments:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FAILED,
      error
    );
  }
};

// Get assessment by ID
exports.getAssessmentById = async (req, res) => {
  try {
    console.log("getAssessmentById")
    const { id } = req.params;
    let assessment = await customerAssessmentDao.getById(id);
    if (!assessment) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        error_messages.ASSESSMENT_NOT_FOUND
      );
    }

    // Fetch user details
    let user = await userDao.getById(assessment.user_id);
    if (!user) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
    }

    // Update assessment_status dynamically
    if (assessment.review && assessment.review.trim() !== "") {
      assessment.assessment_status = "Completed";
    } else {
      assessment.assessment_status = "Pending";
    }

    // Shared link expiry check
    if (assessment.shared_link && assessment.expiresAt) {
      const now = new Date();
      const expiresAt = new Date(assessment.expiresAt);

      if (now.getTime() > expiresAt.getTime()) {
        assessment.assessment_status = "Expired";
      }
    }

    // Return assessment with user info
    return successResponse(
      req,
      res,
      {
        ...assessment.toObject(),
        user: {
          name: user.name,
          email: user.email,
          status: user.status,
        }
      },
      httpStatus.OK,
      success_messages.ASSESSMENT_DETAIL
    );
  } catch (error) {
    console.error("Error - getAssessmentById:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FETCH_FAILED,
      error
    );
  }
}

// Update- updateAssessmentStatus
exports.updateAssessmentStatus = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { status } = req.body;

    // Validate input
    if (!assessmentId || status === undefined) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_STATUS_REQUIRED);
    }

    const numericStatus = Number(status);
    const allowedStatuses = Object.values(STATUS);

    if (!allowedStatuses.includes(numericStatus)) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_STATUS_VALUE);
    }

    const updatedAssessment = await customerAssessmentDao.updateStatus(
      assessmentId,
      numericStatus
    );

    if (!updatedAssessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
    }

    return successResponse(
      req,
      res,
      updatedAssessment,
      httpStatus.OK,
      success_messages.ASSESSMENT_STATUS_UPDATED
    );
  } catch (error) {
    console.error("Error updating assessment status:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FAILED
    );
  }
};

//get assessmentlist
exports.getAssessmentsByStatus = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      searchQuery = "",
      status
    } = req.query;

    
    const admin = req.insurance_admin;   
    const insuranceAdminIds = new Set();  
    insuranceAdminIds.add(admin._id);  
      if (admin?.created_by) {  
            insuranceAdminIds.add(admin.created_by);    
      }    
    const childAdmins = await userDao.find({ created_by: admin._id }, { _id: 1 });   
    childAdmins.forEach((child) => insuranceAdminIds.add(child._id));    
    const idsForQuery = Array.from(insuranceAdminIds);

    req.insurance_admin = req.insurance_admin || {};
    req.insurance_admin.language = "en";

    const successMessages = await getSuccessMessages(req);
    const errorMessages = await getErrorMessages(req);
    const SUCCESS_MESSAGE = successMessages.SUCCESS;
    const ERROR_MESSAGE = errorMessages.ERROR;
    if (searchQuery) {
      const isPhone = /^[+]?[\d\s-]{7,15}$/.test(searchQuery.trim());
      if (isPhone) {
        return errorResponse(
          req,
          res,
          httpStatus.BAD_REQUEST,
          error_messages.PHONE_NUMBER_NOT_ALLOWED
        );
      }
    }

    let statusFilter;
    if (status !== undefined) {
      const numericStatus = Number(status);
      const allowedStatuses = Object.values(STATUS);
      if (allowedStatuses.includes(numericStatus)) {
        statusFilter = numericStatus;
      }
    }

    const { data: assessments, pagination } =
      await customerAssessmentDao.getByStatusDirect(
        statusFilter,
        page,
        limit,
        searchQuery,
        idsForQuery
      );

    let enrichedAssessments = [];

    if (assessments && assessments.length > 0) {
      enrichedAssessments = await Promise.all(
        assessments.map(async (assessment) => {
          let user = null;
          let vinNumber = assessment.vin_number;

          try {
            user = await userDao.getById(assessment.user_id);
          } catch (e) {
            console.error("Error fetching user:", assessment._id, e);
          }

          try {
            const assessmentDetails = await customerAssessmentDetailsDao.getByAssessmentId(assessment._id);
            if (assessmentDetails && assessmentDetails.vin_number) {
              vinNumber = assessmentDetails.vin_number;
            }
          } catch (e) {
            console.error("Error fetching vin number from details:", assessment._id, e);
          }

          return {
            ...assessment.toObject(),
            vin_number: vinNumber,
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
    }

    return successResponse(
      req,
      res,
      { assessments: enrichedAssessments, pagination },
      httpStatus.OK,
      SUCCESS_MESSAGE.ASSESSMENT_STATUS_FETCH
    );
  } catch (error) {
    console.error("Error fetching assessments:", error);

    req.insurance_admin = req.insurance_admin || {};
    req.insurance_admin.language = "en";

    const errorMessages = await getErrorMessages(req);

    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      errorMessages.ERROR.ASSESSMENT_FETCH_FAILED
    );
  }
};

//update-action
exports.updateAssessmentActionOnly = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { action } = req.body;

    // Validation
    if (!assessmentId || !action) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_ID_REQUIRED);
    }

    // Allowed actions
    const allowedActions = ["Accept", "Reject", "Resend"];
    if (!allowedActions.includes(action)) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VALID_ACTION_REQUIRED);
    }

    // Find assessment
    const assessment = await customerAssessmentDao.getById(assessmentId);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    // Allow only if status = Submitted (7)
    if (assessment.status !== CONST_KEY.STATUS.SUBMITTED) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_messages.ASSESSMENT_MISSING_SUBMITTED
      );
    }

    // Status mapping
    let status;
    if (action === "Accept") {
      status = CONST_KEY.STATUS.COMPLETED;
    } else if (action === "Reject") {
      status = CONST_KEY.STATUS.REJECTED;
    } else {
      status = undefined;
    }

    // Update
    const updatedAssessment = await customerAssessmentDao.updateAssessmentActionOnly(
      assessmentId,
      action,
      status
    );

    if (!updatedAssessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    return successResponse(
      req,
      res,
      updatedAssessment,
      httpStatus.OK,
      success_messages.ASSESSMENT_ACTION_UPDATED
    );

  } catch (error) {
    console.error("Error in updateAssessmentActionOnly:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_ACTION_FAILED
    );
  }
};


//flag for review
exports.flagForReview = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { description } = req.body;

    if (!description || description.trim() === "") {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.DESCRIPTION_REQUIRED);
    }

    const assessment = await customerAssessmentDao.getById(assessmentId);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    // Allow only Completed (5) or Submitted (7)
    if (![CONST_KEY.STATUS.COMPLETED, CONST_KEY.STATUS.SUBMITTED].includes(assessment.status)) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_messages.ASSESSMENT_ONLY_COMPLETED_OR_SUBMITTED
      );
    }

    // Update status - Flagged for Review (9)
    assessment.status = CONST_KEY.STATUS.FLAGGED_FOR_REVIEW;
    assessment.description = description;
    // assessment.flagged_at = new Date();
    await assessment.save();

    return successResponse(
      req,
      res,
      {
        _id: assessment._id,
        status: assessment.status,
        flag_description: assessment.description,
        // flagged_at: assessment.flagged_at,
      },
      httpStatus.OK,
      success_messages.FLAGGED_FOR_REVIEW
    );
  } catch (error) {
    console.error("Error in flagForReview:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.FLAGGED_FOR_REVIEW_FAILED
    );
  }
};

//Form-Submit
// exports.getSubmittedAssessmentWithDetails = async (req, res) => {
//   try {
//     const { id } = req.params;

//     // Get main assessment
//     const assessment = await customerAssessmentDao.getById(id);
//     if (!assessment) {
//       return errorResponse(
//         req,
//         res,
//         httpStatus.NOT_FOUND,
//         error_messages.ASSESSMENT_NOT_FOUND
//       );
//     }

//     await assessment.save();

//     // Fetch user details
//     const user = await userDao.getById(assessment.user_id);

//     // Fetch customer assessment details
//     let assessmentDetails = await customerAssessmentDetailsDao.findOne({
//       customer_assessment_id: assessment._id,
//     });

//     if (!assessmentDetails) {
//       assessmentDetails = {};
//     }

//     assessmentDetails.location_coordinates = assessmentDetails.location_coordinates || {
//       latitude: null,
//       longitude: null,
//     };

//     // Final response
//     return successResponse(
//       req,
//       res,
//       {
//         ...assessment.toObject(),
//         user: user
//           ? {
//             name: user.name,
//             email: user.email,
//             status: user.status,
//             phone_number: user.phone_number,
//           }
//           : null,
//         details: assessmentDetails,
//       },
//       httpStatus.OK,
//       success_messages.ASSESSMENT_DETAIL
//     );

//   } catch (error) {
//     console.error("Error - getSubmittedAssessmentWithDetails:", error);
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       error_messages.ASSESSMENT_FETCH_FAILED,
//       error
//     );
//   }
// };

exports.getSubmittedAssessmentWithDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const assessment = await customerAssessmentDao.getById(id);
    if (!assessment) {
      // Load messages in default English
      const messages = await getErrorMessages(req);
      const ERROR_MESSAGE = messages.ERROR;
      return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.ASSESSMENT_NOT_FOUND);
    }

    await assessment.save();
    const preferredLanguage =
      (assessment?.preferred_language && assessment.preferred_language[0]) || "en";
    req.insurance_admin = { language: preferredLanguage };

    const successMessages = await getSuccessMessages(req);
    const errorMessages = await getErrorMessages(req);
    const SUCCESS_MESSAGE = successMessages.SUCCESS;
    const ERROR_MESSAGE = errorMessages.ERROR;

    const user = await userDao.getById(assessment.user_id);

    let assessmentDetails = await customerAssessmentDetailsDao.findOne({
      customer_assessment_id: assessment._id,
    });
    if (!assessmentDetails) {
      assessmentDetails = {};
    }
    assessmentDetails.location_coordinates = assessmentDetails.location_coordinates || {
      latitude: null,
      longitude: null,
    };

    return successResponse(
      req,
      res,
      {
        ...assessment.toObject(),
        user: user
          ? {
            name: user.name,
            email: user.email,
            status: user.status,
            phone_number: user.phone_number,
          }
          : null,
        details: assessmentDetails,
      },
      httpStatus.OK,
      SUCCESS_MESSAGE.ASSESSMENT_DETAIL
    );

  } catch (error) {
    console.error("Error - getSubmittedAssessmentWithDetails:", error);

    const messages = await getErrorMessages(req);
    const ERROR_MESSAGE = messages.ERROR;

    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      ERROR_MESSAGE.ASSESSMENT_FETCH_FAILED,
      error
    );
  }
};

//update-expired-status
exports.updateExpiredAssessmentById = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_ID_REQUIRED);
    }
    const assessment = await customerAssessmentDao.getById(assessmentId);

    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    const createdAt = new Date(assessment.createdAt);
    const expiresAt = new Date(assessment.expiresAt);
    const currentTime = new Date();

    if (!createdAt || !expiresAt) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.MISSING_RECORD);
    }
    // Expiry condition check
    if (currentTime > expiresAt) {
      // Update status to EXPIRED (6)
      assessment.status = STATUS.EXPIRED; // 6
      assessment.updatedAt = new Date();
      await assessment.save();

      return successResponse(
        req,
        res,
        {
          _id: assessment._id,
          createdAt: assessment.createdAt,
          expiresAt: assessment.expiresAt,
          status: assessment.status,
        },
        httpStatus.OK,
        success_messages.ASSESSMENT_SHARED_LINK_EXPIRED_UPDATED,
      );
    } else {
      return successResponse(
        req,
        res,
        {
          _id: assessment._id,
          createdAt: assessment.createdAt,
          expiresAt: assessment.expiresAt,
          status: assessment.status,
        },
        httpStatus.OK,
        success_messages.ASSESSMENT_SHARED_LINK_ACTIVE
      );
    }

  } catch (error) {
    console.error("Error in updateExpiredAssessmentById:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_EXPIRED_UPDATED_FAILED
    );
  }
};


//add- internal_notes
exports.updateNotesByAssessment = async (req, res) => {
  try {
    const { userId } = req.params;
    const { customer_note } = req.body;
    if (!userId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.USER_ID_REQUIRED);
    }
    if (!customer_note || customer_note.trim() === "") {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_NOTES_REQUIRED);
    }
    const user = await userDao.getById(userId);
    if (!user) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.USER_NOT_FOUND);
    }
    const assessments = await customerAssessmentDao.findByUserId(userId);
    if (!assessments || assessments.length === 0) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    const updateAllAssessments = await customerAssessmentDao.updateManyByUserId(userId, {
      customer_note: customer_note,
    });

    const updatedUser = await userDao.updateInternalNotes(userId, customer_note);

    if (!updateAllAssessments || !updatedUser) {
      return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.NOTES_UPDATED_FAILED);
    }
    return successResponse(
      req,
      res,
      {
        userId,
        total_assessments_updated: updateAllAssessments.modifiedCount || 0,
        customer_note: customer_note,
      },
      httpStatus.OK,
      success_messages.NOTES_UPDATED
    );

  } catch (error) {
    console.error("Error in updateNotesByAssessment:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.NOTES_UPDATED_FAILED,
      error.message
    );
  }
};

//-------------------------------customer_management-------------------------------//
//customer-list 
// exports.getCustomerList = async (req, res) => {
//   try {
//     const {
//       page = 1,
//       limit = 10,
//       searchQuery = "",
//       vin_number = "",
//       model = ""
//     } = req.query;
//     const insurance_admin_id = req.insurance_admin?._id;

//     const skip = (parseInt(page) - 1) * parseInt(limit);

//     const distinctUserIds = await customerAssessmentDao.getDistinctUserIds(insurance_admin_id);

//     if (!distinctUserIds || distinctUserIds.length === 0) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.CUSTOMER_LIST_NOT_FOUND);
//     }
//     const customerData = await Promise.all(
//       distinctUserIds.map(async (userId) => {
//         const user = await userDao.getById(userId);
//         if (!user) return null;

//         const assessment = await customerAssessmentDao.getLatestAssessmentByUserId(userId, insurance_admin_id);

//         if (!assessment) return null;
//         let vinNumber = assessment.vin_number || null;
//         try {
//           const details = await customerAssessmentDetailsDao.getByAssessmentId(assessment._id);
//           if (details && details.vin_number) {
//             vinNumber = details.vin_number;
//           }
//         } catch (e) {
//           console.error("Error fetching VIN details:", assessment._id, e);
//         }

//         return {
//           user_id: user._id,
//           customer_assessment_id: assessment._id,
//           full_name: user.name,
//           email: user.email,
//           phone_number: user.phone_number,
//           license_plate: assessment.license_plate || null,
//           vin_number: vinNumber,
//           decoded: assessment.decoded || {
//             make: null,
//             model: null,
//             year: null,
//             engine: null,
//             body: null,
//             color: null,
//             gearbox: null
//           },
//           created_at: assessment.createdAt || null,
//           updated_at: assessment.updatedAt || null,
//         };
//       })
//     );

//     let filteredData = customerData.filter(Boolean);
//     filteredData.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
//     if (vin_number) {
//       filteredData = filteredData.filter(item =>
//         item.vin_number?.toLowerCase().includes(vin_number.toLowerCase())
//       );
//     }
//     if (model) {
//       filteredData = filteredData.filter(item =>
//         item.decoded?.model?.toLowerCase().includes(model.toLowerCase())
//       );
//     }
//     // if (searchQuery) {
//     //   filteredData = filteredData.filter(item =>
//     //     item.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
//     //     item.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
//     //     item.phone_number?.toLowerCase().includes(searchQuery.toLowerCase())
//     //   );
//     // }
//     if (searchQuery) {
//       filteredData = filteredData.filter(item => {
//         const name =
//           typeof item.full_name === "object"
//             ? Object.values(item.full_name).join(" ").toLowerCase()
//             : item.full_name?.toLowerCase() || "";

//         const email = item.email?.toLowerCase() || "";
//         const phone = item.phone_number?.toLowerCase() || "";

//         return (
//           name.includes(searchQuery.toLowerCase()) ||
//           email.includes(searchQuery.toLowerCase()) ||
//           phone.includes(searchQuery.toLowerCase())
//         );
//       });
//     }

//     const paginatedData = filteredData.slice(skip, skip + parseInt(limit));
//     return successResponse(
//       req,
//       res,
//       {
//         total: filteredData.length,
//         page: parseInt(page),
//         limit: parseInt(limit),
//         data: paginatedData
//       },
//       httpStatus.OK,
//       success_messages.CUSTOMER_LIST_FETCHED
//     );

//   } catch (error) {
//     console.error("Error fetching customer list:", error);
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       error_messages.CUSTOMER_LIST_FAILED
//     );
//   }
// };

// exports.getCustomerList = async (req, res) => {
//   try {
//     const loggedInUser = req.insurance_admin;

//     const role = (loggedInUser.role_type || "").toLowerCase();
//     const isSubAdmin = role === "sub_admin";

//     console.log("API - Logged in user ID:", loggedInUser._id);
//     console.log("API - Role type (isSubAdmin):", isSubAdmin);
//     console.log("API - Creator admin ID:", loggedInUser.created_by);

//     const { page = 1, limit = 10, searchQuery = "", vin_number = "", model = "" } = req.query;
//     const skip = (parseInt(page) - 1) * parseInt(limit);

//     const distinctUserIds = await customerAssessmentDao.getDistinctUserIds(loggedInUser, isSubAdmin);

//     if (!distinctUserIds || distinctUserIds.length === 0) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.CUSTOMER_LIST_NOT_FOUND);
//     }

//     console.log("API - Distinct user IDs fetched:", distinctUserIds);

//     const customerData = await Promise.all(
//       distinctUserIds.map(async (userId) => {
//         const user = await userDao.getById(userId);
//         if (!user) return null;

//         const assessment = await customerAssessmentDao.getLatestAssessmentByUserId(userId, loggedInUser, isSubAdmin);
//         if (!assessment) return null;

//         return {
//           user_id: user._id,
//           customer_assessment_id: assessment._id,
//           full_name: user.name,
//           email: user.email,
//           phone_number: user.phone_number,
//           license_plate: assessment.license_plate || null,
//           vin_number: assessment.vin_number || null,
//           decoded: assessment.decoded || {},
//           created_at: assessment.createdAt || null,
//           updated_at: assessment.updatedAt || null,
//         };
//       })
//     );

//     let filteredData = customerData
//       .filter(Boolean)
//       .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

//     // --- Filters ---
//     if (vin_number)
//       filteredData = filteredData.filter(i =>
//         i.vin_number?.toLowerCase().includes(vin_number.toLowerCase())
//       );

//     if (model)
//       filteredData = filteredData.filter(i =>
//         i.decoded?.model?.toLowerCase().includes(model.toLowerCase())
//       );

//     if (searchQuery) {
//       filteredData = filteredData.filter(item => {
//         const name = (typeof item.full_name === "object"
//           ? Object.values(item.full_name).join(" ")
//           : item.full_name)?.toLowerCase() || "";

//         return (
//           name.includes(searchQuery.toLowerCase()) ||
//           item.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
//           item.phone_number?.toLowerCase().includes(searchQuery.toLowerCase())
//         );
//       });
//     }

//     const paginatedData = filteredData.slice(skip, skip + parseInt(limit));

//     return successResponse(
//       req,
//       res,
//       {
//         total: filteredData.length,
//         page: parseInt(page),
//         limit: parseInt(limit),
//         data: paginatedData,
//       },
//       httpStatus.OK,
//       success_messages.CUSTOMER_LIST_FETCHED
//     );
//   } catch (error) {
//     console.error("Error fetching customer list:", error);
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       error_messages.CUSTOMER_LIST_FAILED
//     );
//   }
// };


exports.getCustomerList = async (req, res) => {
  try {
    const loggedInUser = req.insurance_admin;

    const role = (loggedInUser.role_type || "").toLowerCase();
    const isSubAdmin = role === "Insurance_Admin";
    const { page = 1, limit = 10, searchQuery = "", vin_number = "", model = "" } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const distinctUserIds = await customerAssessmentDao.getDistinctUserIdss(loggedInUser);

    if (!distinctUserIds || distinctUserIds.length === 0) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.CUSTOMER_LIST_NOT_FOUND);
    }

    console.log("API - Distinct user IDs fetched:", distinctUserIds);

    const customerData = await Promise.all(
      distinctUserIds.map(async (userId) => {
        const user = await userDao.getById(userId);
        if (!user) return null;
        console.log("API - userId fetched:", userId);
        console.log("API - loggedInUser fetched:", loggedInUser);
        const assessment = await customerAssessmentDao.getLatestAssessmentByUserIds(userId, loggedInUser);
        if (!assessment) return null;

        return {
          user_id: user._id,
          customer_assessment_id: assessment._id,
          full_name: user.name,
          email: user.email,
          phone_number: user.phone_number,
          license_plate: assessment.license_plate || null,
          vin_number: assessment.vin_number || null,
          decoded: assessment.decoded || {},
          created_at: assessment.createdAt || null,
          updated_at: assessment.updatedAt || null,
          status: assessment.status,
        };
      })
    );

    let filteredData = customerData
      .filter(Boolean)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    // --- Filters ---
    if (vin_number)
      filteredData = filteredData.filter(i =>
        i.vin_number?.toLowerCase().includes(vin_number.toLowerCase())
      );

    if (model)
      filteredData = filteredData.filter(i =>
        i.decoded?.model?.toLowerCase().includes(model.toLowerCase())
      );

    if (searchQuery) {
      filteredData = filteredData.filter(item => {
        const name = (typeof item.full_name === "object"
          ? Object.values(item.full_name).join(" ")
          : item.full_name)?.toLowerCase() || "";

        return (
          name.includes(searchQuery.toLowerCase()) ||
          item.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.phone_number?.toLowerCase().includes(searchQuery.toLowerCase())
        );
      });
    }

    const paginatedData = filteredData.slice(skip, skip + parseInt(limit));

    return successResponse(
      req,
      res,
      {
        total: filteredData.length,
        page: parseInt(page),
        limit: parseInt(limit),
        data: paginatedData,
      },
      httpStatus.OK,
      success_messages.CUSTOMER_LIST_FETCHED
    );
  } catch (error) {
    console.error("Error fetching customer list:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.CUSTOMER_LIST_FAILED
    );
  }
};

//customer details-view
exports.getCustomerDetailsView = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_messages.USER_ID_REQUIRED
      );
    }
    const user = await userDao.findOne({ _id: userId });
    if (!user) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        error_messages.USER_NOT_FOUND
      );
    }
    const assessments = await customerAssessmentDao.findByUserId(userId);
    const response = {
      userDetails: {
        name: user.name,
        email: user.email,
        phone_number: user.phone_number,
        customer_note: user.customer_note || null,
        status: user.status,
      },

      assessments_history: Array.isArray(assessments)
        ? assessments.map((a) => {
          const allAiMessages = a.damage_analysis
            ?.flatMap((d) =>
              d.overlaps?.map((o) => o.ai_message).filter(Boolean)
            )
            .filter(Boolean);

          return {
            assessment_id: a._id,
            license_plate: a.license_plate || null,
            outcome: {
              ai_message: allAiMessages?.length
                ? allAiMessages.join(", ")
                : "No damage detection",
            },
            assessment_status: a.status,
            created_at: a.createdAt,
            updated_at: a.updatedAt,
          };
        })
        : [],
    };

    response.assessments_history.sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );

    return successResponse(
      req,
      res,
      response,
      httpStatus.OK,
      success_messages.CUSTOMER_DETAILS_FETCH
    );

  } catch (error) {
    console.error("Error in getCustomerDetailsView:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.CUSTOMER_DETAILS_FAILED,
      error.message
    );
  }
};


//block-unblock
exports.updateCustomerBlockStatus = async (req, res) => {
  try {
    const { phone_number } = req.body;

    if (!phone_number) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.PHONE_NUMBER_REQUIRED);
    }
    const user = await userDao.findOne({ phone_number });

    if (!user) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.CUSTOMER_DETAIL_NOT_FOUND);
    }

    let newStatus;
    let message;

    if (user.status === CONST_KEY.STATUS.BLOCKED) {
      newStatus = CONST_KEY.STATUS.UNBLOCKED;
      message = success_messages.CUSTOMER_UNBLOCKED;
    } else {
      newStatus = CONST_KEY.STATUS.BLOCKED;
      message = success_messages.CUSTOMER_BLOCKED;
    }
    await userDao.updateOne({ phone_number }, { $set: { status: newStatus } });

    return successResponse(
      req,
      res,
      {
        phone_number: user.phone_number,
        status: newStatus,
        message,
      },
      httpStatus.OK,
      success_messages.CUSTOMER_STATUS_UPDATED
    );
  } catch (error) {
    console.error("Error in updateCustomerBlockStatus:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.CUSTOMER_STATUS_UPDATED_FAILED
    );
  }
};

//-------------------------------------------------------------------------------------//

exports.getAssessmentWithPdf = async (req, res) => {
  try {
    const { id } = req.params;

    const assessment = await customerAssessmentDao.getById(id);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_NOT_FOUND);
    }

    const assessmentObj = assessment.toObject();
    let user = {};
    if (assessmentObj.user_id) {
      user = await userDao.findById(assessmentObj.user_id);
    }
    const assessmentDetails = await customerAssessmentDetailsDao.getByAssessmentId(assessmentObj._id);

    // Safety fallback
    const detailsObj = assessmentDetails ? assessmentDetails.toObject() : {};
    const decodedData = detailsObj.decoded || {};
    const vinImage = detailsObj.vin_image || null;
    const uploadedImages = {
      vin_image: vinImage,
      front_image: detailsObj.front_image || null,
      front_left_image: detailsObj.front_left_image || null,
      front_right_image: detailsObj.front_right_image || null,
      rear_image: detailsObj.rear_image || null,
      rear_left_image: detailsObj.rear_left_image || null,
      rear_right_image: detailsObj.rear_right_image || null,
      odo_image: detailsObj.odo_image || null,
    };
    const damage_analysis = Array.isArray(detailsObj.damage_analysis)
      ? detailsObj.damage_analysis
      : [];
    const location_coordinates = detailsObj.location_coordinates || null;
    const finalData = {
      decoded: decodedData,
      assessment_details: {
        ...detailsObj,
        location_coordinates,
        ...uploadedImages,
        damage_analysis,
      },
      user: user || {},
      damage_analysis,
    };
    const pdfPath = await pdfGenerator.generatePdf(finalData);
    const pdfDownloadLink = `${process.env.BASE_URL}/pdfReport/${path.basename(pdfPath)}`;

    return res.status(httpStatus.OK).json({
      code: httpStatus.OK,
      success: true,
      message: success_messages.ASSESSMENT_REPORTED_FETCH,
      assessment: finalData,
      pdf_download_link: pdfDownloadLink,
    });
  } catch (err) {
    console.error("Error in getAssessmentWithPdf:", err);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FETCH_FAILED
    );
  }
};

exports.exportCustomerDetailsPdf = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.USER_ID_REQUIRED);
    }

    const user = await userDao.findOne({ _id: userId });
    if (!user) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.USER_NOT_FOUND);
    }
    const assessments = await customerAssessmentDao.findByUserId(userId);
    const data = {
      userDetails: {
        name: user.name,
        email: user.email,
        phone_number: user.phone_number,
        customer_note: user.customer_note || "N/A",
        status: user.status,
      },
      assessments_history: Array.isArray(assessments)
        ? assessments.map((a) => {
          const allAiMessages = a.damage_analysis
            ?.flatMap((d) => d.overlaps?.map((o) => o.ai_message).filter(Boolean))
            .filter(Boolean);

          return {
            assessment_id: a._id,
            outcome: allAiMessages?.length ? allAiMessages.join(", ") : "No damage detection",
            assessment_status: a.status,
            created_at: a.createdAt,
            updated_at: a.updatedAt,
          };
        })
        : [],
    };
    const pdfPath = await pdfGenerator.generateCustomerDetailsPdf(data);
    const downloadLink = `${process.env.BASE_URL}/customerPdfReport/${path.basename(pdfPath)}`;

    return successResponse(
      req,
      res,
      {
        userDetails: data.userDetails,
        assessments_history: data.assessments_history,
        pdf_download_link: downloadLink,
      },
      httpStatus.OK,
      success_messages.CUSTOMER_EXPORT_REPORT
    );
  } catch (error) {
    console.error("Error generating customer PDF:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.CUSTOMER_DETAILS_FAILED,
      error.message
    );
  }
};
