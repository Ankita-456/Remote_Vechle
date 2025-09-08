const mongoose = require("mongoose");
const CONST_KEY = require("../utils/constantKey");

const userSchema = new mongoose.Schema(
  {
    role_id : {
      type: mongoose.Schema.Types.ObjectId,
      ref: "role",
    },
    name : {
      type: String
    },
    email: {
      type: String,
    },
    phone_number: {
      type: String,
    },
    image : {
      type: String,
    },
    password : {
      type: String,
    },
    status: {
      type: Number,
      default :  CONST_KEY.STATUS.ACTIVE
    }
  },
  {
    timestamps: true, // Automatically manage createdAt and updatedAt fields
  }
);

// Create the model
const User = mongoose.model("user", userSchema,"user");
module.exports = User;