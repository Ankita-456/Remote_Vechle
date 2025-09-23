const express = require("express");
const router = express.Router();
const { verifyInsuranceAdminToken } = require("../../../middleware/auth.middleware");
const insuranceAdminAuthController = require("../../../controllers/v1/insurance_admin/insuranceAdminAuthController");
const subAdminController = require("../../../controllers/v1/insurance_admin/subAdminController");
const insuranceAdminvalidate = require("../../../validator/insuranceAdminvalidate");
const {validate} = require("../../../helpers/custom.validation");

//router.post('/login',insuranceAdminAuthController.insuranceAdminLogin);
//router.post('/forgotPassword', insuranceAdminAuthController.forgotPassword)
router.post('/login',insuranceAdminAuthController.insuranceAdminLogin)
router.post('/forgotPassword',insuranceAdminAuthController.forgotPassword)
router.post('/resetPassword',insuranceAdminAuthController.resetPassword)

router.post('/addSubAdminRole',verifyInsuranceAdminToken,
    validate(insuranceAdminvalidate.addSubAdminRole),subAdminController.createSubAdminRole)

router.post('/addSubAdmin',verifyInsuranceAdminToken,
    validate(insuranceAdminvalidate.addSubAdmin),subAdminController.createSubAdmin)

router.post('/deleteSubAdminRole',verifyInsuranceAdminToken,
    validate(insuranceAdminvalidate.deleteSubAdminRole),subAdminController.deleteSubAdminRole)

router.post('/deleteSubAdmin',verifyInsuranceAdminToken,
    validate(insuranceAdminvalidate.deleteSubAdmin),subAdminController.deleteSubAdmin)

module.exports = router;