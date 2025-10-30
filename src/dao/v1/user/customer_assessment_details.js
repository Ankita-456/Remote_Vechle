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
      //console.log("query ************* ",query)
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


  // Find by Mongo _id (if ever needed elsewhere)
  findCustomerDetailByAssessmentId: async (assessmentId) => {
    try {
      return await CustomerAssessmentDetails.findOne({ assessment_id: assessmentId });
    } catch (error) {
      console.error("DAO Error - findCustomerDetailByAssessmentId:", error);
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

  findAssessmentById: async (assessmentId) => {
    try {
      const mongoose = require("mongoose");

      if (!mongoose.Types.ObjectId.isValid(assessmentId)) return null;

      return await CustomerAssessmentDetails.findById(new mongoose.Types.ObjectId(assessmentId));
    } catch (error) {
      console.error("DAO Error - findAssessmentById:", error);
      throw error;
    }
  },

  updateCustomerDetail: async (customerDetailData) => {
    try {
      const { customer_assessment_id } = customerDetailData;

      if (!customer_assessment_id) throw new Error("customer_assessment_id is required");

      // Find existing record
      let detail = await CustomerAssessmentDetails.findOne({ customer_assessment_id });

      if (!detail) {
        // Record not found → throw error
        throw new Error("Customer detail not found for this assessment ID");
      }

      // Update fields
      Object.assign(detail, customerDetailData);
      return await detail.save();

    } catch (error) {
      console.error("DAO Error - updateCustomerDetail:", error);
      throw error;
    }
  },

  updateByAssessmentId: async (assessmentId, updateData) => {
    try {
      // Ensure assessmentId is an ObjectId
      const objId = new mongoose.Types.ObjectId(assessmentId);
      console.log("==================", objId)
      const updatedRecord = await CustomerAssessmentDetails.findOneAndUpdate(
        { customer_assessment_id: assessmentId },
        { $set: updateData },
        { new: true }
      );
      return updatedRecord;
    } catch (error) {
      console.error("Error in CustomerAssessmentDetails.updateByAssessmentId:", error);
      throw error;
    }
  },

  // Get details by assessment ID
  getByAssessmentId: async (assessmentId) => {
    try {
      return await CustomerAssessmentDetails.findOne({
        customer_assessment_id: new mongoose.Types.ObjectId(assessmentId),
      });
    } catch (error) {
      console.error("Error in CustomerAssessmentDetails.getByAssessmentId:", error);
      throw error;
    }
  },

  findAllVinInstructions: async () => {
    try {
      const instructions = await CustomerAssessmentDetails.find({
        $or: [
          { title: { $exists: true, $ne: "" } },
          { description: { $exists: true, $ne: "" } }
        ]
      }).select("title description image customer_assessment_id"); // pick only necessary fields

      return instructions;
    } catch (error) {
      console.error("DAO error in findAllVinInstructions:", error);
      throw error;
    }
  },

  getById: async (assessmentId) => {
    console.log("Fetching assessmentId:", assessmentId);
    if (!assessmentId) return null;

    // Use findOne with assessment_id field
    const assessment = await CustomerAssessmentDetails.findOne({ assessment_id: assessmentId });
    // console.log("Assessment fetched:", assessment);
    return assessment;
  },

  getLatestAssessmentByUserId: async (userId) => {
    if (!userId) return null;
    const assessment = await CustomerAssessmentDetails.findOne({ user_id: userId }).sort({ created_at: -1 });
    return assessment;
  },



  updateVehicleDetail: async (data) => {
    try {
      if (!data.customer_assessment_id) {
        throw new Error("customer_assessment_id is required for updateVehicleDetail");
      }

      return await CustomerAssessmentDetails.findOneAndUpdate(
        { customer_assessment_id: new mongoose.Types.ObjectId(data.customer_assessment_id) },
        { $set: data },
        { new: true, upsert: true }
      );
    } catch (error) {
      console.error("customerAssessmentDetailsDao.updateVehicleDetail error:", error);
      throw error;
    }
  },

  updateByAssessmentId: async (assessmentId, updateData) => {
    try {
      return await CustomerAssessmentDetails.findOneAndUpdate(
        { customer_assessment_id: new mongoose.Types.ObjectId(assessmentId) },
        { $set: updateData },
        { new: true }
      );
    } catch (error) {
      console.error("Error in updateByAssessmentId:", error);
      throw error;
    }
  },

  updateLocationCoordinates: async (assessmentId, coords) => {
    return await CustomerAssessmentDetails.findOneAndUpdate(
      { customer_assessment_id: assessmentId },
      { $set: { location_coordinates: coords } },
      { new: true }
    );
  }
}
