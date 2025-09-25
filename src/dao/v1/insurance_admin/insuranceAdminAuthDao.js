const User = require('../../../models/user');

module.exports.createInsuranceAdmin = async (data) => {
    try {
        return await User.create(data);
    } catch (error) {
        console.error("Error creating insurance admin:", error);
        throw error;
    }
};

module.exports.findInsuranceAdminDetail = async (query) => {
    try {
        return User.findOne(query).populate("role_id")
    }
    catch (error) {
        console.error("Error find insurance admin:", error);
        throw error;
    }
};

module.exports.updateInsuranceAdmin = async (where, updateData) => {
    try {
        return await User.updateOne(where, { $set: updateData });
    } catch (error) {
        console.error("Error update insurance admin:", error);
        throw error;
    }
};

exports.findInsuranceAdminDetail = async (filter) => {
    try {
        return User.findOne(filter);
    } catch (error) {
        console.error("Error find insurance admin:", error);
        throw error;
    }
};

exports.findUserById = async (userId) => {
    try {
        console.log(userId, "userID")
        return User.findById(userId);
    } catch (error) {
        console.error("Error find insurance admin:", error);
        throw error;
    }
};

exports.updateUserPassword = async (userId, hashedPassword) => {
    try {
        return User.findByIdAndUpdate(userId, { password: hashedPassword }, { new: true });
    } catch (error) {
        console.error("Error update insurance admin:", error);
        throw error;
    }
};
