const User = require('../../../models/user');
const Role = require('../../../models/role');
const CONST_KEY = require('../../../utils/constantKey');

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
        const excludedRoles = await Role.find({
            role: { $in: [CONST_KEY.ROLE.SUPER_ADMIN, CONST_KEY.ROLE.USER] }
        }).select("_id");

        const excludedRoleIds = excludedRoles.map(r => r._id);
        
        return await User.findOne({
            ...query,
            role_id: { $nin: excludedRoleIds } // Exclude SUPER_ADMIN and USER roles
        }).populate({
            path: "role_id",
            select: "_id role editable status"
        });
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
