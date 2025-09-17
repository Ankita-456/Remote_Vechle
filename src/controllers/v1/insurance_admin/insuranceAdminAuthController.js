const ERROR_MESSAGE = require("../../../helpers/error_messages");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const insuranceAdminAuthDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthDao");
const insuranceAdminAuthTokenDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthTokenDao");
const CONST_KEY = require("../../../utils/constantKey");
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const superAdminAuthDao = require("../../../dao/v1/super_admin/superAdminAuthDao");
const { sendMail } = require("../../../utils/mail");
const success_messages = require("../../../helpers/success_messages");
const config = require("../../../config/config");
const roleDao = require("../../../dao/v1/insurance_admin/roleDao");
const error_messages = require("../../../helpers/error_messages");

module.exports.insuranceAdminLogin = async (req, res) => {
  const { email, password } = req.body;
  try {
    //const role = await roleDao.findRole({ role: CONST_KEY.ROLE.INSURENCE_ADMIN })
    const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
      email: email, status: { $ne: CONST_KEY.STATUS.DELETED }, //role_id: role._id
    });
    if (!admin) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.INSURANCE_ADMIN_NOT_REGISTER);
    }
    if (admin && admin.status == CONST_KEY.STATUS.INACTIVE) {
      return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.INSURANCE_ADMIN_NOT_AUTHORIZED);
    }
    if (admin && (admin.role_id.role == CONST_KEY.ROLE.SUPER_ADMIN ||
      admin.role_id.role == CONST_KEY.ROLE.USER)
    ) {
      return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.UNAUTHORIZED_ROLE_LOGIN);
    }
    // Step 2: Compare password
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.INVALID_PASSWORD);
    }

    // Step 3: Generate JWT token
    const token = jwt.sign({ id: admin._id, email: admin.email }, config.JWT_SECRET, { expiresIn: '1d' });

    let tokenData = await insuranceAdminAuthTokenDao.findAuthToken({ user_id: admin._id });
    if (tokenData) {
      await insuranceAdminAuthTokenDao.updateAuthToken({ user_id: admin._id }, { token: token });
    } else {
      await insuranceAdminAuthTokenDao.createAuthToken({ user_id: admin._id, token: token });
    }
    const adminData = {
      _id: admin._id,
      role_id: admin.role_id,
      name: admin.name,
      email: admin.email,
      phone_number: admin.phone_number,
      status: admin.status
    }
    return successResponse(req, res, { admin: adminData, token }, httpStatus.OK, SUCCESS_MESSAGE.LOGIN_SUCCESS);

  } catch (error) {
    console.log(error, "error");
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
  }
};

module.exports.forgotPassword = async (req, res) => {
  const { email, roleType } = req.body;    // roleType: "INSURANCE_ADMIN" or "SUPER_ADMIN"
  try {
    let admin, role, baseURL;
    if (roleType === CONST_KEY.ROLE.INSURENCE_ADMIN) {
      role = await roleDao.findRole({ role: CONST_KEY.ROLE.INSURENCE_ADMIN });
      admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
        email: email,
        role_id: role._id,
        status: { $ne: CONST_KEY.STATUS.DELETED }
      });
      baseURL = config.INSURANCE_ADMIN_URL;

    } else if (roleType === CONST_KEY.ROLE.SUPER_ADMIN) {
      role = await roleDao.findRole({ role: CONST_KEY.ROLE.SUPER_ADMIN });
      admin = await superAdminAuthDao.findByEmailAndRole({
        email: email,
        role_id: role._id,
        status: { $ne: CONST_KEY.STATUS.DELETED }
      });
      baseURL = config.SUPER_ADMIN_URL;

    } else {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.ROLE_TYPE_INVALID);
    }

    // If user exists, generate token and send email (optional, errors ignored)
    if (admin && admin.status !== CONST_KEY.STATUS.DELETED && admin.status !== CONST_KEY.STATUS.INACTIVE) {
      try {
        const token = jwt.sign(
          { email: admin.email, id: admin._id, role: roleType },
          config.JWT_SECRET,
          { expiresIn: "1d" }
        );
        const resetLink = `${baseURL}/reset-password?token=${token}`;
        const emailSubject = "Password Reset Request";
        const emailBody = `
          Hello ${roleType},

          We received a request to reset your password for your ${roleType.replace("_", " ")} account.
          Please click the link below to reset your password:

          ${resetLink}

          If you did not request this, ignore this email.
        `;
        await sendMail(email, emailSubject, emailBody, null);
      } catch (e) {
        console.log("Email send failed:", e.message);
      }
    }
    return successResponse(req, res, {}, httpStatus.OK, success_messages.PASSWORD_RESET);

  } catch (error) {
    console.log(error, "Error in forgotPassword");
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.PASSWORD_RESET_FAILED,
      error.message
    );
  }
};