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
const userDao = require("../../../dao/v1/user/userDao");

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

//     // const vinImageUrl = `${req.protocol}://${req.get("host")}/uploads/vinImage/${req.file.filename}`;
//     const vinImageUrl = `${process.env.BASE_URL}/vinImage/${req.file.filename}`;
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


// Upload vehicle photos
// exports.uploadAllVehicleImages = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;

//     if (!mongoose.Types.ObjectId.isValid(assessmentId)) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_ASSESSMENT_ID);
//     }

//     // const baseUrl = `${process.env.BASE_URL}/uploads/vehicleImage/`;
//     const baseUrl = `${process.env.BASE_URL}/vehicleImage/`;
//     const imageFields = [
//       "front_image",
//       "front_left_image",
//       "rear_left_image",
//       "front_right_image",
//       "rear_right_image",
//       "rear_image",
//       "odo_image"
//     ];

//     const imageData = {};

//     imageFields.forEach(field => {
//       // Check if this field exists in req.files
//       if (req.files && req.files[field] && req.files[field][0]) {
//         imageData[field] = baseUrl + req.files[field][0].filename;
//       }
//     });

//     const updatedDetail = await customerAssessmentDetailsDao.updateCustomerDetail({
//       customer_assessment_id: new mongoose.Types.ObjectId(assessmentId),
//       ...imageData
//     });

//     const responseData = {
//       customer_assessment_id: updatedDetail.customer_assessment_id,
//       ...imageFields.reduce((acc, field) => {
//         acc[field] = updatedDetail[field] || null;
//         return acc;
//       }, {})
//     };

//     return successResponse(req, res, responseData, httpStatus.OK, success_messages.UPLOAD_VEHICLE_PHOTO);

//   } catch (error) {
//     console.error("uploadAllVehicleImages error:", error);
//     return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VEHICLE_IMAGE_UPLOAD_FAILED);
//   }
// };

// Upload signature image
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

    // Ensure location_coordinates key always present
    const formattedData = instructions.map(item => ({
      ...item._doc,
      location_coordinates: {
        latitude: item.location_coordinates?.latitude ?? null,
        longitude: item.location_coordinates?.longitude ?? null,
      }
    }));

    return successResponse(
      req,
      res,
      formattedData,
      httpStatus.OK,
      success_messages.VIN_INSTRUCTION_FETCH
    );

  } catch (error) {
    console.error("Error fetching VIN instructions:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.VIN_INSTRUCTION_FAILED
    );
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

// customer fetch details
exports.getAssessmentById = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    console.log("Fetching assessmentId:", assessmentId);

    // Fetch assessment by ID
    const assessment = await customerAssessmentDetailsDao.getByAssessmentId(assessmentId);
    // console.log("Assessment fetched:", assessment);

    if (!assessment) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        error_messages.ASSESSMENT_NOT_FOUND
      );
    }

    // Fetch user details
    const user = await userDao.getById(assessment.user_id);
    if (!user) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        error_messages.NOT_FOUND
      );
    }

    // Determine assessment status using config constants
    let assessmentStatus = CONST_KEY.STATUS.PENDING;

    if (assessment.review && assessment.review.trim() !== "") {
      assessmentStatus = CONST_KEY.STATUS.COMPLETED;
    }

    // Check shared link expiry
    if (assessment.shared_link && assessment.expiresAt) {
      const now = new Date();
      const expiresAt = new Date(assessment.expiresAt);

      if (now.getTime() > expiresAt.getTime()) {
        assessmentStatus = CONST_KEY.STATUS.EXPIRED;
      }
    }
    return successResponse(
      req,
      res,
      {
        ...assessment.toObject(),
        assessment_status: assessmentStatus,
        user: {
          name: user.name,
          email: user.email,
          status: user.status,
        },
      },
      httpStatus.OK,
      success_messages.ASSESSMENT_DETAIL
    );

  } catch (error) {
    console.error("Error in getAssessmentById:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FETCH_FAILED,
      error
    );
  }
};

//assessment- damageDetect
exports.detectVehicleDamage = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    // Validate Assessment ID
    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
    }

    // Check assessment exists
    const assessmentRecord = await customerAssessmentDao.getById(assessmentId);
    if (!assessmentRecord) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    // Fetch vehicle details from customerAssessmentDetails
    const vehicleRecord = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessmentId });
    if (!vehicleRecord) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.VEHICLE_DETAILS_NOT_FOUND);
    }

    const imageFields = [
      "front_image",
      "front_left_image",
      "rear_left_image",
      "front_right_image",
      "rear_right_image",
      "rear_image"
    ];

    // Prepare image payload for AI
    const imagesPayload = imageFields
      .filter(field => vehicleRecord[field])
      .map(field => ({
        image_url: vehicleRecord[field],
        side_of_image: field,
        id: assessmentId
      }));

    if (imagesPayload.length === 0) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.DAMAGE_DETECTION_NOT_FOUND);
    }

    // Send to AI
    const aiUrl = "https://python.remotevehicle.quytech.in/analyze-damage";
    const aiResponse = await axios.post(aiUrl, {
      assessment_id: assessmentId,
      images: imagesPayload
    });

    const aiResults = aiResponse?.data?.results || [];

    const formattedResults = aiResults.map(item => ({
      side_of_image: item.side_of_image,
      annotated_image_url: item.annotated_image_url,
      user_id: item.user_id || assessmentId,
      overlaps: item.overlaps || [],
      message: item.message || null
    }));

    // Save results in customerAssessmentDetails table
    const updatePayload = { damage_analysis: formattedResults };
    await customerAssessmentDetailsDao.updateByAssessmentId(assessmentId, updatePayload);

    return successResponse(
      req,
      res,
      aiResponse.data,
      httpStatus.OK,
      success_messages.DAMAGE_ANALYSIS_DONE
    );

  } catch (error) {
    if (error.response) {
      console.error("AI Error Response:", error.response.data);
    } else {
      console.error("detectVehicleDamage error:", error.message);
    }

    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.DAMAGE_ANALYSIS_FAILED, error);
  }
};

exports.uploadVINDecoder = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    // Validate Assessment ID
    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
    }

    // Check assessment exists
    const assessment = await customerAssessmentDao.getById(assessmentId);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    // Fetch VIN image from customerAssessmentDetails
    const vinDetail = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessmentId });
    if (!vinDetail) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.VEHICLE_NOT_FOUND_UPLOAD_VIN_IMAGES);
    }

    const vinImageUrl = vinDetail.vin_image;
    if (!vinImageUrl) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VIN_IMAGE_REQUIRED);
    }

    console.log("Using VIN image from DB:", vinImageUrl);
    const aiUrl = process.env.VIN_AI_URL;

    // ---------------- Call AI VIN Extraction ----------------
    let aiResponse;
    try {
      aiResponse = await axios.post(aiUrl, { id: assessmentId, image_url: vinImageUrl });
    } catch (aiError) {
      const aiMsg = aiError?.response?.data?.message || aiError.message || "AI VIN extraction failed";
      console.error("AI VIN Extraction Error:", aiMsg);

      return successResponse(
        req,
        res,
        {
          assessment_id: assessmentId,
          vin_image: vinImageUrl,
          vin_number: null,
          decoded: null
        },
        httpStatus.OK,
        aiMsg
      );
    }

    const vinNumberRaw = aiResponse?.data?.VIN_NUMBER;
    const vinNumber = typeof vinNumberRaw === "string" ? vinNumberRaw : vinNumberRaw?.toString?.();

    if (!vinNumber) {
      const aiMsg = aiResponse?.data?.message || "VIN number could not be extracted.";
      console.warn("AI VIN extraction message:", aiMsg);

      return successResponse(
        req,
        res,
        {
          assessment_id: assessmentId,
          vin_image: vinImageUrl,
          vin_number: null,
          decoded: null
        },
        httpStatus.OK,
        aiMsg
      );
    }

    const vinUpper = vinNumber.toUpperCase();
    console.log("VIN Extracted by AI:", vinUpper);

    // ---------------- VIN DECODER API ----------------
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
    console.log("VIN Decoder URL:", vinDecoderUrl);

    const vinResp = await axios.get(vinDecoderUrl);
    const decodeArray = vinResp?.data?.decode || [];

    const getValue = (label) => {
      const item = decodeArray.find((d) => d.label.toLowerCase() === label.toLowerCase());
      return item ? item.value : null;
    };

    const vehicleInfo = {
      make: getValue("Make"),
      model: getValue("Model"),
      year: getValue("Model Year"),
      engine: getValue("Engine Code"),
      body: getValue("Body"),
      color: getValue("Color"),
      gearbox: getValue("Number of Gears"),
    };

    console.log("Decoded Vehicle Info:", vehicleInfo);

    // ---------------- Save to customerAssessmentDetails ----------------
    const updatePayload = {
      vin_number: vinUpper,
      decoded: vehicleInfo
    };

    await customerAssessmentDetailsDao.updateByAssessmentId(assessmentId, updatePayload);

    // ---------------- Response ----------------
    return successResponse(
      req,
      res,
      {
        assessment_id: assessmentId,
        vin_image: vinImageUrl,
        vin_number: vinUpper,
        decoded: vehicleInfo
      },
      httpStatus.OK,
      success_messages.VIN_DECODED
    );

  } catch (error) {
    console.error("Error in uploadVINDecoder:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VIN_DECODE_FAILED);
  }
};


//upload image + damage detction
exports.uploadAllVehicleImages = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(assessmentId)) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_ASSESSMENT_ID);
    }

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
      if (req.files?.[field]?.[0]) {
        imageData[field] = baseUrl + req.files[field][0].filename;
      }
    });

    if (Object.keys(imageData).length === 0) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.NO_IMAGES_UPLOADED);
    }

    const updatedDetail = await customerAssessmentDetailsDao.updateVehicleDetail({
      customer_assessment_id: new mongoose.Types.ObjectId(assessmentId),
      ...imageData
    });

    if (!updatedDetail) {
      return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.IMAGE_UPLOAD_FAILED);
    }

    const uploadSuccessMsg = success_messages.IMAGE_UPLOAD_SUCCESS;

    const aiImageFields = [
      "front_image",
      "front_left_image",
      "rear_left_image",
      "front_right_image",
      "rear_right_image",
      "rear_image"
    ];

    const imagesPayload = aiImageFields
      .filter(field => updatedDetail[field])
      .map(field => ({
        image_url: updatedDetail[field],
        side_of_image: field,
        id: assessmentId
      }));

    let formattedResults = [];
    let aiStatus = "success";
    let aiMessage = "";

    try {
      const aiUrl = "https://python.remotevehicle.quytech.in/analyze-damage";
      const aiResponse = await axios.post(aiUrl, {
        assessment_id: assessmentId,
        images: imagesPayload
      });

      const aiResults = aiResponse?.data?.results || [];

      formattedResults = aiResults.map(item => ({
        side_of_image: item.side_of_image,
        annotated_image_url: item.annotated_image_url || null,
        overlaps: item.overlaps || [],
        message: item.message || null
      }));

      await customerAssessmentDetailsDao.updateByAssessmentId(assessmentId, {
        damage_analysis: formattedResults
      });

      const uniqueMsgs = [
        ...new Set(formattedResults.map(item => item.message).filter(Boolean))
      ];
      aiMessage = uniqueMsgs.join(" | ") || aiResponse?.data?.message || null;

    } catch (aiErr) {
      console.error("AI Damage Detection Failed:", aiErr.message);
      aiStatus = "failed";
      aiMessage = aiErr?.response?.data?.message || error_messages.VECHLE_IMAGE_AND_DAMAGE;
      formattedResults = [];
    }

    const responseData = {
      customer_assessment_id: updatedDetail.customer_assessment_id,
      uploaded_images: imageFields.reduce((acc, field) => {
        acc[field] = updatedDetail[field] || null;
        return acc;
      }, {}),
      damage_analysis: formattedResults,
      ai_status: aiStatus,
      messages: {
        upload_message: uploadSuccessMsg, 
        ai_message: aiMessage             
      }
    };

    return successResponse(
      req,
      res,
      responseData,
      httpStatus.OK,
      success_messages.IMAGE_UPLOAD_AND_ANALYZED
    );

  } catch (error) {
    console.error("uploadAllVehicleImagesAndDetectDamage error:", error.message);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.DAMAGE_ANALYSIS_FAILED);
  }
};

//vin upload + decoder
// exports.uploadVINDetails = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;

//     if (!assessmentId) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
//     }
//     if (!req.file) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_VIN_FILE);
//     }

//     const vinImageUrl = `${process.env.BASE_URL}/vinImage/${req.file.filename}`;

//     await customerAssessmentDetailsDao.updateByAssessmentId(assessmentId, {
//       customer_assessment_id: assessmentId,
//       vin_image: vinImageUrl,
//       status: 1,
//     });
//     let uploadMessage = success_messages.VIN_UPLODED || success_messages.VIN_IMAGE_UPLOADED;
//     let aiMessage = "";
//     let vinNumber = null;
//     let vinDecodedMessage = "";

//     try {
//       const aiUrl = process.env.VIN_AI_URL;
//       const aiResponse = await axios.post(aiUrl, {
//         id: assessmentId,
//         image_url: vinImageUrl,
//       });

//       vinNumber = aiResponse?.data?.VIN_NUMBER || null;
//       aiMessage = aiResponse?.data?.message || (vinNumber ? "VIN extracted successfully" : "VIN not detected");

//       console.log("AI Response:", aiResponse.data);
//     } catch (aiError) {
//       console.error("AI VIN Extraction Error:", aiError.message);
//       aiMessage = aiError?.response?.data?.message || success_messages.VIN_EXTRACTION;
//     }

//     if (!vinNumber) {
//       return successResponse(
//         req,
//         res,
//         {
//           assessment_id: assessmentId,
//           vin_image: vinImageUrl,
//           vin_number: null,
//           decoded: null,
//           upload_message: uploadMessage,
//           ai_message: aiMessage,
//           vin_decoded_message: success_messages.VIN_DECODED,
//         },
//         httpStatus.OK,
//         `${uploadMessage} | ${aiMessage}`
//       );
//     }

//     const vinUpper = vinNumber.toUpperCase();
//     let vehicleInfo = {};

//     try {
//       const apiKey = process.env.VINDECODER_API_KEY;
//       const secretKey = process.env.VINDECODER_SECRET_KEY;
//       const baseUrl = process.env.VINDECODER_BASE_URL;
//       const id = "decode";

//       const hash = crypto
//         .createHash("sha1")
//         .update(`${vinUpper}|${id}|${apiKey}|${secretKey}`)
//         .digest("hex")
//         .substring(0, 10);

//       const vinDecoderUrl = `${baseUrl}/${apiKey}/${hash}/${id}/${vinUpper}.json`;
//       const vinResp = await axios.get(vinDecoderUrl);

//       const decodeArray = vinResp?.data?.decode || [];
//       const getValue = (label) => {
//         const item = decodeArray.find((d) => d.label.toLowerCase() === label.toLowerCase());
//         return item ? item.value : null;
//       };

//       vehicleInfo = {
//         make: getValue("Make"),
//         model: getValue("Model"),
//         year: getValue("Model Year"),
//         engine: getValue("Engine Code"),
//         body: getValue("Body"),
//         color: getValue("Color"),
//         gearbox: getValue("Number of Gears"),
//       };

//       vinDecodedMessage = success_messages.VIN_DECODED;
//     } catch (vinErr) {
//       console.error("VIN Decoder API Error:", vinErr.message);
//       vinDecodedMessage = error_messages.VIN_DECODE_FAILED;
//     }
//     await customerAssessmentDetailsDao.updateByAssessmentId(assessmentId, {
//       vin_number: vinUpper,
//       decoded: vehicleInfo,
//     });
//     return successResponse(
//       req,
//       res,
//       {
//         assessment_id: assessmentId,
//         vin_image: vinImageUrl,
//         vin_number: vinUpper,
//         decoded: vehicleInfo,
//         upload_message: uploadMessage,
//         ai_message: aiMessage,
//         vin_decoded_message: vinDecodedMessage,
//       },
//       httpStatus.OK,
//       `${uploadMessage} | ${aiMessage} | ${vinDecodedMessage}`
//     );

//   } catch (error) {
//     console.error("Error in uploadVINDetails:", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VIN_DECODE_FAILED);
//   }
// };


exports.uploadVINDetails = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { latitude, longitude } = req.body; 

    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
    }

    if (!req.file) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_VIN_FILE);
    }

    const vinImageUrl = `${process.env.BASE_URL}/vinImage/${req.file.filename}`;
    const locationData =
      latitude && longitude
        ? {
            location_coordinates: {
              latitude: Number(latitude),
              longitude: Number(longitude),
            },
          }
        : {};

    await customerAssessmentDetailsDao.updateByAssessmentId(assessmentId, {
      customer_assessment_id: assessmentId,
      vin_image: vinImageUrl,
      status: 1,
      ...locationData,
    });

    let uploadMessage = success_messages.VIN_UPLODED || success_messages.VIN_IMAGE_UPLOADED;
    let aiMessage = "";
    let vinNumber = null;
    let vinDecodedMessage = "";
    try {
      const aiUrl = process.env.VIN_AI_URL;
      const aiResponse = await axios.post(aiUrl, {
        id: assessmentId,
        image_url: vinImageUrl,
      });

      vinNumber = aiResponse?.data?.VIN_NUMBER || null;
      aiMessage =
        aiResponse?.data?.message ||
        (vinNumber ? "VIN extracted successfully" : "VIN not detected");

      console.log("AI Response:", aiResponse.data);
    } catch (aiError) {
      console.error("AI VIN Extraction Error:", aiError.message);
      aiMessage =
        aiError?.response?.data?.message || success_messages.VIN_EXTRACTION;
    }
    if (!vinNumber) {
      return successResponse(
        req,
        res,
        {
          assessment_id: assessmentId,
          vin_image: vinImageUrl,
          vin_number: null,
          decoded: null,
          upload_message: uploadMessage,
          ai_message: aiMessage,
          vin_decoded_message: success_messages.VIN_DECODED,
          location_coordinates: locationData.location_coordinates || null, 
        },
        httpStatus.OK,
        `${uploadMessage} | ${aiMessage}`
      );
    }

    const vinUpper = vinNumber.toUpperCase();
    let vehicleInfo = {};
    try {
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
      const vinResp = await axios.get(vinDecoderUrl);

      const decodeArray = vinResp?.data?.decode || [];
      const getValue = (label) => {
        const item = decodeArray.find(
          (d) => d.label.toLowerCase() === label.toLowerCase()
        );
        return item ? item.value : null;
      };

      vehicleInfo = {
        make: getValue("Make"),
        model: getValue("Model"),
        year: getValue("Model Year"),
        engine: getValue("Engine Code"),
        body: getValue("Body"),
        color: getValue("Color"),
        gearbox: getValue("Number of Gears"),
      };

      vinDecodedMessage = success_messages.VIN_DECODED;
    } catch (vinErr) {
      console.error("VIN Decoder API Error:", vinErr.message);
      vinDecodedMessage = error_messages.VIN_DECODE_FAILED;
    }
    await customerAssessmentDetailsDao.updateByAssessmentId(assessmentId, {
      vin_number: vinUpper,
      decoded: vehicleInfo,
    });

    return successResponse(
      req,
      res,
      {
        assessment_id: assessmentId,
        vin_image: vinImageUrl,
        vin_number: vinUpper,
        decoded: vehicleInfo,
        upload_message: uploadMessage,
        ai_message: aiMessage,
        vin_decoded_message: vinDecodedMessage,
        location_coordinates: locationData.location_coordinates || null, 
      },
      httpStatus.OK,
      `${uploadMessage} | ${aiMessage} | ${vinDecodedMessage}`
    );
  } catch (error) {
    console.error("Error in uploadVINDetails:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.VIN_DECODE_FAILED
    );
  }
};
