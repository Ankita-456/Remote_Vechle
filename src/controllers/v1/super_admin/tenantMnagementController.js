const CONST_KEY = require("../../../utils/constantKey");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const success_messages = require("../../../helpers/success_messages");
const error_messages = require("../../../helpers/error_messages");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const userDao = require("../../../dao/v1/user/userDao");
const insuranceDao = require("../../../dao/v1/insurance_admin/insuranceAdminDetailsDao");
const { sendMail } = require("../../../utils/mail");
const insuranceAdminAuthDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthDao");
const roleDao = require("../../../dao/v1/common/roleDao");
const config = require("../../../config/config");
const emailTemplate = require("../../../utils/emailTemplate");
//-------------------create_tenants-------------------------------//

exports.createTenant = async (req, res) => {
    try {
        const {
            companyName,
            companyAdminEmail,
            phoneNumber,
            defaultLanguages,
            maxAgentLimit,
            enableBranding,
            footer,
            primaryColor,
            secondaryColor,
            textAlignment,
        } = req.body;

        const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
            email: companyAdminEmail, status: { $ne: CONST_KEY.STATUS.DELETED },
        });
        if (admin && (admin.role_id.role != CONST_KEY.ROLE.SUPER_ADMIN &&
            admin.role_id.role != CONST_KEY.ROLE.USER)
        ) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.USER_ALREADY_REGISTER);
        }

        // Generate random password
        const randomPassword = crypto.randomBytes(6).toString("hex"); // e.g. "a1b2c3d4e5f6"
        const hashedPassword = await bcrypt.hash(randomPassword, 10);

        // Get uploaded logo
        /*const uploadedLogo = req.file
            ? `${req.protocol}://${req.get("host")}/uploads/logoUpload/${req.file.filename}`
            : null; */
        const roleData = await roleDao.findRole({role : CONST_KEY.ROLE.INSURENCE_ADMIN,
            editable : false
        })
        // Create user with hashed password
        const savedUser = await userDao.createUser({
            role_id : roleData._id,
            name: companyName,
            email: companyAdminEmail,
            phone_number: phoneNumber,
            created_by : req.super_admin._id,
            password: hashedPassword,
            //status: CONST_KEY.STATUS.ACTIVE
        });
         let file = req.file
        const image = file ? `${config.SERVER_URL}logoUpload/${file.filename}` : ""

        // Create insurance admin detail
        const newInsuranceAdminDetail = await insuranceDao.createInsuranceAdminDetail({
            user_id: savedUser._id,
            language:  [defaultLanguages],
            agent_limit: maxAgentLimit,
            branding: enableBranding,
            footer,
            logo: image,
            primary_color: primaryColor,
            secondary_color: secondaryColor,
            text_allignment: textAlignment,
            status: CONST_KEY.STATUS.ACTIVE,
            updated_by: req.super_admin._id
        });

        // Send email to tenant with login details
        const loginUrl = `${process.env.INSURANCE_ADMIN_URL}`; // URL for Insurance Admin login
       const { emailSubject, emailBody } = emailTemplate.addTenant(companyName,loginUrl,companyAdminEmail,randomPassword);

        sendMail(companyAdminEmail, emailSubject, emailBody)
            .catch(err => console.error("Error sending tenant email:", err));

        // Merge data for response
        const { password, ...userWithoutPassword } = savedUser._doc;

        const tenant = {
            ...userWithoutPassword ,
            insurance_detail: { ...newInsuranceAdminDetail._doc },
        };
        return successResponse(req, res, tenant, httpStatus.OK, success_messages.TEANENT_CREATED);
    } catch (error) {
        console.error("Error creating tenant:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_CREATE_FAILED);
    }
};

/*exports.createTenant = async (req, res) => {
    try {
        const {
            companyName,
            companyAdminEmail,
            phoneNumber,
            defaultLanguages,
            maxAgentLimit,
            enableBranding,
            footer,
            primaryColor,
            secondaryColor,
            textAlignment,
            role_id,
            customer_id,
            created_by
        } = req.body;
        // Check if email exists
        const existingUser = await userDao.findByEmail(companyAdminEmail);
        if (existingUser) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.EMAIL_ALREADY_EXISTS);
        }

        // Generate random password
        const randomPassword = crypto.randomBytes(6).toString("hex"); // e.g. "a1b2c3d4e5f6"
        const hashedPassword = await bcrypt.hash(randomPassword, 10);

        // Get uploaded logo
        const uploadedLogo = req.file
            ? `${req.protocol}://${req.get("host")}/uploads/logoUpload/${req.file.filename}`
            : null;

        // Create user with random password
        const savedUser = await userDao.createUser({
            role_id,
            name: companyName,
            email: companyAdminEmail,
            phone_number: phoneNumber,
            Customer_id: customer_id,
            created_by,
            password: hashedPassword,  // save hashed password
            status: CONST_KEY.STATUS.ACTIVE
        });

        // Create insurance admin detail
        const newInsuranceAdminDetail = await insuranceDao.createInsuranceAdminDetail({
            user_id: savedUser._id,
            language: defaultLanguages,
            agent_limit: maxAgentLimit,
            branding: enableBranding,
            footer,
            logo: uploadedLogo,
            primary_color: primaryColor,
            secondary_color: secondaryColor,
            text_allignment: textAlignment,
            status: CONST_KEY.STATUS.ACTIVE,
            updated_by: created_by
        });

        // Merge data for response
        const tenant = {
            ...savedUser._doc,
            insurance_detail: { ...newInsuranceAdminDetail._doc },
        };

        return successResponse(req, res, tenant, httpStatus.OK, success_messages.TEANENT_CREATED);

    } catch (error) {
        console.error("Error creating tenant:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_CREATE_FAILED);
    }
};*/

//-------------------update_tenants-------------------------------//

exports.updateTenants = async (req, res) => {
    try {
        const { tenantId } = req.params;  // tenantId = User._id
        const {
            companyName,
            phoneNumber,
            defaultLanguages,
            maxAgentLimit,
            enableBranding,
            footer,
            primaryColor,
            secondaryColor,
            textAlignment,
            updated_by
        } = req.body;

        // Check if user exists
        const existingUser = await userDao.findById(tenantId);
        if (!existingUser) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.USER_NOT_FOUND);
        }

        // Get uploaded logo
        const uploadedLogo = req.file
            ? `${req.protocol}://${req.get("host")}/uploads/logoUpload/${req.file.filename}`
            : undefined; // don't overwrite if not uploaded

        // Update User
        const updatedUser = await userDao.updateUser(tenantId, {
            name: companyName || existingUser.name,
            phone_number: phoneNumber || existingUser.phone_number
        });

        // Update InsuranceAdminDetail
        const insuranceUpdateData = {
            language: defaultLanguages,
            agent_limit: maxAgentLimit,
            branding: enableBranding,
            footer,
            primary_color: primaryColor,
            secondary_color: secondaryColor,
            text_allignment: textAlignment,
            updated_by
        };
        if (uploadedLogo) insuranceUpdateData.logo = uploadedLogo;

        const updatedInsuranceDetail = await insuranceDao.updateInsuranceAdminDetail(tenantId, insuranceUpdateData);

        // Merge data for response
        const tenant = {
            ...updatedUser._doc,
            insurance_detail: { ...updatedInsuranceDetail._doc }
        };

        return successResponse(req, res, tenant, httpStatus.OK, success_messages.TENANT_UPDATED);

    } catch (error) {
        console.error("Error updating tenant:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_UPDATE_FAILED);
    }
};

//-------------------getlist_tenants-------------------------------//

exports.getTenants = async (req, res) => {
    try {
        let { page = 1, limit = 10, status, search = "", sortBy = "createdAt", order = "desc" } = req.query;
        page = parseInt(page);
        limit = parseInt(limit);
        status = parseInt(status);

        // Only allow ACTIVE or SUSPENDED
        if (![CONST_KEY.STATUS.ACTIVE, CONST_KEY.STATUS.SUSPENDED].includes(status)) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_STATUS);
        }
        const filter = {
            status,
            $or: [
                { name: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } }
            ]
        };
        const total = await userDao.countUsers(filter);

        // Fetch tenants with pagination & sorting
        const users = await userDao.getUsers(filter, sortBy, order, page, limit);

        if (!users.length) {
            return successResponse(req, res, { tenants: [], total, page, limit }, httpStatus.OK, error_messages.TENANT_NOT_FOUND);
        }

        const userIds = users.map(u => u._id);
        const insuranceDetails = await insuranceDao.findByUserIds(userIds);

        const tenants = users.map(user => {
            const insuranceDetail = insuranceDetails.find(d => d.user_id.toString() === user._id.toString());
            return {
                ...user._doc,
                insurance_detail: insuranceDetail ? { ...insuranceDetail._doc } : null
            };
        });

        return successResponse(
            req,
            res,
            { tenants, total, page, limit },
            httpStatus.OK,
            success_messages.TENANT_LIST
        );

    } catch (error) {
        console.error("Error fetching tenants:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_LIST_FAILED);
    }
};

//-------------------tenants_details--------------------------------//

exports.getTenantById = async (req, res) => {
    try {
        const { tenantId } = req.params;

        const user = await userDao.findById(tenantId);
        if (!user) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.USER_NOT_FOUND);
        }

        // Fetch insurance detail from DAO
        const insuranceDetail = await insuranceDao.findByUserId(tenantId);

        const tenant = {
            ...user._doc,
            insurance_detail: insuranceDetail ? { ...insuranceDetail._doc } : null
        };

        return successResponse(req, res, tenant, httpStatus.OK, success_messages.TENANT_DETAIL);

    } catch (error) {
        console.error("Error fetching tenant by ID:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_DETAIL_FAILED);
    }
};

//-----------------------update_tenats-------------------------------//

exports.tenantStatusUpdate = async (req, res) => {
    try {
        const { tenantId } = req.params;
        console.log("tenantId", tenantId)
        const { status } = req.body;

        // Validate input
        if (!tenantId) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.TENANT_ID_REQUIRED);
        }
        if (status === undefined || status === null) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.STATUS_REQUIRED);
        }

        // Only allow ACTIVE or SUSPENDED
        const allowedStatuses = [CONST_KEY.STATUS.ACTIVE, CONST_KEY.STATUS.SUSPENDED];
        if (!allowedStatuses.includes(status)) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_STATUS);
        }

        // Update tenant status via DAO
        const updatedTenant = await userDao.updateTenantStatus(tenantId, status, req.user?._id);

        if (!updatedTenant) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.TENANT_NOT_FOUND);
        }

        return successResponse(
            req,
            res,
            updatedTenant,
            httpStatus.OK,
            success_messages.TENANT_STATUS_UPDATED
        );

    } catch (error) {
        console.error("Error updating tenant status:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_UPDATE_FAILED);
    }
};

//-----------------------tenant_delete-----------------------------------//

exports.deleteTenants = async (req, res) => {
    try {
        const { tenantId } = req.params;

        const deletedTenant = await userDao.softDeleteUser(tenantId);
        if (!deletedTenant) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.USER_NOT_FOUND);
        }

        return successResponse(
            req,
            res,
            deletedTenant,
            httpStatus.OK,
            success_messages.TENANT_DELETED
        );

    } catch (error) {
        console.error("Error deleting tenant:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_DELETE_FAILED);
    }
};