const CustomerAssessment = require("../../../models/customer_assessment");

const create = async (data) => {
  const assessment = new CustomerAssessment(data);
  return await assessment.save();
};

const getById = async (id) => {
  try {
    return await CustomerAssessment.findById(id);
  } catch (error) {
    console.error("DAO Error - getById:", error);
    throw error;
  }
};

const getAll = async ({ page = 1, limit = 10, sortBy = "createdAt", sortOrder = "desc", search = "" }) => {
  const query = {
    $or: [
      { "customer.name": { $regex: search, $options: "i" } },
      { "customer.phone": { $regex: search, $options: "i" } },
      { policy_number: { $regex: search, $options: "i" } }
    ]
  };

  const assessments = await CustomerAssessment.find(query)
    .sort({ [sortBy]: sortOrder === "desc" ? -1 : 1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  const total = await CustomerAssessment.countDocuments(query);

  return { assessments, total, page: parseInt(page), pages: Math.ceil(total / limit) };
};

exports.getById = async (id) => {
  return await CustomerAssessment.findById(id);
};

const updateById = async (id, updateData) => {
  try {
    return await CustomerAssessment.findByIdAndUpdate(id, updateData, { new: true });
  } catch (error) {
    console.error("DAO Error - updateById:", error);
    throw error;
  }
};

const deleteById = async (id) => {
  try {
    return await CustomerAssessment.findByIdAndDelete(id);
  } catch (error) {
    console.error("DAO Error - deleteById:", error);
    throw error;
  }
};

const save = async (instance) => {
  try {
    return await instance.save();
  } catch (error) {
    console.error("DAO Error - save:", error);
    throw error;
  }
};

// Get assessments by status
const getByStatus = async (status) => {
  return await CustomerAssessment.find({ assessment_status: status });
};

const findById= async(id) => {
  return await CustomerAssessment.findById(id);
}
const findByEmail = async (email) => {
    return await CustomerAssessment.findOne({ email });
}

module.exports = {
  create,
  getById,
  getAll,
  updateById,
  deleteById,
  save,
  getByStatus,
  findById,
  findByEmail
};
