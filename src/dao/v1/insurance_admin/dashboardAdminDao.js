const Customer_Assessment = require("../../../models/customer_assessment");
const CONST_KEY = require('../../../utils/constantKey');

module.exports.getDashboardAdminCustomerAssessment = async (query) => {
    try {
        const result = await Customer_Assessment.find(query);
        return result;
    } catch (error) {
        throw error;
    }
}


exports.getAllWithPagination = async (page, limit, filter = {}) => {
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    Customer_Assessment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    Customer_Assessment.countDocuments(filter),
  ]);

  const pagination = {
    total,
    page: Number(page),
    limit: Number(limit),
  };

  return { data, pagination };
};

exports.getSubAdminIdsByCreator = async (adminId) => {
  const subAdmins = await Customer_Assessment.find(
    { created_by: adminId, role_type: "sub_admin" },
    { _id: 1 }
  );
  return subAdmins.map(sa => sa._id);
};
