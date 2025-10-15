const Support = require("../../../models/support");

module.exports.createSupport = async (data) => {
  try {
    return await Support.create(data);
  } catch (err) {
    console.error("DAO Error - createSupport:", err);
    throw err;
  }
};

module.exports.getSupports = async (query = {}, options = {}) => {
  try {
    return await Support.find(query)
      .sort({ createdAt: -1 })
      .skip(options.skip || 0)
      .limit(options.limit || 0)
      .lean();
  } catch (err) {
    console.error("DAO Error - getSupports:", err);
    throw err;
  }
};

module.exports.getSupportById = async (id) => {
  try {
    return await Support.findById(id);
  } catch (err) {
    console.error("DAO Error - getSupportById:", err);
    throw err;
  }
};


module.exports.updateSupport = async (id, updateData) => {
  try {
    return await Support.findByIdAndUpdate(id, updateData, { new: true });
  } catch (err) {
    console.error("DAO Error - updateSupport:", err);
    throw err;
  }
};
