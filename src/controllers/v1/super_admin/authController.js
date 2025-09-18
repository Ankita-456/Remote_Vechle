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

module.exports = {
  registerSuperAdmin,
  loginSuperAdmin
}