const User = require('../../../models/user');
const Role = require('../../../models/role');
const CONST_KEY = require('../../../utils/constantKey');
const InsuranceAdminDetail = require("../../../models/insurance_admin_detail");
const { default: mongoose } = require('mongoose');

module.exports.createInsuranceAdmin = async (data) => {
    try {
        return await User.create(data);
    } catch (error) {
        console.error("Error creating insurance admin:", error);
        throw error;
    }
};

// module.exports.findInsuranceAdminDetail = async (query) => {
//     console.log("===============", query)
//     try {
//         const excludedRoles = await Role.find({
//             role: { $in: [CONST_KEY.ROLE.SUPER_ADMIN, CONST_KEY.ROLE.USER] }
//         }).select("_id");

//         const excludedRoleIds = excludedRoles.map(r => r._id);

//         return await User.findOne({
//             ...query,
//             role_id: { $nin: excludedRoleIds } // Exclude SUPER_ADMIN and USER roles
//         }).populate({
//             path: "role_id",
//             select: "_id role editable status"
//         });
//     }
//     catch (error) {
//         console.error("Error find insurance admin:", error);
//         throw error;
//     }
// };

module.exports.findInsuranceAdminDetail = async (query) => {
  try {
    const excludedRoles = await Role.find({
      role: { $in: [CONST_KEY.ROLE.SUPER_ADMIN, CONST_KEY.ROLE.USER] },
    }).select("_id");

    const excludedRoleIds = excludedRoles.map((r) => r._id);

    const insuranceAdmin = await User.findOne({
      ...query,
      role_id: { $nin: excludedRoleIds },
    })
      .populate({
        path: "role_id",
        select: "_id role editable status",
      })
      .populate({
        path: "created_by",
        select: "_id name email role",
      })
      .lean();

    if (!insuranceAdmin) return null;

    const creatorId = insuranceAdmin.created_by?._id || insuranceAdmin._id;

    const tenantBranding = await InsuranceAdminDetail.findOne({
      user_id: new mongoose.Types.ObjectId(creatorId),
    }).lean();

    return {
      ...insuranceAdmin,
      detail: tenantBranding || null,
    };
  } catch (error) {
    console.error("Error find insurance admin:", error);
    throw error;
  }
};

module.exports.updateInsuranceAdmin = async (where, updateData) => {
    try {
        return await User.updateOne(where, { $set: updateData });
    } catch (error) {
        console.error("Error update insurance admin:", error);
        throw error;
    }
};

exports.findUserById = async (userId) => {
    try {
        console.log(userId, "userID")
        return User.findById(userId);
    } catch (error) {
        console.error("Error find insurance admin:", error);
        throw error;
    }
};

exports.updateUserPassword = async (userId, hashedPassword) => {
    try {
        return User.findByIdAndUpdate(userId, { password: hashedPassword }, { new: true });
    } catch (error) {
        console.error("Error update insurance admin:", error);
        throw error;
    }
};

// exports.countInsuranceAdmin = async (query) => {
//     try {
//         const excludedRoles = await Role.find({
//             role: { $in: [CONST_KEY.ROLE.SUPER_ADMIN, CONST_KEY.ROLE.USER] }
//         }).select("_id");

//         const excludedRoleIds = excludedRoles.map(r => r._id);

//         return await User.countDocuments({
//             ...query,
//             role_id: { $nin: excludedRoleIds } // Exclude SUPER_ADMIN and USER roles
//         }).populate({
//             path: "role_id",
//             select: "_id role editable status"
//         });
//     }
//     catch (error) {
//         console.error("Error find insurance admin:", error);
//         throw error;
//     }
// };


exports.countInsuranceAdmin = async (query) => {
    try {
        const insuranceAdminRole = await Role.findOne({
            role: CONST_KEY.ROLE.INSURENCE_ADMIN
        }).select("_id");

        if (!insuranceAdminRole) {
            throw new Error("Insurance Admin role not found");
        }

        return await User.countDocuments({
            ...query,
            role_id: insuranceAdminRole._id // Only include insurance admins
        }).populate({
            path: "role_id",
            select: "_id role editable status"
        });
    } catch (error) {
        console.error("Error counting insurance admin:", error);
        throw error;
    }
};

// exports.getInsuranceAdmin = async (filter, sortBy, order, page, limit) => {
//     try {
//         const sortOrder = order.toLowerCase() === "asc" ? 1 : -1;

//         // Fetch excluded roles
//         const excludedRoles = await Role.find({
//             role: { $in: [CONST_KEY.ROLE.SUPER_ADMIN, CONST_KEY.ROLE.USER] }
//         }).select("_id");

//         const excludedRoleIds = excludedRoles.map(r => r._id);

//         // Merge role exclusion into filter
//         const finalFilter = {
//             ...filter,
//             role_id: { $nin: excludedRoleIds }
//         };

//         return await User.find(finalFilter)
//             .select("-password")
//             .sort({ [sortBy]: sortOrder })
//             .skip((page - 1) * limit)
//             .limit(limit);
//     } catch (error) {
//         console.error("Error in getInsuranceAdmin DAO:", error);
//         throw error;
//     }
// };

exports.getInsuranceAdmin = async (filter, sortBy, order, page, limit) => {
    try {
        const sortOrder = order.toLowerCase() === "asc" ? 1 : -1;

        const insuranceAdminRole = await Role.findOne({
            role: CONST_KEY.ROLE.INSURENCE_ADMIN
        }).select("_id");

        if (!insuranceAdminRole) {
            throw new Error("Insurance Admin role not found");
        }

        const finalFilter = {
            ...filter,
            role_id: insuranceAdminRole._id
        };

        return await User.find(finalFilter)
            .select("-password")
            .sort({ [sortBy]: sortOrder })
            .skip((page - 1) * limit)
            .limit(limit);
    } catch (error) {
        console.error("Error in getInsuranceAdmin DAO:", error);
        throw error;
    }
};

exports.countInsuranceAdmin = async (query) => {
    return User.countDocuments(query);
};

module.exports.findInsuranceAdmin = async (query, projection = null) => {
    try {
        if (query._id || query.email) {
            const result = await User.findOne(query, projection);
            return result;
        }
        const result = await User.find(query, projection);
        return result;
    } catch (error) {
        console.error("DAO - Error finding insurance admin detail:", error);
        throw error;
    }
};

module.exports.updateSubAdminById = async (userId, updateData) => {
    try {
        const updatedUser = await User.findOneAndUpdate(
            { _id: userId },
            { $set: updateData },
            { new: true }
        );
        return updatedUser;
    } catch (error) {
        console.error("DAO - Error updating sub-admin:", error);
        throw error;
    }
};

/**
 * Get all sub-admins created by a specific admin
 */
exports.getSubAdminsByCreator = async (adminId) => {
  try {
    const subAdmins = await User.find(
      { created_by: adminId, role_type: "sub_admin" },
      { _id: 1 }
    );
    return subAdmins.map((s) => s._id);
  } catch (error) {
    console.error("DAO - getSubAdminsByCreator error:", error);
    throw error;
  }
};

/**
 * Get all roles created by specific admin(s)
 */
exports.getRoleIdsByCreatedBy = async (adminIds) => {
  try {
    const roles = await Role.find(
      { created_by: { $in: adminIds } },
      { _id: 1 }
    );
    return roles.map((r) => r._id);
  } catch (error) {
    console.error("DAO - getRoleIdsByCreatedBy error:", error);
    throw error;
  }
};

/**
 * Generic find for User collection
 */
exports.find = async (filter = {}) => {
  try {
    return await User.find(filter);
  } catch (error) {
    console.error("DAO - find error:", error);
    throw error;
  }
};
