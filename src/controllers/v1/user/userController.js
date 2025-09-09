const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const User = require("../../../models/user");
const bcrypt = require('bcrypt');
const CONST_KEY = require("../../../utils/constantKey");

exports.registerCustomer = async (req, res) => {
    try {
        const { role_id, name, phone_number, email, password } = req.body;
        if (!phone_number) {
            return errorResponse(res, "phone_number is required", 400);
        }
        const existingUser = await User.findOne({ phone_number: phone_number });
        if (existingUser) {
            console.log("Customer already exists, returning error");
            return errorResponse(res, "Customer already exists", 400);
        }

        console.log("No existing user found, creating new user...");
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            role_id,
            name,
            email,
            phone_number,
            password: hashedPassword,
            status: CONST_KEY.STATUS.ACTIVE
        });
        console.log("============user========")
        return successResponse(res, "Customer registered successfully", user, 200);
    } catch (err) {
        console.error("Error in registerCustomer:", err);
        return errorResponse(res, "Internal Server Error, Please try again later", 500, err.message);
    }
};


