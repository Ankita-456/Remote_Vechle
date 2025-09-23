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
      user_id: decoded.id,
      token: token,
    });

    if (!userToken) {
      return errorResponse(req,res,httpStatus.NOT_FOUND,error_messages.TOKEN_IS_INVALID)
    }

    // Check if admin exists
    const admin = await User.findById({ _id: decoded.id }).populate({
      path: "role_id",
      select: "_id role editable status",
    });

    if (!admin) {
      return errorResponse(req,res,httpStatus.NOT_FOUND,error_messages.USER_NOT_FOUND)
    }
    console.log('admin ',admin)
    if (admin.role_id.role == CONST_KEY.ROLE.SUPER_ADMIN || 
        admin.role_id.role == CONST_KEY.ROLE.USER
    ) {
      return errorResponse(req,res,httpStatus.UNAUTHORIZED,error_messages.UNAUTHORIZED_ROLE_LOGIN)
    }

    if (admin.role_id.status != CONST_KEY.STATUS.ACTIVE) {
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

const verifySuperAdminToken = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
     console.log('authHeader ',authHeader)
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return errorResponse(req,res,httpStatus.UNAUTHORIZED,  error_messages.TOKEN_MISSING)
    }
    const token = authHeader.split(" ")[1];
    console.log('token ',token)
    let decoded;
    try {
      decoded = jwt.verify(token, config.JWT_SECRET);
      console.log('decoded...... 11',decoded)
    } catch (err) {
      console.log('err...... ',err)
      if (err.name === "TokenExpiredError") {
        return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_messages.TOKEN_IS_EXPIRED);
      } else if (err.name === "JsonWebTokenError") {
        return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_messages.TOKEN_IS_INVALID);
      }
    }
    console.log('decoded...... ',decoded)
    const userToken = await AuthToken.findOne({
      user_id: decoded._id,
      token: token,
    });
    console.log('userToken...... ',userToken)
    if (!userToken) {
      return errorResponse(req,res,httpStatus.NOT_FOUND,error_messages.TOKEN_IS_INVALID)
    }

    // Check if admin exists
    const admin = await User.findById({ _id: decoded._id }).populate({
      path: "role_id",
      select: "_id role editable status",
    });

    if (!admin) {
      return errorResponse(req,res,httpStatus.NOT_FOUND,error_messages.USER_NOT_FOUND)
    }
    console.log('admin ',admin)
    if (admin.role_id.role != CONST_KEY.ROLE.SUPER_ADMIN && admin.role_id.editable != false )
     {
      return errorResponse(req,res,httpStatus.UNAUTHORIZED,error_messages.UNAUTHORIZED_ROLE_LOGIN)
    }

    if (admin.role_id.status != CONST_KEY.STATUS.ACTIVE) {
      return errorResponse(req,res,httpStatus.UNAUTHORIZED,error_messages.UNAUTHORIZED_ROLE_NOT_FOUND)
    }

    const currentTime = Math.floor(Date.now() / 1000); // Current time in seconds
    if (decoded.exp < currentTime) {
      return errorResponse(req,res,httpStatus.UNAUTHORIZED, error_messages.TOKEN_IS_EXPIRED)
    }   
    req.super_admin = admin;
    req.super_admin_token = token

    next();
  } catch (error) {
    console.log(error, "error");
    return errorResponse(req,res,httpStatus.UNAUTHORIZED,error_messages.TOKEN_IS_INVALID)
  }
};

module.exports = {
  verifyInsuranceAdminToken,
  verifySuperAdminToken
};
