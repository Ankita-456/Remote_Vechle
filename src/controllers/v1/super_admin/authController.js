const bcrypt = require("bcryptjs");
const superAdminDao = require("../../../dao/v1/super_admin/superAdminAuthDao");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const jwt = require('jsonwebtoken');
const httpStatus = require("http-status");
const success_messages = require("../../../helpers/success_messages");
const CONST_KEY = require("../../../utils/constantKey");
const error_message = require("../../../helpers/error_messages")
const roleDao = require("../../../dao/v1/common/roleDao");
const authDao = require("../../../dao/v1/common/authDao");
const config = require("../../../config/config");
const { sendMail } = require("../../../utils/mail")
const emailTemplate = require("../../../utils/emailTemplate");

// Register Super Admin
/*const registerSuperAdmin = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_message.REQUIRED_FIELDS);
    }

    const existingUser = await superAdminDao.findByEmail(email);
    if (existingUser) {
      return errorResponse(req, res, httpStatus.CONFLICT, error_message.EMAIL_ALREADY_EXISTS);
    }

    const roleDoc = await Role.findOne({ role: role });
    if (!roleDoc) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "Invalid role provided");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const userData = {
      name,
      email,
      password: hashedPassword,
      role_id: roleDoc._id,
      status: CONST_KEY.STATUS.ACTIVE
    };

    const createdUser = await superAdminDao.createUser(userData);

    const responseUser = {
      _id: createdUser._id,
      name: createdUser.name,
      email: createdUser.email,
      role_id: { _id: roleDoc._id, role: roleDoc.role },
      status: createdUser.status
    };

    return successResponse(
      req,
      res,
      responseUser,
      httpStatus.CREATED,
      success_messages.SUPER_ADMIN_REGISTERED
    );

  } catch (error) {
    console.error("Error in registerSuperAdmin:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_message.REGISTER_FAILED,
      error.message
    );
  }
};
*/

const loginSuperAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const role = await roleDao.findRole({
      role: CONST_KEY.ROLE.SUPER_ADMIN,
      editable: false, status: CONST_KEY.STATUS.ACTIVE
    })
    const superAdmin = await superAdminDao.findOneWithPopulate({
      email,
      status: { $ne: CONST_KEY.STATUS.DELETED },
      role_id: role._id
    });

    if (!superAdmin) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_message.USER_NOT_FOUND);
    }
    if (superAdmin.status === CONST_KEY.STATUS.INACTIVE) {
      return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_message.UNAUTHORIZED);
    }
    const isMatch = await bcrypt.compare(password, superAdmin.password);
    if (!isMatch) {
      return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_message.INVALID_PASSWORD);
    }
    const token = jwt.sign(
      { _id: superAdmin._id, email: superAdmin.email, role: superAdmin.role_id.role },
      config.JWT_SECRET,
      { expiresIn: config.JWT_ACCESS_EXPIRATION_MINUTES } // 1 day expiry
    );

    await authDao.upsertAuthToken(superAdmin._id, token)

    const responseUser = {
      _id: superAdmin._id,
      name: superAdmin.name,
      email: superAdmin.email,
      role_id: superAdmin.role_id,
      status: superAdmin.status
    };

    return successResponse(req, res, { superAdmin: responseUser, token }, httpStatus.OK, success_messages.LOGIN_SUCCEEDED);

  } catch (error) {
    console.error("superAdminLogin error:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_message.SERVER_ERROR);
  }
};

// Forgot Password
const forgotPasswordSuperAdmin = async (req, res) => {
  try {
    const { email } = req.body;

    const role = await roleDao.findRole({
      role: CONST_KEY.ROLE.SUPER_ADMIN,
      editable: false, status: CONST_KEY.STATUS.ACTIVE
    })

    const superAdmin = await superAdminDao.findOneWithPopulate({
      email,
      status: { $ne: CONST_KEY.STATUS.DELETED },
      role_id: role._id
    });

    if (!superAdmin) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_message.EMAIL_NOT_EXIST);
    }
    const token = jwt.sign({ email: superAdmin.email, id: superAdmin._id }, config.JWT_SECRET, { expiresIn: config.JWT_ACCESS_EXPIRATION_MINUTES });
    const baseURL = config.SUPER_ADMIN_URL
    const resetLink = `${baseURL}/reset-password?token=${token}`;
    const { emailSubject, emailBody } = emailTemplate.superAdminForgotPassword(resetLink);

    try {
      await sendMail(superAdmin.email, emailSubject, emailBody, null);
    } catch (error) {
      console.log(error, "error");
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_message.EMAIL_SEND);
    }
    return successResponse(
      req,
      res,
      null,
      httpStatus.OK,
      success_messages.PASSWORD_RESET_LINK
    );
  } catch (error) {
    console.error("forgotPasswordSuperAdmin error:", error.message);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_message.SERVER_ERROR);
  }
};

// Reset Password
const resetPasswordSuperAdmin = async (req, res) => {
  try {
    const { newPassword, confirmPassword, token } = req.body;

    if (newPassword !== confirmPassword) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_message.PASSWORD_CONFIRM_PSSSWORD
      );
    }
    let adminData
    try {
      adminData = jwt.verify(token, config.JWT_SECRET);
    } catch (error) {
      console.log(error, "error");
      if (error.name === "TokenExpiredError") {
        return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_message.TOKEN_IS_EXPIRED);
      }
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_message.TOKEN_IS_INVALID);
    }
    const role = await roleDao.findRole({
      role: CONST_KEY.ROLE.SUPER_ADMIN,
      editable: false, status: CONST_KEY.STATUS.ACTIVE
    })

    const superAdmin = await superAdminDao.findOneWithPopulate({
      _id: adminData.id,
      status: { $ne: CONST_KEY.STATUS.DELETED },
      role_id: role._id
    });
    if (!superAdmin) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_message.USER_NOT_FOUND);
    }
    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await superAdminDao.updateUserById(superAdmin._id, { password: hashedPassword });

    return successResponse(req, res, null, httpStatus.OK, success_messages.PASSWORD_RESET);
  } catch (error) {
    console.error("resetPasswordSuperAdmin error:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_message.SERVER_ERROR);
  }
};

// Change Password 
const changePasswordSuperAdmin = async (req, res) => {
  try {
    const { oldPassword, newPassword, confirmPassword } = req.body;
    const userId = req.super_admin._id;

    if (!oldPassword || !newPassword || !confirmPassword) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_message.PASSWORD_REQUIRED
      );
    }

    if (newPassword !== confirmPassword) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_message.PASSWORD_MISMATCH
      );
    }

    const superAdmin = await superAdminDao.findById(userId);
    if (!superAdmin) {
      return errorResponse(
        req,
        res,
        httpStatus.NOT_FOUND,
        error_message.USER_NOT_FOUND
      );
    }

    const isMatch = await bcrypt.compare(oldPassword, superAdmin.password);
    if (!isMatch) {
      return errorResponse(
        req,
        res,
        httpStatus.UNAUTHORIZED,
        error_message.OLD_PASSWORD_INCORRECT
      );
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await superAdminDao.updateUserById(userId, { password: hashedPassword });

    return successResponse(
      req,
      res,
      null,
      httpStatus.OK,
      success_messages.PASSWORD_CHANGED
    );
  } catch (error) {
    console.error("changePasswordSuperAdmin error:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_message.SERVER_ERROR
    );
  }
};

const logout = async (req, res) => {
  try {
    const user_detail = req.super_admin._id
    await authDao.deleteAuthToken(user_detail._id)
   return successResponse(req, res, {}, httpStatus.OK, success_messages.LOGOUT_SUCCESSFULLY);
  } catch (error) {
    console.log(error);
    return errorResponse(req,res,httpStatus.INTERNAL_SERVER_ERROR,error_message.SERVER_ERROR);
  }
};

const getSuperAdminProfile = async (req, res) => {
  try {
    const user_detail = req.super_admin._id
    let superAdmin = await superAdminDao.findById(user_detail._id);
    if(superAdmin){
      superAdmin = {
        _id : superAdmin._id,
        role_id : superAdmin.role_id,
        name : superAdmin.name,
        email : superAdmin.email,
        phone_number : superAdmin.phone_number,
        status : superAdmin.status
      }
    }
   return successResponse(req, res, superAdmin, httpStatus.OK, success_messages.PROFILE_GET_SUCCESSFULLY);
  } catch (error) {
    console.log(error);
    return errorResponse(req,res,httpStatus.INTERNAL_SERVER_ERROR,error_message.SERVER_ERROR);
  }
};

module.exports = {
  //registerSuperAdmin,
  loginSuperAdmin,
  forgotPasswordSuperAdmin,
  resetPasswordSuperAdmin,
  changePasswordSuperAdmin,
  logout,
  getSuperAdminProfile
}