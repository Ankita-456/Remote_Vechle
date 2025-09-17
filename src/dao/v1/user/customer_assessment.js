const CustomerAssessment = require("../../../models/customer_assessment");

const create = async (data) => {
  try {
    const assessment = new CustomerAssessment(data);
    return await assessment.save();
  } catch (error) {
    console.error("DAO Error - create:", error);
    throw error;
  }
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
  try {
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
  } catch (error) {
    console.error("DAO Error - getAll:", error);
    throw error;
  }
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

const getByStatus = async (status) => {
  try {
    return await CustomerAssessment.find({ assessment_status: status });
  } catch (error) {
    console.error("DAO Error - getByStatus:", error);
    throw error;
  }
};

const findById = async (id) => {
  try {
    return await CustomerAssessment.findById(id);
  } catch (error) {
    console.error("DAO Error - findById:", error);
    throw error;
  }
};

const findByEmail = async (email) => {
  try {
    return await CustomerAssessment.findOne({ email });
  } catch (error) {
    console.error("DAO Error - findByEmail:", error);
    throw error;
  }
};

  const findAll = async () => {
    try {
      return await CustomerAssessment.find().sort({ createdAt: -1 });
    } catch (error) {
      throw error;
    }
  };

module.exports = {
  create,
  getById,
  getAll,
  updateById,
  deleteById,
  save,
  getByStatus,
  findById,
  findByEmail,
  findAll
};
