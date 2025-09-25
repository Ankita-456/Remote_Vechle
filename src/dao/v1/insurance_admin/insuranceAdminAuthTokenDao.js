const Auth_Token = require('../../../models/auth_token');

module.exports.createAuthToken = async (data) => {
    try {
        return await Auth_Token.create(data);
    } catch (error) {
        console.error("Error creating Auth Token", error);
        throw error;
    }
};

module.exports.findAuthToken = async (query) => {
    try {
        return Auth_Token.findOne(query).populate("user_id")
    }
    catch (error) {
        console.error("Error find Auth Token:", error);
        throw error;
    }
};

module.exports.deleteAuthToken = async (query) => {
    try {
        return Auth_Token.findOneAndDelete(query)
    }
    catch (error) {
        console.error("Error delete Auth Token:", error);
        throw error;
    }
};


module.exports.updateAuthToken = async (where, updateData) => {
    try {
        return await Auth_Token.updateOne(where, { $set: updateData });
    } catch (error) {
        console.error("Error update Auth Token:", error);
        throw error;
    }
};

// Delete auth token (logout)
exports.deleteAuthToken = async (userId) => {
    try {
        return Auth_Token.deleteOne({ user_id: userId });
    } catch (error) {
        console.error("Error delete Auth Token:", error);
        throw error;
    }
};