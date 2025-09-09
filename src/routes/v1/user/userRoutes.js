const express = require("express");
const {
  registerCustomer,
  acceptedTerms,
  loginCustomer
} = require("../../../controllers/v1/user/userController");

// Import assessment controller functions and file upload utils
const {
  createAssessment,
  uploadVIN,
  uploadVehiclePhotos,
  submitSignature,
  completeAssessment
} = require("../../../controllers/v1/user/assesment");
const {
  vehicleImageUpload,
  vinImageUpload
} = require("../../../utils/fileUpload");

const userRouter = express.Router();

//  User-related routes
userRouter.post("/sign-in", registerCustomer);
userRouter.post("/login", loginCustomer);
userRouter.post("/accept-terms", acceptedTerms);

//  Assessment-related routes under /user
userRouter.post("/start-assessment", createAssessment);
userRouter.post("/upload-vin/:assessmentId", vinImageUpload.single('vin_photo_url'), uploadVIN);
userRouter.post("/upload-photo/:assessmentId", vehicleImageUpload.array('vin_photo'), uploadVehiclePhotos);
userRouter.post("/signature/:assessmentId", submitSignature);
userRouter.post("/complete/:assessmentId", completeAssessment);

module.exports = userRouter;
