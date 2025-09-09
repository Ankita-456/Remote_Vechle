const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const { v4: uuidv4 } = require("uuid");
const assessmentDao = require("../../../dao/v1/user/assesmentDao");

// 1. Create Assessment
exports.createAssessment = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return errorResponse(res, "userId is required", 400);

    console.log("Creating assessment for userId:", userId);

    const token = uuidv4();
    const assessment = await assessmentDao.create({
      user_id: userId,
      session_token: token,
    });

    console.log("Assessment created:", assessment);
    return successResponse(res, "Assessment created successfully", {
      assessmentId: assessment._id,
      session_token: assessment.session_token,
      status: assessment.status,
      createdAt: assessment.createdAt,
    });
  } catch (err) {
    console.error("Controller Error - createAssessment:", err);
    return errorResponse(res, "Failed to create assessment", 500, err.message);
  }
};

// 2. Upload VIN
exports.uploadVIN = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    console.log("=====================>>>>>>>>>>>", assessmentId);

    if (!req.file) {
      return errorResponse(res, "VIN photo is required", 400);
    }

    const assessment = await assessmentDao.getById(assessmentId);
    if (!assessment) {
      return errorResponse(res, "Assessment not found", 404);
    }

    const fileName = req.file.filename;
    const vinPhotoUrl = `${req.protocol}://${req.get('host')}/uploads/${fileName}`;

    assessment.vin_photo_url = vinPhotoUrl;
    assessment.vin_text = req.body.vin_text || "";
    assessment.status = "in_progress";

    await assessmentDao.save(assessment); // optionally use DAO’s save function

    return successResponse(res, "VIN uploaded successfully", assessment, 200);
  } catch (err) {
    console.error(err);
    return errorResponse(res, "Failed to upload VIN", 500, err.message);
  }
};

// 3. Upload Vehicle Photos
exports.uploadVehiclePhotos = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    if (!req.files || req.files.length === 0) {
      return errorResponse(res, "No files uploaded", 400);
    }

    const assessment = await assessmentDao.getById(assessmentId);
    if (!assessment) return errorResponse(res, "Assessment not found", 404);

    req.files.forEach(file => {
      const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${file.filename}`;
      const alreadyExists = assessment.photos.some(photo => photo.image_url === imageUrl);

      if (!alreadyExists) {
        assessment.photos.push({
          type: req.body.type || "general",
          image_url: imageUrl,
        });
      }
    });

    await assessmentDao.save(assessment);
    return successResponse(res, "Photos uploaded", assessment);
  } catch (err) {
    console.error("Controller Error - uploadVehiclePhotos:", err);
    return errorResponse(res, "Upload failed", 500, err.message);
  }
};

// 4. Submit Signature
exports.submitSignature = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { signature } = req.body;
    if (!signature) return errorResponse(res, "Signature is required", 400);

    const assessment = await assessmentDao.getById(assessmentId);
    if (!assessment) return errorResponse(res, "Assessment not found", 404);

    assessment.signature = signature;
    await assessmentDao.save(assessment);

    return successResponse(res, "Signature submitted successfully", assessment);
  } catch (err) {
    console.error("Controller Error - submitSignature:", err);
    return errorResponse(res, "Error submitting signature", 500, err.message);
  }
};

// 5. Complete Assessment
exports.completeAssessment = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { rating } = req.body;

    const assessment = await assessmentDao.getById(assessmentId);
    if (!assessment) return errorResponse(res, "Assessment not found", 404);

    const allowedRatings = ["bad", "great", "regular"];
    if (rating && !allowedRatings.includes(rating)) {
      return errorResponse(res, "Invalid rating value", 400);
    }

    assessment.status = "completed";
    if (rating) assessment.rating = rating;

    await assessmentDao.save(assessment);
    return successResponse(res, "Assessment completed", assessment);
  } catch (err) {
    console.error("Controller Error - completeAssessment:", err);
    return errorResponse(res, "Error completing assessment", 500, err.message);
  }
};
