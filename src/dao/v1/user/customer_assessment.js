const CustomerAssessment = require("../../../models/customer_assessment");

const create = async (data) => {
  try {
    return await CustomerAssessment.create(data);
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

const getAll = async (filter = {}) => {
  try {
    return await CustomerAssessment.find(filter);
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

module.exports = {
  create,
  getById,
  getAll,
  updateById,
  deleteById,
  save,
};
