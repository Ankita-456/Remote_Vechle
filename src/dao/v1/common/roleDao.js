const Role = require("../../../models/role");
const CONST_KEY = require('../../../utils/constantKey');

module.exports.findRole = async (query) => {
  return Role.findOne(query);
};