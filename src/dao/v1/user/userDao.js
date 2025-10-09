const { default: mongoose } = require("mongoose");
const Role = require("../../../models/role");
const User = require("../../../models/user");
const CONST_KEY = require("../../../utils/constantKey");

exports.findByEmail = async (email) => {
    try {
        return await User.findOne({ email });
    } catch (error) {
        console.error("Error in findByEmail DAO:", error);
        throw error;
    }
};

exports.createUser = async (userData) => {
    try {
        console.log('userData ', userData)
        const user = new User(userData);
        return await user.save();
    } catch (error) {
        console.error("Error in createUser DAO:", error);
        throw error;
    }
};

exports.updateUser = async (userId, updateData) => {
    try {
        return await User.findByIdAndUpdate(userId, updateData, { new: true });
    } catch (error) {
        console.error("Error in updateUser DAO:", error);
        throw error;
    }
};

exports.findById = async (userId) => {
    try {
        return await User.findById(userId);
    } catch (error) {
        console.error("Error in findById DAO:", error);
        throw error;
    }
};

exports.countUsers = async (filter) => {
    try {
        return await User.countDocuments(filter);
    } catch (error) {
        console.error("Error in countUsers DAO:", error);
        throw error;
    }
};

exports.getUsers = async (filter, sortBy = "createdAt", order = "desc", page = 1, limit = 10) => {
    try {
        const sortOrder = order.toLowerCase() === "asc" ? 1 : -1;
        return await User.find(filter)
            .sort({ [sortBy]: sortOrder })
            .skip((page - 1) * limit)
            .limit(limit);
    } catch (error) {
        console.error("Error in getUsers DAO:", error);
        throw error;
    }
};

exports.softDeleteUser = async (userId, updatedBy) => {
    try {
        return await User.findByIdAndUpdate(
            userId,
            { status: CONST_KEY.STATUS.DELETED, updated_by: updatedBy }, // DELETED = 2
            { new: true }
        );
    } catch (error) {
        console.error("Error in softDeleteUser DAO:", error);
        throw error;
    }
};

exports.findByDetails = async (email, phone_number, name) => {
    return await User.findOne({
        $or: [
            { email: email || null },
            { phone_number: phone_number || null },
            { name: name || null }
        ]
    });
}

exports.create = async (userData) => {
    try {
        return await User.create(userData);
    } catch (error) {
        console.error("Error in UserDao.create:", error);
        throw error;
    }
};

exports.findRoleByName = async (roleName) => {
    try {
        return await Role.findOne({ role: roleName });
    } catch (error) {
        throw error;
    }
};

exports.findByPhoneNumber = async (phone_number) => {
    try {
        return await User.findOne({ phone_number });
    } catch (error) {
        throw error;
    }
};
exports.update = async (userId, data) => {
    try {
        return await User.findByIdAndUpdate(userId, data, { new: true });
    } catch (error) {
        throw error;
    }
};
exports.updateTenantStatus = async (id, status, updatedBy) => {
    return await User.findByIdAndUpdate(
        id,
        { status, updated_by: updatedBy },
        { new: true }
    );
};

exports.getById = async (id) => {
    try {
        return await User.findById(id);
    } catch (error) {
        console.error("DAO Error - getById:", error);
        throw error;
    }
};

exports.findUsersByRoleId = async (roleId) => {
    try {
        if (!roleId) return [];
        const _roleId = new mongoose.Types.ObjectId(roleId); 
        const users = await User.find({ role_id: _roleId });
        return users;
    } catch (error) {
        console.error("DAO Error - findUsersByRoleId:", error);
        throw error;
    }
};
