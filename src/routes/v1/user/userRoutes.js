const express = require("express");
const {
  registerCustomer,
  loginCustomer
} = require("../../../controllers/v1/user/userController");

// Import assessment controller functions and file upload utils
const { uploadVINDetails, uploadVehiclePhotos, submitSignatureImage, uploadAllVehicleImages } = require("../../../controllers/v1/user/customer_assessment_details");
const {
  vehicleImageUpload,
  vinImageUpload,
  signatureImageUpload
} = require("../../../utils/fileUpload");
const { createAssessment, submitReview, updatePreferredLanguage, updatePermissions } = require("../../../controllers/v1/user/customer_assessment");
const router = express.Router();

//  User-related routes
router.post("/sign-in", registerCustomer);
router.post("/login", loginCustomer);

// Customer-Assessment-related routes under /user
router.post("/start-assessment", createAssessment);
router.post("/review-submit/:assessmentId", submitReview);
router.post("/update-language/:assessmentId", updatePreferredLanguage); 
router.post("/update-permission/:assessmentId", updatePermissions) 

// Customer-Assessment details  
router.post("/upload-vin/:assessmentId", vinImageUpload.single('vin_photo_url'), uploadVINDetails);
router.post(
  "/upload-photo/:detailId",
  vinImageUpload.fields([
    { name: 'vin_image', maxCount: 1 },
    { name: 'front_image',  maxCount: 1 },
    { name: 'rear_image',  maxCount: 1 },
    { name: 'front_left_image',  maxCount: 1 },
    { name: 'rear_left_image',  maxCount: 1 },
    { name: 'front_right_image',  maxCount: 1 },
    { name: 'rear_right_image',  maxCount: 1 }
  ]),
  uploadAllVehicleImages
);
router.post("/signature/:detailId", signatureImageUpload.single('signature_image'), submitSignatureImage);

module.exports = router;
