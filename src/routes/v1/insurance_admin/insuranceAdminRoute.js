const express = require("express");
const router = express.Router();
const { verifyInsuranceAdminToken } = require("../../../middleware/auth.middleware");
const insuranceAdminAuthController = require("../../../controllers/v1/insurance_admin/insuranceAdminAuthController");
const subAdminController = require("../../../controllers/v1/insurance_admin/subAdminController");
const {
    vinImageUpload,
    signatureImageUpload,
    instructionVin
} = require("../../../utils/fileUpload");
const insuranceAdminvalidate = require("../../../validator/insuranceAdminvalidate");
const { validate } = require("../../../helpers/custom.validation");
const { sendAssessmentLink, getAllAssessments, getAssessmentById, getAssessmentsByStatus, submitReview, updatePreferredLanguage, updatePermissions, acceptTerms, getTermsAndConditions, createVinInstruction, getVinInstructions, updatePendingAssessmentAction, updateAssessmentStatus, resendAssessmentLink } = require("../../../controllers/v1/insurance_admin/customer_assessment");
const { uploadVINDetails, uploadVINDecoder, uploadAllVehicleImages, submitSignatureImage } = require("../../../controllers/v1/insurance_admin/customer_assessment_details");

//router.post('/login',insuranceAdminAuthController.insuranceAdminLogin);
//router.post('/forgotPassword', insuranceAdminAuthController.forgotPassword)
router.post('/login', insuranceAdminAuthController.insuranceAdminLogin)
router.post('/forgotPassword', insuranceAdminAuthController.forgotPassword)
router.post('/resetPassword', insuranceAdminAuthController.resetPassword)
router.post("/change", verifyInsuranceAdminToken, insuranceAdminAuthController.changePassword);
router.post("/logout", verifyInsuranceAdminToken, insuranceAdminAuthController.logout);
router.get("/profile", verifyInsuranceAdminToken, insuranceAdminAuthController.getProfile);

router.post('/addSubAdminRole', verifyInsuranceAdminToken,
    validate(insuranceAdminvalidate.addSubAdminRole), subAdminController.createSubAdminRole)

router.post('/addSubAdmin', verifyInsuranceAdminToken,
    validate(insuranceAdminvalidate.addSubAdmin), subAdminController.createSubAdmin)

router.post('/deleteSubAdminRole', verifyInsuranceAdminToken,
    validate(insuranceAdminvalidate.deleteSubAdminRole), subAdminController.deleteSubAdminRole)

router.post('/deleteSubAdmin', verifyInsuranceAdminToken,
    validate(insuranceAdminvalidate.deleteSubAdmin), subAdminController.deleteSubAdmin)

//--------------------------Assessment_Management---------------------------------------//

// Customer-Assessment-related routes under /user
router.post("/start-assessment", verifyInsuranceAdminToken, sendAssessmentLink);
router.post("/resend-link",verifyInsuranceAdminToken, resendAssessmentLink);
router.get("/fetch-list", getAllAssessments);
router.get("/assessment_details/:id", getAssessmentById);
router.get("/assessment_status", getAssessmentsByStatus);
router.post("/review-submit/:assessmentId", submitReview);
router.post("/update-language/:assessmentId", updatePreferredLanguage);
router.post("/update-permission/:assessmentId", updatePermissions);
router.post("/terms-condition/:assessmentId", acceptTerms);
router.get("/fetch-terms", getTermsAndConditions);
router.post('/vin-instruction', instructionVin.array('images', 5), createVinInstruction);
router.get("/vin-instruction", getVinInstructions);

router.put("/status/:assessmentId", updateAssessmentStatus);
// router.post("/flag/:id", flagForReview);

//--------------------------------------Assessment_Management_Details----------------------------//

// Customer-Assessment details  
// router.post("/upload-vin/:assessmentId", vinImageUpload.single('vin_photo_url'), uploadVINDetails);
router.post("/upload-detect/:assessmentId", vinImageUpload.single("vin_photo_url"), uploadVINDetails);
router.post("/upload-decoder/:assessmentId", uploadVINDecoder)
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