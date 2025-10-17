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
const { getSupportTicketsSuperAdmin, getSupportTicketByIdSuperAdmin, updateTicketResolved, submitResponse } = require("../../../controllers/v1/super_admin/supportManagementController");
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
router.put("/update-tenants", verifySuperAdminToken,uploadLogo.single("upload_logo"),
validate(superAdminValidate.updateTenantSchema), updateTenants);
router.get("/tenant-list",verifySuperAdminToken, getTenants);
router.get("/tenant-detail/:tenantId",verifySuperAdminToken, getTenantById);
router.put("/tenant-update-status",verifySuperAdminToken,
     validate(superAdminValidate.updateTenantStatus), tenantStatusUpdate);
router.delete("/tenant-delete/:tenantId",verifySuperAdminToken, deleteTenants);

//-------------------------------Support-Management--------------------------------------//

router.get("/suppot-list", getSupportTicketsSuperAdmin);
router.get("/suppot-detail/:id", getSupportTicketByIdSuperAdmin);
router.put("/support-status/:id",updateTicketResolved);
router.put("/support-response/:ticket_id", submitResponse);

module.exports = router;