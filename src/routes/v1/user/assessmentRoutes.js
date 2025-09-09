const express = require("express");
const {
  createAssessment,
  uploadVIN,
  uploadVehiclePhotos,
  submitSignature,
  completeAssessment
} = require("../../../controllers/v1/user/assesment");
const upload = require("../../../middleware/multer.middleware");
const assessmentRouter = express.Router();

assessmentRouter.post("/start-assessment", createAssessment);
assessmentRouter.post("/upload-vin/:assessmentId", upload.single('vin_photo_url'), uploadVIN);
assessmentRouter.post("/upload-photo/:assessmentId", upload.array('vin_photo'), uploadVehiclePhotos)
assessmentRouter.post("/signatur/:assessmentIde", submitSignature);
assessmentRouter.post("/complete/:assessmentId", completeAssessment);
module.exports = assessmentRouter;
