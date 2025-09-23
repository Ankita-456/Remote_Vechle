const express = require("express");
const { addTenant, updateTenant, getTenantList, getTenantDetails, deleteTenant, updateTenantStatus } = require("../../../controllers/v1/super_admin/teanentManagementController");
const { uploadLogo } = require("../../../utils/fileUpload");
const { validate } = require("../../../helpers/custom.validation");
const { addTenantSchema } = require("../../../validator/superAdminValidate");
const { registerSuperAdmin, loginSuperAdmin, changePasswordSuperAdmin, forgotPasswordSuperAdmin, resetPasswordSuperAdmin } = require("../../../controllers/v1/super_admin/authController");
const { verifySuperAdminToken } = require("../../../middleware/superAdmin.middleware");
const superAdminAuthValidation = require("../../../validator/superAdminAuthValidation");
const { createTenant, updateTenants, getTenants, getTenantById, deleteTenants } = require("../../../controllers/v1/super_admin/tenantMnagementController");

const router = express.Router();

//router.post("/register", registerSuperAdmin);
router.post("/login", validate(superAdminAuthValidation.loginSuperAdmin), loginSuperAdmin);
router.post("/forgotPassword", validate(superAdminAuthValidation.forgotPswdSuperAdmin),
    forgotPasswordSuperAdmin)
router.post("/reset-password", resetPasswordSuperAdmin);
router.post("/change-password", verifySuperAdminToken, changePasswordSuperAdmin);
router.post(
    "/create-tenant",
    uploadLogo.single("upload_logo"),
    validate({ body: addTenantSchema }), verifySuperAdminToken,
    addTenant
);
router.put('/:id', uploadLogo.single('upload_logo'), verifySuperAdminToken, updateTenant);
router.get('/teanent-details/:id', verifySuperAdminToken, getTenantDetails);
router.get('/teanent-list', verifySuperAdminToken, getTenantList);
router.put('/teanent-status/:id', verifySuperAdminToken, updateTenantStatus);
router.delete('/teanent-deleted/:id', verifySuperAdminToken, deleteTenant);


//-----------------------------------tenant_management_new----------------------//

router.post("/tenants-add", uploadLogo.single("upload_logo"), createTenant);
router.put("/update-tenants/:tenantId", uploadLogo.single("upload_logo"), updateTenants);
router.get("/tenant-list", getTenants);
router.get("/tenant-detail/:tenantId", getTenantById);
router.delete("/tenant-delete/:tenantId", deleteTenants);

module.exports = router;