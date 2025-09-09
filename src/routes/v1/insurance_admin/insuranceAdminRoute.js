const express = require("express");
const router = express.Router();
const insuranceAdminAuthController = require("../../../controllers/v1/insurance_admin/insuranceAdminAuthController");

router.post('/login',insuranceAdminAuthController.insuranceAdminLogin)
router.post('/forgotPassword',insuranceAdminAuthController.forgotPassword)
router.post('/resetPassword',insuranceAdminAuthController.resetPassword)

module.exports = router;