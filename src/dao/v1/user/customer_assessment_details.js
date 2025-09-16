const CustomerAssessmentDetails = require("../../../models/customer_assessment_details");

module.exports = {
  create: async (data) => {
    return await CustomerAssessmentDetails.create(data);
  },

  findOne: async (query) => {
    return await CustomerAssessmentDetails.findOne(query);
  },

  updateById: async (id, data) => {
    return await CustomerAssessmentDetails.findByIdAndUpdate(id, data, { new: true });
  },

  findAll: async (query) => {
    return await CustomerAssessmentDetails.find(query);
  },
  getById: async (id) => {
    return await CustomerAssessmentDetails.findById(id);
  }
};
