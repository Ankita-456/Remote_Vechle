const httpStatus = require('http-status');
const customerAssessmentDao = require('../../../dao/v1/user/customer_assessment');
const { successResponse, errorResponse } = require('../../../utils/apiResponse');
const successMessages = require('../../../helpers/success_messages');
const crypto = require("crypto");
const axios = require("axios");

// Create assessment & send SMS link
exports.sendAssessmentLink = async (req, res) => {
  try {
    const { insurance_admin_id, customer_name, customer_phone,
      customer_email, policy_number, preferred_language } = req.body;

    const token = crypto.randomBytes(16).toString("hex");
    const link = `https://yourapp.com/assessment/${token}`;

    const newAssessment = await customerAssessmentDao.create({

      insurance_admin_id,
      customer_name,
      customer_phone,
      customer_email,
      policy_number,
      preferred_language,
      shared_link: link,
      status: "Pending",
    });

    // Send SMS via WebSMS API
    const smsPayload = {
      to: customer_phone,
      message: `Hello ${customer_name}, please complete your vehicle assessment here: ${link}`,
    };

    await axios.post("https://websms.com.cy/api/send-sm?to=919643654402&from=PAPASAVVAS&key=f8d388ee-1fac-4fa5-8c81-abbd848e8897&encoding=GSM&message=testing", smsPayload, {
      headers: { Authorization: `Bearer ${process.env.WEBSMS_API_KEY}` },
    });
    return successResponse(req, res, newAssessment, 200, successMessages.ASSESSMENT_CREATED);
  } catch (err) {
    console.error("Error in sendAssessmentLink:", err);
    return errorResponse(req, res,
      httpStatus.INTERNAL_SERVER_ERROR,
      "Failed to send_assessment_link review", err.message
    );
  }
};

// updated-preferred language
exports.updatePreferredLanguage = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { preferred_language } = req.body;

    const allowedLanguages = ["English", "Greek", "Russian", "Hebrew"];

    // Validation: required check
    if (!preferred_language) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        "preferred_language is required"
      );
    }

    // Validation: value check
    if (!allowedLanguages.includes(preferred_language)) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        `Invalid preferred_language. Allowed values: ${allowedLanguages.join(", ")}`
      );
    }

    // Update
    const updatedAssessment = await customerAssessmentDao.updateById(
      assessmentId,
      { preferred_language }
    );

    if (!updatedAssessment) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        "Assessment not found"
      );
    }

    return successResponse(
      req,
      res,
      updatedAssessment,
      200,
      successMessages.PREFERRED_LANGUAGE
    );
  } catch (err) {
    console.error("Error updating preferred language:", err);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      "Failed to update preferred language",
      err.message
    );
  }
};

// get- list assessment
exports.getAllAssessments = async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, search } = req.query;

    const result = await customerAssessmentDao.getAll({
      page,
      limit,
      sortBy,
      sortOrder,
      search,
    });
    return successResponse(req, res, result, 200, successMessages.ASSESSMENT_LIST);
  } catch (err) {
    return errorResponse(req, res,
      httpStatus.INTERNAL_SERVER_ERROR,
      "Failed to submit review", err.message
    );
  }
};

// get- Assessment by ID
exports.getAssessmentById = async (req, res) => {
  try {
    const { id } = req.params;
    const assessment = await customerAssessmentDao.getById(id);
    if (!assessment)
      return res.status(404).json({ success: false, message: "Assessment not found" });

    res.status(200).json({ success: true, data: assessment });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// get- Assessment_status
exports.getAssessmentsByStatus = async (req, res) => {
  try {
    const { status } = req.params;
    const assessments = await customerAssessmentDao.getByStatus(
      status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()
    );
    res.status(200).json({ success: true, data: assessments });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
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
    assessment.assessment_status = 2;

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

exports.acceptTerms = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    const assessment = await customerAssessmentDao.findById(assessmentId);
    if (!assessment) {
      return res.status(404).json({
        success: false,
        message: "Assessment not found",
      });
    }

    assessment.terms_accepted = true;
    assessment.terms_accepted_at = new Date();
    await assessment.save();

    return res.status(200).json({
      success: true,
      message: "Terms & Conditions accepted successfully",
      data: assessment,
    });
  } catch (err) {
    console.error("Error accepting terms:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to accept Terms & Conditions",
    });
  }
};

exports.getTermsAndConditions = async (req, res) => {
  try {
    const termsHtml = `
      <html>
        <head><title>Terms & Conditions</title></head>
        <body>
          <h1>Terms & Conditions</h1>
          <p>Welcome to Remote Vehicle Assessment.</p>
          <p>By using this service, you agree to the following:</p>
          <ul>
            <li>You will provide accurate vehicle details.</li>
            <li>You agree to share your information with the insurance admin.</li>
            <li>Company is not liable for incorrect VIN / assessment details provided.</li>
          </ul>
          <p>Last updated: September 2025</p>
        </body>
      </html>
    `;

    res.setHeader("Content-Type", "text/html");
    return res.status(200).send(termsHtml);

  } catch (err) {
    console.error("Error loading terms:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to load Terms & Conditions",
    });
  }
};

exports.getVinCaptureInstructions = async (req, res) => {
  try {
    const htmlContent = `
      <div style="max-width:400px;margin:auto;border:1px solid #ddd;
                  border-radius:12px;box-shadow:0 2px 6px rgba(0,0,0,0.1);
                  overflow:hidden;font-family:Arial,sans-serif;">

        <div style="text-align:center;padding:16px;font-size:18px;font-weight:bold;">
          VIN Capture Instructions
        </div>

        <div style="text-align:center;padding:8px 0;">
          <img src="https://example.com/vin-dashboard.png" alt="Dashboard" style="max-width:100%;border-radius:8px;margin:6px 0;">
          <img src="https://example.com/vin-door.png" alt="Inside the Door" style="max-width:100%;border-radius:8px;margin:6px 0;">
        </div>

        <div style="padding:12px 16px;font-size:14px;color:#333;">
          Please capture your VIN clearly from the <b>dashboard</b> or <b>inside the door</b>.
        </div>

        <div style="text-align:center;padding:8px 0;">
          <img src="https://example.com/vin-sample1.png" alt="VIN Example 1" style="max-width:100%;border-radius:8px;margin:6px 0;">
          <img src="https://example.com/vin-sample2.png" alt="VIN Example 2" style="max-width:100%;border-radius:8px;margin:6px 0;">
          <img src="https://example.com/vin-sample3.png" alt="VIN Example 3" style="max-width:100%;border-radius:8px;margin:6px 0;">
        </div>

        <div style="padding:12px 16px;font-size:14px;color:#333;">
          Ensure the VIN is <b>well-lit</b> and <b>fully visible</b>. Take multiple angles if required.
        </div>

        <a href="#" style="display:block;text-align:center;padding:14px;
                           background:#00aaff;color:#fff;text-decoration:none;
                           font-weight:bold;border-radius:0 0 12px 12px;">
          Next
        </a>
      </div>
    `;
    res.setHeader("Content-Type", "text/html");
    return res.status(200).send(htmlContent);

  } catch (err) {
    console.error("Error loading VIN instructions:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to load VIN Capture Instructions",
    });
  }
};