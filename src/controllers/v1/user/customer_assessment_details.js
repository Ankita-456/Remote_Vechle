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
const roleDao = require("../../../dao/v1/insurance_admin/roleDao");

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

    // Return assessment with user info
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

//customer-list 
exports.getCustomerList = async (req, res) => {
  try {
    // Step 1: Fetch role "User"
    const role = await roleDao.findRole({ role: CONST_KEY.ROLE.USER });
    console.log("========================1", role)
    if (!role) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ROLE_NOT_FOUND);
    }

    // Step 2: Fetch only users with this role
    const users = await userDao.findUsersByRoleId(role._id);
    if (!users || users.length === 0) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ROLE_NOT_FOUND);
    }
    console.log("========================2", users)

    // Step 3: Fetch latest assessment for each user
    const customerData = await Promise.all(
      users.map(async (user) => {
        const assessment = await customerAssessmentDao.getLatestAssessmentByUserId(user._id);

        return {
          user_id: user._id,
          name: user.name,
          email: user.email,
          phone_number: user.phone_number,
          license_plate: assessment?.license_plate || null,
          vin_number: assessment?.vin_number || null,
          decoded: assessment?.decoded || {
            make: null,
            model: null,
            year: null,
            engine: null,
            body: null,
            color: null,
            gearbox: null
          },
          created_at: assessment?.createdAt || null,
          updated_at: assessment?.updatedAt || null,
        };
      })
    );
    return successResponse(
      req,
      res,
      customerData,
      httpStatus.OK,
      success_messages.CUSTOMER_LIST_FETCHED
    );

  } catch (error) {
    console.error("Error fetching customer list:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.CUSTOMER_LIST_FAILED
    );
  }
};