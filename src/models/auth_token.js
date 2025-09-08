const mongoose = require("mongoose");
const CONST_KEY = require("../utils/constantKey");

const authTokenSchema = new mongoose.Schema(
  {
    token : {
      type: String
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user"
    }
  },
  {
    timestamps: true,
  }
);

// Create the model
const Auth_Token = mongoose.model("auth_token", authTokenSchema,"auth_token");
module.exports = Auth_Token;