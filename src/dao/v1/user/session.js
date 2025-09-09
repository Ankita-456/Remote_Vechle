const Session = require("../../../models/session");

// Create a new session
exports.createSession = async (data) => {
  try {
    return await Session.create(data);
  } catch (err) {
    console.error("DAO Error - createSession:", err);
    throw new Error("Unable to create session");
  }
};

// Find session by ID
exports.getSessionById = async (sessionId) => {
  try {
    return await Session.findById(sessionId);
  } catch (err) {
    console.error("DAO Error - getSessionById:", err);
    throw new Error("Unable to fetch session");
  }
};

// Save updated session
exports.saveSession = async (session) => {
  try {
    return await session.save();
  } catch (err) {
    console.error("DAO Error - saveSession:", err);
    throw new Error("Unable to save session");
  }
};
