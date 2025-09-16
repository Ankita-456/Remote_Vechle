const SuperAdmin = require("../../../models/super_admin");

exports.findByEmail = async (email) => {
  return SuperAdmin.findOne({ email });
};

exports.createUser = async (userData) => {
  const user = new SuperAdmin(userData);
  return await user.save();
};
