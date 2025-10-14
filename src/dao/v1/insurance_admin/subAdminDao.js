const Permission=require("../../../models/permission");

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
