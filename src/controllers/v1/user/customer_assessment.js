const httpStatus = require('http-status');
const customerAssessmentDao = require('../../../dao/v1/user/customer_assessment');
const { successResponse, errorResponse } = require('../../../utils/apiResponse');
const successMessages = require('../../../helpers/success_messages');

// Create Assessment
exports.createAssessment = async (req, res) => {
  try {
    const {
      userId,shared_link,insurance_admin_id,assessment_status,policy_number,preferred_language,status} = req.body;

    // Validate required fields
    if (!userId || !shared_link || !insurance_admin_id || assessment_status == null || !policy_number || !preferred_language || status == null) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, 'Missing required fields');
    }

    // Create the assessment document
    const assessmentData = {
      user_id: userId,
      shared_link,
      insurance_admin_id,
      assessment_status,
      policy_number,
      preferred_language,
      status,
    };

    const assessment = await customerAssessmentDao.create(assessmentData);
    return successResponse(req, res, assessment, 201, successMessages.ASSESSMENT_CREATED, {
      assessmentId: assessment._id,
      createdAt: assessment.createdAt,
      status: assessment.status,
    });

  } catch (err) {
    console.error('Controller Error - createAssessment:', err);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, 'Failed to create assessment', err.message);
  }
};

//update-langauage
exports.updatePreferredLanguage = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { preferred_language } = req.body;

    if (!preferred_language) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "preferred_language is required");
    }

    const updatedAssessment = await customerAssessmentDao.updateById(assessmentId, { preferred_language });
    if (!updatedAssessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, "Assessment not found");
    }
    return successResponse(req, res, updatedAssessment, 200, successMessages.PREFERRED_LANGUAGE);
  } catch (err) {
    console.error("Error updating preferred language:", err);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to update preferred language", err.message);
  }
};

// Submit reviews
exports.submitReview = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { review, rating } = req.body;

    // Validate input
    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "Invalid assessmentId");
    }

    if (!review || typeof review !== 'string') {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "Review is required and must be a string");
    }

    if (!rating || isNaN(rating) || rating < 1 || rating > 5) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "Rating must be a number between 1 and 5");
    }

    const assessment = await customerAssessmentDao.getById(assessmentId);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, "Assessment not found");
    }

    // Update review and rating
    assessment.review = review;
    assessment.rating = Number(rating);
    assessment.assessment_status = 2; // Mark as completed if needed

    await customerAssessmentDao.save(assessment);
    return successResponse(req, res, assessment, 200, successMessages.REVIEW_SUBMITTED);
  } catch (err) {
    console.error("Error - submitReview:", err);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to submit review", err.message);
  }
};

// Update Permission
exports.updatePermissions = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { location_permission, camera_permission, location_coordinates } = req.body;

    if (!assessmentId) {
      return errorResponse(req, res, 400, "Invalid assessmentId");
    }
    const updateData = {};
    if (typeof location_permission === "boolean") {
      updateData.location_permission = location_permission;
    }

    if (typeof camera_permission === "boolean") {
      updateData.camera_permission = camera_permission;
    }

    if (location_coordinates &&
        typeof location_coordinates.latitude === "number" &&
        typeof location_coordinates.longitude === "number") {
      updateData.location_coordinates = location_coordinates;
    }

    const updatedAssessment = await customerAssessmentDao.updateById(assessmentId, updateData);

    if (!updatedAssessment) {
      return errorResponse(req, res, 404, "Assessment not found");
    }

    return successResponse(req, res, updatedAssessment, 200, "Permissions updated successfully");
  } catch (err) {
    console.error("Error updating permissions:", err);
    return errorResponse(req, res, 500, "Failed to update permissions", err.message);
  }
};
