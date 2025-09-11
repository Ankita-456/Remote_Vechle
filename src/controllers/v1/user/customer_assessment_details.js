const httpStatus = require("http-status");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const success_messages = require("../../../helpers/success_messages");
const customerAssessmentDetailsDao = require("../../../dao/v1/user/customer_assessment_details");

// Upload VIN details
exports.uploadVINDetails = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "Assessment ID is required in params");
    }
    if (!req.file) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "VIN image file is required");
    }
    const vinImageUrl = `${req.protocol}://${req.get('host')}/uploads/vinImage/${req.file.filename}`;

    // Only assessmentId and VIN image
    const detail = await customerAssessmentDetailsDao.create({
      customer_assessment_id: assessmentId,
      vin_image: vinImageUrl,
      status: 1
    });

    return successResponse(req, res, detail, 200, success_messages.VIN_UPLODED);
  } catch (err) {
    console.error("Error - uploadVINDetails:", err);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to upload VIN", err.message);
  }
};


// Upload vehicle photos
exports.uploadAllVehicleImages = async (req, res) => {
  try {
    const { detailId } = req.params;
    const detail = await customerAssessmentDetailsDao.getById(detailId);
    if (!detail) {
      return res.status(404).json({
        code: 404,
        success: false,
        message: "Assessment detail not found"
      });
    }

    const baseUrl = `${req.protocol}://${req.get("host")}/uploads/vehicleImage/`;
    const imageFields = [
      'front_image',
      'front_left_image',
      'rear_left_image',
      'front_right_image',
      'rear_right_image',
      'rear_image',
      'vin_image'
    ];

    const responseData = {};

    imageFields.forEach(field => {
      if (req.files[field]) {
        const fileUrl = baseUrl + req.files[field][0].filename;
        detail[field] = fileUrl;
        responseData[field] = fileUrl;
      } else {
        // agar image nahi bheji gayi to purana data ya null
        responseData[field] = detail[field] || null;
      }
    });

    await detail.save();
    return successResponse(req, res, responseData, 200, success_messages.UPLOAD_VEHICLE_PHOTO);
  } catch (err) {
    console.error("uploadAllVehicleImages error:", err);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to upload VIN", err.message);
  }
};

// Upload signature image
exports.submitSignatureImage = async (req, res) => {
  try {
    const { detailId } = req.params;

    if (!req.file) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "Signature image is required");
    }
    const signatureUrl = `${req.protocol}://${req.get('host')}/uploads/signatures/${req.file.filename}`;
    const detail = await customerAssessmentDetailsDao.getById(detailId);
    if (!detail) return errorResponse(req, res, httpStatus.NOT_FOUND, "Assessment detail not found");

    detail.signature_image = signatureUrl;
    await customerAssessmentDetailsDao.save(detail);

    return successResponse(req, res, detail, 200, success_messages.UPLOAD_VEHICLE_PHOTO);
  } catch (err) {
    console.error("Error - submitSignatureImage:", err);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to upload signature", err.message);
  }
};
