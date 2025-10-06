const httpStatus = require('http-status');
const customerAssessmentDao = require('../../../dao/v1/insurance_admin/customer_assessment');
const { successResponse, errorResponse } = require('../../../utils/apiResponse');
const successMessages = require('../../../helpers/success_messages');
const crypto = require("crypto");
const axios = require("axios");
const success_messages = require('../../../helpers/success_messages');
const error_messages = require('../../../helpers/error_messages');
const userDao = require("../../../dao/v1/user/userDao");
const { STATUS } = require('../../../utils/constantKey');
const CONST_KEY = require('../../../utils/constantKey');
const customerAssessmentDetailsDao = require("../../../dao/v1/user/customer_assessment_details");

// Create assessment & send SMS link
exports.sendAssessmentLink = async (req, res) => {
  try {
    const { name, status, phone_number, email, policy_number, preferred_language, license_plate } = req.body;
    const adminId = req.insurance_admin?._id || null;

    const assessmentExpiry = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
    let existingUser = await userDao.findByPhoneNumber(phone_number);

    if (!existingUser) {
      const userRole = await userDao.findRoleByName("User");
      if (!userRole) {
        return errorResponse(req, res, 400, error_messages.ROLE_NOT_FOUND);
      }
      existingUser = await userDao.create({
        name,
        email,
        phone_number,
        status,
        role_id: userRole._id,
      });
      console.log(`user created: ${existingUser._id}`);
    } else {
      existingUser = await userDao.update(existingUser._id, {
        name,
        email,
        status,
      });
      console.log(`Existing user updated: ${existingUser._id}`);
    }
    // assessment create
    let newAssessment = await customerAssessmentDao.create({
      user_id: existingUser._id,
      insurance_admin_id: adminId,
      policy_number,
      preferred_language,
      license_plate,
      status: CONST_KEY.STATUS.PENDING,
      expiresAt: assessmentExpiry,
    });
    // genrate link
    const sharedLink = `${process.env.ASSESSMENT_BASE_URL}/${newAssessment._id}`;
    newAssessment = await customerAssessmentDao.updateAssessment(newAssessment._id, {
      shared_link: sharedLink,
    });
    const smsMessage = `Hello ${name}, please complete your vehicle assessment here: ${sharedLink}`;
    const smsUrl = `${process.env.WEBSMS_BASE_URL}?to=${phone_number}&from=${process.env.WEBSMS_SENDER}&key=${process.env.WEBSMS_API_KEY}&encoding=GSM&message=${encodeURIComponent(smsMessage)}`;

    await axios.get(smsUrl);
    return successResponse(req, res, newAssessment, 200, success_messages.ASSESSMENT_CREATED);
  } catch (error) {
    console.error("Error in sendAssessmentLink:", error.message);
    return errorResponse(req, res, 500, error_messages.ASSESSMENT_LINK_FAILED, error);
  }
};

// resend - assessment link
exports.resendAssessmentLink = async (req, res) => {
  try {
    const { phone_number } = req.body;

    // Check if user exists
    let existingUser = await userDao.findByPhoneNumber(phone_number);
    if (!existingUser) {
      return errorResponse(req, res, 404, error_messages.CUSTOMER_DOESNOT_EXIST);
    }

    // Find latest assessment
    let latestAssessment = await customerAssessmentDao.findLatestByUserId(existingUser._id);
    if (!latestAssessment) {
      return errorResponse(req, res, 404, error_messages.NOT_EXIST_LINK);
    }

    // Generate new link if status is REJECTED
    if (latestAssessment.status === CONST_KEY.STATUS.REJECTED) {
      const newSharedLink = `${process.env.ASSESSMENT_BASE_URL}/${latestAssessment._id}?t=${Date.now()}`; // unique new link
      latestAssessment.shared_link = newSharedLink;
      latestAssessment.status = CONST_KEY.STATUS.PENDING; // reset status to pending
      await latestAssessment.save();
    }

    // Extend expiry if expired
    if (latestAssessment.expiresAt < new Date()) {
      latestAssessment.expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
      await latestAssessment.save();
    }

    // Send SMS
    const smsMessage = `Hello ${existingUser.name}, please complete your vehicle assessment here: ${latestAssessment.shared_link}`;
    const smsUrl = `${process.env.WEBSMS_BASE_URL}?to=${phone_number}&from=${process.env.WEBSMS_SENDER}&key=${process.env.WEBSMS_API_KEY}&encoding=GSM&message=${encodeURIComponent(smsMessage)}`;

    await axios.get(smsUrl);

    return successResponse(req, res, latestAssessment, 200, success_messages.ASSESSMENT_RESEND_LINK);
  } catch (error) {
    console.error("Error in resendAssessmentLink:", error);
    return errorResponse(req, res, 500, error_messages.ASSESSMENT_LINK_FAILED, error);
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

// exports.getAssessmentById = async (req, res) => {
//   try {
//     const { id } = req.params;

//     // Fetch the assessment
//     let assessment = await customerAssessmentDao.getById(id);
//     if (!assessment) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
//     }

//     // Update status dynamically
//     if (assessment.review && assessment.review.trim() !== "") {
//       assessment.status = "Completed";
//     } else {
//       assessment.status = "Pending";
//     }

//     // Shared link expire check
//     if (assessment.shared_link && assessment.expiresAt) {
//       const now = new Date();
//       const expiresAt = new Date(assessment.expiresAt);

//       if (now.getTime() > expiresAt.getTime()) {
//         assessment.status = "Expired";
//       }
//     }
//     console.log("Link created at:", assessment.createdAt);
//     console.log("Link expires at:", assessment.expiresAt);

//     return successResponse(req, res, assessment, httpStatus.OK, success_messages.ASSESSMENT_DETAIL);
//   } catch (error) {
//     console.error("Error - getAssessmentById:", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_FETCH_FAILED, error);
//   }
// };

// Fetch the assessment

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
// exports.updateAssessmentStatus = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;
//     const { assessment_status } = req.body;

//     if (!assessment_status) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_STATUS_REQUIRED);
//     }
//     const updatedAssessment = await customerAssessmentDao.updateById(assessmentId, { assessment_status });
//     if (!updatedAssessment) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
//     }

//     return successResponse(req, res, updatedAssessment, 200, successMessages.ASSESSMENT_STATUS_UPDATED);
//   } catch (error) {
//     console.error("Error updating assessment status:", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_FAILED);
//   }
// };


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

exports.getAssessmentsByStatus = async (req, res) => {
  try {
    const { page = 1, limit = 10, searchQuery = "", status } = req.query;
    const insurance_admin_id = req.insurance_admin._id
    // Default ACTIVE (1)
    //let statusFilter = STATUS.ACTIVE;
    let statusFilter
    if (status !== undefined) {
      const numericStatus = Number(status);
      const allowedStatuses = Object.values(STATUS);
      if (allowedStatuses.includes(numericStatus)) {
        statusFilter = numericStatus;
      }
    }

    const { data: assessments, pagination } = await customerAssessmentDao.getByStatusDirect(
      statusFilter,
      page,
      limit,
      searchQuery,
      insurance_admin_id
    );
        //console.log("************111111111111",assessments)
        //console.log("************pagination",pagination)

    
    let enrichedAssessments
    if (assessments && assessments.length > 0) {
      
      enrichedAssessments = await Promise.all(
        assessments.map(async (assessment) => {
          let user = null;
          let details = null;
          try {
            user = await userDao.getById(assessment.user_id);
          } catch (e) {
            console.error("Error fetching user for assessment:", assessment._id, e);
          }

          try {
            // Fetch CustomerAssessmentDetails using customer_assessment_id
            details = await customerAssessmentDetailsDao.findOne({
              customer_assessment_id: assessment._id
            })//.select("vin_number vin_image decoded");
          } catch (e) {
            console.error("Error fetching assessment details:", assessment._id, e);
          }

          return {
            ...assessment.toObject(),
            vin_number: details ? details.vin_number : null,
            user: user
              ? {
                _id : user._id,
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
      success_messages.ASSESSMENT_STATUS_FETCH
    );
  } catch (error) {
    console.log("Error fetching assessments:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_LINK_FAILED
    );
  }
};

//update-action
exports.updateAssessmentActionOnly = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { action } = req.body;

    console.log("Inside try, assessmentId:", assessmentId, "action:", action);

    // Validate input
    if (!assessmentId || action === undefined) {
      console.log("Validation failed: assessmentId or action missing");
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_ID_REQUIRED);
    }

    // Allowed actions
    const allowedActions = ["Accept", "Reject", "Resend"];
    console.log("Validating action:", action, "Allowed:", allowedActions);

    if (!allowedActions.includes(action)) {
      console.log("Invalid action value");
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VALID_ACTION_REQUIRED);
    }

    // Call DAO
    const updatedAssessment = await customerAssessmentDao.updateAssessmentActionOnly(
      assessmentId,
      action
    );
    console.log("DAO returned:", updatedAssessment);

    if (!updatedAssessment) {
      console.log("Assessment not found for id:", assessmentId);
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
    console.error("================= Controller Error:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.INTERNAL_SERVER_ERROR);
  }
};

exports.getAssessmentsByAction = async (req, res) => {
  try {
    const { action } = req.query; // Accept, Reject

    if (!action || !["Accept", "Reject"].includes(action)) {
      return errorResponse(req, res, 400, error_messages.VALID_ACTION_REQUIRED);
    }
    const assessments = await customerAssessmentDao.findByAction(action);

    return res(200).json({
      success: true,
      count: assessments.length,
      data: assessments
    });
  } catch (error) {
    console.error("Error in getAssessmentsByAction:", error);
    return errorResponse(req, res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FETCH_FAILED);
  }
};

// // Submit reviews
// exports.submitReview = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;
//     const { review, rating } = req.body;

//     if (!assessmentId) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_ASSESSMENT_ID);
//     }

//     if (!review || typeof review !== "string") {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REVIEW_REQUIRED);
//     }

//     if (!rating || isNaN(rating) || rating < 1 || rating > 5) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.RATING_INVALID);
//     }

//     const assessment = await customerAssessmentDao.getById(assessmentId);
//     if (!assessment) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
//     }

//     assessment.review = review;
//     assessment.rating = Number(rating);
//     assessment.assessment_status = "Completed";

//     await customerAssessmentDao.save(assessment);
//     const responseData = {
//       _id: assessment._id,
//       customer_name: assessment.customer_name,
//       review: assessment.review,
//       rating: assessment.rating,
//       assessment_status: assessment.assessment_status,
//     };

//     return successResponse(req, res, responseData, httpStatus.OK, success_messages.REVIEW_SUBMITTED);
//   } catch (error) {
//     console.error("Error - submitReview:", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.REVIEW_SUBMIT_FAILED);
//   }
// };


exports.flagForReview = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { description } = req.body;
    if (!description || description.trim() === '') {
      return errorResponse(req, res, 400, error_messages.DESCRIPTION_REQUIRED);
    }

    // Fetch assessment
    const assessment = await customerAssessmentDao.getById(assessmentId);
    if (!assessment) {
      return errorResponse(req, res, 400, error_messages.ASSESSMENT_NOT_FOUND);
    }

    // Update flag/status - description
    const updatedAssessment = await customerAssessmentDao.updateFlag(assessmentId, description);
    return successResponse(
      req,
      res,
      updatedAssessment,
      httpStatus.OK,
      success_messages.FLAGGED_FOR_REVIEW
    );
  } catch (error) {
    console.error('Error in flagForReview:', error);
    return errorResponse(req, res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.FLAGGED_FOR_REVIEW_FAILED
    );
  }
};

//Form-Submit
exports.getSubmittedAssessmentWithDetails = async (req, res) => {
  try {
    const { id } = req.params;

    // Get main assessment
    let assessment = await customerAssessmentDao.getById(id);
    if (!assessment) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        error_messages.ASSESSMENT_NOT_FOUND
      );
    }
    assessment.status = CONST_KEY.STATUS.SUBMITTED; 
    await assessment.save();

    // Fetch user details
    let user = await userDao.getById(assessment.user_id);

    // Fetch all customer assessment details
    let assessmentDetails = await customerAssessmentDetailsDao.findOne({
      customer_assessment_id: assessment._id,
    });

    // Final response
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
        details: assessmentDetails || [],
      },
      httpStatus.OK,
      success_messages.ASSESSMENT_DETAIL
    );
  } catch (error) {
    console.error("Error - getSubmittedAssessmentWithDetails:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FETCH_FAILED,
      error
    );
  }
};