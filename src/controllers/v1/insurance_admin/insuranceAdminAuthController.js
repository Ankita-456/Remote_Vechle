const ERROR_MESSAGE = require("../../../helpers/error_messages");
const SUCCESS_MESSAGE = require("../../../helpers/success_messages");
const {successResponse,errorResponse} = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const insuranceAdminAuthDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthDao");
const insuranceAdminAuthTokenDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthTokenDao");
const CONST_KEY = require("../../../utils/constantKey");
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// module.exports.insuranceAdminLogin = async (req, res) => {
//     console.log('88888888888888888')
//     const { email, password } = req.body;
//     try {
//         const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
//             email : email ,status: { $ne: CONST_KEY.STATUS.DELETED }
//         });
//         if (!admin) {
//             return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.INSURANCE_ADMIN_NOT_REGISTER);
//         }
//         if (admin && admin.status == CONST_KEY.STATUS.INACTIVE) {
//             return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.INSURANCE_ADMIN_NOT_AUTHORIZED);
//         }
//         // Step 2: Compare password
//         const isMatch = await bcrypt.compare(password, admin.password);
//         if (!isMatch) {
//             return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.INVALID_PASSWORD);  
//         }

//         // Step 3: Generate JWT token
//         const token = jwt.sign({ id: admin._id, email: admin.email }, config.JWT_SECRET, { expiresIn: '1d' });

//         let tokenData = await insuranceAdminAuthTokenDao.findAuthToken({user_id : admin._id});
        
//         if (tokenData) {
//             await insuranceAdminAuthTokenDao.updateAuthToken({user_id : admin._id},{token :token});
//         } else {
//             await insuranceAdminAuthTokenDao.createAuthToken({user_id :admin._id,token : token});
//         }

//         return successResponse(req, res, { admin, token}, httpStatus.OK, SUCCESS_MESSAGE.LOGIN_SUCCESS);

//     } catch (error) {
//         console.log(error,"error");
//         return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
//     }
// };




const superAdminAuthDao = require("../../../dao/v1/super_admin/superAdminAuthDao");


module.exports.insuranceAdminLogin = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return errorResponse(res, 400, "Email and password required");
        }

        // Insurance Admin (case-insensitive)
        let user = await insuranceAdminAuthDao.findInsuranceAdminDetail({
            email: { $regex: new RegExp(`^${email}$`, "i") },
            status: { $ne: CONST_KEY.STATUS.DELETED }
        });
        let role = "INSURANCE_ADMIN";

        // Super Admin (exact match)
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

