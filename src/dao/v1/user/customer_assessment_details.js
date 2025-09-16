const mongoose = require("mongoose");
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
  },

  findOneByAssessmentId: async (assessmentId) => {
    let idString = typeof assessmentId === "object" && assessmentId.assessment_id
      ? assessmentId.assessment_id
      : assessmentId;
    console.log("Extracted assessmentId string:", idString);
    const queryValue = new mongoose.Types.ObjectId(idString);
    const detail = await CustomerAssessmentDetails.findOne({ customer_assessment_id: queryValue });
    console.log("Found detail:", detail);
    return detail;
  }
};