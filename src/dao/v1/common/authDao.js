const Auth_Token = require("../../../models/auth_token");

module.exports.upsertAuthToken= async function (userId, token) {
  try {
    const result = await Auth_Token.findOneAndUpdate(
      { user_id: userId },                  // match by user_id
      { token, updated_at: new Date() },    // update values
      { upsert: true, new: true, setDefaultsOnInsert: true } // create if not exists
    );
    console.log('result ',result)
    return result;
  } catch (error) {
    console.error("Error in upsertAuthToken:", error);
    throw error;
  }
}
