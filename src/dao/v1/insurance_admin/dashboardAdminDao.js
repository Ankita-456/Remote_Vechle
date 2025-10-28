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

module.exports.getAllWithPagination = async (page, limit, insurance_admin_id) => {
    try {
        const skip = (page - 1) * limit;
        const query = { insurance_admin_id };
        const data = await Customer_Assessment.find(query)
            .skip(skip)
            .limit(Number(limit))
            .sort({ createdAt: -1 });
        const total = await Customer_Assessment.countDocuments(query);
        const pagination = { total, page: Number(page), limit: Number(limit) };
        return { data, pagination };
    } catch (error) {
        throw error;
    }
}
