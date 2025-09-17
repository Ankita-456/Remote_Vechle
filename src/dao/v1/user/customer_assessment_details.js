const mongoose = require("mongoose");
const CustomerAssessmentDetails = require("../../../models/customer_assessment_details");

module.exports = {
  create: async (data) => {
    try {
      return await CustomerAssessmentDetails.create(data);
    } catch (error) {
      console.error("Error in create:", error);
      throw error;
    }
  },

  findOne: async (query) => {
    try {
      return await CustomerAssessmentDetails.findOne(query);
    } catch (error) {
      console.error("Error in findOne:", error);
      throw error;
    }
  },

  updateById: async (id, data) => {
    try {
      return await CustomerAssessmentDetails.findByIdAndUpdate(id, data, { new: true });
    } catch (error) {
      console.error("Error in updateById:", error);
      throw error;
    }
  },

  findAll: async (query) => {
    try {
      return await CustomerAssessmentDetails.find(query);
    } catch (error) {
      console.error("Error in findAll:", error);
      throw error;
    }
  },

  getById: async (id) => {
    try {
      return await CustomerAssessmentDetails.findById(id);
    } catch (error) {
      console.error("Error in getById:", error);
      throw error;
    }
  },

  findOneByAssessmentId: async (assessmentId) => {
    try {
      const idString =
        typeof assessmentId === "object" && assessmentId.assessment_id
          ? assessmentId.assessment_id
          : assessmentId;

      console.log("Extracted assessmentId string:", idString);

      const queryValue = new mongoose.Types.ObjectId(idString);
      const detail = await CustomerAssessmentDetails.findOne({ customer_assessment_id: queryValue });

      console.log("Found detail:", detail);
      return detail;
    } catch (error) {
      console.error("Error in findOneByAssessmentId:", error);
      throw error;
    }
  },
};
