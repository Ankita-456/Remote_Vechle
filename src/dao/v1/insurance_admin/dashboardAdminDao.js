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

