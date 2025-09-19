const bcrypt = require("bcryptjs");
const superAdminDao = require("../../../dao/v1/super_admin/superAdminAuthDao");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const jwt = require('jsonwebtoken');
const httpStatus = require("http-status");
const success_messages = require("../../../helpers/success_messages");
const CONST_KEY = require("../../../utils/constantKey");
const error_message = require("../../../helpers/error_messages")
const AuthToken = require("../../../models/auth_token");
const Role = require("../../../models/role");
const config = require("../../../config/config");
const crypto = require("crypto");
const { sendMail } = require("../../../utils/mail");

// Register Super Admin
const registerSuperAdmin = async (req, res) => {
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

// Login Super Admin 
const loginSuperAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_message.REQUIRED_FIELDS);
    }

    const superAdmin = await superAdminDao.findOneWithPopulate({
      email,
      status: { $ne: CONST_KEY.STATUS.DELETED }
    });

    if (!superAdmin) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_message.USER_NOT_FOUND);
    }

    if (superAdmin.status === CONST_KEY.STATUS.INACTIVE) {
      return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_message.UNAUTHORIZED);
    }

    const roleName = superAdmin.role_id?.role || "NO_ROLE";
    if (roleName !== CONST_KEY.ROLE.SUPER_ADMIN) {
      return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_message.UNAUTHORIZED_SUPERADMIN);
    }

    const isMatch = await bcrypt.compare(password, superAdmin.password);
    if (!isMatch) {
      return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_message.INVALID_PASSWORD);
    }

    const token = jwt.sign(
      { _id: superAdmin._id, email: superAdmin.email, role: roleName },
      config.JWT_SECRET,
      { expiresIn: "1d" }
    );

    await AuthToken.findOneAndUpdate(
      { user_id: superAdmin._id },
      { token },
      { upsert: true, new: true }
    );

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
    if (!email) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_message.EMAIL_REQUIRED);
    }
    // Find super admin by email
    const superAdmin = await superAdminDao.findByEmail(email);
    if (!superAdmin) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_message.EMAIL_NOT_EXIST);
    }
    const resetToken = crypto.randomBytes(20).toString("hex");
    const resetTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");

    await AuthToken.findOneAndUpdate(
      { user_id: superAdmin._id },
      {
        resetPasswordToken: resetTokenHash,
        resetPasswordExpires: Date.now() + 15 * 60 * 1000
      },
      { upsert: true }
    );

    const resetLink = `${config.SUPER_ADMIN_URL}/reset-password?token=${resetToken}`;
    console.log("---------------", resetLink)
    const roleType = superAdmin.role_id?.role || "Super Admin";

    // Email content --------
    const emailSubject = "Password Reset Request";
    const emailBody = `
            Hello ${roleType},

            We received a request to reset your password for your ${roleType.replace("_", " ")} account.
            Please click the link below to reset your password:

            ${resetLink}

            If you did not request this, please ignore this email.
            `;

    // Send email
    await sendMail(superAdmin.email, emailSubject, emailBody);
    console.log("--------------", superAdmin.email, emailSubject, emailBody)
    return successResponse(req, res, null, httpStatus.OK, success_messages.PASSWORD_RESET_LINK);

  } catch (error) {
    console.error("forgotPasswordSuperAdmin error:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_message);
  }
};

// Reset Password
const resetPasswordSuperAdmin = async (req, res) => {
  try {
    const { token } = req.query; 
    const { newPassword, confirmPassword } = req.body;
    if (!token) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_message.RESET_TOKEN_REQUIRED);
    }
    if (!newPassword || !confirmPassword) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_message.NEW_PASSWORD_REQUIRED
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

    const resetTokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const tokenData = await AuthToken.findOne({
      resetPasswordToken: resetTokenHash,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!tokenData) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        error_message.EXPIRED_TOKEN
      );
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await superAdminDao.updateUserById(tokenData.user_id, { password: hashedPassword });

    await AuthToken.updateOne(
      { user_id: tokenData.user_id },
      { resetPasswordToken: null, resetPasswordExpires: null }
    );

    return successResponse(req, res, null, httpStatus.OK, success_messages.PASSWORD_RESET);
  } catch (error) {
    console.error("resetPasswordSuperAdmin error:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_message);
  }
};

// Change Password 
const changePasswordSuperAdmin = async (req, res) => {
  try {
    const { oldPassword, newPassword, confirmPassword } = req.body;
    const userId = req.user._id;

    console.log("User ID:", userId);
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
      error_message
    );
  }
};


module.exports = {
  registerSuperAdmin,
  loginSuperAdmin,
  forgotPasswordSuperAdmin,
  resetPasswordSuperAdmin,
  changePasswordSuperAdmin
}