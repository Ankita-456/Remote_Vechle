const Support = require("../../../models/support");

exports.getSupports = async (query = {}, options = {}) => {
  try {
    const { skip = 0, limit = 10, sort = { createdAt: -1 } } = options;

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

exports.countSupports = async (query = {}) => {
  try {
    return await Support.countDocuments(query);
  } catch (error) {
    console.error("Error in countSupports DAO:", error);
    throw error;
  }
};

// exports.getSupportById = async (ticketId) => {
//   try {
//     const ticket = await Support.findById(ticketId);
//     return ticket;
//   } catch (error) {
//     console.error("Error in getSupportById DAO:", error);
//     throw error;
//   }
// };
