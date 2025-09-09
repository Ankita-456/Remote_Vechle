const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const bcrypt = require('bcrypt');
const CONST_KEY = require("../../../utils/constantKey");
const userDao = require("../../../dao/v1/user/userDao");
const jwt = require('jsonwebtoken');
const httpStatus = require("http-status");
const success_messages = require("../../../helpers/success_messages");

exports.registerCustomer = async (req, res) => {
  try {
    const { role_id, name, phone_number, email, password } = req.body;

    if (!phone_number || !password || !name || !role_id) {
      return errorResponse(res, httpStatus.BAD_REQUEST, "All required fields must be provided", 400);
    }
    const existingUser = await userDao.findUserByPhoneNumber(phone_number);
    if (existingUser) {
      console.log("Customer already exists, returning error");
      return errorResponse(res, httpStatus.NOT_FOUND, "Customer already exists", 404);
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const userData = {
      role_id,
      name,
      email,
      phone_number,
      password: hashedPassword,
      status: CONST_KEY.STATUS.ACTIVE,
    };
    const crateUser = await userDao.createUser(userData);
    // Success response
    return successResponse(res, success_messages.USER_REGISTERED, crateUser, 201);
  } catch (error) {
    console.error("Error in registerCustomer:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to create assessment", err.message);
  }
};

exports.loginCustomer = async (req, res) => {
  try {
    const { email, phone_number, password } = req.body;

    // Validate that either email or phone_number AND password is provided
    if ((!email && !phone_number) || !password) {
      return errorResponse(res, httpStatus.BAD_REQUEST, "All required fields must be provided", 400);
    }
    let user = null;
    if (email) {
      user = await userDao.findUserByEmail(email);
      if (!user) {
        return errorResponse(res, httpStatus.NOT_FOUND, "Email does not exist", 404);
      }
    } else if (phone_number) {
      user = await userDao.findUserByPhoneNumber(phone_number);
      if (!user) {
        return errorResponse(res, httpStatus.NOT_FOUND, "Phone number does not exist", 404);
      }
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return errorResponse(res, httpStatus.SERVICE_UNAVAILABLE, "Invalid credentials", 401);
    }

    // Generate JWT token
    const payload = {
      userId: user._id,
      role: user.role_id,
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });
    return successResponse(res, success_messages.LOGIN_SUCCESSED, {
      token,
      user: {
        id: user._id,
        name: user.name,
        phone_number: user.phone_number,
        email: user.email,
        role_id: user.role_id,
        status: user.status,
      },
    });
  } catch (error) {
    console.error("Error in loginCustomer:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to create assessment", err.message);
  }
};

exports.acceptedTerms = async (req, res) => {
  try {
    const userId = req.body.userId
    console.log("User ID:", userId);

    if (!userId) {
      return errorResponse(res, httpStatus.BAD_REQUEST, "User ID is required", 400);
    }
    const updatedUser = await userDao.acceptTerms(userId);
    return successResponse(res, success_messages.TERMS_ADN_CONDITION, updatedUser, 200);
  } catch (err) {
    console.error("Error in acceptedTerms ", err.message);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to create assessment", err.message);
  }
};