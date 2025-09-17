const express = require("express");
const { addTenant, updateTenant, getTenantList, getTenantDetails, deleteTenant } = require("../../../controllers/v1/super_admin/teanentManagementController");
const { uploadLogo } = require("../../../utils/fileUpload");
const { validate } = require("../../../helpers/custom.validation");
const { addTenantSchema } = require("../../../validator/superAdminValidate");
// const { verifyInsuranceAdminToken } = require("../../../middleware/auth.middleware");
const { registerSuperAdmin, loginSuperAdmin, superAdminForgotPassword } = require("../../../controllers/v1/super_admin/authController");
const router = express.Router();

router.post("/register", registerSuperAdmin);
router.post("/login", loginSuperAdmin)
router.post(
    "/create-tenant",
    uploadLogo.single("upload_logo"),
    validate({ body: addTenantSchema }),
    addTenant
);
router.put('/:id', uploadLogo.single('upload_logo'), updateTenant);
router.get('/teanent-details/:id', getTenantDetails);
router.get('/teanent-list', getTenantList);
router.delete('/teanent-deleted/:id', deleteTenant);
module.exports = router;