const { default: mongoose } = require("mongoose");
const CustomerAssessment = require("../../../models/customer_assessment");
const User = require("../../../models/user");
const CONST_KEY = require("../../../utils/constantKey");


const create = async (data) => {
  try {
    const assessment = new CustomerAssessment(data);
    return await assessment.save();
  } catch (error) {
    console.error("DAO Error - create:", error);
    throw error;
  }
};

const getById = async (id) => {
  try {
    return await CustomerAssessment.findById(id);
  } catch (error) {
    console.error("DAO Error - getById:", error);
    throw error;
  }
};

const getAll = async ({ page = 1, limit = 10, searchQuery = "" }) => {
  try {
    const query = {};

    if (searchQuery) {
      query.$or = [
        { review: { $regex: searchQuery, $options: "i" } },
        { shared_link: { $regex: searchQuery, $options: "i" } },
      ];
    }
    const assessments = await CustomerAssessment.find(query)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const totalItems = await CustomerAssessment.countDocuments(query);
    const totalPages = Math.ceil(totalItems / limit);

    return {
      data: assessments,
      pagination: {
        totalItems,
        totalPages,
        currentPage: page,
      },
    };
  } catch (error) {
    console.error("Error in customerAssessmentDao.getAll:", error);
    throw error;
  }
};


const getByAssessmentWiseID = async (userId) => {
  try {
    return await CustomerAssessment.find({ user_id: userId })
      .sort({ createdAt: -1 });
  } catch (err) {
    console.error("DAO Error - getByAssessmentWiseID:", err);
    throw err;
  }
};


const deleteById = async (id) => {
  try {
    return await CustomerAssessment.findByIdAndDelete(id);
  } catch (error) {
    console.error("DAO Error - deleteById:", error);
    throw error;
  }
};

const save = async (instance) => {
  try {
    return await instance.save();
  } catch (error) {
    console.error("DAO Error - save:", error);
    throw error;
  }
};

// const getByStatusDirect = async (status, page, limit, searchQuery, insurance_admin_id) => {
//   try {
//     const query = {};
//     query.insurance_admin_id = insurance_admin_id;
//     if (status != undefined) {
//       query.status = status
//     }
//     // search filter (optional)
//     if (searchQuery) {
//       query.$or = [
//         { name: { $regex: searchQuery, $options: "i" } },
//         { email: { $regex: searchQuery, $options: "i" } },
//         { policy_number: { $regex: searchQuery, $options: "i" } },
//       ];
//     }
//     console.log("query ", query)
//     const skip = (page - 1) * limit;

//     const [data, total] = await Promise.all([
//       CustomerAssessment.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
//       CustomerAssessment.countDocuments(query),
//     ]);

//     return {
//       data,
//       pagination: {
//         total,
//         currentPage: Number(page),
//         totalPages: Math.ceil(total / limit),
//       }

//     };
//   } catch (err) {
//     console.log('err  ', err)
//     throw err;
//   }
// };


const getByStatusDirect = async (status, page, limit, searchQuery, insurance_admin_ids) => {
  try {
    //const query = { insurance_admin_id };
    const idsInput = Array.isArray(insurance_admin_ids)
    ? insurance_admin_ids.filter(Boolean)
    : [insurance_admin_ids].filter(Boolean);

    if (idsInput.length === 0) {
      return {
        data: [],
        pagination: {
          total: 0,
          currentPage: Number(page),
          totalPages: 0,
        },
      };
    }


  const normalizedIds = idsInput.map((id) =>
    id instanceof mongoose.Types.ObjectId ? id : new mongoose.Types.ObjectId(id)
  );

  const query = {
    insurance_admin_id:
      normalizedIds.length === 1 ? normalizedIds[0] : { $in: normalizedIds },
  };

    if (status != undefined) {
      query.status = status;
    }
    if (searchQuery) {
      const matchedUsers = await User.find({
        $or: [
          { name: { $regex: searchQuery, $options: "i" } },
          { email: { $regex: searchQuery, $options: "i" } },
          { phone_number: { $regex: searchQuery, $options: "i" } }
        ]
      }).select("_id");

      const userIds = matchedUsers.map((u) => u._id);
      query.$or = [
        { policy_number: { $regex: searchQuery, $options: "i" } },
        { user_id: { $in: userIds } }
      ];
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      CustomerAssessment.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      CustomerAssessment.countDocuments(query),
    ]);

    return {
      data,
      pagination: {
        total,
        currentPage: Number(page),
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch (err) {
    console.log("err  ", err);
    throw err;
  }
};

const findByEmail = async (email) => {
  try {
    return await CustomerAssessment.findOne({ email });
  } catch (error) {
    console.error("DAO Error - findByEmail:", error);
    throw error;
  }
};

const findAll = async () => {
  try {
    return await CustomerAssessment.find().sort({ createdAt: -1 });
  } catch (error) {
    throw error;
  }
};

const updateAssessmentAction = async (id, action) => {
  if (!["Accept", "Reject", "Resend"].includes(action)) return null;

  let updateData = { action }; // always update action

  if (action === "Resend") {
    updateData = { ...updateData, $inc: { resend_count: 1 } };
    return await CustomerAssessment.findByIdAndUpdate(id, updateData, { new: true });
  } else {
    // Accept / Reject: do NOT change assessment_status, just update action
    return await CustomerAssessment.findByIdAndUpdate(id, updateData, { new: true });
  }
};

const updateAssessment = (id, updateData) => {
  return CustomerAssessment.findByIdAndUpdate(id, updateData, { new: true });
};

const findLatestByUserId = async (userId) => {
  try {
    return await CustomerAssessment.findOne({ user_id: userId })
      .sort({ createdAt: -1 }) // latest assessment
      .exec();
  } catch (error) {
    console.error("DAO Error - findLatestByUserId:", error);
    throw error;
  }
};

const findByAction = async (action) => {
  try {
    return await CustomerAssessment.find({ action });
  } catch (error) {
    throw error;
  }
};

const updateFlag = async (id, description) => {
  try {
    return await CustomerAssessment.findByIdAndUpdate(
      id,
      {
        assessment_status: 'Flagged for Review',
        description: description
      },
      { new: true }
    );
  } catch (error) {
    console.error("DAO Error - updateFlag:", error);
    throw error;
  }
};

const updateStatus = async (id, status) => {
  return await CustomerAssessment.findByIdAndUpdate(
    id,
    { status },
    { new: true }
  );
};

const updateAssessmentActionOnly = async (assessmentId, action, status) => {
  try {
    const updateData = { action };
    if (status !== undefined) updateData.status = status;

    return await CustomerAssessment.findByIdAndUpdate(
      assessmentId,
      { $set: updateData },
      { new: true }
    );
  } catch (error) {
    console.error("DAO Error - updateAssessmentActionOnly:", error);
    throw error;
  }
}

// const getLatestAssessmentByUserId = async (userId, adminId) => {
//   try {
//     if (!userId) return null;
//     const assessment = await CustomerAssessment.findOne({
//       user_id: userId,
//       insurance_admin_id: adminId,
//     }).sort({ createdAt: -1 });
//     return assessment;
//   } catch (error) {
//     console.error("DAO Error - getLatestAssessmentByUserId:", error);
//     throw error;
//   }
// };



// const getLatestAssessmentByUserId = async (userId, adminId, isSubAdmin, creatorAdminId = null) => {
//   try {
//     const query = { user_id: userId };

//     if (isSubAdmin) {
//       query.$or = [{ insurance_admin_id: adminId }];
//       if (creatorAdminId) {
//         query.$or.push({ insurance_admin_id: creatorAdminId });
//       }
//     } else {
//       query.insurance_admin_id = adminId;
//     }

//     return await CustomerAssessment.findOne(query).sort({ createdAt: -1 });
//   } catch (err) {
//     console.error("DAO Error - getLatestAssessmentByUserId:", err);
//     throw err;
//   }
// };



const findByUserId = async (userId) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new Error("Invalid userId");
    }

    const assessments = await CustomerAssessment.find({
      user_id: new mongoose.Types.ObjectId(userId)
    }).lean();

    return assessments;
  } catch (error) {
    console.error("Error in customerAssessmentDao.findByUserId:", error);
    throw error;
  }
}

const updateInternalNotes = async (assessmentId, notes) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(assessmentId)) {
      throw new Error("Invalid assessmentId");
    }

    const result = await CustomerAssessment.updateOne(
      { _id: new mongoose.Types.ObjectId(assessmentId) },
      { $set: { notes: notes, updated_at: new Date() } }
    );

    return result.modifiedCount > 0;
  } catch (error) {
    console.error("Error in updateInternalNotes:", error);
    throw error;
  }
};

const getAssessmentById = async (id) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error('Invalid assessment ID');
    }
    const assessment = await CustomerAssessment.findById(id).lean();
    return assessment;
  } catch (err) {
    console.error(err);
    throw err;
  }
};

const updateManyByUserId = async (userId, updateData) => {
  try {
    return CustomerAssessment.updateMany(
      { user_id: userId },
      { $set: updateData }
    );
  } catch (err) {
    console.error(err);
    throw err;
  }
}
// const getDistinctUserIds = async (adminId) => {
//   try {
//     return await CustomerAssessment.distinct("user_id", {
//       user_id: { $ne: null },
//       insurance_admin_id: adminId,
//     });
//   } catch (err) {
//     console.error("DAO Error - getDistinctUserIds:", err);
//     throw err;
//   }
// };

const ensureObjectId = (value) => {
  if (!value) return null;
  if (value instanceof mongoose.Types.ObjectId) {
    return value;
  }
  if (mongoose.Types.ObjectId.isValid(value)) {
    return new mongoose.Types.ObjectId(value);
  }
  return null;
};

const collectAdminHierarchyIds = async (loggedInUser, includeDescendants) => {
  const visited = new Map();
  const queue = [];

  const enqueue = (rawId) => {
    const objId = ensureObjectId(rawId);
    if (!objId) return;

    const key = objId.toString();
    if (!visited.has(key)) {
      visited.set(key, objId);
      if (includeDescendants) {
        queue.push(objId);
      }
    }
  };

  enqueue(loggedInUser?._id);

  if (!includeDescendants) {
    return Array.from(visited.values());
  }

  while (queue.length) {
    const batch = queue.splice(0, queue.length);
    const children = await User.find(
      {
        created_by: { $in: batch },
        status: { $ne: CONST_KEY.STATUS.DELETED },
      },
      { _id: 1 }
    ).lean();

    children.forEach((child) => enqueue(child._id));
  }

  return Array.from(visited.values());
};

const resolveAccessibleAdminIds = async (loggedInUser) => {
    const ids = new Set();
  
    if (loggedInUser?._id) {
      ids.add(loggedInUser._id.toString());
    }
    console.log("DAO - loggedInUser fetched:", loggedInUser);
    const isSubAdmin = loggedInUser?.role_id?.role?.toLowerCase() === "insurance_admin";
    
    console.log("DAO - isSubAdmin fetched:", isSubAdmin);
    if (isSubAdmin) {
      const children = await User.find(
        { created_by: loggedInUser._id },
        { _id: 1 }
      ).lean();
  
      children.forEach(({ _id }) => ids.add(_id.toString()));
    } else if (loggedInUser?.created_by) {
      ids.add(loggedInUser.created_by.toString());
    }
  
    return Array.from(ids).map(
      (id) =>
        id instanceof mongoose.Types.ObjectId ? id : new mongoose.Types.ObjectId(id)
    );
  };

// Get distinct user IDs based on logged-in user (admin/sub-admin)
const getDistinctUserIdss = async (loggedInUser) => {

  try {
    // const includeDescendants =
    //   loggedInUser.role_type?.toLowerCase() === "sub_admin";

    // const insuranceAdminIds = await collectAdminHierarchyIds(
    //   loggedInUser,
    //   includeDescendants
    // );

    // if (!insuranceAdminIds.length) {
    //   return [];
    // }
    // console.log("DAO - insuranceAdminIds user IDs fetched:", insuranceAdminIds);
    // const distinctUserIds = await CustomerAssessment.distinct("user_id", {
    //   user_id: { $ne: null },
    //   insurance_admin_id: { $in: insuranceAdminIds },
    //   //status: CONST_KEY.STATUS.ACTIVE,
    // });

     const insuranceAdminIds = await resolveAccessibleAdminIds(loggedInUser);
     console.log("DAO - insuranceAdminIds user IDs fetched:", insuranceAdminIds);
     const distinctUserIds = await CustomerAssessment.distinct("user_id", {
       user_id: { $ne: null },
       insurance_admin_id: { $in: insuranceAdminIds },
    });

    console.log("DAO - Distinct user IDs fetched:", distinctUserIds);
    return distinctUserIds;
  } catch (err) {
    console.error("DAO Error - getDistinctUserIdss:", err);
    throw err;
  }
};

const getLatestAssessmentByUserIds = async (userId, loggedInUser) => {
  try {
    // const includeDescendants =
    //   loggedInUser.role_type?.toLowerCase() === "sub_admin";

    // const insuranceAdminIds = await collectAdminHierarchyIds(
    //   loggedInUser,
    //   includeDescendants
    // );

    // if (!insuranceAdminIds.length) {
    //   return null;
    // }

    // const query = {
    //   user_id: userId,
    //   insurance_admin_id: { $in: insuranceAdminIds },
    //   //status: CONST_KEY.STATUS.ACTIVE,
    // };

    const insuranceAdminIds = await resolveAccessibleAdminIds(loggedInUser);
    console.log("DAO - insuranceAdminIds user IDs fetched:", insuranceAdminIds);
     const query = {
       user_id: userId,
       insurance_admin_id: { $in: insuranceAdminIds },
    };

    console.log("DAO - Query for latest assessment:", query);

    const latest = await CustomerAssessment.findOne(query).sort({
      createdAt: -1,
    });
    return latest;
  } catch (err) {
    console.error("DAO Error - getLatestAssessmentByUserIds:", err);
    throw err;
  }
};


// Get distinct user IDs based on logged-in user (admin/sub-admin)
const getDistinctUserIds = async (loggedInUser) => {
  try {
    let insuranceAdminIds = [];

    const isSubAdmin =
      loggedInUser.role_type?.toLowerCase() === "sub_admin" ||
      !!loggedInUser.created_by; // if created_by exists, treat as sub-admin

    if (isSubAdmin) {
      insuranceAdminIds = [loggedInUser._id];
      if (loggedInUser.created_by) insuranceAdminIds.push(loggedInUser.created_by);

      console.log("DAO - Sub-admin mode → fetching for:", insuranceAdminIds);
    } else {
      const subAdmins = await Admin.find({
        created_by: loggedInUser._id,
      }).select("_id");

      insuranceAdminIds = [loggedInUser._id, ...subAdmins.map(s => s._id)];
      console.log("DAO - Admin mode → fetching for:", insuranceAdminIds);
    }

    const distinctUserIds = await CustomerAssessment.distinct("user_id", {
      user_id: { $ne: null },
      insurance_admin_id: { $in: insuranceAdminIds },
    });

    console.log("DAO - Distinct user IDs fetched:", distinctUserIds);
    return distinctUserIds;
  } catch (err) {
    console.error("DAO Error - getDistinctUserIds:", err);
    throw err;
  }
};


const getLatestAssessmentByUserId = async (userId, loggedInUser) => {
  try {
    let insuranceAdminIds = [];

    const isSubAdmin =
      loggedInUser.role_type?.toLowerCase() === "sub_admin" ||
      !!loggedInUser.created_by; // sub-admin check again

    if (isSubAdmin) {
      insuranceAdminIds = [loggedInUser._id];
      if (loggedInUser.created_by) insuranceAdminIds.push(loggedInUser.created_by);
    } else {
      const subAdmins = await Admin.find({
        created_by: loggedInUser._id,
      }).select("_id");

      insuranceAdminIds = [loggedInUser._id, ...subAdmins.map(s => s._id)];
    }

    const query = {
      user_id: userId,
      insurance_admin_id: { $in: insuranceAdminIds },
    };

    console.log("DAO - Query for latest assessment:", query);

    const latest = await CustomerAssessment.findOne(query).sort({ createdAt: -1 });
    return latest;
  } catch (err) {
    console.error("DAO Error - getLatestAssessmentByUserId:", err);
    throw err;
  }
};



module.exports = {
  create,
  getById,
  getAll,
  deleteById,
  save,
  getByStatusDirect,
  findByEmail,
  findAll,
  updateAssessmentAction,
  updateAssessment,
  findLatestByUserId,
  findByAction,
  updateFlag,
  updateStatus,
  updateAssessmentActionOnly,
  getLatestAssessmentByUserId,
  findByUserId,
  updateInternalNotes,
  getAssessmentById,
  updateManyByUserId,
  getByAssessmentWiseID,
  getDistinctUserIds,
  getDistinctUserIdss,
  getLatestAssessmentByUserIds
};
