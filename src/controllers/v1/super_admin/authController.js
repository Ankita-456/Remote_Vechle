const bcrypt = require("bcryptjs");
const superAdminDao = require("../../../dao/v1/super_admin/superAdminAuthDao");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const jwt = require('jsonwebtoken');
const httpStatus = require("http-status");
const success_messages = require("../../../helpers/success_messages");
const CONST_KEY = require("../../../utils/constantKey");
const error_message = require("../../../helpers/error_messages")

// register - super_admin
exports.registerSuperAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_message.REQUIRED_FIELDS);
    }
    const existingUser = await superAdminDao.findByEmail(email);
    if (existingUser) {
      return errorResponse(req, res, httpStatus.CONFLICT, error_message.EMAIL_ALREADY_EXISTS);
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const userData = {
      name,
      email,
      password: hashedPassword,
      status: CONST_KEY.STATUS.ACTIVE,
    };
    const createdUser = await superAdminDao.createUser(userData);
    return successResponse(
      req,
      res,
      createdUser,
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

// login - super_admin
exports.loginSuperAdmin = async (req, res) => {
  try {
    const { email, phone_number, password } = req.body;

    // Validate input
    if ((!email && !phone_number) || !password) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_message.REQUIRED_FIELDS);
    }

    let user = null;

    if (email) {
      user = await superAdminDao.findByEmail(email);
      if (!user) {
        return errorResponse(req, res, httpStatus.NOT_FOUND, error_message.EMAIL_NOT_FOUND);
      }
    } else if (phone_number) {
      user = await superAdminDao.findUserByPhoneNumber(phone_number);
      if (!user) {
        return errorResponse(req, res, httpStatus.NOT_FOUND, error_message.PHONE_NOT_FOUND);
      }
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_message.INVALID_CREDENTIALS);
    }

    // Generate JWT
    const payload = { userId: user._id };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1d" });

    // Success response
    return successResponse(
      req,
      res,
      {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone_number: user.phone_number,
        },
      },
      httpStatus.OK,
      success_messages.LOGIN_SUCCESSED
    );
  } catch (error) {
    console.error("Error in loginSuperAdmin:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_message.LOGIN_FAILED,
      error_message
    );
  }
};
