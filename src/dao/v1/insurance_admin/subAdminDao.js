const Permission=require("../../../models/permission");

module.exports.insertManyPermission = (insertData) => {
  return Permission.insertMany(insertData);
};