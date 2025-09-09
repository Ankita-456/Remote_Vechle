const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const { v4: uuidv4 } = require("uuid"); // For unique session_token
const sessionDao = require("../../../dao/v1/user/session");

//  Create Session
exports.createSession = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return errorResponse(res, "userId is required", 400);

    const session_token = uuidv4();
    const session = await sessionDao.createSession({
      user_id: userId,
      session_token,
    });

    return successResponse(res, "Session created successfully", {
      sessionId: session._id,
      session_token: session.session_token,
      status: session.status,
      createdAt: session.createdAt,
    });
  } catch (err) {
    console.error("Controller Error - createSession:", err);
    return errorResponse(res, "Failed to create session", 500, err.message);
  }
};

//  Upload VIN
exports.uploadVIN = async (req, res) => {
  try {
    const { sessionId } = req.params;
    if (!req.file) return errorResponse(res, "VIN photo is required", 400);

    const session = await sessionDao.getSessionById(sessionId);
    if (!session) return errorResponse(res, "Session not found", 404);

    const fileName = req.file.filename;
    const vinPhotoURL = `${req.protocol}://${req.get('host')}/uploads/${fileName}`;

    session.vin_photo_url = vinPhotoURL;
    session.vin_text = req.body.vin_text || "";
    session.status = "in_progress";

    await sessionDao.saveSession(session);

    return successResponse(res, "VIN uploaded successfully", session);
  } catch (err) {
    console.error("Controller Error - uploadVIN:", err);
    return errorResponse(res, "Failed to upload VIN", 500, err.message);
  }
};

//  Upload Vehicle Photos
exports.uploadVehiclePhotos = async (req, res) => {
  try {
    const { sessionId } = req.params;
    if (!req.files || req.files.length === 0) {
      return errorResponse(res, "No files uploaded", 400);
    }

    const session = await sessionDao.getSessionById(sessionId);
    if (!session) return errorResponse(res, "Session not found", 404);

    req.files.forEach(file => {
      const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${file.filename}`;
      const alreadyExists = session.photos.some(photo => photo.image_url === imageUrl);

      if (!alreadyExists) {
        session.photos.push({
          type: req.body.type || "general",
          image_url: imageUrl,
        });
      }
    });

    await sessionDao.saveSession(session);
    return successResponse(res, "Photos uploaded", session);
  } catch (err) {
    console.error("Controller Error - uploadVehiclePhotos:", err);
    return errorResponse(res, "Upload failed", 500, err.message);
  }
};

//  Submit Signature
exports.submitSignature = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { signature } = req.body;
    if (!signature) return errorResponse(res, "Signature is required", 400);

    const session = await sessionDao.getSessionById(sessionId);
    if (!session) return errorResponse(res, "Session not found", 404);

    session.signature = signature;

    await sessionDao.saveSession(session);
    return successResponse(res, "Signature submitted successfully", session);
  } catch (err) {
    console.error("Controller Error - submitSignature:", err);
    return errorResponse(res, "Error submitting signature", 500, err.message);
  }
};

//  Complete Session
exports.completeSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { rating } = req.body;

    const session = await sessionDao.getSessionById(sessionId);
    if (!session) return errorResponse(res, "Session not found", 404);

    const allowedRatings = ["bad", "great", "regular"];
    if (rating && !allowedRatings.includes(rating)) {
      return errorResponse(res, "Invalid rating value", 400);
    }

    session.status = "completed";
    if (rating) session.rating = rating;

    await sessionDao.saveSession(session);
    return successResponse(res, "Assessment session completed", session);
  } catch (err) {
    console.error("Controller Error - completeSession:", err);
    return errorResponse(res, "Error completing session", 500, err.message);
  }
};
