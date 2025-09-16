const ERROR_MESSAGE = require("../../../helpers/error_messages");
const {successResponse,errorResponse} = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const insuranceAdminAuthDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthDao");
const insuranceAdminAuthTokenDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthTokenDao");
const CONST_KEY = require("../../../utils/constantKey");
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const superAdminAuthDao = require("../../../dao/v1/super_admin/superAdminAuthDao");
const { sendMail } = require("../../../utils/mail");

module.exports.insuranceAdminLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return errorResponse(res, 400, "Email and password required");
        }
        let user = await insuranceAdminAuthDao.findInsuranceAdminDetail({
            email: { $regex: new RegExp(`^${email}$`, "i") },
            status: { $ne: CONST_KEY.STATUS.DELETED }
        });
        let role = "INSURANCE_ADMIN";
        if (!user) {
            user = await superAdminAuthDao.findByEmail(email);
            role = "SUPER_ADMIN";
        }
        if (!user) return errorResponse(req, res, 404, "User not registered");
        if (user.status === CONST_KEY.STATUS.INACTIVE) {
            return errorResponse(req, res, 401, "User not authorized");
        }
        // Compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return errorResponse(res, 401, "Invalid credentials");

        // Generate JWT token
        const token = jwt.sign(
            { id: user._id, email: user.email, role },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );
        // Save token only for Insurance Admin
        if (role === "INSURANCE_ADMIN") {
            let tokenData = await insuranceAdminAuthTokenDao.findAuthToken({ user_id: user._id });
            if (tokenData) {
                await insuranceAdminAuthTokenDao.updateAuthToken({ user_id: user._id }, { token });
            } else {
                await insuranceAdminAuthTokenDao.createAuthToken({ user_id: user._id, token });
            }
        }
        const { password: _, ...userData } = user.toObject();
        return successResponse(req, res, { user: userData, token, role }, 200, "Login successful");
    } catch (error) {
        console.error("Login error:", error);
         return errorResponse(
              req,
              res,
              httpStatus.INTERNAL_SERVER_ERROR,
              "Failed to upload VIN",
              error.message
            );
    }
};


module.exports.forgotPassword = async (req, res) => {
  const { email, roleType } = req.body; // roleType must be "INSURANCE_ADMIN" or "SUPER_ADMIN"
  try {
    let admin, role, baseURL;

    if (roleType === CONST_KEY.ROLE.INSURENCE_ADMIN) {
      // Insurance Admin flow
      role = await roleDao.findRole({ role: CONST_KEY.ROLE.INSURENCE_ADMIN });
      admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
        email: email,
        role_id: role._id,
        status: { $ne: CONST_KEY.STATUS.DELETED }
      });
      baseURL = config.INSURANCE_ADMIN_URL;

    } else if (roleType === CONST_KEY.ROLE.SUPER_ADMIN) {
      // Super Admin flow
      role = await roleDao.findRole({ role: CONST_KEY.ROLE.SUPER_ADMIN });
      admin = await superAdminAuthDao.findSuperAdminDetail({
        email: email,
        role_id: role._id,
        status: { $ne: CONST_KEY.STATUS.DELETED }
      });
      baseURL = config.SUPER_ADMIN_URL;

    } else {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, "Invalid role type provided");
    }

    // Check if user exists
    if (!admin) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.ADMIN_NOT_REGISTER);
    }
    if (admin.status === CONST_KEY.STATUS.INACTIVE) {
      return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.ADMIN_NOT_AUTHORIZED);
    }

    // Generate token
    const token = jwt.sign(
      { email: admin.email, id: admin._id, role: roleType },
      config.JWT_SECRET,
      { expiresIn: "1d" }
    );

    // Reset link
    const resetLink = `${baseURL}/reset-password?token=${token}`;

    // Email body
    const emailSubject = "Password Reset Request";
    const emailBody = `
      Hello ${roleType},

      We received a request to reset your password for your ${roleType.replace("_", " ")} account.
      If you made this request, please click the link below to reset your password:

      ${resetLink}

      If you did not request a password reset, please ignore this email.
      This link will expire in 1 day for your security.

      Thank you,
      ${roleType.replace("_", " ")} Support Team
    `;

    try {
      await sendMail(email, emailSubject, emailBody, null);
    } catch (error) {
      console.log(error, "error while sending email");
      return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.EMAIL_SEND);
    }

    return successResponse(req, res, {}, httpStatus.OK, SUCCESS_MESSAGE.RESET_PASSWORD_LINK);

  } catch (error) {
    console.log(error, "error in forgotPassword");
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
  }
};