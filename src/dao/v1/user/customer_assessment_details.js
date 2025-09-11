const CustomerAssessmentDetails = require("../../../models/customer_assessment_details");

const create = async (data) => {
  try {
    return await CustomerAssessmentDetails.create(data);
  } catch (error) {
    console.error("Error in create:", error);
    throw error; 
  }
};

const getById = async (id) => {
  try {
    console.log("Fetching assessment with id:", id);
    const assessment = await CustomerAssessmentDetails.findById(id);
    console.log("Fetched assessment:-------------------", assessment);
    return assessment;
  } catch (error) {
    console.error("Error in getById:", error);
    throw error;
  }
};

const updateById = async (id, updateData) => {
  try {
    const updated = await CustomerAssessmentDetails.findByIdAndUpdate(id, updateData, { new: true });
    return updated;
  } catch (error) {
    console.error("Error in updateById:", error);
    throw error;
  }
};

const save = async (instance) => {
  try {
    return await instance.save();
  } catch (error) {
    console.error("Error in save:", error);
    throw error;
  }
};

module.exports = {
  create,
  getById,
  updateById,
  save,
};
