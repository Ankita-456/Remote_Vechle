const CustomerAssessment = require("../../../models/customer_assessment");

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

exports.getById = async (id) => {
  return CustomerAssessment.findById(id);
};


const updateById = async (id, updateData) => {
  try {
    return await CustomerAssessment.findByIdAndUpdate(id, updateData, { new: true });
  } catch (error) {
    console.error("DAO Error - updateById:", error);
    throw error;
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

const getByStatusDirect = async (status, page, limit, searchQuery) => {
  try {
    const query = { status };
    // search filter (optional)
    if (searchQuery) {
      query.$or = [
        { name: { $regex: searchQuery, $options: "i" } },
        { email: { $regex: searchQuery, $options: "i" } },
        { policy_number: { $regex: searchQuery, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      CustomerAssessment.find(query).skip(skip).limit(Number(limit)),
      CustomerAssessment.countDocuments(query),
    ]);

    return {
      data,
      total,
      currentPage: Number(page),
      totalPages: Math.ceil(total / limit),
    };
  } catch (err) {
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
      { new: true } // updated document return kare
    );
  } catch (error) {
    console.error("DAO Error - updateFlag:", error);
    throw error;
  }
};

// customerAssessmentDao.js
const updateStatus = async (id, status) => {
  return await Assessment.findByIdAndUpdate(
    id,
    { status },
    { new: true }
  );
};

// customerAssessmentDao.js
const findById = async (id) => {
  return await Assessment.findById(id);
};


/**
 * Updates only the 'action' field of a customer assessment.
 * If action is "Resend", increments resend_count.
 * @param {String} id - Assessment ID
 * @param {String} action - Action value ("Accept", "Reject", "Resend")
 * @returns {Object|null} Updated assessment or null if invalid action
 */
const updateAssessmentActionOnly = async (id, action) => {
  try {
    const allowedActions = ["Accept", "Reject", "Resend"];
    if (!allowedActions.includes(action)) return null;

    let updateData = { action };

    if (action === "Resend") {
      updateData.$inc = { resend_count: 1 };
    }

    const updatedAssessment = await CustomerAssessment.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    return updatedAssessment;
  } catch (error) {
    console.error("DAO Error - updateAssessmentActionOnly:", error);
    throw error;
  }
};


module.exports = {
  create,
  getById,
  getAll,
  updateById,
  deleteById,
  save,
  getByStatusDirect,
  findByEmail,
  findAll,
  updateAssessmentAction,
  updateAssessment,
  getByStatusDirect,
  findLatestByUserId,
  findByAction,
  updateFlag,
  updateStatus,
  findById,
  updateAssessmentActionOnly
};
