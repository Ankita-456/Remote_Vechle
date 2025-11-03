const express = require("express");
const router = express.Router();
const { verifyInsuranceAdminToken } = require("../../../middleware/auth.middleware");
const insuranceAdminAuthController = require("../../../controllers/v1/insurance_admin/insuranceAdminAuthController");
const subAdminController = require("../../../controllers/v1/insurance_admin/subAdminController");
// const {
//     instructionVin
// } = require("../../../utils/fileUpload");
const insuranceAdminvalidate = require("../../../validator/insuranceAdminvalidate");
const { validate } = require("../../../helpers/custom.validation");
const { sendAssessmentLink, getAllAssessments, getAssessmentById, getAssessmentsByStatus,
    submitReview, updatePreferredLanguage, updatePermissions, acceptTerms,
    getTermsAndConditions, createVinInstruction, getVinInstructions,
    updateAssessmentStatus,
    resendAssessmentLink, flagForReview,
    updateAssessmentActionOnly,
    getSubmittedAssessmentWithDetails,
    updateExpiredAssessmentById,
    uploadVINDecoder,
    detectVehicleDamage,
    generateVehicleReport,
    getCustomerList,
    getCustomerDetailsView,
    updateNotesByAssessment,
    updateCustomerBlockStatus,
    getExportCustomerDetailsView,
    getAssessmentWithPdf,
    exportCustomerDetailsPdf,
    getAssessmentView } = require("../../../controllers/v1/insurance_admin/customer_assessment");
const { createSupportTicket, updateSupportTicket, getSupportTickets, getSupportTicketById } = require("../../../controllers/v1/insurance_admin/supportAdminController");
const supportAdminValidate = require("../../../validator/supportAdminValidate");
const { imageUpload } = require("../../../utils/fileUpload");
const customerAssessmentValidation = require("../../../validator/customerAssessmentValidation");
const { getDashboardAdminAssessmentCount, getAssessmentsList } = require("../../../controllers/v1/insurance_admin/dashboardAdminController");

router.post('/login', validate(insuranceAdminvalidate.loginAdmin), insuranceAdminAuthController.insuranceAdminLogin)
router.post('/forgotPassword', validate(insuranceAdminvalidate.forgotPasswordAdmin), insuranceAdminAuthController.forgotPassword)
router.post('/resetPassword', validate(insuranceAdminvalidate.resetPasswordAdmin), insuranceAdminAuthController.resetPassword)
router.post("/change", validate(insuranceAdminvalidate.changePasswordAdmin), verifyInsuranceAdminToken, insuranceAdminAuthController.changePassword);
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

router.get('/fetchSubAdminRole', verifyInsuranceAdminToken,
    subAdminController.getSubAdminRoles);

router.put('/updateSubAdminRole/:role_id', verifyInsuranceAdminToken,
    validate(insuranceAdminvalidate.updateSubAdminRole),
    subAdminController.updateSubAdminRole);

router.get('/fetchSubAdmin', verifyInsuranceAdminToken,
    subAdminController.getSubAdmins);

router.put('/updateSubAdmin/:userId', verifyInsuranceAdminToken,
    validate(insuranceAdminvalidate.updateSubAdmin),
    subAdminController.updateSubAdmin);

router.put('/revokeSubAdmin/:subAdminId', verifyInsuranceAdminToken,
    subAdminController.revokeSubAdminPermission);

router.get('/moduleSubAdmin', verifyInsuranceAdminToken,
    subAdminController.getModulePermissions);

//--------------------------Assessment_Management---------------------------------------//

// Customer-Assessment-related routes under /user
router.post("/start-assessment", verifyInsuranceAdminToken,
    validate(customerAssessmentValidation.sendAssessmentLinkValidation), sendAssessmentLink
);
router.post("/resend-link", verifyInsuranceAdminToken,
    validate(customerAssessmentValidation.resendAssessmentLinkValidation), resendAssessmentLink);
//router.get("/fetch-list", getAllAssessments);
router.get("/assessment_details/:id", getAssessmentById);
router.get("/assessment_status", verifyInsuranceAdminToken, getAssessmentsByStatus);
router.put("/status/:assessmentId", verifyInsuranceAdminToken, updateAssessmentStatus);
router.put("/flag/:assessmentId",
    validate(customerAssessmentValidation.flagForReviewValidation), flagForReview);
router.put("/action/:assessmentId", validate(customerAssessmentValidation.updateAssessmentActionValidation), updateAssessmentActionOnly);
router.get("/submit/:id", verifyInsuranceAdminToken, getSubmittedAssessmentWithDetails);
router.put("/expired/:assessmentId", updateExpiredAssessmentById);
// router.put("/decoder/:assessmentId", uploadVINDecoder);
// router.put("/damage-images/:assessmentId", detectVehicleDamage);
router.get("/export/:id", getAssessmentWithPdf);
//----------------------customer-management----------------------------//
router.get("/customer-list", verifyInsuranceAdminToken, getCustomerList);
router.get("/customer-view/:userId", verifyInsuranceAdminToken, getCustomerDetailsView);
router.put("/block-unblock/:userId", updateCustomerBlockStatus);
router.put("/internal-notes/:userId", updateNotesByAssessment);
router.get("/report-export/:userId", exportCustomerDetailsPdf)

//---------------------------Help-Support-------------------------------//

router.post("/add-ticket", verifyInsuranceAdminToken, imageUpload.array('file', 5),
    validate(supportAdminValidate.createSupportSchema), createSupportTicket);
router.put("/update-ticket/:id", verifyInsuranceAdminToken, imageUpload.array("file", 5),
    validate(supportAdminValidate.updateSupportSchema), updateSupportTicket);
router.get("/fetchlist-ticket", verifyInsuranceAdminToken, getSupportTickets);
router.get("/details-list/:id", verifyInsuranceAdminToken, getSupportTicketById);

//------------Dashboard Api -------------------------------------//
router.get('/getDashboardAdmin', verifyInsuranceAdminToken,
    getDashboardAdminAssessmentCount);
router.get("/getAssessment", verifyInsuranceAdminToken, getAssessmentsList)

module.exports = router;