const Role = require("../../../models/role");
const CONST_KEY = require('../../../utils/constantKey');

module.exports.findRole = async (query) => {
  try {
    const role = await Role.findOne(query);
    return role;
  } catch (error) {
    throw error;
  }
};