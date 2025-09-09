const express = require("express");
const router = express.Router();
const insuranceAdminAuthController = require("../../../controllers/v1/insurance_admin/insuranceAdminAuthController");


router.post('/login',insuranceAdminAuthController.insuranceAdminLogin)

module.exports = router;