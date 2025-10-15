const Role = require("../../../models/role");
const CONST_KEY = require('../../../utils/constantKey');

module.exports.findRole = async (query) => {
    console.log('query ', query)
    return Role.findOne(query);
};

module.exports.createSubAdminRole = async (data) => {
    try {
        return await Role.create(data);
    } catch (error) {
        console.error("Error creating role:", error);
        throw error;
    }
};

module.exports.getSubAdminRoleList = async (data) => {
    try {
        return await Role.find(data);
    } catch (error) {
        console.error("Error fetch role:", error);
        throw error;
    }
};


module.exports.updateSubAdminRole = async (where, updateData) => {
    try {
        return await Role.updateOne(where, { $set: updateData });
    } catch (error) {
        console.error("Error update Auth Token:", error);
        throw error;
    }
};

module.exports.findRoles = async (query, options = {}) => {
    const { skip = 0, limit = 0 } = options;
    return Role.find(query).skip(skip).limit(limit);
};

module.exports.countRoles = async (query) => {
    return Role.countDocuments(query);
};

module.exports.updateRole = async (role_id, updateData) => {
    return Role.findByIdAndUpdate(role_id, updateData, { new: true });
};

module.exports.findRoleById = async (roleId) => {
    try {
        return await Role.findById(roleId);
    } catch (error) {
        console.error("Error fetching role by ID:", error);
        return null;
    }
};