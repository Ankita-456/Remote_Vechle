const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const { v4: uuidv4 } = require("uuid");
const assessmentDao = require("../../../dao/v1/user/assesmentDao");
const httpStatus = require("http-status");
const success_messages = require("../../../helpers/success_messages");

// 1. Create Assessment
exports.createAssessment = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId)
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "userId is required");
    console.log("Creating assessment for userId:", userId);

    const token = uuidv4();
    const assessment = await assessmentDao.create({
      user_id: userId,
      session_token: token,
    });

    console.log("Assessment created:", assessment);
    return successResponse(req, res, assessment, 200, success_messages.ASSESSMENT_CREATED, {
      assessmentId: assessment._id,
      session_token: assessment.session_token,
      status: assessment.status,
      createdAt: assessment.createdAt,
    });
  } catch (err) {
    console.error("Controller Error - createAssessment:", err);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to create assessment", err.message);
  }
};

// 2. Upload VIN
exports.uploadVIN = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    if (!req.file) {
      return errorResponse(res, httpStatus.BAD_GATEWAY, "VIN is required");
    }

    const assessment = await assessmentDao.getById(assessmentId);
    if (!assessment) {
      return errorResponse(res, httpStatus.NOT_FOUND, "Assessment not found", 404);
    }

    const fileName = req.file.filename;
    const vinPhotoUrl = `${req.protocol}://${req.get('host')}/uploads/vinImage/${fileName}`;

    assessment.vin_photo_url = vinPhotoUrl;
    assessment.vin_text = req.body.vin_text || "";
    assessment.status = "in_progress";

    await assessmentDao.save(assessment); // optionally use DAO’s save function
    return successResponse(req, res, assessment, 200, success_messages.VIN_UPLODED);
  } catch (err) {
    console.error(err);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to create assessment", err.message);
  }
};

// 3. Upload Vehicle Photos
exports.uploadVehiclePhotos = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    if (!req.files || req.files.length === 0) {
      return errorResponse(res, httpStatus.BAD_GATEWAY, "No files uploaded", 400);
    }

    const assessment = await assessmentDao.getById(assessmentId);
    if (!assessment) return errorResponse(res, httpStatus.NOT_FOUND, "Assessment not found", 404);

    req.files.forEach(file => {
      const imageUrl = `${req.protocol}://${req.get('host')}/uploads/vehiicleImage/${file.filename}`;
      const alreadyExists = assessment.photos.some(photo => photo.image_url === imageUrl);

      if (!alreadyExists) {
        assessment.photos.push({
          type: req.body.type || "general",
          image_url: imageUrl,
        });
      }
    });

    await assessmentDao.save(assessment);
    return successResponse(req, res, assessment, 200, success_messages.UPLOAD_VEHICLE_PHOTO);
  } catch (err) {
    console.error("Controller Error - uploadVehiclePhotos:", err);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to create assessment", err.message);
  }
};

// 4. Submit Signature
exports.submitSignature = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { signature } = req.body;
    if (!signature) return errorResponse(res, httpStatus.BAD_REQUEST, "Signature is required", 400);

    const assessment = await assessmentDao.getById(assessmentId);
    if (!assessment) return errorResponse(res, httpStatus.NOT_FOUND, "Assessment not found", 404);

    assessment.signature = signature;
    await assessmentDao.save(assessment);

    return successResponse(req, res, assessment, 200, success_messages.SIGNATURE_CREATED);
  } catch (err) {
    console.error("Controller Error - submitSignature:", err);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to create assessment", err.message);
  }
};

// 5. Complete Assessment
exports.completeAssessment = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { rating } = req.body;

    const assessment = await assessmentDao.getById(assessmentId);
    if (!assessment) return errorResponse(res, httpStatus.NOT_FOUND, "Assessment not found", 404);

    const allowedRatings = ["bad", "great", "regular"];
    if (rating && !allowedRatings.includes(rating)) {
      return errorResponse(res, "Invalid rating value", 400);
    }

    assessment.status = "completed";
    if (rating) assessment.rating = rating;

    await assessmentDao.save(assessment);
    return successResponse(req, res, assessment, 200, success_messages.ASSESSMENT_COMPLETED);
  } catch (err) {
    console.error("Controller Error - completeAssessment:", err);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to create assessment", err.message);
  }
};