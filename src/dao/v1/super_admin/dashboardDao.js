const Customer_Assessment = require("../../../models/customer_assessment");
const CONST_KEY = require('../../../utils/constantKey');

module.exports.getDashboardCustomerAssessment = async (query) => {
  try {
    const result = await Customer_Assessment.find(query);
    return result;
  } catch (error) {
    throw error;
  }
}

module.exports.getTopTenants = async (statusFilter) => {
  try {
    const pipeline = [
      {
        $match: {
          insurance_admin_id: { $ne: null }
        }
      },
      {
        $addFields: {
          insurance_admin_obj: {
            $cond: [
              { $eq: [{ $type: "$insurance_admin_id" }, "string"] },
              { $toObjectId: "$insurance_admin_id" },
              "$insurance_admin_id"
            ]
          }
        }
      },
      {
        $group: {
          _id: "$insurance_admin_obj",
          totalAssessments: { $sum: 1 }
        }
      },
      { $sort: { totalAssessments: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "user",
          localField: "_id",
          foreignField: "_id",
          as: "insurance_admin"
        }
      },
      { $unwind: { path: "$insurance_admin", preserveNullAndEmptyArrays: true } }
    ];

    // Apply statusFilter in pipeline (before projection)
    if (statusFilter !== undefined) {
      pipeline.push({
        $match: {
          "insurance_admin.status": Number(statusFilter) // ensure type matches DB
        }
      });
    }

    // Final projection
    pipeline.push({
      $project: {
        _id: 0,
        insurance_admin_id: "$_id",
        totalAssessments: 1,
        admin_name: { $ifNull: ["$insurance_admin.name", ""] },
        admin_email: { $ifNull: ["$insurance_admin.email", ""] },
        company_name: { $ifNull: ["$insurance_admin.company_name", ""] },
        admin_phone: { $ifNull: ["$insurance_admin.phone_number", ""] },
        contactPerson: { $ifNull: ["$insurance_admin.contactPerson", ""] },
        createdAt: { $ifNull: ["$insurance_admin.createdAt", ""] },
        status: {
          $switch: {
            branches: [
              { case: { $eq: ["$insurance_admin.status", CONST_KEY.STATUS.ACTIVE] }, then: "Active" },
              { case: { $eq: ["$insurance_admin.status", CONST_KEY.STATUS.INACTIVE] }, then: "Inactive" },
              { case: { $eq: ["$insurance_admin.status", CONST_KEY.STATUS.DELETED] }, then: "Deleted" },
              { case: { $eq: ["$insurance_admin.status", CONST_KEY.STATUS.SUSPENDED] }, then: "Suspended" }
            ],
            default: "Unknown"
          }
        }
      }
    });

    const result = await Customer_Assessment.aggregate(pipeline);
    return result;

  } catch (error) {
    throw error;
  }
};