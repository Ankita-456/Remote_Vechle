const express = require("express");
const {
  registerCustomer,
  loginCustomer
} = require("../../../controllers/v1/user/userController");

// Import assessment controller functions and file upload utils
const { uploadVINDetails, submitSignatureImage, uploadAllVehicleImages, vinDecoder } = require("../../../controllers/v1/user/customer_assessment_details");
const {
  vehicleImageUpload,
  vinImageUpload,
  signatureImageUpload
} = require("../../../utils/fileUpload");
const { sendAssessmentLink, submitReview, updatePreferredLanguage, updatePermissions, getAllAssessments, getAssessmentById, getAssessmentsByStatus, acceptTerms, getTermsAndConditions, getVinCaptureInstructions } = require("../../../controllers/v1/user/customer_assessment");
const router = express.Router();

//  User-related routes
router.post("/sign-in", registerCustomer);
router.post("/login", loginCustomer);

// Customer-Assessment-related routes under /user
router.post("/start-assessment", sendAssessmentLink);
router.get("/fetch-list", getAllAssessments);
router.get("/assessment_details/:id", getAssessmentById);
router.get("/assessment_status/:id", getAssessmentsByStatus);
router.post("/review-submit/:assessmentId", submitReview);
router.post("/update-language/:assessmentId", updatePreferredLanguage);
router.post("/update-permission/:assessmentId", updatePermissions);
router.post("/terms-condition/:assessmentId",acceptTerms);
router.get("/fetch-terms",getTermsAndConditions);
router.get("/vin-instruction",getVinCaptureInstructions)

// Customer-Assessment details  
// router.post("/upload-vin/:assessmentId", vinImageUpload.single('vin_photo_url'), uploadVINDetails);
router.post("/upload-detect/:assessmentId", vinImageUpload.single("vin_photo_url"), uploadVINDetails);
router.post("/decode-save/:assessmentId", vinDecoder);
router.post(
  "/upload-photo/:assessmentId",
  vinImageUpload.fields([
    { name: 'odo_image', maxCount: 1 },
    { name: 'front_image', maxCount: 1 },
    { name: 'rear_image', maxCount: 1 },
    { name: 'front_left_image', maxCount: 1 },
    { name: 'rear_left_image', maxCount: 1 },
    { name: 'front_right_image', maxCount: 1 },
    { name: 'rear_right_image', maxCount: 1 }
  ]),
  uploadAllVehicleImages
);
router.post("/signature/:assessmentId", signatureImageUpload.single('signature_image'), submitSignatureImage);

module.exports = router;
