const Support = require("../../../models/support");
const User = require('../../../models/user');

// exports.getSupports = async (query = {}, options = {}) => {
//   try {
//     const { skip = 0, limit = 10, sort = { createdAt: -1 } } = options;

//     const tickets = await Support.find(query)
//       .sort(sort)
//       .skip(skip)
//       .limit(limit);

//     return tickets;
//   } catch (error) {
//     console.error("Error in getSupports DAO:", error);
//     throw error;
//   }
// };

// exports.countSupports = async (query = {}) => {
//   try {
//     return await Support.countDocuments(query);
//   } catch (error) {
//     console.error("Error in countSupports DAO:", error);
//     throw error;
//   }
// };

exports.getSupports = async (queryParams = {}, options = {}) => {
  try {
    const { search, status, skip = 0, limit = 10, sort = { createdAt: -1 } } = options;

    const query = {};
    if (status) {
      query.ticket_status = status;
    }
    if (search) {
      const matchedUsers = await User.find({
        name: { $regex: search, $options: "i" },
      }).select("_id");

      const userIds = matchedUsers.map((u) => u._id);

      query.$or = [
        { issue: { $regex: search, $options: "i" } },
        { user_id: { $in: userIds } },
      ];
    }
    const tickets = await Support.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit);

    return tickets;
  } catch (error) {
    console.error("Error in getSupports DAO:", error);
    throw error;
  }
};

exports.countSupports = async (options = {}) => {
  try {
    const { search, status } = options;
    const query = {};

    if (status) {
      query.ticket_status = status;
    }

    if (search) {
      const matchedUsers = await User.find({
        name: { $regex: search, $options: "i" },
      }).select("_id");
      const userIds = matchedUsers.map((u) => u._id);

      query.$or = [
        { issue: { $regex: search, $options: "i" } },
        { user_id: { $in: userIds } },
      ];
    }

    const count = await Support.countDocuments(query);
    return count;
  } catch (error) {
    console.error("Error in countSupports DAO:", error);
    throw error;
  }
};

exports.getSupportById = async (ticketId) => {
  try {
    const ticket = await Support.findById(ticketId);
    return ticket;
  } catch (error) {
    console.error("Error in getSupportById DAO:", error);
    throw error;
  }
};
