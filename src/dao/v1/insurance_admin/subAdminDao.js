const Insurance_Admin_Module = require("../../../models/insurance_admin_module");
const PermissionManagement = require("../../../models/permission");
const Permission = require("../../../models/permission");
const mongoose = require("mongoose");

module.exports.insertManyPermission = (insertData) => {
  return Permission.insertMany(insertData);
};

module.exports.getPermissionsByRole = async (role_id) => {
  return Permission.find({ role_id });
};

module.exports.deletePermissionsByRole = async (role_id) => {
  return Permission.deleteMany({ role_id });
};

module.exports.updatePermissions = async (userId, updateData) => {
  try {
    const updated = await Permission.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true }
    );
    return updated;
  } catch (err) {
    console.error("DAO Error - updatePermissions:", err);
    throw err;
  }
};

module.exports.findByUserId = async (userId) => {
  try {
    return await Permission.find({ created_by: userId });
  } catch (err) {
    console.error("DAO Error - findByUserId:", err);
    throw err;
  }
};

module.exports.getPermissionsByRole = async (roleId, moduleId) => {
  try {
    const roleObjectId = new mongoose.Types.ObjectId(roleId);
    const moduleObjectId = new mongoose.Types.ObjectId(moduleId);
    const permissions = await PermissionManagement.find({
      role_id: roleObjectId,
      module_id: moduleObjectId,
      revoke: false
    }).select("privilege_type -_id");

    return permissions;
  } catch (error) {
    console.error(" getPermissionsByRole error:", error);
    return [];
  }
};

module.exports.findAllModules = async () => {
  try {
    const tt = await Insurance_Admin_Module.find({ status: 1 });
    return tt
  } catch (error) {
    console.error("Error fetching modules:", error);
    return [];
  }
}