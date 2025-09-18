const jwt = require("jsonwebtoken");
const httpStatus = require("http-status");
const { errorResponse } = require("../utils/apiResponse");
const CONST_KEY = require("../utils/constantKey");
const config = require("../config/config");
const AuthToken = require("../models/auth_token");
const error_messages = require("../helpers/error_messages");

const verifySuperAdminToken = async (req, res, next) => {
    try {
        const token = req.headers["authorization"]?.split(" ")[1];
        if (!token) return errorResponse(req, res, httpStatus.UNAUTHORIZED,error_messages.TOKEN_MISSING);

        const decoded = jwt.verify(token, config.JWT_SECRET);

        const tokenData = await AuthToken.findOne({ user_id: decoded._id, token });
        if (!tokenData) return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_messages.TOKEN_IS_EXPIRED);

        if (decoded.role !== CONST_KEY.ROLE.SUPER_ADMIN) {
            return errorResponse(req, res, httpStatus.FORBIDDEN, error_messages.ACCESS_DENIED);
        }

        req.user = decoded;
        next();

    } catch (error) {
        console.error("verifySuperAdminToken error:", error);
        return errorResponse(req, res, httpStatus.UNAUTHORIZED, error_messages.TOKEN_IS_INVALID);
    }
};
module.exports = {
    verifySuperAdminToken
};
