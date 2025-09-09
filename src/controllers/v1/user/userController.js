const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const bcrypt = require('bcrypt');
const CONST_KEY = require("../../../utils/constantKey");
const userDao = require("../../../dao/v1/user/userDao");

exports.registerCustomer = async (req, res) => {
    try {
        const { role_id, name, phone_number, email, password } = req.body;

        if (!phone_number || !password || !name || !role_id) {
            return errorResponse(res, "All required fields must be provided", 400);
        }
        const existingUser = await userDao.findUserByPhoneNumber(phone_number);
        if (existingUser) {
            console.log("Customer already exists, returning error");
            return errorResponse(res, "Customer already exists", 409);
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
        return successResponse(res, "Customer registered successfully", crateUser, 201);
    } catch (error) {
        console.error("Controller Error in registerCustomer:", error);
        return errorResponse(res, "Internal Server Error. Please try again later.", 500, error.message);
    }
};
