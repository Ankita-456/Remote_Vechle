const httpStatus = require("http-status");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const success_messages = require("../../../helpers/success_messages");
const customerAssessmentDetailsDao = require("../../../dao/v1/user/customer_assessment_details");
const axios = require("axios");
const crypto = require("crypto");
const { extractVinFromImage } = require("../../../helpers/orcHelper");
const customerAssessmentDao = require('../../../dao/v1/user/customer_assessment');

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
    const vinImageUrl = `${req.protocol}://${req.get("host")}/uploads/vinImage/${req.file.filename}`;

    const detail = await customerAssessmentDetailsDao.create({
      customer_assessment_id: assessmentId,
      vin_image: vinImageUrl,
      status: 1,
    });

    return successResponse(
      req,
      res,
      {
        _id: detail._id,
        customer_assessment_id: detail.customer_assessment_id,
        vin_image: detail.vin_image,
        status: detail.status,
        createdAt: detail.createdAt,
        updatedAt: detail.updatedAt
      },
      200,
      success_messages.VIN_UPLODED
    );

  } catch (err) {
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      "Failed to upload VIN",
      err.message
    );
  }
};

// exports.uploadVINDetails = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;

//     if (!assessmentId) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, "Assessment ID is required in params");
//     }
//     if (!req.file) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, "VIN image file is required");
//     }

//     const imagePath = req.file.path;
//     const vinImageUrl = `${req.protocol}://${req.get("host")}/uploads/vinImage/${req.file.filename}`;

//     const vinNumber = await extractVinFromImage(imagePath);
//     if (!vinNumber) {
//       return res.status(400).json({ error: "Could not detect VIN number" });
//     }
//     console.log("Detected VIN:", vinNumber);

//     const detail = await customerAssessmentDetailsDao.create({
//       customer_assessment_id: assessmentId,
//       vin_number: vinNumber,
//       vin_image: vinImageUrl,
//       status: 1,
//     });
//     return successResponse(req, res, {
//       _id: detail._id,
//       customer_assessment_id: detail.customer_assessment_id,
//       vin_number: detail.vin_number,
//       vin_image: detail.vin_image,
//       status: detail.status,
//       createdAt: detail.createdAt,
//       updatedAt: detail.updatedAt
//     }, 200, success_messages.VIN_UPLODED);

//   } catch (err) {
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       "Failed to upload VIN",
//       err.message
//     );
//   }
// };

//  Decode VIN and save
exports.vinDecoder = async (req, res) => {
  try {
    const { vin_number, assessmentId, vin_image } = req.body;

    if (!vin_number)
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "Vin_Number is required");

    if (!assessmentId)
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "AssessmentId is required");

    const vinUpper = vin_number.toUpperCase();

    const apiKey = process.env.VINDECODER_API_KEY;
    const secretKey = process.env.VINDECODER_SECRET_KEY;
    const prefix = "https://api.vindecoder.eu/3.2";
    const id = "decode";

    const hash = crypto.createHash("sha1").update(`${vinUpper}|${id}|${apiKey}|${secretKey}`)
      .digest("hex").substring(0, 10);

    const url = `${prefix}/${apiKey}/${hash}/${id}/${vinUpper}.json`;

    const resp = await axios.get(url);
    const data = resp.data;

    const vehicleInfo = {
      vin_number: vinUpper,
      make: data.make || data.data?.make || null,
      model: data.model || data.data?.model || null,
      year: data.year || data.data?.year || null,
      engine: data.engine || data.data?.engine || null,
      body: data.body || data.data?.body || null,
    };

    const existing = await customerAssessmentDetailsDao.findOne({ vin_number: vinUpper, customer_assessment_id: assessmentId });
    let vinDoc;

    if (existing) {
      existing.decoded = vehicleInfo;
      existing.vin_image = vin_image;
      await existing.save();
      vinDoc = existing;
    } else {
      vinDoc = await customerAssessmentDetailsDao.create({
        vin_number: vinUpper,
        decoded: vehicleInfo,
        vin_image,
        customer_assessment_id: assessmentId,
      });
    }
    return successResponse(req, res, vehicleInfo, 200, vinDoc._id, "VIN decoded and saved");
  } catch (err) {
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to upload VIN", err.message);
  }
};

// Upload vehicle photos
exports.uploadAllVehicleImages = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    console.log("Received assessmentId:", assessmentId);
    const assessmentDetail = await customerAssessmentDetailsDao.findOneByAssessmentId({ assessment_id: assessmentId });
    if (!assessmentDetail) {
      return res.status(404).json({
        code: 404,
        success: false,
        message: "Assessment detail not found"
      });
    }

    console.log("Assessment detail found:", assessmentDetail);
    const customerDetailId = assessmentDetail.customer_assessment_id;
    if (!customerDetailId) {
      return res.status(404).json({
        code: 404,
        success: false,
        message: "Related customer detail not found"
      });
    }
    const customerDetail = await customerAssessmentDao.findById(customerDetailId);
    if (!customerDetail) {
      return res.status(404).json({
        code: 404,
        success: false,
        message: "Customer detail not found"
      });
    }
    const baseUrl = `${req.protocol}://${req.get("host")}/uploads/vehicleImage/`;
    const imageFields = [
      "front_image",
      "front_left_image",
      "rear_left_image",
      "front_right_image",
      "rear_right_image",
      "rear_image",
      "odo_image"
    ];

    const responseData = {};

    imageFields.forEach(field => {
      if (req.files && req.files[field]) {
        const fileUrl = baseUrl + req.files[field][0].filename;
        customerDetail[field] = fileUrl;
        responseData[field] = fileUrl;
      } else {
        responseData[field] = customerDetail[field] || null;
      }
    });

    await customerDetail.save();
    console.log("Updated customer detail:", customerDetail);

    return successResponse(
      req,
      res,
      responseData,
      200,
      success_messages.UPLOAD_VEHICLE_PHOTO
    );

  } catch (err) {
    console.error("uploadAllVehicleImages error:", err);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      "Failed to upload vehicle images",
      err.message
    );
  }
};

// Upload signature image
exports.submitSignatureImage = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    if (!req.file) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "Signature image is required");
    }

    const signatureUrl = `${req.protocol}://${req.get('host')}/uploads/signatures/${req.file.filename}`;

    const assessmentDetail = await customerAssessmentDetailsDao.findOneByAssessmentId(assessmentId);

    if (!assessmentDetail) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, "Assessment detail not found");
    }

    // Update signature image
    assessmentDetail.signature_image = signatureUrl;
    await assessmentDetail.save(); 

    return successResponse(req, res, assessmentDetail, 200, success_messages.UPLOAD_VEHICLE_PHOTO);

  } catch (err) {
    console.error("Error - submitSignatureImage:", err);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to upload signature", err.message);
  }
};