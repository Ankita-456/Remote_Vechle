const express = require("express");
const { uploadLogo } = require("../../../utils/fileUpload");
const { validate } = require("../../../helpers/custom.validation");
const { addTenantSchema } = require("../../../validator/superAdminValidate");
const { registerSuperAdmin, loginSuperAdmin, changePasswordSuperAdmin,
     forgotPasswordSuperAdmin, resetPasswordSuperAdmin,logout,getSuperAdminProfile } = 
     require("../../../controllers/v1/super_admin/authController");
const superAdminAuthValidation = require("../../../validator/superAdminAuthValidation");
const { createTenant, updateTenants, getTenants, getTenantById, deleteTenants, tenantStatusUpdate } = require("../../../controllers/v1/super_admin/tenantMnagementController");
const { verifySuperAdminToken } = require("../../../middleware/auth.middleware");
const dashboardController = require("../../../controllers/v1/super_admin/dashboardController");
const superAdminDashboardValidation = require("../../../validator/superAdminDashboardValidation");
const superAdminValidate = require("../../../validator/superAdminValidate");
const router = express.Router();

//router.post("/register", registerSuperAdmin);
router.post("/login",validate(superAdminAuthValidation.loginSuperAdmin), loginSuperAdmin);
router.post("/forgotPassword",validate(superAdminAuthValidation.forgotPswdSuperAdmin), 
forgotPasswordSuperAdmin)
router.post("/reset-password",validate(superAdminAuthValidation.resetPswdSuperAdmin), 
resetPasswordSuperAdmin);
router.post("/change-password", verifySuperAdminToken, changePasswordSuperAdmin);
router.get("/logout", verifySuperAdminToken, logout);
router.get("/getProfile", verifySuperAdminToken, getSuperAdminProfile);
// Dashboard Api dashboardController
router.get('/getDashboardAssessment', verifySuperAdminToken,
    validate(superAdminDashboardValidation.dashboardAssessmentCount), 
     dashboardController.getDashboardAssessmentCount);
router.get('/getDashboardTenantList', verifySuperAdminToken,
    validate(superAdminDashboardValidation.dashboardTanentList), 
     dashboardController.getDashboardTanentList);
     
//-----------------------------------tenant_management_new----------------------//

router.post("/tenants-add",verifySuperAdminToken, uploadLogo.single("upload_logo"),
validate(superAdminValidate.addTenantSchema), createTenant);
router.put("/update-tenants/:tenantId", uploadLogo.single("upload_logo"), updateTenants);
router.get("/tenant-list", getTenants);
router.get("/tenant-detail/:tenantId", getTenantById);
router.put("/update-status/:tenantId", tenantStatusUpdate);
router.delete("/tenant-delete/:tenantId", deleteTenants);


module.exports = router;