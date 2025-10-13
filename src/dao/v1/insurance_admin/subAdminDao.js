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
