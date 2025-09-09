const express = require("express");
const {
  createSession,
  uploadVIN,
  uploadVehiclePhotos,
  submitSignature,
  completeSession
} = require("../../../controllers/v1/user/session");
const upload = require("../../../middleware/multer.middleware");
const sessionRouter = express.Router();

sessionRouter.post("/start-session", createSession);
sessionRouter.post("/:sessionId/upload-vin", upload.single('vin_photo'), uploadVIN);
sessionRouter.post("/:sessionId/upload-photo", upload.array('vin_photo'), uploadVehiclePhotos)
sessionRouter.post("/:sessionId/signature", submitSignature);
sessionRouter.post("/:sessionId/complete", completeSession);
module.exports = sessionRouter;
