const bcrypt = require("bcryptjs");
const superAdminDao = require("../../../dao/v1/super_admin/superAdminAuthDao");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const jwt = require('jsonwebtoken');
const httpStatus = require("http-status");
const success_messages = require("../../../helpers/success_messages");
const CONST_KEY = require("../../../utils/constantKey");

exports.registerSuperAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "All fields required");
    }

    const existingUser = await superAdminDao.findByEmail(email);
    if (existingUser) {
      return errorResponse(req, res, httpStatus.CONFLICT, "Super Admin already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const userData = {
      name,
      email,
      password: hashedPassword,
      status: CONST_KEY.STATUS.ACTIVE
    };

    const createdUser = await superAdminDao.createUser(userData);

    return successResponse(req, res, createdUser, httpStatus.CREATED, success_messages.USER_REGISTERED);

  } catch (error) {
    console.error("Error in registerSuperAdmin:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to register super admin", error.message);
  }
};




















exports.loginSuperAdmin = async (req, res) => {
  try {
    const { email, phone_number, password } = req.body;

    // Validate input
    if ((!email && !phone_number) || !password) {
      return errorResponse(
        req,
        res,
        httpStatus.BAD_REQUEST,
        "Email or phone number and password are required"
      );
    }
    let user = null;
    if (email) {
      user = await superAdminDao.findByEmail(email);
      if (!user) {
        return errorResponse(req, res, httpStatus.NOT_FOUND, "Email does not exist");
      }
    } else if (phone_number) {
      user = await superAdminDao.findUserByPhoneNumber(phone_number);
      if (!user) {
        return errorResponse(req, res, httpStatus.NOT_FOUND, "Phone number does not exist");
      }
    }
    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return errorResponse(req, res, httpStatus.UNAUTHORIZED, "Invalid credentials");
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
    console.error("Error in loginCustomer:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      "Failed to login",
      error.message
    );
  }
};
