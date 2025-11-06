const ERROR_MESSAGE = require("../../../helpers/error_messages");
const SUCCESS_MESSAGE = require("../../../helpers/success_messages");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const insuranceAdminAuthDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthDao");
const roleDao = require("../../../dao/v1/insurance_admin/roleDao");
const insuranceAdminAuthTokenDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthTokenDao");
const CONST_KEY = require("../../../utils/constantKey");
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { sendMail } = require("../../../utils/mail");
const config = require("../../../config/config");
const error_messages = require("../../../helpers/error_messages");
const insuranceAdminDetailsDao = require("../../../dao/v1/insurance_admin/insuranceAdminDetailsDao");
const subAdminDao = require("../../../dao/v1/insurance_admin/subAdminDao");
const mongoose = require("mongoose");
const { getSuccessMessages, getErrorMessages } = require("../../../helpers/helperFunction");

module.exports.insuranceAdminLogin = async (req, res) => {
    const { email, password } = req.body;
    try {
        //const role = await roleDao.findRole({ role: CONST_KEY.ROLE.INSURENCE_ADMIN })
        const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
            email: email, status: { $ne: CONST_KEY.STATUS.DELETED }, //role_id: role._id
        });
        if (!admin) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.INSURANCE_ADMIN_NOT_REGISTER);
        }
        if (admin && admin.status == CONST_KEY.STATUS.INACTIVE) {
            return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.INSURANCE_ADMIN_NOT_AUTHORIZED);
        }
        if (admin && (admin.role_id.role == CONST_KEY.ROLE.SUPER_ADMIN ||
            admin.role_id.role == CONST_KEY.ROLE.USER)
        ) {
            return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.UNAUTHORIZED_ROLE_LOGIN);
        }
        // Step 2: Compare password
        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) {
            return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.INVALID_PASSWORD);
        }

        // Step 3: Generate JWT token
        const token = jwt.sign({ id: admin._id, email: admin.email }, config.JWT_SECRET,
            { expiresIn: config.JWT_ACCESS_EXPIRATION_MINUTES });

        let tokenData = await insuranceAdminAuthTokenDao.findAuthToken({ user_id: admin._id });
        if (tokenData) {
            await insuranceAdminAuthTokenDao.updateAuthToken({ user_id: admin._id }, { token: token });
        } else {
            await insuranceAdminAuthTokenDao.createAuthToken({ user_id: admin._id, token: token });
        }
        const detail = await insuranceAdminDetailsDao.findByUserId(admin._id)
        const adminData = {
            _id: admin._id,
            role_id: admin.role_id,
            name: admin.name,
            email: admin.email,
            phone_number: admin.phone_number,
            status: admin.status,
            detail: detail
        }
        return successResponse(req, res, { admin: adminData, token }, httpStatus.OK, SUCCESS_MESSAGE.LOGIN_SUCCESS);

    } catch (error) {
        console.log(error, "error");
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
    }
};

module.exports.forgotPassword = async (req, res) => {
    const { email } = req.body;
    try {
        const role = await roleDao.findRole({ role: CONST_KEY.ROLE.INSURENCE_ADMIN })
        const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
            email: email, role_id: role._id, status: { $ne: CONST_KEY.STATUS.DELETED }
        });
        if (!admin) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.INSURANCE_ADMIN_NOT_REGISTER);
        }
        if (admin && admin.status == CONST_KEY.STATUS.INACTIVE) {
            return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.INSURANCE_ADMIN_NOT_AUTHORIZED);
        }
        // Step 3: Generate JWT token
        const token = jwt.sign({ email: admin.email, id: admin._id }, config.JWT_SECRET, { expiresIn: '1d' });
        const emailSubject = "Password Reset Request";
        const baseURL = config.INSURANCE_ADMIN_URL
        const resetLink = `${baseURL}/reset-password?token=${token}`;
        const emailBody = `
            Hello,

            We received a request to reset your password for your Insurance Admin account.  
            If you made this request, please click the link below to reset your password:

            ${resetLink}

            If you did not request a password reset, please ignore this email.  
            This link will expire in 1 day for your security.

            Thank you,  
            Insurance Admin Support Team
            `;
        try {
            await sendMail(email, emailSubject, emailBody, null);
        } catch (error) {
            console.log(error, "error");
            return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.EMAIL_SEND);
        }

        return successResponse(req, res, {}, httpStatus.OK, SUCCESS_MESSAGE.RESET_PASSWORD_LINK);

    } catch (error) {
        console.log(error, "error");
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
    }
};

exports.resetPassword = async function (req, res) {
    try {
        const { newPassword, confirmPassword, token } = req.body;

        // password match check
        if (newPassword !== confirmPassword) {
            return errorResponse(
                req,
                res,
                httpStatus.BAD_REQUEST,
                ERROR_MESSAGE.PASSWORD_CONFIRM_PSSSWORD
            );
        }

        // token verify
        let adminData;
        try {
            adminData = jwt.verify(token, config.JWT_SECRET);
        } catch (error) {
            console.log(error, "error");
            if (error.name === "TokenExpiredError") {
                return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.TOKEN_IS_EXPIRED);
            }
            return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.TOKEN_IS_INVALID);
        }

        const userdata = await insuranceAdminAuthDao.findInsuranceAdminDetail({
            _id: adminData.id,
        });

        console.log("userdata ", userdata);

        if (!userdata) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.USER_NOT_FOUND);
        }

        // hash password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        const result = await insuranceAdminAuthDao.updateInsuranceAdmin(
            { _id: userdata._id },
            { password: hashedPassword }
        );

        return successResponse(req, res, result, httpStatus.OK, SUCCESS_MESSAGE.PASSWORD_REST);
    } catch (error) {
        console.log(error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error.message, error);
    }
};

//-----------------------------change_password-------------------------------//

exports.changePassword = async (req, res) => {
    try {
        const { oldPassword, newPassword, confirmPassword } = req.body;

        // Get user_id from JWT middleware
        const userId = req.insurance_admin._id; // JWT middleware sets req.insurance_admin
        console.log("Insurance Admin User ID:", userId);

        if (!oldPassword || !newPassword || !confirmPassword) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.PASSWORD_REQUIRED);
        }
        if (newPassword !== confirmPassword) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.PASSWORD_MISMATCH);
        }

        const user = await insuranceAdminAuthDao.findUserById(userId);
        if (!user) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.USER_NOT_FOUND);
        }

        // Compare old password
        const isMatch = await bcrypt.compare(oldPassword, user.password);
        if (!isMatch) {
            return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.OLD_PASSWORD_INCORRECT);
        }

        // Hash new password and update
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await insuranceAdminAuthDao.updateUserPassword(user._id, hashedPassword);

        return successResponse(req, res, {}, httpStatus.OK, SUCCESS_MESSAGE.PASSWORD_CHANGED);

    } catch (error) {
        console.error("changePassword error:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
    }
};

//-------------------------------logout-----------------------------------------//

exports.logout = async (req, res) => {
    try {
        const userId = req.insurance_admin._id;
        await insuranceAdminAuthTokenDao.deleteAuthToken(userId);

        return successResponse(req, res, {}, httpStatus.OK, SUCCESS_MESSAGE.LOGOUT_SUCCESS);
    } catch (error) {
        console.error("Logout error:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
    }
};

//---------------------------get_profile-----------------------------//

// exports.getProfile = async (req, res) => {
//   try {
//     const userId = req.insurance_admin._id;
//     const user = await insuranceAdminAuthDao.findInsuranceAdminDetail({ _id: userId });

//     if (!user) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.USER_NOT_FOUND);
//     }
//     const detail = await insuranceAdminDetailsDao.findByUserId(userId);

//     //  Sub-admin condition
//     if (user.created_by) {
//       const parentAdmin = await insuranceAdminAuthDao.findInsuranceAdminDetail({ _id: user.created_by });
//       const subAdminRole = await roleDao.findRoleById(user.role_id);
//       const permissions = await subAdminDao.findByRoleIdAndCreator(user.role_id._id, user.created_by);

//       const formattedPermissions = permissions.map((p) => ({
//         module_id: p.module_id?._id || null,
//         module_name: p.module_id?.name || null,
//         privilege_type: p.privilege_type || null,
//         revoke: p.revoke ?? false,
//       }));

//       const subAdminData = {
//         _id: user._id,
//         name: user.name,
//         email: user.email,
//         phone_number: user.phone_number || null,
//         status: user.status,
//         created_by: user.created_by,
//         parent_admin: parentAdmin ? parentAdmin.name : null,
//         role: subAdminRole
//           ? {
//               _id: subAdminRole._id,
//               role: subAdminRole.role,
//               editable: subAdminRole.editable,
//               status: subAdminRole.status,
//             }
//           : null,
//         permissions: formattedPermissions,
//         detail: detail || null, 
//       };

//       return successResponse(
//         req,
//         res,
//         { sub_admin: subAdminData },
//         httpStatus.OK,
//         SUCCESS_MESSAGE.PROFILE_FETCHED
//       );
//     }

//     //Admin condition
//     const adminData = {
//       _id: user._id,
//       role_id: user.role_id,
//       name: user.name,
//       email: user.email,
//       phone_number: user.phone_number,
//       status: user.status,
//       detail: detail || null, 
//       created_by: user.created_by || null,
//     };

//     return successResponse(
//       req,
//       res,
//       { admin: adminData },
//       httpStatus.OK,
//       SUCCESS_MESSAGE.PROFILE_FETCHED
//     );

//   } catch (error) {
//     console.error("Get profile error:", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
//   }
// };

// exports.getProfile = async (req, res) => {
//   try {
//     const userId = req.insurance_admin._id;
//     const user = await insuranceAdminAuthDao.findInsuranceAdminDetail({ _id: userId });

//     if (!user) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.USER_NOT_FOUND);
//     }

//     const detail = await insuranceAdminDetailsDao.findByUserId(userId);
//     const roleData = await roleDao.findRoleById(user.role_id);

//     // ----  role type ----
//     const isSubAdmin =
//       !!user.created_by && roleData && roleData.role !== "Insurance_Admin";

//     if (isSubAdmin) {
//       const permissions = await subAdminDao.findByRoleIdAndCreator(
//         user.role_id._id,
//         user.created_by
//       );

//       const formattedPermissions = permissions.map((p) => ({
//         module_id: p.module_id?._id || null,
//         module_name: p.module_id?.name || null,
//         privilege_type: p.privilege_type || null,
//         revoke: p.revoke ?? false,
//       }));

//       const subAdminData = {
//         _id: user._id,
//         role_type: "sub_admin",
//         name: user.name,
//         email: user.email,
//         phone_number: user.phone_number || null,
//         status: user.status,
//         created_by: user.created_by,
//         role: roleData
//           ? {
//               _id: roleData._id,
//               role: roleData.role,
//               editable: roleData.editable,
//               status: roleData.status,
//             }
//           : null,
//         permissions: formattedPermissions,
//         detail: detail || null,
//       };

//       return successResponse(
//         req,
//         res,
//         subAdminData, 
//         httpStatus.OK,
//         SUCCESS_MESSAGE.PROFILE_FETCHED
//       );
//     }

//     // ---- Admin condition ----
//     const adminData = {
//       _id: user._id,
//       role_type: "admin",
//       role_id: user.role_id,
//       name: user.name,
//       email: user.email,
//       phone_number: user.phone_number,
//       status: user.status,
//       detail: detail || null,
//       created_by: user.created_by || null,
//     };

//     return successResponse(
//       req,
//       res,
//       adminData, 
//       httpStatus.OK,
//       SUCCESS_MESSAGE.PROFILE_FETCHED
//     );

//   } catch (error) {
//     console.error("Get profile error:", error);
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       ERROR_MESSAGE.SERVER_ERROR
//     );
//   }
// };

exports.getProfile = async (req, res) => {
    try {
        const userId = req.insurance_admin._id;
        const user = await insuranceAdminAuthDao.findInsuranceAdminDetail({ _id: userId });

        if (!user) {
            const messages = await getErrorMessages(req);
            const ERROR_MESSAGE = messages.ERROR;
            return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.USER_NOT_FOUND);
        }

        const detail = await insuranceAdminDetailsDao.findByUserId(userId);
        const roleData = await roleDao.findRoleById(user.role_id);

        const userLanguage = (detail?.language && detail.language[0]) || "en";
        req.insurance_admin.language = userLanguage;

        const successMessages = await getSuccessMessages(req);
        const errorMessages = await getErrorMessages(req);
        const SUCCESS_MESSAGE = successMessages.SUCCESS;
        const ERROR_MESSAGE = errorMessages.ERROR;

        console.log("=============== SUCCESS MESSAGE LOADED ===============");
        console.log(SUCCESS_MESSAGE);
        console.log("=============== ERROR_MESSAGE MESSAGE LOADED ===============", ERROR_MESSAGE);

        const isSubAdmin = !!user.created_by && roleData && roleData.role !== "Insurance_Admin";

        if (isSubAdmin) {
            const permissions = await subAdminDao.findByRoleIdAndCreator(
                user.role_id._id,
                user.created_by
            );

            const formattedPermissions = permissions.map((p) => ({
                module_id: p.module_id?._id || null,
                module_name: p.module_id?.name || null,
                privilege_type: p.privilege_type || null,
                revoke: p.revoke ?? false,
            }));

            const subAdminData = {
                _id: user._id,
                role_type: "sub_admin",
                name: user.name,
                email: user.email,
                phone_number: user.phone_number || null,
                status: user.status,
                created_by: user.created_by,
                role: roleData
                    ? {
                        _id: roleData._id,
                        role: roleData.role,
                        editable: roleData.editable,
                        status: roleData.status,
                    }
                    : null,
                permissions: formattedPermissions,
                detail: detail || null,
            };

            return successResponse(
                req,
                res,
                subAdminData,
                httpStatus.OK,
                SUCCESS_MESSAGE.PROFILE_FETCHED
            );
        }

        // ---- Admin condition ----
        const adminData = {
            _id: user._id,
            role_type: "admin",
            role_id: user.role_id,
            name: user.name,
            email: user.email,
            phone_number: user.phone_number,
            status: user.status,
            detail: detail || null,
            created_by: user.created_by || null,
        };

        return successResponse(
            req,
            res,
            adminData,
            httpStatus.OK,
            SUCCESS_MESSAGE.PROFILE_FETCHED
        );
    } catch (error) {
        console.error("Get profile error:", error);
        const messages = await getErrorMessages(req);
        const ERROR_MESSAGE = messages.ERROR;
        return errorResponse(
            req,
            res,
            httpStatus.INTERNAL_SERVER_ERROR,
            ERROR_MESSAGE.SERVER_ERROR
        );
    }
};


// exports.getProfile = async (req, res) => {
//   try {
//     const userId = req.insurance_admin._id;
//     const user = await insuranceAdminAuthDao.findInsuranceAdminDetail({ _id: userId });

//     if (!user) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.USER_NOT_FOUND);
//     }

//     const detail = await insuranceAdminDetailsDao.findByUserId(userId);
//     const roleData = await roleDao.findRoleById(user.role_id);

//     // 🟢 determine user's preferred language
//     const userLanguage = (detail?.language && detail.language[0]) || "en";
//     req.insurance_admin.language = userLanguage; // attach dynamically to req for helper

//     const messages = await getSuccessMessages(req);
//     const SUCCESS_MESSAGE = messages.SUCCESS;
//     console.log("=============== SUCCESS MESSAGE LOADED ===============");
//     console.log(SUCCESS_MESSAGE);

//     const isSubAdmin = !!user.created_by && roleData && roleData.role !== "Insurance_Admin";

//     if (isSubAdmin) {
//       const permissions = await subAdminDao.findByRoleIdAndCreator(
//         user.role_id._id,
//         user.created_by
//       );

//       const formattedPermissions = permissions.map((p) => ({
//         module_id: p.module_id?._id || null,
//         module_name: p.module_id?.name || null,
//         privilege_type: p.privilege_type || null,
//         revoke: p.revoke ?? false,
//       }));

//       const subAdminData = {
//         _id: user._id,
//         role_type: "sub_admin",
//         name: user.name,
//         email: user.email,
//         phone_number: user.phone_number || null,
//         status: user.status,
//         created_by: user.created_by,
//         role: roleData
//           ? {
//               _id: roleData._id,
//               role: roleData.role,
//               editable: roleData.editable,
//               status: roleData.status,
//             }
//           : null,
//         permissions: formattedPermissions,
//         detail: detail || null,
//       };

//       return successResponse(
//         req,
//         res,
//         subAdminData,
//         httpStatus.OK,
//         SUCCESS_MESSAGE.PROFILE_FETCHED
//       );
//     }

//     // ---- Admin condition ----
//     const adminData = {
//       _id: user._id,
//       role_type: "admin",
//       role_id: user.role_id,
//       name: user.name,
//       email: user.email,
//       phone_number: user.phone_number,
//       status: user.status,
//       detail: detail || null,
//       created_by: user.created_by || null,
//     };

//     return successResponse(
//       req,
//       res,
//       adminData,
//       httpStatus.OK,
//       SUCCESS_MESSAGE.PROFILE_FETCHED
//     );
//   } catch (error) {
//     console.error("❌ Get profile error:", error);
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       ERROR_MESSAGE.SERVER_ERROR
//     );
//   }
// };
