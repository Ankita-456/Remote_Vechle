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
const { console } = require('inspector');

// Create assessment & send SMS link

// exports.sendAssessmentLink = async (req, res) => {
//   try {
//     const { name, phone_number, email, policy_number, preferred_language } = req.body;
//     const adminId = req.insurance_admin?._id || null;

//     const assessmentExpiry = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

//     // Check if user exists by email OR phone OR name
//     let existingUser = await userDao.findByDetails(name, email, phone_number);

//     if (!existingUser) {
//       const userRole = await userDao.findRoleByName("User");
//       if (!userRole) {
//         return errorResponse(req, res, 400, error_messages.ROLE_NOT_FOUND);
//       }

//       existingUser = await userDao.create({
//         name,
//         email,
//         phone_number,
//         role_id: userRole._id,
//       });
//       console.log(`New user created: ${existingUser._id}`);
//     } else {
//       console.log(`Existing user found: ${existingUser._id}`);
//     }

//     // Create new assessment
//     let newAssessment = await customerAssessmentDao.create({
//       user_id: existingUser._id,
//       insurance_admin_id: adminId,
//       policy_number,
//       preferred_language,
//       status: "Pending",
//       expiresAt: assessmentExpiry,
//     });

//     const sharedLink = `${process.env.ASSESSMENT_BASE_URL}/${newAssessment._id}`;
//     newAssessment = await customerAssessmentDao.updateAssessment(newAssessment._id, { shared_link: sharedLink });

//     // Send SMS
//     const smsMessage = `Hello ${name}, please complete your vehicle assessment here: ${sharedLink}`;
//     const smsUrl = `${process.env.WEBSMS_BASE_URL}?to=${phone_number}&from=${process.env.WEBSMS_SENDER}&key=${process.env.WEBSMS_API_KEY}&encoding=GSM&message=${encodeURIComponent(smsMessage)}`;

//     await axios.get(smsUrl);

//     return successResponse(req, res, newAssessment, 200, success_messages.ASSESSMENT_CREATED);

//   } catch (error) {
//     console.error("Error in sendAssessmentLink:", error.message);
//     return errorResponse(req, res, 500, error_messages.ASSESSMENT_LINK_FAILED, error);
//   }
// };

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
      status: CONST_KEY.STATUS.ACTIVE,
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
    const { email, phone_number } = req.body;

    //  Check if user exists
    const existingUser = await userDao.findByDetails(email, phone_number);
    if (!existingUser) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        error_messages.CUSTOMER_DOESNOT_EXIST
      );
    }
    const latestAssessment = await customerAssessmentDao.findLatestByUserId(existingUser._id);
    if (!latestAssessment || !latestAssessment.shared_link) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        error_messages.NOT_EXIST_LINK
      );
    }

    //  Update expiry 
    if (latestAssessment.expiresAt < new Date()) {
      latestAssessment.expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
      await latestAssessment.save();
    }

    // Send SMS using the same link
    const smsUrl = `${process.env.WEBSMS_BASE_URL}?to=${phone_number}&from=${process.env.WEBSMS_SENDER}&key=${process.env.WEBSMS_API_KEY}&encoding=GSM&message=${encodeURIComponent(
      `Hello ${existingUser.name}, please complete your vehicle assessment here: ${latestAssessment.shared_link}`
    )}`;
    await axios.get(smsUrl);

    return successResponse(
      req,
      res,
      latestAssessment,
      200,
      success_messages.ASSESSMENT_RESEND_LINK
    );

  } catch (error) {
    console.error(error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_LINK_FAILED
    );
  }
};

// updated-preferred language
exports.updatePreferredLanguage = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { preferred_language } = req.body;

    // Validation: required check only
    if (!preferred_language) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_messages.PREFERRED_LANGUAGE_REQUIRED
      );
    }

    // Update via DAO
    const updatedAssessment = await customerAssessmentDao.updateById(
      assessmentId,
      { preferred_language }
    );
    if (!updatedAssessment) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        error_messages.ASSESSMENT_NOT_FOUND
      );
    }
    return successResponse(
      req,
      res,
      updatedAssessment,
      200,
      success_messages.PREFERRED_LANGUAGE_UPDATED
    );
  } catch (error) {
    console.error("Error updating preferred language:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.PREFERRED_LANGUAGE_UPDATE_FAILED,
      error_messages
    );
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


//Get- assessment-status
// exports.getAssessmentsByStatus = async (req, res) => {
//   try {
//     const { assessment_status } = req.body;

//     const assessments = await customerAssessmentDao.getByStatusDirect(assessment_status);

//     if (!assessments || assessments.length === 0) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
//     }

//     return successResponse(req, res, assessments, 200, success_messages.ASSESSMENT_STATUS_FETCH);

//   } catch (error) {
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_FETCH_FAILED);
//   }
// };


exports.getAssessmentsByStatus = async (req, res) => {
  try {
    const { page = 1, limit = 10, searchQuery = "", status } = req.query;
    console.log("------------------------------")
    // Default ACTIVE (1)
    let statusFilter = STATUS.ACTIVE;

    // If status passed → convert to number & validate with config
    if (status !== undefined) {
      const numericStatus = Number(status);
      const allowedStatuses = Object.values(STATUS);
      console.log("---------------------", allowedStatuses)
      if (allowedStatuses.includes(numericStatus)) {
        statusFilter = numericStatus;
      }
    }

    const assessments = await customerAssessmentDao.getByStatusDirect(
      statusFilter,
      page,
      limit,
      searchQuery
    );

    if (!assessments || assessments.data.length === 0) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, "not found");
    }

    return successResponse(
      req,
      res,
      assessments,
      httpStatus.OK,
      success_messages.ASSESSMENT_STATUS_FETCH
    );
  } catch (error) {
    console.error("Error fetching assessments:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FETCH_FAILED
    );
  }
};

exports.updateAssessmentAction = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { action } = req.body; // Accept / Reject

    if (!assessmentId || !action) {
      return errorResponse(req, res, 400,);
    }

    if (!["Accept", "Reject"].includes(action)) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_STATUS_REQUIRED);
    }

    // Find assessment first
    const assessment = await customerAssessmentDao.findById(assessmentId);

    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
    }

    // Check current status (Pending only allowed)
    if (assessment.status !== STATUS.PENDING) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.STATUS_PENDING_ALLOWED);
    }

    // Map action → new status
    let newStatus =
      action === "Accept" ? STATUS.ACCEPTED : STATUS.REJECTED;

    // Update status
    const updatedAssessment = await customerAssessmentDao.updateStatus(
      assessmentId,
      newStatus
    );

    return successResponse(
      req,
      res,
      updatedAssessment,
      200,
      success_messages.UPDATED_ACTION
    );
  } catch (error) {
    console.error("Error in updateAssessmentAction:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FAILED
    );
  }
};


exports.getAssessmentsByAction = async (req, res) => {
  try {
    const { action } = req.query; // Accept, Reject

    if (!action || !["Accept", "Reject"].includes(action)) {
      return errorResponse(req, res, 400, error_messages.VALID_ACTION_REQUIRED);
    }
    const assessments = await customerAssessmentDao.findByAction(action);

    return res.status(200).json({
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

// Submit reviews
exports.submitReview = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { review, rating } = req.body;

    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_ASSESSMENT_ID);
    }

    if (!review || typeof review !== "string") {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REVIEW_REQUIRED);
    }

    if (!rating || isNaN(rating) || rating < 1 || rating > 5) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.RATING_INVALID);
    }

    const assessment = await customerAssessmentDao.getById(assessmentId);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    assessment.review = review;
    assessment.rating = Number(rating);
    assessment.assessment_status = "Completed";

    await customerAssessmentDao.save(assessment);
    const responseData = {
      _id: assessment._id,
      customer_name: assessment.customer_name,
      review: assessment.review,
      rating: assessment.rating,
      assessment_status: assessment.assessment_status,
    };

    return successResponse(req, res, responseData, httpStatus.OK, success_messages.REVIEW_SUBMITTED);
  } catch (error) {
    console.error("Error - submitReview:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.REVIEW_SUBMIT_FAILED);
  }
};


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
},

  // Update permissions
  exports.updatePermissions = async (req, res) => {
    try {
      const { assessmentId } = req.params;
      const { location_permission, camera_permission, location_coordinates } = req.body;

      if (!assessmentId) {
        return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_ASSESSMENT_ID);
      }

      const updateData = {};
      if (typeof location_permission === "boolean") {
        updateData.location_permission = location_permission;
      }
      if (typeof camera_permission === "boolean") {
        updateData.camera_permission = camera_permission;
      }
      if (
        location_coordinates &&
        typeof location_coordinates.latitude === "number" &&
        typeof location_coordinates.longitude === "number"
      ) {
        updateData.location_coordinates = location_coordinates;
      }

      const updatedAssessment = await customerAssessmentDao.updateById(assessmentId, updateData);
      if (!updatedAssessment) {
        return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
      }
      return successResponse(req, res, updatedAssessment, 200, success_messages.PERMISSIONS_UPDATED);
    } catch (error) {
      console.error("Error updating permissions:", error);
      return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.PERMISSIONS_UPDATE_FAILED, error_messages);
    }
  };

// Accept Terms
exports.acceptTerms = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    const assessment = await customerAssessmentDao.findById(assessmentId);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    assessment.terms_accepted = true;
    assessment.terms_accepted_at = new Date();
    await assessment.save();

    return successResponse(req, res, assessment, 200, success_messages.TERMS_ACCEPTED);
  } catch (error) {
    console.error("Error accepting terms:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TERMS_ACCEPT_FAILED, error_messages);
  }
};

// GET - Check Terms & Conditions status
exports.getTermsAndConditions = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    const assessment = await customerAssessmentDao.findById(assessmentId);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    return successResponse(
      req,
      res,
      {
        assessmentId: assessment._id,
        terms_accepted: assessment.terms_accepted,
        terms_accepted_at: assessment.terms_accepted_at || null,
      },
      200,
      success_messages.TERMS_STATUS_FETCHED
    );
  } catch (error) {
    console.error("Error fetching terms status:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.TERMS_STATUS_FETCH_FAILED,
      error.message
    );
  }
};

// POST - Create VIN instructions with optional images
exports.createVinInstruction = async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title || !description) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VIN_INSTRUCTION_REQUIRED);
    }

    // Check if files uploaded
    if (!req.files || req.files.length === 0) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.IMAGES_REQUIRED);
    }
    const images = req.files
      .map(file => `${req.protocol}://${req.get("host")}/uploads/vinInstruction/${file.filename}`)
      .join(',');

    const instructionData = await customerAssessmentDao.create({
      title,
      description,
      images,
      createdAt: new Date(),
    });

    return successResponse(
      req,
      res,
      {
        _id: instructionData._id,
        title: instructionData.title,
        description: instructionData.description,
        images: instructionData.images,
        createdAt: instructionData.createdAt,
        updatedAt: instructionData.updatedAt,
      },
      httpStatus.CREATED,
      success_messages.VIN_INSTRUCTION_CREATED
    );

  } catch (error) {
    console.error("Error creating VIN instruction:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.VIN_INSTRUCTION_FAILED,
      error_messages
    );
  }
};

// GET - Fetch all VIN instructions
exports.getVinInstructions = async (req, res) => {
  try {
    // Fetch all instructions from DAO
    const instructions = await customerAssessmentDao.findAll();

    // If no instructions found
    if (!instructions || instructions.length === 0) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        "No VIN instructions found"
      );
    }

    // Success response
    return successResponse(
      req,
      res,
      instructions,
      200,
      success_messages.VIN_INSTRUCTION_FETCH
    );
  } catch (error) {
    console.error("Error fetching VIN instructions:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.VIN_INSTRUCTION_FAILED,
      error_messages
    );
  }
};