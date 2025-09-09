const User = require("../../../models/user");

// Find user by phone number
exports.findUserByPhoneNumber = async (phone_number) => {
    try {
        return await User.findOne({ phone_number });
    } catch (error) {
        console.error("DAO Error in findUserByPhoneNumber:", error);
        throw new Error("Failed to fetch user by phone number");
    }
};

exports.findUserByEmail = async (email) => {
  return await User.findOne({ email });
};

// Create new user
exports.createUser = async (userData) => {
    try {
        return await User.create(userData);
    } catch (error) {
        console.error("DAO Error in createUser:", error);
        throw new Error("Failed to create user");
    }
};

// Terms & Condition

exports.acceptTerms = async (userId) => {
    try {
        if (!userId) throw new Error("User ID is required");

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { terms_accepted: true },
            { new: true } // Return the updated user document
        );
        if (!updatedUser) {
            throw new Error("User not found");
        }
        return updatedUser;
    } catch (error) {
        console.error("DAO Error - acceptTerms:", error);
        throw new Error("Failed to record terms acceptance");
    }
};
