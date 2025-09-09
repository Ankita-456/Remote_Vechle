const jwt = require("jsonwebtoken");
const User = require("../models/user");
const { errorResponse } = require("../utils/apiResponse");
const CONST_KEY = require("../utils/constantKey");
const Role = require("../models/role");
const AuthToken = require("../models/auth_token");
const error_messages = require("../helpers/error_messages");
const config = require('../config/config');
const httpStatus = require("http-status");

const verifyInsuranceAdminToken = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return errorResponse(req,res,httpStatus.UNAUTHORIZED,  error_messages.TOKEN_MISSING)
    }
    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = jwt.verify(token, config.JWT_SECRET);
    } catch (err) {
      console.log('err...... ',err)
      if (err.name === "TokenExpiredError") {
        return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_messages.TOKEN_IS_EXPIRED);
      } else if (err.name === "JsonWebTokenError") {
        return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_messages.TOKEN_IS_INVALID);
      }
    }
    const userToken = await AuthToken.findOne({
      user_id: decoded._id,
      token: token,
    });

    if (!userToken) {
      return errorResponse(req,res,httpStatus.NOT_FOUND,error_messages.TOKEN_IS_INVALID)
    }

    // Check if admin exists
    const admin = await User.findById({ _id: decoded._id }).populate({
      path: "role_id",
      select: "_id role",
    });

    if (!admin) {
      return errorResponse(req,res,httpStatus.NOT_FOUND,error_messages.USER_NOT_FOUND)
    }

    if (admin.role_id.role != CONST_KEY.ROLE.INSURENCE_ADMIN) {
      return errorResponse(req,res,httpStatus.UNAUTHORIZED,error_messages.UNAUTHORIZED_ROLE_NOT_FOUND)
    }

    const currentTime = Math.floor(Date.now() / 1000); // Current time in seconds
    if (decoded.exp < currentTime) {
      return errorResponse(req,res,httpStatus.UNAUTHORIZED, error_messages.TOKEN_IS_EXPIRED)
    }   
    req.insurance_admin = admin;
    req.insurance_admin_token = token

    next();
  } catch (error) {
    console.log(error, "error");
    return errorResponse(req,res,httpStatus.UNAUTHORIZED,error_messages.TOKEN_IS_INVALID)
  }
};

module.exports = {
  verifyInsuranceAdminToken
};
