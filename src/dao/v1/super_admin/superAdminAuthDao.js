const SuperAdmin = require("../../../models/user");
const CONST_KEY = require("../../../utils/constantKey");

exports.findByEmail = async (email) => {
  try {
    const admin = await SuperAdmin.findOne({ email });
    return admin;
  } catch (error) {
    console.error("Error in findByEmail:", error);
    throw error;
  }
};

exports.createUser = async (userData) => {
  try {
    const user = new SuperAdmin(userData);
    const savedUser = await user.save();
    return savedUser;
  } catch (error) {
    console.error("Error in createUser:", error);
    throw error;
  }
};

exports.findByEmailAndRole = async ({ email, role_id }) => {
  try {
    const admin = await SuperAdmin.findOne({
      email,
      role_id,
      status: { $ne: CONST_KEY.STATUS.DELETED }
    });
    return admin;
  } catch (error) {
    console.error("Error in findByEmailAndRole:", error);
    throw error;
  }
};

exports.findOneWithPopulate = async (query) => {
  try {
    return await SuperAdmin.findOne(query).populate({
      path: "role_id",
      select: "role",
    });
  } catch (error) {
    console.error("Error in findOneWithPopulate:", error);
    throw error;
  }
};

exports.findById = async (id) => {
  try {
    return await SuperAdmin.findById(id).populate({
      path: "role_id",
      select: "role",
    });
  } catch (error) {
    console.error("Error in findById:", error);
    throw error;
  };
};
exports.updateUserById = async (id, updateData) => {
  try {
    return await SuperAdmin.findByIdAndUpdate(id, updateData, { new: true });
  } catch (error) {
    console.error("Error in updateUserById:", error);
    throw error;
  }
};