const httpStatus = require('http-status');
const customerAssessmentDao = require('../../../dao/v1/insurance_admin/customer_assessment');
const { successResponse, errorResponse } = require('../../../utils/apiResponse');
const axios = require("axios");
const success_messages = require('../../../helpers/success_messages');
const error_messages = require('../../../helpers/error_messages');
const userDao = require("../../../dao/v1/user/userDao");
const { STATUS } = require('../../../utils/constantKey');
const CONST_KEY = require('../../../utils/constantKey');
const customerAssessmentDetailsDao = require("../../../dao/v1/user/customer_assessment_details");
const crypto = require("crypto");

// Create assessment & send SMS link
exports.sendAssessmentLink = async (req, res) => {
  try {
    const { name, status, phone_number, email, policy_number, preferred_language, license_plate } = req.body;
    const adminId = req.insurance_admin?._id || null;

    const assessmentExpiry = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
    let existingUser = await userDao.findByPhoneNumber(phone_number);

    if (!existingUser) {
      const userRole = await userDao.findRoleByName("User");
      if (!userRole) {
        return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ROLE_NOT_FOUND);
      }
      existingUser = await userDao.create({
        name,
        email,
        phone_number,
        status,
        role_id: userRole._id,
      });
      console.log(`user created: ${existingUser._id}`);
    } else {
      existingUser = await userDao.update(existingUser._id, {
        name,
        email,
        status,
      });
      console.log(`Existing user updated: ${existingUser._id}`);
    }
    // assessment create
    let newAssessment = await customerAssessmentDao.create({
      user_id: existingUser._id,
      insurance_admin_id: adminId,
      policy_number,
      preferred_language,
      license_plate,
      status: CONST_KEY.STATUS.PENDING,
      expiresAt: assessmentExpiry,
    });
    // genrate link
    const sharedLink = `${process.env.ASSESSMENT_BASE_URL}/${newAssessment._id}`;
    newAssessment = await customerAssessmentDao.updateAssessment(newAssessment._id, {
      shared_link: sharedLink,
    });
    const smsMessage = `Hello ${name}, please complete your vehicle assessment here: ${sharedLink}`;
    const smsUrl = `${process.env.WEBSMS_BASE_URL}?to=${phone_number}&from=${process.env.WEBSMS_SENDER}&key=${process.env.WEBSMS_API_KEY}&encoding=GSM&message=${encodeURIComponent(smsMessage)}`;

    await axios.get(smsUrl);
    return successResponse(req, res, newAssessment, httpStatus.OK, success_messages.ASSESSMENT_CREATED);
  } catch (error) {
    console.error("Error in sendAssessmentLink:", error.message);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_LINK_FAILED, error);
  }
};

// resend - assessment link
exports.resendAssessmentLink = async (req, res) => {
  try {
    const { phone_number } = req.body;

    const existingUser = await userDao.findByPhoneNumber(phone_number);
    if (!existingUser) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.CUSTOMER_DOESNOT_EXIST);
    }
    const latestAssessment = await customerAssessmentDao.findLatestByUserId(existingUser._id);
    if (!latestAssessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_EXIST_LINK);
    }

    // Handle status-wise 
    if (latestAssessment.status === CONST_KEY.STATUS.EXPIRED) {
      // EXPIRED -- same link, extend expiry 3 days
      latestAssessment.expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
      await latestAssessment.save();
    }
    else if (latestAssessment.status === CONST_KEY.STATUS.REJECTED) {
      // REJECTED -- generate new  link, keep status REJECTED
      latestAssessment.shared_link = `${process.env.ASSESSMENT_BASE_URL}/${latestAssessment._id}?t=${Date.now()}`;
      latestAssessment.expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
      await latestAssessment.save();
    }
    // Send SMS  link
    const smsMessage = `Hello ${existingUser.name}, please complete your vehicle assessment here: ${latestAssessment.shared_link}`;
    const smsUrl = `${process.env.WEBSMS_BASE_URL}?to=${phone_number}&from=${process.env.WEBSMS_SENDER}&key=${process.env.WEBSMS_API_KEY}&encoding=GSM&message=${encodeURIComponent(smsMessage)}`;

    await axios.get(smsUrl);
    return successResponse(req, res, latestAssessment, httpStatus.OK, success_messages.ASSESSMENT_RESEND_LINK);

  } catch (error) {
    console.error("Error in resendAssessmentLink:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_LINK_FAILED, error);
  }
};


// Get all assessments
exports.getAllAssessments = async (req, res) => {
  try {
    const { page = 1, limit = 10, searchQuery = "" } = req.query;

    const { data: assessments, pagination } = await customerAssessmentDao.getAll({ page, limit, searchQuery });

    if (!assessments || assessments.length === 0) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
    }

    // Enrich each assessment with user info (without changing assessment_status)
    const enrichedAssessments = await Promise.all(
      assessments.map(async (assessment) => {
        let user = null;
        try {
          user = await userDao.getById(assessment.user_id);
        } catch (e) {
          console.error("Error fetching user for assessment:", assessment._id, e);
        }

        return {
          ...assessment.toObject(),
          user: user
            ? { name: user.name, email: user.email, status: user.status }
            : null,
        };
      })
    );

    return successResponse(
      req,
      res,
      { assessments: enrichedAssessments, pagination },
      httpStatus.OK,
      success_messages.ASSESSMENT_LIST
    );
  } catch (error) {
    console.error("Error - getAllAssessments:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FAILED,
      error
    );
  }
};

// Get assessment by ID
exports.getAssessmentById = async (req, res) => {
  try {
    console.log("getAssessmentById")
    const { id } = req.params;
    let assessment = await customerAssessmentDao.getById(id);
    if (!assessment) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        error_messages.ASSESSMENT_NOT_FOUND
      );
    }

    // Fetch user details
    let user = await userDao.getById(assessment.user_id);
    if (!user) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
    }

    // Update assessment_status dynamically
    if (assessment.review && assessment.review.trim() !== "") {
      assessment.assessment_status = "Completed";
    } else {
      assessment.assessment_status = "Pending";
    }

    // Shared link expiry check
    if (assessment.shared_link && assessment.expiresAt) {
      const now = new Date();
      const expiresAt = new Date(assessment.expiresAt);

      if (now.getTime() > expiresAt.getTime()) {
        assessment.assessment_status = "Expired";
      }
    }

    // Return assessment with user info
    return successResponse(
      req,
      res,
      {
        ...assessment.toObject(),
        user: {
          name: user.name,
          email: user.email,
          status: user.status,
        }
      },
      httpStatus.OK,
      success_messages.ASSESSMENT_DETAIL
    );
  } catch (error) {
    console.error("Error - getAssessmentById:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FETCH_FAILED,
      error
    );
  }
}

// Update- updateAssessmentStatus
exports.updateAssessmentStatus = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { status } = req.body;

    // Validate input
    if (!assessmentId || status === undefined) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_STATUS_REQUIRED);
    }

    const numericStatus = Number(status);
    const allowedStatuses = Object.values(STATUS);

    if (!allowedStatuses.includes(numericStatus)) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_STATUS_VALUE);
    }

    const updatedAssessment = await customerAssessmentDao.updateStatus(
      assessmentId,
      numericStatus
    );

    if (!updatedAssessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
    }

    return successResponse(
      req,
      res,
      updatedAssessment,
      httpStatus.OK,
      success_messages.ASSESSMENT_STATUS_UPDATED
    );
  } catch (error) {
    console.error("Error updating assessment status:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FAILED
    );
  }
};

//get assessment by status list
exports.getAssessmentsByStatus = async (req, res) => {
  try {
    const { page = 1, limit = 10, searchQuery = "", status } = req.query;
    const insurance_admin_id = req.insurance_admin._id
    // Default ACTIVE (1)
    //let statusFilter = STATUS.ACTIVE;
    let statusFilter
    if (status !== undefined) {
      const numericStatus = Number(status);
      const allowedStatuses = Object.values(STATUS);
      if (allowedStatuses.includes(numericStatus)) {
        statusFilter = numericStatus;
      }
    }

    const { data: assessments, pagination } = await customerAssessmentDao.getByStatusDirect(
      statusFilter,
      page,
      limit,
      searchQuery,
      insurance_admin_id
    );
    //console.log("************111111111111",assessments)
    //console.log("************pagination",pagination)


    let enrichedAssessments
    if (assessments && assessments.length > 0) {

      enrichedAssessments = await Promise.all(
        assessments.map(async (assessment) => {
          let user = null;
          let details = null;
          try {
            user = await userDao.getById(assessment.user_id);
          } catch (e) {
            console.error("Error fetching user for assessment:", assessment._id, e);
          }

          try {
            // Fetch CustomerAssessmentDetails using customer_assessment_id
            details = await customerAssessmentDetailsDao.findOne({
              customer_assessment_id: assessment._id
            })//.select("vin_number vin_image decoded");
          } catch (e) {
            console.error("Error fetching assessment details:", assessment._id, e);
          }

          return {
            ...assessment.toObject(),
            vin_number: details ? details.vin_number : null,
            user: user
              ? {
                _id: user._id,
                name: user.name,
                email: user.email,
                status: user.status,
                phone_number: user.phone_number,
              }
              : null,
          };
        })
      );
    }
    return successResponse(
      req,
      res,
      { assessments: enrichedAssessments, pagination },
      httpStatus.OK,
      success_messages.ASSESSMENT_STATUS_FETCH
    );
  } catch (error) {
    console.log("Error fetching assessments:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_LINK_FAILED
    );
  }
};

//update-action
// exports.updateAssessmentActionOnly = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;
//     const { action } = req.body;

//     // Validate input
//     if (!assessmentId || action === undefined) {
//       console.log("Validation failed: assessmentId or action missing");
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_ID_REQUIRED);
//     }

//     // Allowed actions
//     const allowedActions = ["Accept", "Reject", "Resend"];
//     console.log("Validating action:", action, "Allowed:", allowedActions);

//     if (!allowedActions.includes(action)) {
//       console.log("Invalid action value");
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VALID_ACTION_REQUIRED);
//     }

//     let status;
//     if (action === "Accept") {
//       status = CONST_KEY.STATUS.COMPLETED;
//     } else if (action === "Reject") {
//       status = CONST_KEY.STATUS.REJECTED;
//     } else {
//       status = undefined;
//     }
//     const updatedAssessment = await customerAssessmentDao.updateAssessmentActionOnly(
//       assessmentId,
//       action,
//       status
//     );
//     console.log("DAO returned:", updatedAssessment);

//     if (!updatedAssessment) {
//       console.log("Assessment not found for id:", assessmentId);
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
//     }

//     return successResponse(
//       req,
//       res,
//       updatedAssessment,
//       httpStatus.OK,
//       success_messages.ASSESSMENT_ACTION_UPDATED
//     );

//   } catch (error) {
//     console.error("========Error==========", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.ASSESSMENT_ACTION_FAILED);
//   }
// };
exports.updateAssessmentActionOnly = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { action } = req.body;

    // Validation
    if (!assessmentId || !action) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_ID_REQUIRED);
    }

    // Allowed actions
    const allowedActions = ["Accept", "Reject", "Resend"];
    if (!allowedActions.includes(action)) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VALID_ACTION_REQUIRED);
    }

    // Find assessment
    const assessment = await customerAssessmentDao.getById(assessmentId);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    // Allow only if status = Submitted (7)
    if (assessment.status !== CONST_KEY.STATUS.SUBMITTED) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_messages.ASSESSMENT_MISSING_SUBMITTED
      );
    }

    // Status mapping
    let status;
    if (action === "Accept") {
      status = CONST_KEY.STATUS.COMPLETED;
    } else if (action === "Reject") {
      status = CONST_KEY.STATUS.REJECTED;
    } else {
      status = undefined;
    }

    // Update
    const updatedAssessment = await customerAssessmentDao.updateAssessmentActionOnly(
      assessmentId,
      action,
      status
    );

    if (!updatedAssessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    return successResponse(
      req,
      res,
      updatedAssessment,
      httpStatus.OK,
      success_messages.ASSESSMENT_ACTION_UPDATED
    );

  } catch (error) {
    console.error("Error in updateAssessmentActionOnly:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_ACTION_FAILED
    );
  }
};


//flag for review
exports.flagForReview = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { description } = req.body;

    if (!description || description.trim() === "") {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.DESCRIPTION_REQUIRED);
    }

    const assessment = await customerAssessmentDao.getById(assessmentId);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    // Allow only Completed (5) or Submitted (7)
    if (![CONST_KEY.STATUS.COMPLETED, CONST_KEY.STATUS.SUBMITTED].includes(assessment.status)) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_messages.ASSESSMENT_ONLY_COMPLETED_OR_SUBMITTED
      );
    }

    // Update status - Flagged for Review (9)
    assessment.status = CONST_KEY.STATUS.FLAGGED_FOR_REVIEW;
    assessment.description = description;
    // assessment.flagged_at = new Date();
    await assessment.save();

    return successResponse(
      req,
      res,
      {
        _id: assessment._id,
        status: assessment.status,
        flag_description: assessment.description,
        // flagged_at: assessment.flagged_at,
      },
      httpStatus.OK,
      success_messages.FLAGGED_FOR_REVIEW
    );
  } catch (error) {
    console.error("Error in flagForReview:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.FLAGGED_FOR_REVIEW_FAILED
    );
  }
};

//Form-Submit
exports.getSubmittedAssessmentWithDetails = async (req, res) => {
  try {
    const { id } = req.params;

    // Get main assessment
    let assessment = await customerAssessmentDao.getById(id);
    if (!assessment) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        error_messages.ASSESSMENT_NOT_FOUND
      );
    }
    // assessment.status = CONST_KEY.STATUS.SUBMITTED;
    await assessment.save();

    // Fetch user details
    let user = await userDao.getById(assessment.user_id);

    // Fetch all customer assessment details
    let assessmentDetails = await customerAssessmentDetailsDao.findOne({
      customer_assessment_id: assessment._id,
    });

    // Final response
    return successResponse(
      req,
      res,
      {
        ...assessment.toObject(),
        user: user
          ? {
            name: user.name,
            email: user.email,
            status: user.status,
            phone_number: user.phone_number,
          }
          : null,
        details: assessmentDetails || [],
      },
      httpStatus.OK,
      success_messages.ASSESSMENT_DETAIL
    );
  } catch (error) {
    console.error("Error - getSubmittedAssessmentWithDetails:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_FETCH_FAILED,
      error
    );
  }
};

//update-expired-status
exports.updateExpiredAssessmentById = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ASSESSMENT_ID_REQUIRED);
    }
    const assessment = await customerAssessmentDao.getById(assessmentId);

    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    const createdAt = new Date(assessment.createdAt);
    const expiresAt = new Date(assessment.expiresAt);
    const currentTime = new Date();

    if (!createdAt || !expiresAt) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.MISSING_RECORD);
    }
    // Expiry condition check
    if (currentTime > expiresAt) {
      // Update status to EXPIRED (6)
      assessment.status = STATUS.EXPIRED; // 6
      assessment.updatedAt = new Date();
      await assessment.save();

      return successResponse(
        req,
        res,
        {
          _id: assessment._id,
          createdAt: assessment.createdAt,
          expiresAt: assessment.expiresAt,
          status: assessment.status,
        },
        httpStatus.OK,
        success_messages.ASSESSMENT_SHARED_LINK_EXPIRED_UPDATED,
      );
    } else {
      return successResponse(
        req,
        res,
        {
          _id: assessment._id,
          createdAt: assessment.createdAt,
          expiresAt: assessment.expiresAt,
          status: assessment.status,
        },
        httpStatus.OK,
        success_messages.ASSESSMENT_SHARED_LINK_ACTIVE
      );
    }

  } catch (error) {
    console.error("Error in updateExpiredAssessmentById:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.ASSESSMENT_EXPIRED_UPDATED_FAILED
    );
  }
};

// assessment- UploadVINDecoder 
exports.uploadVINDecoder = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
    }

    // ---------------- VIN IMAGE FETCH ----------------
    const vinDetail = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessmentId });
    if (!vinDetail) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.VEHICLE_NOT_FOUND_UPLOAD_VIN_IMAGES);
    }

    const vinImageUrl = vinDetail.vin_image;
    if (!vinImageUrl) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.VIN_IMAGE_REQUIRED);
    }

    console.log("Using VIN image from DB:", vinImageUrl);

    // ---------------- AI VIN Extraction ----------------
    const aiUrl = process.env.VIN_AI_URL;
    const aiResponse = await axios.post(aiUrl, { id: assessmentId, image_url: vinImageUrl });

    const vinNumberRaw = aiResponse?.data?.VIN_NUMBER;
    const vinNumber = typeof vinNumberRaw === "string" ? vinNumberRaw : vinNumberRaw?.toString?.();

    if (!vinNumber) {
      const msg = aiResponse?.data?.Message || error_messages.VIN_NUMBER_EXTRACTED;
      return errorResponse(req, res, httpStatus.BAD_REQUEST, msg);
    }

    const vinUpper = vinNumber.toUpperCase();
    console.log("VIN Extracted by AI:", vinUpper);

    // ---------------- VIN DECODER ----------------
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

    // ---------------- SAVE IN CUSTOMER_ASSESSMENT ----------------
    const assessment = await customerAssessmentDao.getById(assessmentId);
    if (!assessment) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    assessment.vin_number = vinUpper;      // Save VIN number
    assessment.decoded = vehicleInfo;      // Save decoded info
    await assessment.save();               // Save to customer_assessment table

    // ---------------- RESPONSE ----------------
    return successResponse(
      req,
      res,
      {
        assessment_id: assessmentId,
        vin_image: vinImageUrl,   // Still from details table
        vin_number: vinUpper,     // Saved in assessment table
        decoded: vehicleInfo      // Saved in assessment table
      },
      httpStatus.OK,
      success_messages.VIN_DECODED
    );

  } catch (error) {
    console.error("Error in uploadVINDecoder:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.VIN_DECODE_FAILED, error);
  }
};

//assessment- damageDetect
exports.detectVehicleDamage = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    if (!assessmentId) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_ASSESSMENT_ID);
    }
    const assessmentRecord = await customerAssessmentDao.getById(assessmentId);
    if (!assessmentRecord) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.ASSESSMENT_NOT_FOUND);
    }

    // ---------------- Fetch VIN / Images from Details ----------------
    const vehicleRecord = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessmentId });
    if (!vehicleRecord) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
    }

    const imageFields = [
      "front_image",
      "front_left_image",
      "rear_left_image",
      "front_right_image",
      "rear_right_image",
      "rear_image"
    ];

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

    // ---------------- Send to AI ----------------
    const aiUrl = "https://python.remotevehicle.quytech.in/analyze-damage";
    const aiResponse = await axios.post(aiUrl, {
      assessment_id: assessmentId,
      images: imagesPayload
    });

    const aiResults = aiResponse.data.results;

    const formattedResults = aiResults.map(item => ({
      side_of_image: item.side_of_image,
      annotated_image_url: item.annotated_image_url,
      user_id: item.user_id || assessmentId,
      overlaps: item.overlaps || [],
      message: item.message || null
    }));
    assessmentRecord.damage_analysis = formattedResults;
    await assessmentRecord.save();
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

//assessment-report by pdf 
// const PDFDocument = require('pdfkit');
// const fs = require('fs');
// const path = require('path');

// exports.generateVehicleReport = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;
//     if (!assessmentId) return res.status(400).json({ message: "Assessment assessmentId is required." });

//     // Fetch assessment
//     const assessment = await customerAssessmentDao.getById(assessmentId);
//     if (!assessment) return res.status(404).json({ message: "Assessment not found." });

//     // Fetch user
//     const user = await userDao.getById(assessment.user_id);

//     // Fetch details
//     const details = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessment._id });

//     const pdfFile = path.join(__dirname, `../../../reports/Vehicle_Report_${assessmentId}.pdf`);
//     const doc = new PDFDocument({ margin: 50, size: 'A4' });

//     const stream = fs.createWriteStream(pdfFile);
//     doc.pipe(stream);
//     doc.pipe(res);

//     // Heading
//     doc.fontSize(20).text('Vehicle Pre-Risk Report', { align: 'center' }).moveDown(1);

//     // Vehicle Pre-Risk Report
//     doc.fontSize(12)
//       .text(`Report assessmentId: RPT-${assessmentId}`)
//       .text(`Assessment Created At: ${new Date(assessment.createdAt).toLocaleString()}`)
//       .text(`Name: ${user?.name || ''}`)
//       .text(`Phone: ${user?.phone_number || ''}`)
//       .text(`VIN Number: ${details?.vin_number || assessment.vin_number || ''}`)
//       .moveDown(1);

//     // Vehicle Info
//     const decoded = details?.decoded || {};
//     doc.fontSize(14).text('Vehicle Information', { underline: true }).moveDown(0.5);
//     doc.fontSize(12)
//       .text(`VIN Number: ${details?.vin_number || assessment.vin_number || ''}`)
//       .text(`Make: ${decoded.make || ''}`)
//       .text(`Model: ${decoded.model || ''}`)
//       .text(`Color: ${decoded.color || ''}`)
//       .text(`Year: ${decoded.year || ''}`)
//       .text(`Gearbox: ${decoded.gearbox || assessment.decoded?.gearbox || ''}`)
//       .moveDown(1);

//     //vehicle location-------------------//
//     doc.addPage();
//     doc.fontSize(16).text('vehicle location', { underline: true }).moveDown(0.5);

//     // Vechicle perimeter photos
//     doc.addPage();
//     doc.fontSize(16).text('Vechicle perimeter photos', { underline: true }).moveDown(0.5);
//     const perimeterOrder = [
//       'front_image',
//       'front_left_image',
//       'front_right_image',
//       'odo_image',
//       'rear_image',
//       'rear_left_image',
//       'rear_right_image'
//     ];

//     for (const key of perimeterOrder) {
//       const url = details?.[key];
//       if (url) {
//         try {
//           const imgBuffer = (await axios.get(url, { responseType: 'arraybuffer' })).data;
//           doc.fontSize(12).text(`${key.replace('_', ' ').toUpperCase()}:`).moveDown(0.2);
//           doc.image(imgBuffer, { width: 250 }).moveDown(0.5);
//         } catch (err) {
//           console.warn(`Could not load image ${key}:`, err.message);
//         }
//       }
//     }
//     // VIN Photo
//     if (details?.vin_image) {
//       try {
//         const vinBuffer = (await axios.get(details.vin_image, { responseType: 'arraybuffer' })).data;
//         doc.addPage(); // Optional: start a new page for VIN
//         doc.fontSize(16).text('VIN Image', { underline: true }).moveDown(0.5);
//         doc.image(vinBuffer, { width: 300 }).moveDown(1);
//       } catch (err) {
//         console.warn("Could not load VIN image:", err.message);
//       }
//     }
//     // AI Damage Analysis
//     doc.fontSize(14).text('AI Damage Analysis', { underline: true }).moveDown(0.5);
//     const damageAnalysis = assessment.damage_analysis || details?.damage_analysis || [];
//     if (damageAnalysis.length) {
//       for (const [idx, damage] of damageAnalysis.entries()) {
//         doc.fontSize(12).text(`${idx + 1}. Side: ${damage.side_of_image}`);
//         doc.fontSize(12).text(`Message: ${damage.message || 'Damage detected'}`);

//         if (damage.annotated_image_url) {
//           try {
//             const imgBuffer = (await axios.get(damage.annotated_image_url, { responseType: 'arraybuffer' })).data;
//             doc.image(imgBuffer, { width: 300 }).moveDown(0.5);
//           } catch (err) {
//             console.warn(`Could not load damage image for ${damage.side_of_image}:`, err.message);
//           }
//         }

//         // Overlaps details
//         if (damage.overlaps && damage.overlaps.length) {
//           doc.fontSize(11).text('Detected Damages:');
//           damage.overlaps.forEach((ov, i) => {
//             doc.fontSize(11).text(`  ${i + 1}. Damage: ${ov.damage}, Part: ${ov.part}, AI Msg: ${ov.ai_message}`);
//           });
//         }
//         doc.moveDown(1);
//       }
//     } else {
//       doc.fontSize(12).text('No damages detected.');
//     }

//     // Signature
//     if (details?.signature_image) {
//       try {
//         const sigBuffer = (await axios.get(details.signature_image, { responseType: 'arraybuffer' })).data;
//         doc.moveDown(1).text('Customer Signature:').image(sigBuffer, { width: 150 }).moveDown(0.5);
//       } catch (err) {
//         console.warn("Could not load signature image:", err.message);
//       }
//     }

//     doc.moveDown(1);
//     doc.text('Date: ___________________', { align: 'left' });

//     // Finalize PDF
//     doc.end();

//     stream.on('finish', () => {
//       res.setHeader('Content-Disposition', `attachment; filename=Vehicle_Report_${id}.pdf`);
//       res.setHeader('Content-Type', 'application/pdf');
//     });

//   } catch (error) {
//     console.error("PDF Generation Error:", error);
//     return res.status(500).json({ message: "Failed to generate full vehicle report.", error: error.message });
//   }
// };


const fs = require('fs');
const path = require('path');
const PizZip = require('pizzip');
const Docxtemplater = require('docxtemplater');
const Packer = require('docx-pdf'); // or use 'pypandoc' if installed

// exports.generateVehicleReport = async (req, res) => {
//   try {
//     const { assessmentId } = req.params;
//     if (!assessmentId) return res.status(400).json({ message: "Assessment assessmentId is required." });

//     // Fetch assessment data
//     const assessment = await customerAssessmentDao.getById(assessmentId);
//     if (!assessment) return res.status(404).json({ message: "Assessment not found." });

//     const user = await userDao.getById(assessment.user_id);
//     const details = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessment._id });

//     // Load template file
//     const templatePath = path.join(__dirname, '../../../templates/New Vehicle_Pre_Risk_Report_Template_12092025.docx');
//     const content = fs.readFileSync(templatePath, 'binary');
//     const zip = new PizZip(content);
//     const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });

//     // Prepare data for template
//     const decoded = details?.decoded || {};
//     const damageAnalysis = assessment.damage_analysis || details?.damage_analysis || [];

//     const templateData = {
//       report_id: `RPT-${assessmentId}`,
//       report_date: new Date(assessment.createdAt).toLocaleString(),
//       customer_name: user?.name || '',
//       contact_number: user?.phone_number || '',
//       vin_number: details?.vin_number || assessment.vin_number || '',
//       make: decoded.make || '',
//       model: decoded.model || '',
//       color: decoded.color || '',
//       year: decoded.year || '',
//       gearbox: decoded.gearbox || assessment.decoded?.gearbox || '',
//       ai_damages: damageAnalysis.map(dmg => ({
//         side: dmg.side_of_image,
//         message: dmg.message,
//         type: dmg.overlaps?.map(o => o.damage).join(', ') || '',
//         part: dmg.overlaps?.map(o => o.part).join(', ') || '',
//       })),
//     };

//     // Set data to doc
//     doc.setData(templateData);

//     try {
//       doc.render();
//     } catch (error) {
//       console.error("Docx render error:", error);
//       return res.status(500).json({ message: "Failed to render template.", error: error.message });
//     }

//     // Generate filled DOCX
//     const outputDocx = path.join(__dirname, `../../../reports/Vehicle_Report_${assessmentId}.docx`);
//     const buf = doc.getZip().generate({ type: 'nodebuffer' });
//     fs.writeFileSync(outputDocx, buf);

//     // Convert DOCX to PDF
//   // Convert DOCX to PDF
// const outputPdf = path.join(__dirname, `../../../reports/Vehicle_Report_${assessmentId}.pdf`);
// await new Promise((resolve, reject) => {
//   Packer(outputDocx, outputPdf, function(err) {
//     if (err) return reject(err);
//     resolve();
//   });
// });

//     // Stream PDF as response
//     res.setHeader('Content-Disposition', `attachment; filename=Vehicle_Report_${assessmentId}.pdf`);
//     res.setHeader('Content-Type', 'application/pdf');
//     fs.createReadStream(outputPdf).pipe(res);

//   } catch (error) {
//     console.error("PDF Generation Error:", error);
//     return res.status(500).json({ message: "Failed to generate full vehicle report.", error: error.message });
//   }
// };



exports.generateVehicleReport = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    if (!assessmentId) return res.status(400).json({ message: "Assessment ID is required." });

    // --- Fetch data ---
    const assessment = await customerAssessmentDao.getById(assessmentId);
    if (!assessment) return res.status(404).json({ message: "Assessment not found." });

    const user = await userDao.getById(assessment.user_id);
    const details = await customerAssessmentDetailsDao.findOne({ customer_assessment_id: assessment._id });

    const decoded = details?.decoded || {};
    const damageAnalysis = assessment.damage_analysis || details?.damage_analysis || [];

    // --- Load DOCX template ---
    const templatePath = path.join(__dirname, '../../../templates/New Vehicle_Pre_Risk_Report_Template_12092025.docx');
    const content = fs.readFileSync(templatePath, 'binary');
    const zip = new PizZip(content);
    const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });

    // --- Map template fields ---
    const templateData = {
      report_id: `RPT-${assessmentId}`,
      report_date: new Date(assessment.createdAt).toLocaleString(),
      customer_name: user?.name || '',
      contact_number: user?.phone_number || '',
      vin_number: details?.vin_number || assessment.vin_number || '',
      make: decoded.make || '',
      model: decoded.model || '',
      year: decoded.year || '',
      engine: decoded.engine || '',
      body: decoded.body || '',
      color: decoded.color || '',
      gearbox: decoded.gearbox || assessment.decoded?.gearbox || '',
      license_plate: assessment.license_plate || '',
      policy_number: assessment.policy_number || '',
      shared_link: assessment.shared_link || '',
      // Perimeter photos
      front_image: details?.front_image || '',
      front_left_image: details?.front_left_image || '',
      front_right_image: details?.front_right_image || '',
      odo_image: details?.odo_image || '',
      rear_image: details?.rear_image || '',
      rear_left_image: details?.rear_left_image || '',
      rear_right_image: details?.rear_right_image || '',
      vin_image: details?.vin_image || '',
      signature_image: details?.signature_image || '',
      // AI damages as a list
      ai_damages: damageAnalysis.map(dmg => ({
        side: dmg.side_of_image,
        message: dmg.message || 'Damage detected',
        type: dmg.overlaps?.map(o => o.damage).join(', ') || '',
        part: dmg.overlaps?.map(o => o.part).join(', ') || '',
        ai_message: dmg.overlaps?.map(o => o.ai_message).join('; ') || '',
        annotated_image: dmg.annotated_image_url || '',
      }))
    };

    // --- Set data in template ---
    doc.setData(templateData);

    try {
  doc.render();
} catch (error) {
  console.error("Template rendering error:", error);
  if (error.properties && error.properties.errors) {
    console.log(JSON.stringify(error.properties.errors, null, 2));
  }
  throw error;
}

    // try {
    //   doc.render();
    // } catch (error) {
    //   console.error("Template rendering error:", error);
    //   return res.status(500).json({ message: "Failed to render template.", error: error.message });
    // }

    // --- Generate DOCX ---
    const outputDocx = path.join(__dirname, `../../../reports/Vehicle_Report_${assessmentId}.docx`);
    const buf = doc.getZip().generate({ type: 'nodebuffer' });
    fs.writeFileSync(outputDocx, buf);

    // --- Send DOCX file as response ---
    res.setHeader('Content-Disposition', `attachment; filename=Vehicle_Report_${assessmentId}.docx`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    fs.createReadStream(outputDocx).pipe(res);

  } catch (error) {
    console.error("Vehicle Report Generation Error:", error);
    return res.status(500).json({ message: "Failed to generate vehicle report.", error: error.message });
  }
};
