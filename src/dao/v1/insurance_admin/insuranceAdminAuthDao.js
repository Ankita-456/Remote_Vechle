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
    // Exact match on email
    return User.findOne(filter);
};