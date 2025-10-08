const httpStatus = require("http-status");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const success_messages = require("../../../helpers/success_messages");
const customerAssessmentDetailsDao = require("../../../dao/v1/user/customer_assessment_details");
const axios = require("axios");
const crypto = require("crypto");
const customerAssessmentDao = require('../../../dao/v1/insurance_admin/customer_assessment');
const error_messages = require("../../../helpers/error_messages");
const { default: mongoose } = require("mongoose");
const CONST_KEY = require("../../../utils/constantKey");

// Vin Details - uploded
exports.uploadVINDetails = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
    }
    if (!req.file) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_VIN_FILE);
    }

    // const vinImageUrl = `${req.protocol}://${req.get("host")}/uploads/vinImage/${req.file.filename}`;
    const vinImageUrl = `${process.env.BASE_URL}/vinImage/${req.file.filename}`;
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
        updatedAt: detail.updatedAt,
      },
      httpStatus.OK,
      success_messages.VIN_UPLODED
    );
  } catch (error) {
    console.error("Error in uploadVINDetails:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VIN_UPLOAD_FAILED, error_messages);
  }
};

// // UploadVINDecoder 
// exports.uploadVINDecoder = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;
//     if (!assessmentId) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
//     }

//     // existing record
//     let vinRecord = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessmentId });

//     if (!vinRecord) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.VEHICLE_NOT_FOUND_UPLOAD_VIN_IMAGES);
//     }

//     // Use VIN image from DB 
//     const vinImageUrl = vinRecord.vin_image;
//     if (!vinImageUrl) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VIN_IMAGE_REQUIRED);
//     }

//     console.log("Using VIN image from DB:", vinImageUrl);

//     // AI for VIN extraction 

//     // const aiUrl = process.env.VIN_AI_URL;
//     // const aiResponse = await axios.post(aiUrl, { id: assessmentId, image_url: vinImageUrl });
//     // console.log("AI Response:", aiResponse?.data);

//     // const vinNumber = aiResponse?.data?.VIN_NUMBER;
//     // if (!vinNumber) {
//     //   const msg = aiResponse?.data?.Message || error_messages.VIN_NUMBER_EXTRACTED;
//     //   return errorResponse(req, res, httpStatus.BAD_REQUEST, msg);
//     // }

//     // const vinUpper = vinNumber.toUpperCase();
//     // console.log("VIN Extracted by AI:", vinUpper);

//     // AI for VIN extraction 
//     const aiUrl = process.env.VIN_AI_URL;
//     const aiResponse = await axios.post(aiUrl, { id: assessmentId, image_url: vinImageUrl });
//     console.log("AI Response:", aiResponse?.data);

//     const vinNumberRaw = aiResponse?.data?.VIN_NUMBER;
//     const vinNumber = typeof vinNumberRaw === "string"
//       ? vinNumberRaw
//       : vinNumberRaw?.toString?.();

//     if (!vinNumber) {
//       const msg = aiResponse?.data?.Message || error_messages.VIN_NUMBER_EXTRACTED;
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, msg);
//     }

//     const vinUpper = vinNumber.toUpperCase();
//     console.log("VIN Extracted by AI:", vinUpper);

//     // Call VIN Decoder API 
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
//       const item = decodeArray.find(d => d.label.toLowerCase() === label.toLowerCase());
//       return item ? item.value : null;
//     };

//     const vehicleInfo = {
//       make: getValue("Make"),
//       model: getValue("Model"),
//       year: getValue("Model Year"),
//       engine: getValue("Engine Code"),
//       body: getValue("Body"),
//       color: getValue("Color"),
//       gearbox: getValue("Number of Gears")
//     };
//     console.log("Decoded Vehicle Info:", vehicleInfo);

//     //Save VIN number and decoded info 
//     vinRecord.vin_number = vinUpper;
//     vinRecord.decoded = vehicleInfo;
//     await vinRecord.save();

//     return successResponse(
//       req,
//       res,
//       { vin_image: vinImageUrl, vin_number: vinUpper, decoded: vehicleInfo },
//       httpStatus.OK,
//       success_messages.VIN_DECODED
//     );

//   } catch (error) {
//     console.error("Error in uploadVINDecoder:", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VIN_DECODE_FAILED, error);
//   }
// };

// Upload vehicle photos
exports.uploadAllVehicleImages = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(assessmentId)) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_ASSESSMENT_ID);
    }

    // const baseUrl = `${process.env.BASE_URL}/uploads/vehicleImage/`;
    const baseUrl = `${process.env.BASE_URL}/vehicleImage/`;
    const imageFields = [
      "front_image",
      "front_left_image",
      "rear_left_image",
      "front_right_image",
      "rear_right_image",
      "rear_image",
      "odo_image"
    ];

    const imageData = {};

    imageFields.forEach(field => {
      // Check if this field exists in req.files
      if (req.files && req.files[field] && req.files[field][0]) {
        imageData[field] = baseUrl + req.files[field][0].filename;
      }
    });

    const updatedDetail = await customerAssessmentDetailsDao.updateCustomerDetail({
      customer_assessment_id: new mongoose.Types.ObjectId(assessmentId),
      ...imageData
    });

    const responseData = {
      customer_assessment_id: updatedDetail.customer_assessment_id,
      ...imageFields.reduce((acc, field) => {
        acc[field] = updatedDetail[field] || null;
        return acc;
      }, {})
    };

    return successResponse(req, res, responseData, httpStatus.OK, success_messages.UPLOAD_VEHICLE_PHOTO);

  } catch (error) {
    console.error("uploadAllVehicleImages error:", error);
    return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VEHICLE_IMAGE_UPLOAD_FAILED);
  }
};

// Upload signature image
// exports.submitSignatureImage = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;

//     if (!req.file) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.SIGNATURE_REQUIRED);
//     }

//     const signatureUrl = `${req.protocol}://${req.get('host')}/uploads/signatures/${req.file.filename}`;

//     const assessmentDetail = await customerAssessmentDetailsDao.findOneByAssessmentId(assessmentId);

//     if (!assessmentDetail) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_DETAIL_NOT_FOUND);
//     }

//     // Update signature image and status
//     assessmentDetail.signature_image = signatureUrl;
//     assessmentDetail.status = CONST_KEY.STATUS.SUBMITTED; // status = 7
//     await assessmentDetail.save();

//     return successResponse(
//       req,
//       res,
//       {
//         _id: assessmentDetail._id,
//         customer_assessment_id: assessmentDetail.customer_assessment_id,
//         signature_image: assessmentDetail.signature_image,
//         status: assessmentDetail.status,
//         createdAt: assessmentDetail.createdAt,
//         updatedAt: assessmentDetail.updatedAt
//       },
//       200,
//       success_messages.SIGNATURE_UPLOADED
//     );

//   } catch (error) {
//     console.error("Error - submitSignatureImage:", error);
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       error_messages.SIGNATURE_FAILED
//     );
//   }
// };

exports.submitSignatureImage = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    if (!req.file) return errorResponse(req, res, httpStatus.BAD_REQUEST, "Signature required");

    const BASE_URL = process.env.BASE_URL || `${req.protocol}://${req.get("host")}`;
    const signatureUrl = `${BASE_URL}/signatureImage/${req.file.filename}`;

    const detail = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessmentId });
    if (!detail) return errorResponse(req, res, httpStatus.NOT_FOUND, "Assessment details not found");

    // Update signature and mark as submitted
    detail.signature_image = signatureUrl;
    detail.status = CONST_KEY.STATUS.SUBMITTED; // 7
    await detail.save();

    // Update main assessment status too
    const assessment = await customerAssessmentDao.getById(assessmentId);
    if (assessment) {
      assessment.status = CONST_KEY.STATUS.SUBMITTED; // 7
      await assessment.save();
    }

    return successResponse(req, res, detail, httpStatus.OK, "Signature uploaded, assessment submitted");
  } catch (error) {
    console.error(error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Signature upload failed");
  }
};

// update- lanuage
exports.updatePreferredLanguage = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { preferred_language } = req.body;

    if (!assessmentId || !preferred_language) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
    }

    // Check if details record exists
    let details = await customerAssessmentDetailsDao.getByAssessmentId(assessmentId);

    // Create if not exists
    if (!details) {
      const assessment = await customerAssessmentDao.getById(assessmentId);
      if (!assessment) return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);

      details = await customerAssessmentDetailsDao.create({
        user_id: assessment.user_id,
        customer_assessment_id: assessment._id,
        preferred_language: preferred_language, // initial language
      });

      return successResponse(req, res, details, httpStatus.OK, success_messages.LANGUAGE_ADDED_CUSTOMMER_DETAILS);
    }

    // Update existing details
    const updatedDetails = await customerAssessmentDetailsDao.updateByAssessmentId(assessmentId, { preferred_language });

    return successResponse(req, res, updatedDetails, httpStatus.OK, success_messages.PREFERRED_LANGUAGE_UPDATED);
  } catch (error) {
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.PREFERRED_LANGUAGE_UPDATE_FAILED);
  }
};

// ----------------- TERMS APIs ------------------

// Accept terms & update in details
exports.acceptTerms = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    let details = await customerAssessmentDetailsDao.getByAssessmentId(assessmentId);
    if (!details) {
      // If details missing, create it first
      const assessment = await customerAssessmentDao.getById(assessmentId);
      if (!assessment) return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);

      details = await customerAssessmentDetailsDao.create({
        user_id: assessment.user_id,
        customer_assessment_id: assessment._id,
        terms_accepted: true,
        terms_accepted_at: new Date(),
      });

      return successResponse(req, res, details, httpStatus.OK, success_messages.TERMS_ACCEPTED);
    }

    // Update existing details
    const updatedDetails = await customerAssessmentDetailsDao.updateByAssessmentId(assessmentId, {
      terms_accepted: true,
      terms_accepted_at: new Date(),
    });

    return successResponse(req, res, updatedDetails, httpStatus.OK, success_messages.TERMS_ACCEPTED);
  } catch (error) {
    console.error("Error accepting terms:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TERMS_ACCEPT_FAILED);
  }
};

// Get terms & conditions status
exports.getTermsAndConditions = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    const details = await customerAssessmentDetailsDao.getByAssessmentId(assessmentId);
    if (!details) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_ID_REQUIRED);
    }

    return successResponse(
      req,
      res,
      {
        assessmentId: details.customer_assessment_id,
        terms_accepted: details.terms_accepted || false,
        terms_accepted_at: details.terms_accepted_at || null,
      },
      httpStatus.OK,
      success_messages.TERMS_ACCEPTED
    );
  } catch (error) {
    console.error("Error fetching terms status:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TERMS_ACCEPT_FAILED);
  }
};

// ----------------- VIN INSTRUCTION APIs ------------------

// Create VIN instruction (stored in CustomerAssessmentDetails)
exports.createVinInstruction = async (req, res) => {
  try {
    console.log("======== createVinInstruction called ========");

    const { assessmentId } = req.params;
    const { title, description, latitude, longitude } = req.body;
    console.log("Request body:", req.body);

    // Validation
    if (!assessmentId || !title || !description) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_ID_REQUIRED);
    }

    if (!req.files || req.files.length === 0) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VIN_IMAGE_REQUIRED);
    }

    const image = `${req.protocol}://${req.get("host")}/uploads/vinInstruction/${req.files[0].filename}`;
    console.log("Uploaded image:", image);

    let details = await customerAssessmentDetailsDao.getByAssessmentId(assessmentId);
    if (!details) {
      const assessment = await customerAssessmentDao.getById(assessmentId);
      if (!assessment) return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);

      details = await customerAssessmentDetailsDao.create({
        user_id: assessment.user_id,
        customer_assessment_id: assessment._id,
        title,
        description,
        image,
        location_coordinates: {
          latitude: latitude ? Number(latitude) : undefined,
          longitude: longitude ? Number(longitude) : undefined,
        },
      });

      console.log("Created new details:", details);
      return successResponse(req, res, details, httpStatus.CREATED, success_messages.RECORD_ADDED);
    }

    // If details exist, update the existing record
    details.title = title;
    details.description = description;
    details.image = image;
    details.location_coordinates = {
      latitude: latitude ? Number(latitude) : details.location_coordinates?.latitude,
      longitude: longitude ? Number(longitude) : details.location_coordinates?.longitude,
    };

    await details.save();

    console.log("Updated details after adding VIN instruction:", JSON.stringify(details, null, 2));
    return successResponse(req, res, details, httpStatus.CREATED, success_messages.VIN_INSTRUCTION_CREATED);

  } catch (error) {
    console.error("Error creating VIN instruction:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VIN_INSTRUCTION_FAILED);
  }
};

// Get all VIN instructions
exports.getVinInstructions = async (req, res) => {
  try {
    const instructions = await customerAssessmentDetailsDao.findAllVinInstructions();

    if (!instructions || instructions.length === 0) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
    }

    return successResponse(req, res, instructions, httpStatus.OK, success_messages.VIN_INSTRUCTION_FETCH);
  } catch (error) {
    console.error("Error fetching VIN instructions:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VIN_INSTRUCTION_FAILED);
  }
};

//update permission
exports.updatePermissions = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { location_permission, camera_permission, location_coordinates } = req.body;

    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "Invalid assessment ID");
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

    // Find and update in CustomerAssessmentDetails
    const updatedDetails = await customerAssessmentDetailsDao.updateByAssessmentId(assessmentId, updateData);

    if (!updatedDetails) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
    }

    return successResponse(req, res, updatedDetails, httpStatus.OK, success_messages.PERMISSIONS_UPDATED);
  } catch (error) {
    console.error("Error updating permissions:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.PERMISSIONS_UPDATE_FAILED);
  }
};

// Submit reviews
exports.submitReview = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { review, rating } = req.body;

    // Validate input
    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_ASSESSMENT_ID);
    }
    if (!review || typeof review !== "string") {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REVIEW_REQUIRED);
    }
    if (!rating || isNaN(rating) || rating < 1 || rating > 5) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.RATING_INVALID);
    }

    // Check assessment details exist
    let assessmentDetails = await customerAssessmentDetailsDao.getByAssessmentId(assessmentId);
    if (!assessmentDetails) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    // Update review + rating
    const updatedDetails = await customerAssessmentDetailsDao.updateByAssessmentId(assessmentId, {
      review,
      rating: Number(rating),
      status: 5,
    });

    // Prepare response
    const responseData = {
      _id: updatedDetails._id,
      review: updatedDetails.review,
      rating: updatedDetails.rating,
      status: updatedDetails.status,
    };

    return successResponse(req, res, responseData, httpStatus.OK, success_messages.REVIEW_SUBMITTED);

  } catch (error) {
    console.error("Error - submitReview:", error.message);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.REVIEW_SUBMIT_FAILED,
      error
    );
  }
};


/*------------------------------------Damage Detection API------------------------------------*/
// exports.detectVehicleDamage = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;
//     if (!assessmentId) {
//       console.log(" assessmentId missing in params");
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
//     }
//     console.log(" assessmentID:", assessmentId);

//     // Vehicle record fetch
//     const vehicleRecord = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessmentId });
//     if (!vehicleRecord) {
//       console.log("No vehicle record found for assessmentId:", assessmentId);
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
//     }
//     console.log("vehicleRecord found:", vehicleRecord._id);

//     // Image fields
//     const imageFields = [
//       "front_image",
//       "front_left_image",
//       "rear_left_image",
//       "front_right_image",
//       "rear_right_image",
//       "rear_image"
//     ];
//     console.log(" imageFields:", imageFields);

//     // Payload
//     const imagesPayload = imageFields
//       .filter(field => vehicleRecord[field])
//       .map(field => ({
//         image_url: vehicleRecord[field],
//         side_of_image: field,
//         id: assessmentId
//       }));

//     console.log("imagesPayload prepared:", JSON.stringify(imagesPayload, null, 2));

//     if (imagesPayload.length === 0) {
//       console.log(" No images found in record");
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.DAMAGE_DETECTION_NOT_FOUND);
//     }

//     // Send to AI
//     const aiUrl = "https://python.remotevehicle.quytech.in/analyze-damage";
//     console.log(" Sending payload to AI:", aiUrl);

//     const aiResponse = await axios.post(aiUrl, {
//       assessment_id: assessmentId,
//       images: imagesPayload
//     });
//     console.log(" AI response received:", aiResponse.data);
//     console.log(" AI response received:==============574", aiResponse);
//     // AI response
//     const aiResults = aiResponse.data.results;

//     const formattedResults = aiResults.map(item => ({
//       // image_url: item.image_url,
//       side_of_image: item.side_of_image,
//       annotated_image_url: item.annotated_image_url,
//       user_id: item.user_id || assessmentId,
//       overlaps: item.overlaps || [],
//       message: item.message || null
//     }));

//     // Save to DB
//     vehicleRecord.damage_analysis = formattedResults;
//     await vehicleRecord.save();

//     console.log("Saved to DB:", formattedResults);
//     console.log("AI data saved to DB");

//     return successResponse(req, res, aiResponse.data, httpStatus.OK, success_messages.DAMAGE_ANALYSIS_DONE);

//   } catch (error) {
//     if (error.response) {
//       console.error("AI Error Response:", error.response.data);
//     } else {
//       console.error("detectVehicleDamage error:", error.message);
//     }
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.DAMAGE_ANALYSIS_FAILED, error);
//   }
// };
