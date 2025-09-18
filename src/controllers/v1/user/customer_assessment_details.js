const httpStatus = require("http-status");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const success_messages = require("../../../helpers/success_messages");
const customerAssessmentDetailsDao = require("../../../dao/v1/user/customer_assessment_details");
const axios = require("axios");
const crypto = require("crypto");
const customerAssessmentDao = require('../../../dao/v1/user/customer_assessment');
const error_messages = require("../../../helpers/error_messages");

// Vin Details - uploded
// exports.uploadVINDetails = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;

//     if (!assessmentId) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
//     }
//     if (!req.file) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_VIN_FILE);
//     }
//     const vinImageUrl = `${req.protocol}://${req.get("host")}/uploads/vinImage/${req.file.filename}`;

//     const detail = await customerAssessmentDetailsDao.create({
//       customer_assessment_id: assessmentId,
//       vin_image: vinImageUrl,
//       status: 1,
//     });

//     return successResponse(
//       req,
//       res,
//       {
//         _id: detail._id,
//         customer_assessment_id: detail.customer_assessment_id,
//         vin_image: detail.vin_image,
//         status: detail.status,
//         createdAt: detail.createdAt,
//         updatedAt: detail.updatedAt,
//       },
//       httpStatus.OK,
//       success_messages.VIN_UPLODED
//     );
//   } catch (error) {
//     console.error("Error in uploadVINDetails:", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VIN_UPLOAD_FAILED, error_messages);
//   }
// };

// Post- UploadVINDecoder 
exports.uploadVINDecoder = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
    }

    if (!req.file) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_VIN_FILE);
    }

    // const vinImageUrl = `${req.protocol}://${req.get("host")}/uploads/vinImage/${req.file.filename}`;
    const vinImageUrl = process.env.AI_VIN_EXTRACT_URL; 
    console.log("------------vinImageUrl---------", vinImageUrl);

    // ---- AI VIN Extraction ----
    const aiUrl = process.env.VIN_AI_URL;
    const aiResponse = await axios.post(aiUrl, { id: assessmentId, image_url: vinImageUrl });
    console.log("==========aiResponse=========", aiResponse?.data);

    const vinNumber = aiResponse?.data?.VIN_NUMBER || null;
    if (!vinNumber) {
      const msg = aiResponse?.data?.Message || "VIN number could not be extracted by AI";
      return errorResponse(req, res, httpStatus.BAD_REQUEST, msg);
    }

    const vinUpper = vinNumber.toUpperCase();
    console.log("vinUpper----------->>>>>>", vinUpper);

    // ---- VIN Decoder API ----
    const apiKey = process.env.VINDECODER_API_KEY;
    const secretKey = process.env.VINDECODER_SECRET_KEY;
    const baseUrl = process.env.VINDECODER_BASE_URL;
    const id = "decode";

    const hash = crypto
      .createHash("sha1")
      .update(`${vinUpper}|${id}|${apiKey}|${secretKey}`)
      .digest("hex")
      .substring(0, 10);

    const vinDecoderUrl = `${baseUrl}/${apiKey}/${hash}/${id}/${vinUpper}.json`;
    console.log("vinDecoderUrl===========", vinDecoderUrl);

    const vinResp = await axios.get(vinDecoderUrl);
    const decodeArray = vinResp?.data?.decode || [];

    const getValue = (label) => {
      const item = decodeArray.find((d) => d.label.toLowerCase() === label.toLowerCase());
      return item ? item.value : null;
    };

    const vehicleInfo = {
      vin_number: vinUpper,
      make: getValue("Make"),
      model: getValue("Model"),
      year: getValue("Model Year"),
      engine: getValue("Engine Code"),
      body: getValue("Body"),
    };
    console.log("==============Vehicle Info============", vehicleInfo);

    // ---- Save to DB ----
    let vinRecord = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessmentId });
    if (vinRecord) {
      vinRecord.vin_number = vinUpper;
      vinRecord.vin_image = vinImageUrl;
      vinRecord.decoded = vehicleInfo;
      await vinRecord.save();
    } else {
      vinRecord = await customerAssessmentDetailsDao.create({
        customer_assessment_id: assessmentId,
        vin_number: vinUpper,
        vin_image: vinImageUrl,
        decoded: vehicleInfo,
        status: 1,
      });
    }

    return successResponse(
      req,
      res,
      { vin_image: vinImageUrl, vin_number: vinUpper, decoded: vehicleInfo },
      httpStatus.OK,
      success_messages.VIN_DECODED
    );
  } catch (error) {
    console.error("Error in uploadVINDecoder:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VIN_DECODE_FAILED, error);
  }
};

// Upload vehicle photos
exports.uploadAllVehicleImages = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    console.log("Received assessmentId:", assessmentId);

    const assessmentDetail = await customerAssessmentDetailsDao.findOneByAssessmentId({ assessment_id: assessmentId });
    if (!assessmentDetail) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    console.log("Assessment detail found:", assessmentDetail);
    const customerDetailId = assessmentDetail.customer_assessment_id;
    if (!customerDetailId) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.CUSTOMER_DETAI_ID_NOT_FOUND);
    }

    const customerDetail = await customerAssessmentDao.findById(customerDetailId);
    if (!customerDetail) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.CUSTOMER_DETAIL_NOT_FOUND);
    }

    const baseUrl = `${req.protocol}://${req.get("host")}/uploads/vehicleImage/`;
    const imageFields = [
      "front_image",
      "front_left_image",
      "rear_left_image",
      "front_right_image",
      "rear_right_image",
      "rear_image",
      "odo_image",
    ];

    const responseData = {};

    imageFields.forEach((field) => {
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

    return successResponse(req, res, responseData, httpStatus.OK, success_messages.UPLOAD_VEHICLE_PHOTO);
  } catch (error) {
    console.error("uploadAllVehicleImages error:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VEHICLE_IMAGE_UPLOAD_FAILED, error_messages);
  }
};

// Upload signature image
exports.submitSignatureImage = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    if (!req.file) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.SIGNATURE_REQUIRED);
    }

    const signatureUrl = `${req.protocol}://${req.get('host')}/uploads/signatures/${req.file.filename}`;

    const assessmentDetail = await customerAssessmentDetailsDao.findOneByAssessmentId(assessmentId);

    if (!assessmentDetail) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_DETAIL_NOT_FOUND);
    }

    // Update signature image
    assessmentDetail.signature_image = signatureUrl;
    await assessmentDetail.save();

    return successResponse(
      req,
      res,
      {
        _id: assessmentDetail._id,
        customer_assessment_id: assessmentDetail.customer_assessment_id,
        signature_image: assessmentDetail.signature_image,
        status: assessmentDetail.status,
        createdAt: assessmentDetail.createdAt,
        updatedAt: assessmentDetail.updatedAt
      },
      200,
      success_messages.SIGNATURE_UPLOADED
    );

  } catch (error) {
    console.error("Error - submitSignatureImage:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.SIGNATURE_FAILED,
      error_messages
    );
  }
};