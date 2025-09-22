const httpStatus = require('http-status');
const customerAssessmentDao = require('../../../dao/v1/user/customer_assessment');
const { successResponse, errorResponse } = require('../../../utils/apiResponse');
const successMessages = require('../../../helpers/success_messages');
const crypto = require("crypto");
const axios = require("axios");
const success_messages = require('../../../helpers/success_messages');
const error_messages = require('../../../helpers/error_messages');

// Create assessment & send SMS link
exports.sendAssessmentLink = async (req, res) => {
  try {
    const {
      insurance_admin_id,
      customer_name,
      customer_phone,
      customer_email,
      policy_number,
      preferred_language
    } = req.body;

    const token = crypto.randomBytes(16).toString("hex");
    const link = `https://yourapp.com/assessment/${token}`;

    const newAssessment = await customerAssessmentDao.create({
      insurance_admin_id,
      customer_name,
      customer_phone,
      customer_email,
      policy_number,
      preferred_language,
      shared_link: link,
      status: "Pending",
    });

    const smsUrl = `https://websms.com.cy/api/send-sm?to=${customer_phone}&from=${process.env.WEBSMS_SENDER}&key=${process.env.WEBSMS_API_KEY}&encoding=GSM&message=${encodeURIComponent(
      `Hello ${customer_name}, please complete your vehicle assessment here: ${link}`
    )}`;

    await axios.get(smsUrl);
    return successResponse(
      req,
      res,
      newAssessment,
      200,
      success_messages.ASSESSMENT_CREATED
    );

  } catch (error) {
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_LINK_FAILED,
      error_messages
    );
  }
};

// updated-preferred language
exports.updatePreferredLanguage = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { preferred_language } = req.body;

    const allowedLanguages = ["English", "Greek", "Russian", "Hebrew"];

    // Validation: required check
    if (!preferred_language) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_messages.PREFERRED_LANGUAGE_REQUIRED
      );
    }

    // Validation: value check
    if (!allowedLanguages.includes(preferred_language)) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_messages.PREFERRED_LANGUAGE_INVALID(allowedLanguages)
      );
    }

    // Update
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
    const { page, limit, sortBy, sortOrder, search } = req.query;
    const result = await customerAssessmentDao.getAll({
      page,
      limit,
      sortBy,
      sortOrder,
      search,
    });

    return successResponse(req, res, result, 200, success_messages.ASSESSMENT_LIST);
  } catch (error) {
    return errorResponse(req, res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FETCH_FAILED,
      error_messages
    );
  }
};

// Get assessment by ID
exports.getAssessmentById = async (req, res) => {
  try {
    const { id } = req.params;
    const assessment = await customerAssessmentDao.getById(id);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    return successResponse(req, res, assessment, 200, success_messages.ASSESSMENT_DETAIL);
  } catch (error) {
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_FETCH_FAILED, error_messages);
  }
};

// Get assessments by status
exports.getAssessmentsByStatus = async (req, res) => {
  try {
    const { assessment_status } = req.body;

    if (!assessment_status) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_STATUS_REQUIRED);
    }
    // Only allow valid statuses (enum validation)
    const validStatuses = ["Pending_Assessment", "Completed_Assessment", "All_Assessment"];
    if (!validStatuses.includes(assessment_status)) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_ACTION_INVLID);
    }
    const assessments = await customerAssessmentDao.getByStatusDirect(assessment_status);
    if (!assessments || assessments.length === 0) {
      return errorResponse(req, res, 404, `No assessments found with assessment_status: ${assessment_status}`);
    }
    return successResponse(
      req,
      res,
      assessments,
      200,
      success_messages.ASSESSMENT_STATUS_FETCH
    );

  } catch (error) {
    console.error("ERROR fetching assessments by status:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_FETCH_FAILED, error_messages);
  }
};

// Update- pending assessment
exports.updatePendingAssessmentAction = async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body;

    const updatedAssessment = await customerAssessmentDao.updateAssessmentAction(id, action);

    if (!updatedAssessment) {
      return errorResponse(req, res, 404, error_messages.ASSESSMENT_NOT_FOUND_INVALID_ACTION);
    }

    return successResponse(
      req,
      res,
      updatedAssessment,
      200,
      success_messages.ASSESSMENT_ACTION_UPDATED
    );
  } catch (error) {
    console.error("ERROR performing action on assessment:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_ACTION_FAILED, error_messages);
  }
};

// Post - flag for review
// exports.flagForReview = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { description } = req.body;

//     if (!description)
//       return errorResponse(req, res, 400, error_messages.DESCRIPTION_REQUIRED);

//     const updatedAssessment = await customerAssessmentDao.updateFlag(id, {
//       flag_status: true,
//       flag_description: description,
//     });

//     return successResponse(req, res, updatedAssessment, 200, success_messages.ASSESSMENT_FLAG_FOR_REVIEW);
//   } catch (error) {
//     console.error(error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.FAILED_TO_FLAG, error_messages);
//   }
// };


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
    assessment.assessment_status = "Completed_Assessment";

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