const mongoose = require("mongoose");
const CONST_KEY = require("../utils/constantKey");

const roleSchema = new mongoose.Schema(
  {
    role: {
      type: String
    },
    editable: {
      type: Boolean,
    },
    status: {
      type: Number,
      default: CONST_KEY.STATUS.ACTIVE
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
    },
    updated_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
    },
  },
  {
    timestamps: true,
  }
);

// Create the model
const Role = mongoose.model("role", roleSchema, "role");
module.exports = Role;