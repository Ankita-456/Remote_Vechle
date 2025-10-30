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

// Create assessment & send SMS link
exports.sendAssessmentLink = async (req, res) => {
  try {
    const { name, status, phone_number, email, country_code, policy_number,
      preferred_language, license_plate } = req.body;
    const adminId = req.insurance_admin?._id || null;

    //email check 
    const existingEmailUser = await userDao.findByEmail(email);
    if (existingEmailUser) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_messages.EMAIL_ALREADY_USED
      );
    }
    //phone_number:check
    const existingPhoneUser = await userDao.findByPhoneNumber(phone_number);
    if (existingPhoneUser) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_messages.PHONE_ALREADY_USED
      );
    }

    const assessmentExpiry = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
    let existingUser = await userDao.findByPhoneNumber(phone_number);

    // BLOCKED user check
    if (existingUser && existingUser.status === CONST_KEY.STATUS.BLOCKED) {
      return errorResponse(
        req,
        res,
        httpStatus.FORBIDDEN,
        error_messages.CUSTOMER_BLOCKED
      );
    }

    if (!existingUser) {
      const userRole = await userDao.findRoleByName("User");
      if (!userRole) {
        return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ROLE_NOT_FOUND);
      }
      existingUser = await userDao.create({
        name,
        email,
        phone_number,
        status,
        country_code,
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
    return successResponse(req, res, newAssessment, httpStatus.OK, success_messages.ASSESSMENT_CREATED);
  } catch (error) {
    console.error("Error in sendAssessmentLink:", error.message);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_LINK_FAILED, error);
  }
};

// resend - assessment link
exports.resendAssessmentLink = async (req, res) => {
  try {
    const { phone_number } = req.body;

    const existingUser = await userDao.findByPhoneNumber(phone_number);
    if (!existingUser) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.CUSTOMER_DOESNOT_EXIST);
    }
    // BLOCKED user check
    if (existingUser.status === CONST_KEY.STATUS.BLOCKED) {
      return errorResponse(
        req,
        res,
        httpStatus.FORBIDDEN,
        error_messages.CUSTOMER_BLOCKED
      );
    }
    const latestAssessment = await customerAssessmentDao.findLatestByUserId(existingUser._id);
    if (!latestAssessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_EXIST_LINK);
    }

    // Handle status-wise 
    if (latestAssessment.status === CONST_KEY.STATUS.EXPIRED) {
      // EXPIRED -- same link, extend expiry 3 days
      latestAssessment.expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
      await latestAssessment.save();
    }
    else if (latestAssessment.status === CONST_KEY.STATUS.REJECTED) {
      // REJECTED -- generate new  link, keep status REJECTED
      latestAssessment.shared_link = `${process.env.ASSESSMENT_BASE_URL}/${latestAssessment._id}?t=${Date.now()}`;
      latestAssessment.expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
      await latestAssessment.save();
    }
    // Send SMS  link
    const smsMessage = `Hello ${existingUser.name}, please complete your vehicle assessment here: ${latestAssessment.shared_link}`;
    const smsUrl = `${process.env.WEBSMS_BASE_URL}?to=${phone_number}&from=${process.env.WEBSMS_SENDER}&key=${process.env.WEBSMS_API_KEY}&encoding=GSM&message=${encodeURIComponent(smsMessage)}`;

    await axios.get(smsUrl);
    return successResponse(req, res, latestAssessment, httpStatus.OK, success_messages.ASSESSMENT_RESEND_LINK);

  } catch (error) {
    console.error("Error in resendAssessmentLink:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_LINK_FAILED, error);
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

//get assessment by status list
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
            // vin_number: details ? details.vin_number : null,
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
// exports.updateAssessmentActionOnly = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;
//     const { action } = req.body;

//     // Validate input
//     if (!assessmentId || action === undefined) {
//       console.log("Validation failed: assessmentId or action missing");
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_ID_REQUIRED);
//     }

//     // Allowed actions
//     const allowedActions = ["Accept", "Reject", "Resend"];
//     console.log("Validating action:", action, "Allowed:", allowedActions);

//     if (!allowedActions.includes(action)) {
//       console.log("Invalid action value");
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VALID_ACTION_REQUIRED);
//     }

//     let status;
//     if (action === "Accept") {
//       status = CONST_KEY.STATUS.COMPLETED;
//     } else if (action === "Reject") {
//       status = CONST_KEY.STATUS.REJECTED;
//     } else {
//       status = undefined;
//     }
//     const updatedAssessment = await customerAssessmentDao.updateAssessmentActionOnly(
//       assessmentId,
//       action,
//       status
//     );
//     console.log("DAO returned:", updatedAssessment);

//     if (!updatedAssessment) {
//       console.log("Assessment not found for id:", assessmentId);
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
//     }

//     return successResponse(
//       req,
//       res,
//       updatedAssessment,
//       httpStatus.OK,
//       success_messages.ASSESSMENT_ACTION_UPDATED
//     );

//   } catch (error) {
//     console.error("========Error==========", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_ACTION_FAILED);
//   }
// };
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
//     let assessment = await customerAssessmentDao.getById(id);
//     if (!assessment) {
//       return errorResponse(
//         req,
//         res,
//         httpStatus.NOT_FOUND,
//         error_messages.ASSESSMENT_NOT_FOUND
//       );
//     }
//     // assessment.status = CONST_KEY.STATUS.SUBMITTED;
//     await assessment.save();

//     // Fetch user details
//     let user = await userDao.getById(assessment.user_id);

//     // Fetch all customer assessment details
//     let assessmentDetails = await customerAssessmentDetailsDao.findOne({
//       customer_assessment_id: assessment._id,
//     });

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
//         details: assessmentDetails || [],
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
    const { latitude = null, longitude = null } = req.body;
    console.log("==============639",latitude)
    const assessment = await customerAssessmentDao.getById(id);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    const updatedDetails = await customerAssessmentDetailsDao.updateLocationCoordinates(
      assessment._id,
      { latitude, longitude }
    );
    const user = await userDao.getById(assessment.user_id);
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
        details: updatedDetails || {},
      },
      httpStatus.OK,
      success_messages.ASSESSMENT_DETAIL
    );
  } catch (error) {
    console.error("Error - getSubmittedAssessmentWithDetails:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_FETCH_FAILED, error);
  }
};

exports.getSubmittedAssessmentWithDetails = async (req, res) => {
  try {
    const { id } = req.params;

    // Get main assessment
    const assessment = await customerAssessmentDao.getById(id);
    if (!assessment) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        error_messages.ASSESSMENT_NOT_FOUND
      );
    }

    await assessment.save();

    // Fetch user details
    const user = await userDao.getById(assessment.user_id);

    // Fetch customer assessment details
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
        details: assessmentDetails,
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

// // assessment- UploadVINDecoder 
// // exports.uploadVINDecoder = async (req, res) => {
// //   try {
// //     const { assessmentId } = req.params;

// //     if (!assessmentId) {
// //       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
// //     }

// //     // ---------------- VIN IMAGE FETCH ----------------
// //     const vinDetail = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessmentId });
// //     if (!vinDetail) {
// //       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.VEHICLE_NOT_FOUND_UPLOAD_VIN_IMAGES);
// //     }

// //     const vinImageUrl = vinDetail.vin_image;
// //     if (!vinImageUrl) {
// //       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VIN_IMAGE_REQUIRED);
// //     }

// //     console.log("Using VIN image from DB:", vinImageUrl);

// //     // ---------------- AI VIN Extraction ----------------
// //     const aiUrl = process.env.VIN_AI_URL;
// //     const aiResponse = await axios.post(aiUrl, { id: assessmentId, image_url: vinImageUrl });

// //     const vinNumberRaw = aiResponse?.data?.VIN_NUMBER;
// //     const vinNumber = typeof vinNumberRaw === "string" ? vinNumberRaw : vinNumberRaw?.toString?.();

// //     if (!vinNumber) {
// //       const msg = aiResponse?.data?.Message || error_messages.VIN_NUMBER_EXTRACTED;
// //       return errorResponse(req, res, httpStatus.BAD_REQUEST, msg);
// //     }

// //     const vinUpper = vinNumber.toUpperCase();
// //     console.log("VIN Extracted by AI:", vinUpper);

// //     // ---------------- VIN DECODER ----------------
// //     const apiKey = process.env.VINDECODER_API_KEY;
// //     const secretKey = process.env.VINDECODER_SECRET_KEY;
// //     const baseUrl = process.env.VINDECODER_BASE_URL;
// //     const id = "decode";

// //     const hash = crypto
// //       .createHash("sha1")
// //       .update(`${vinUpper}|${id}|${apiKey}|${secretKey}`)
// //       .digest("hex")
// //       .substring(0, 10);

// //     const vinDecoderUrl = `${baseUrl}/${apiKey}/${hash}/${id}/${vinUpper}.json`;
// //     console.log("VIN Decoder URL:", vinDecoderUrl);

// //     const vinResp = await axios.get(vinDecoderUrl);
// //     const decodeArray = vinResp?.data?.decode || [];

// //     const getValue = (label) => {
// //       const item = decodeArray.find((d) => d.label.toLowerCase() === label.toLowerCase());
// //       return item ? item.value : null;
// //     };

// //     const vehicleInfo = {
// //       make: getValue("Make"),
// //       model: getValue("Model"),
// //       year: getValue("Model Year"),
// //       engine: getValue("Engine Code"),
// //       body: getValue("Body"),
// //       color: getValue("Color"),
// //       gearbox: getValue("Number of Gears"),
// //     };
// //     console.log("Decoded Vehicle Info:", vehicleInfo);

// //     // ---------------- SAVE IN CUSTOMER_ASSESSMENT ----------------
// //     const assessment = await customerAssessmentDao.getById(assessmentId);
// //     if (!assessment) {
// //       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
// //     }

// //     assessment.vin_number = vinUpper;
// //     assessment.decoded = vehicleInfo;
// //     await assessment.save();

// //     return successResponse(
// //       req,
// //       res,
// //       {
// //         assessment_id: assessmentId,
// //         vin_image: vinImageUrl,
// //         vin_number: vinUpper,
// //         decoded: vehicleInfo
// //       },
// //       httpStatus.OK,
// //       success_messages.VIN_DECODED
// //     );

// //   } catch (error) {
// //     console.error("Error in uploadVINDecoder:", error);
// //     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VIN_DECODE_FAILED, error);
// //   }
// // };

// // exports.uploadVINDecoder = async (req, res) => {
// //   try {
// //     const { assessmentId } = req.params;
// //     if (!assessmentId) {
// //       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
// //     }

// //     // ---------------- VIN IMAGE FETCH ----------------
// //     const vinDetail = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessmentId });
// //     if (!vinDetail) {
// //       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.VEHICLE_NOT_FOUND_UPLOAD_VIN_IMAGES);
// //     }

// //     let vinImageUrl = vinDetail.vin_image;
// //     if (!vinImageUrl) {
// //       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VIN_IMAGE_REQUIRED);
// //     }

// //     console.log("Using VIN image from DB:", vinImageUrl);

// //     // ---------------- AI VIN Extraction ----------------
// //     const aiUrl = process.env.VIN_AI_URL;

// //     let aiResponse;
// //     try {
// //       aiResponse = await axios.post(aiUrl, { id: assessmentId, image_url: vinImageUrl });
// //     } catch (aiError) {
// //       const aiMsg = aiError?.response?.data?.message || aiError.message || "AI VIN extraction failed";
// //       console.error("AI Error:", aiMsg);
// //       return errorResponse(req, res, aiError?.response?.status || 500, aiMsg);
// //     }

// //     const vinNumberRaw = aiResponse?.data?.VIN_NUMBER;
// //     const vinNumber = typeof vinNumberRaw === "string" ? vinNumberRaw : vinNumberRaw?.toString?.();

// //     if (!vinNumber) {
// //       const msg = aiResponse?.data?.message || error_messages.VIN_NUMBER_EXTRACTED;
// //       return errorResponse(req, res, httpStatus.BAD_REQUEST, msg);
// //     }

// //     const vinUpper = vinNumber.toUpperCase();
// //     console.log("VIN Extracted by AI:", vinUpper);

// //     const apiKey = process.env.VINDECODER_API_KEY;
// //     const secretKey = process.env.VINDECODER_SECRET_KEY;
// //     const baseUrl = process.env.VINDECODER_BASE_URL;
// //     const id = "decode";

// //     const hash = crypto
// //       .createHash("sha1")
// //       .update(`${vinUpper}|${id}|${apiKey}|${secretKey}`)
// //       .digest("hex")
// //       .substring(0, 10);

// //     const vinDecoderUrl = `${baseUrl}/${apiKey}/${hash}/${id}/${vinUpper}.json`;
// //     console.log("VIN Decoder URL:", vinDecoderUrl);

// //     const vinResp = await axios.get(vinDecoderUrl);
// //     const decodeArray = vinResp?.data?.decode || [];

// //     const getValue = (label) => {
// //       const item = decodeArray.find((d) => d.label.toLowerCase() === label.toLowerCase());
// //       return item ? item.value : null;
// //     };

// //     const vehicleInfo = {
// //       make: getValue("Make"),
// //       model: getValue("Model"),
// //       year: getValue("Model Year"),
// //       engine: getValue("Engine Code"),
// //       body: getValue("Body"),
// //       color: getValue("Color"),
// //       gearbox: getValue("Number of Gears"),
// //     };
// //     console.log("Decoded Vehicle Info:", vehicleInfo);

// //     const assessment = await customerAssessmentDao.getById(assessmentId);
// //     if (!assessment) {
// //       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
// //     }

// //     assessment.vin_number = vinUpper;
// //     assessment.decoded = vehicleInfo;

// //     const savedAssessment = await assessment.save();
// //     console.log("Decoded info saved:", savedAssessment.decoded);

// //     return successResponse(
// //       req,
// //       res,
// //       {
// //         assessment_id: assessmentId,
// //         vin_image: vinImageUrl,
// //         vin_number: vinUpper,
// //         decoded: savedAssessment.decoded
// //       },
// //       httpStatus.OK,
// //       success_messages.VIN_DECODED
// //     );

// //   } catch (error) {
// //     console.error("Error in uploadVINDecoder:", error);
// //     const msg = error?.message || error_messages.VIN_DECODE_FAILED;
// //     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VIN_DECODE_FAILED, error);
// //   }
// // };

// //assessment- damageDetect
// exports.detectVehicleDamage = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;
//     if (!assessmentId) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
//     }
//     const assessmentRecord = await customerAssessmentDao.getById(assessmentId);
//     if (!assessmentRecord) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
//     }

//     // ---------------- Fetch VIN / Images from Details ----------------
//     const vehicleRecord = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessmentId });
//     if (!vehicleRecord) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
//     }
//     console.log("==================920", vehicleRecord)
//     const imageFields = [
//       "front_image",
//       "front_left_image",
//       "rear_left_image",
//       "front_right_image",
//       "rear_right_image",
//       "rear_image"
//     ];

//     const imagesPayload = imageFields
//       .filter(field => vehicleRecord[field])
//       .map(field => ({
//         image_url: vehicleRecord[field],
//         side_of_image: field,
//         id: assessmentId
//       }));
//     console.log("==================941", imagesPayload)

//     if (imagesPayload.length === 0) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.DAMAGE_DETECTION_NOT_FOUND);
//     }

//     // ---------------- Send to AI ----------------
//     const aiUrl = "https://python.remotevehicle.quytech.in/analyze-damage";
//     const aiResponse = await axios.post(aiUrl, {
//       assessment_id: assessmentId,
//       images: imagesPayload
//     });
//     console.log("===========================953", aiUrl)
//     const aiResults = aiResponse.data.results;
//     console.log("===========================955", aiResults)

//     const formattedResults = aiResults.map(item => ({
//       side_of_image: item.side_of_image,
//       annotated_image_url: item.annotated_image_url,
//       user_id: item.user_id || assessmentId,
//       overlaps: item.overlaps || [],
//       message: item.message || null
//     }));
//     console.log("====================964",formattedResults)
//     assessmentRecord.damage_analysis = formattedResults;
//     await assessmentRecord.save();
//     return successResponse(
//       req,
//       res,
//       aiResponse.data,
//       httpStatus.OK,
//       success_messages.DAMAGE_ANALYSIS_DONE
//     );

//   } catch (error) {
//     if (error.response) {
//       console.error("AI Error Response:", error.response.data);
//     } else {
//       console.error("============detectVehicleDamage error============:", error.message);
//     }
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.DAMAGE_ANALYSIS_FAILED, error);
//   }
// };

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
//     const { page = 1, limit = 10, searchQuery = "" } = req.query;

//     const role = await roleDao.findRole({ role: CONST_KEY.ROLE.USER });
//     console.log("========================1", role);
//     if (!role) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ROLE_NOT_FOUND);
//     }

//     const filter = { role_id: role._id };
//     if (searchQuery) {
//       filter.name = { $regex: searchQuery, $options: "i" };
//     }

//     // Pagination options
//     const skip = (parseInt(page) - 1) * parseInt(limit);
//     const users = await userDao.findUsers(filter, { skip, limit: parseInt(limit) });
//     if (!users || users.length === 0) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ROLE_NOT_FOUND);
//     }
//     console.log("========================2", users);

//     //  Fetch latest assessment for each user
//     const customerData = await Promise.all(
//       users.map(async (user) => {
//         const assessment = await customerAssessmentDao.getLatestAssessmentByUserId(user._id);
//         return {
//           user_id: user._id,
//           name: user.name,
//           email: user.email,
//           phone_number: user.phone_number,
//           license_plate: assessment?.license_plate || null,
//           vin_number: assessment?.vin_number || null,
//           decoded: assessment?.decoded || {
//             make: null,
//             model: null,
//             year: null,
//             engine: null,
//             body: null,
//             color: null,
//             gearbox: null
//           },
//           created_at: assessment?.createdAt || null,
//           updated_at: assessment?.updatedAt || null,
//         };
//       })
//     );
//     return successResponse(
//       req,
//       res,
//       {
//         total: await userDao.countUsers(filter),
//         page: parseInt(page),
//         limit: parseInt(limit),
//         data: customerData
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
    const {
      page = 1,
      limit = 10,
      searchQuery = "",
      vin_number = "",
      model = ""
    } = req.query;

    const role = await roleDao.findRole({ role: CONST_KEY.ROLE.USER });
    if (!role) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ROLE_NOT_FOUND);
    }

    const filter = { role_id: role._id };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const users = await userDao.findUsers(filter, { skip, limit: parseInt(limit) });

    if (!users || users.length === 0) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ROLE_NOT_FOUND);
    }
    const customerData = await Promise.all(
      users.map(async (user) => {
        const assessment = await customerAssessmentDao.getLatestAssessmentByUserId(user._id);

        return {
          user_id: user._id,
          name: user.name,
          email: user.email,
          phone_number: user.phone_number,
          license_plate: assessment?.license_plate || null,
          vin_number: assessment?.vin_number || null,
          decoded: assessment?.decoded || {
            make: null,
            model: null,
            year: null,
            engine: null,
            body: null,
            color: null,
            gearbox: null
          },
          created_at: assessment?.createdAt || null,
          updated_at: assessment?.updatedAt || null,
        };
      })
    );

    let filteredData = [...customerData];
    if (vin_number) {
      filteredData = filteredData.filter(item =>
        item.vin_number?.toLowerCase().includes(vin_number.toLowerCase())
      );
      if (searchQuery) {
        filteredData = filteredData.filter(item =>
          item.name?.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
    }
    else if (model) {
      filteredData = filteredData.filter(item =>
        item.decoded?.model?.toLowerCase().includes(model.toLowerCase())
      );
      if (searchQuery) {
        filteredData = filteredData.filter(item =>
          item.name?.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
    }

    else if (searchQuery) {
      filteredData = filteredData.filter(item =>
        item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.phone_number?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return successResponse(
      req,
      res,
      {
        total: filteredData.length,
        page: parseInt(page),
        limit: parseInt(limit),
        data: filteredData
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

//customer-view
// exports.getCustomerDetailsView = async (req, res) => {
//   try {
//     const { userId } = req.params;
//     if (!userId) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.USER_ID_REQUIRED);
//     }

//     // Get user role
//     const role = await roleDao.findRole({ role: CONST_KEY.ROLE.USER });
//     if (!role) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ROLE_NOT_FOUND);
//     }

//     // Find user
//     const user = await userDao.findOne({
//       _id: mongoose.Types.ObjectId.isValid(userId)
//         ? new mongoose.Types.ObjectId(userId)
//         : null,
//       role_id: role._id
//     });

//     if (!user) {
//       return errorResponse(
//         req,
//         res,
//         httpStatus.NOT_FOUND,
//         error_messages.USER_NOT_FOUND_THIS_ROLE
//       );
//     }

//     const assessments = await customerAssessmentDao.findByUserId(userId);

//     // Filter only completed ones
//     const response = {
//       userDetails: {
//         name: user.name,
//         email: user.email,
//         phone_number: user.phone_number,
//         customer_note: user.customer_note,
//       },
//       assessments_history: assessments.map((a) => {
//         const allAiMessages = a.damage_analysis
//           ?.flatMap((d) => d.overlaps?.map((o) => o.ai_message).filter(Boolean))
//           .filter(Boolean);

//         return {
//           assessment_id: a._id,
//           // damage_analysis: a.damage_analysis?.map((d) => ({
//           //   side_of_image: d.side_of_image || null,
//           //   annotated_image_url: d.annotated_image_url || null,
//           //   message: d.message || null,
//           //   overlaps: d.overlaps?.map((o) => ({
//           //     damage: o.damage || null,
//           //     part: o.part || null,
//           //     ai_message: o.ai_message || null,
//           //   })) || [],
//           // })) || [],
//           outcome: {
//             ai_message: allAiMessages?.length ? allAiMessages.join(", ") : null,
//           },
//           status: a.status,
//           created_at: a.createdAt,
//           updated_at: a.updatedAt,
//         };
//       }),
//     };
//     return successResponse(
//       req,
//       res,
//       response,
//       httpStatus.OK,
//       success_messages.CUSTOMER_DETAILS_FETCH
//     );
//   } catch (error) {
//     console.error("Error in getCustomerDetailsView:", error);
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       error_messages.CUSTOMER_DETAILS_FAILED,
//       error.message
//     );
//   }
// };

exports.getCustomerDetailsView = async (req, res) => {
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
            ?.flatMap((d) => d.overlaps?.map((o) => o.ai_message).filter(Boolean))
            .filter(Boolean);

          return {
            assessment_id: a._id,
            outcome: {
              ai_message: allAiMessages?.length ?
                allAiMessages.join(", ") : "No damage detection",
            },
            assessment_status: a.status,
            created_at: a.createdAt,
            updated_at: a.updatedAt,
          };
        })
        : [],
    };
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

// exports.getAssessmentWithPdf = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const assessment = await customerAssessmentDao.getById(id);

//     if (!assessment) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_NOT_FOUND);
//     }

//     const dataObj = assessment.toObject();
//     let user = null;
//     if (dataObj.user_id) {
//       user = await userDao.findById(dataObj.user_id);
//     }
//     const assessmentDetails = await customerAssessmentDetailsDao.getByAssessmentId(dataObj._id);
//     console.log("===================>>>>>assessmentDetails<<<<===============", assessmentDetails)

//     const damage_analysis = dataObj.damage_analysis || [];

//     const finalData = {
//       decoded: dataObj.decoded || {},
//       assessment_details: assessmentDetails || {},
//       user: user || {},
//       damage_analysis
//     };
//     console.log("===================finalData===============", finalData)

//     // Generate PDF
//     const pdfPath = await pdfGenerator.generatePdf(finalData);
//     console.log("===================pdfPath===============", pdfPath)
//     const pdfDownloadLink = `${process.env.BASE_URL}/pdfReport/${path.basename(pdfPath)}`;
//     console.log("===================pdfDownloadLink===============", pdfDownloadLink)
//     return res.status(httpStatus.OK).json({
//       code: httpStatus.OK,
//       success: true,
//       message: success_messages.ASSESSMENT_REPORTED_FETCH,
//       assessment: finalData,
//       pdf_download_link: pdfDownloadLink
//     });

//   } catch (err) {
//     console.error("erro=====================>>>>>>>>>>>>>", err);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_FETCH_FAILED);
//   }
// };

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


// exports.uploadVINDecoder = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;
//     if (!assessmentId) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
//     }

//     // ---------------- VIN IMAGE FETCH ----------------
//     const vinDetail = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessmentId });
//     if (!vinDetail) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.VEHICLE_NOT_FOUND_UPLOAD_VIN_IMAGES);
//     }

//     const vinImageUrl = vinDetail.vin_image;
//     if (!vinImageUrl) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VIN_IMAGE_REQUIRED);
//     }

//     console.log("Using VIN image from DB:", vinImageUrl);
//     const aiUrl = process.env.VIN_AI_URL;

//     let aiResponse;
//     try {
//       aiResponse = await axios.post(aiUrl, { id: assessmentId, image_url: vinImageUrl });
//     } catch (aiError) {
//       const aiMsg = aiError?.response?.data?.message || aiError.message || "AI VIN extraction failed";
//       console.error("======================aiResponse", aiMsg);

//       return successResponse(
//         req,
//         res,
//         {
//           assessment_id: assessmentId,
//           vin_image: vinImageUrl,
//           vin_number: null,
//           decoded: null
//         },
//         httpStatus.OK,
//         aiMsg
//       );
//     }

//     const vinNumberRaw = aiResponse?.data?.VIN_NUMBER;
//     const vinNumber = typeof vinNumberRaw === "string" ? vinNumberRaw : vinNumberRaw?.toString?.();

//     if (!vinNumber) {
//       const aiMsg = aiResponse?.data?.message || "VIN number could not be extracted.";
//       console.warn("AI VIN extraction message:", aiMsg);

//       return successResponse(
//         req,
//         res,
//         {
//           assessment_id: assessmentId,
//           vin_image: vinImageUrl,
//           vin_number: null,
//           decoded: null
//         },
//         httpStatus.OK,
//         aiMsg
//       );
//     }

//     const vinUpper = vinNumber.toUpperCase();
//     console.log("VIN Extracted by AI:", vinUpper);

//     // ---------------- VIN DECODER API ----------------
//     const apiKey = process.env.VINDECODER_API_KEY;
//     const secretKey = process.env.VINDECODER_SECRET_KEY;
//     const baseUrl = process.env.VINDECODER_BASE_URL;
//     const id = "decode";

//     const hash = crypto
//       .createHash("sha1")
//       .update(`${vinUpper}|${id}|${apiKey}|${secretKey}`)
//       .digest("hex")
//       .substring(0, 10);

//     const vinDecoderUrl = `${baseUrl}/${apiKey}/${hash}/${id}/${vinUpper}.json`;
//     console.log("VIN Decoder URL:", vinDecoderUrl);

//     const vinResp = await axios.get(vinDecoderUrl);
//     const decodeArray = vinResp?.data?.decode || [];

//     const getValue = (label) => {
//       const item = decodeArray.find((d) => d.label.toLowerCase() === label.toLowerCase());
//       return item ? item.value : null;
//     };

//     const vehicleInfo = {
//       make: getValue("Make"),
//       model: getValue("Model"),
//       year: getValue("Model Year"),
//       engine: getValue("Engine Code"),
//       body: getValue("Body"),
//       color: getValue("Color"),
//       gearbox: getValue("Number of Gears"),
//     };

//     console.log("Decoded Vehicle Info:", vehicleInfo);

//     const assessment = await customerAssessmentDao.getById(assessmentId);
//     if (!assessment) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
//     }

//     assessment.vin_number = vinUpper;
//     assessment.decoded = vehicleInfo;
//     await assessment.save();

//     return successResponse(
//       req,
//       res,
//       {
//         assessment_id: assessmentId,
//         vin_image: vinImageUrl,
//         vin_number: vinUpper,
//         decoded: vehicleInfo
//       },
//       httpStatus.OK,
//       success_messages.VIN_DECODED
//     );

//   } catch (error) {
//     console.error("Error in uploadVINDecoder:", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VIN_DECODE_FAILED);
//   }
// };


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

