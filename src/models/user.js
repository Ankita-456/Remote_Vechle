const mongoose = require("mongoose");
const CONST_KEY = require("../utils/constantKey");

const userSchema = new mongoose.Schema(
  {
    role_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "role",
    },
    name: {
      type: String
    },
    // name: {
    //   en: { type: String },
    //   ru: { type: String },
    //   gr: { type: String }
    // },
    email: {
      type: String,
    },
    country_code: {
      type: String,
    },
    phone_number: {
      type: String,
    },
    image: {
      type: String,
    },
    password: {
      type: String,
    },
    company_name: {
      type: String,
    },
    // customer_note: {
    //   en: { type: String },
    //   ru: { type: String },
    //   gr: { type: String }
    // },
    customer_note: {
      type: String
    },
    customer_id: {
      type: String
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
    deleted_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // Automatically manage createdAt and updatedAt fields
  }
);

// Create the model
const User = mongoose.model("user", userSchema, "user");
module.exports = User;