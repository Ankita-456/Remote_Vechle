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
    },
    created_by : {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
    },
    updated_by : {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
    },
    acceptenceTerma: {
      type: Boolean,
      default: false
    },
    permissions: {
      location: {
        type: Boolean,
        default: false
      },
      camera: {
        type: Boolean,
        default: false
      }
    },
    terms_accepted: {
      type: Boolean,
      default: false
    },
  },
  {
    timestamps: true, // Automatically manage createdAt and updatedAt fields
  }
);

// Create the model
const User = mongoose.model("user", userSchema,"user");
module.exports = User;