const { default: mongoose } = require("mongoose");
const CustomerAssessment = require("../../../models/customer_assessment");
const User = require("../../../models/user");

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

const getByStatusDirect = async (status, page, limit, searchQuery, insurance_admin_id) => {
  try {
    const query = {};
    query.insurance_admin_id = insurance_admin_id;

    if (status !== undefined) {
      query.status = status;
    }
    // search filter
    if (searchQuery) {
      query.$or = [
        { policy_number: { $regex: searchQuery, $options: "i" } },
        { email: { $regex: searchQuery, $options: "i" } },
        { "description.en": { $regex: searchQuery, $options: "i" } },
        { "description.ru": { $regex: searchQuery, $options: "i" } },
        { "description.gr": { $regex: searchQuery, $options: "i" } },
      ];
    }
    const skip = (page - 1) * limit;
    let [data, total] = await Promise.all([
      CustomerAssessment.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      CustomerAssessment.countDocuments(query),
    ]);
    if (searchQuery) {
      const users = await User.find({
        $or: [
          { "name.en": { $regex: searchQuery, $options: "i" } },
          { "name.ru": { $regex: searchQuery, $options: "i" } },
          { "name.gr": { $regex: searchQuery, $options: "i" } },
        ],
      }).select("_id");

      if (users.length > 0) {
        const userIds = users.map((u) => u._id.toString());

        // Include assessments where user_id matches found users
        const userMatched = await CustomerAssessment.find({
          insurance_admin_id,
          ...(status !== undefined ? { status } : {}),
          user_id: { $in: userIds },
        }).sort({ createdAt: -1 });
        const allData = [...data, ...userMatched];
        const uniqueMap = new Map(allData.map((a) => [a._id.toString(), a]));
        data = Array.from(uniqueMap.values());
        total = data.length;
      }
    }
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

const getLatestAssessmentByUserId = async (userId) => {
  try {
    if (!userId) return null;
    const assessment = await CustomerAssessment.findOne({ user_id: userId }).sort({ created_at: -1 });
    return assessment;
  } catch (error) {
    console.error("DAO Error - getLatestAssessmentByUserId:", error);
    throw error;
  }
}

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
const getDistinctUserIds = async () => {
  try {
    return await CustomerAssessment.distinct("user_id", { user_id: { $ne: null } });
  } catch (err) {
    console.error(err);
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
  getDistinctUserIds
};
