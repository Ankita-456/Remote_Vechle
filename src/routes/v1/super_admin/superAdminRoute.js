const express = require("express");
const { addTenant, updateTenant, getTenantList, getTenantDetails, deleteTenant, updateTenantStatus } = require("../../../controllers/v1/super_admin/teanentManagementController");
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
     
/*********************************** */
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
router.put("/update-status/:tenantId", tenantStatusUpdate);
router.delete("/tenant-delete/:tenantId", deleteTenants);


module.exports = router;