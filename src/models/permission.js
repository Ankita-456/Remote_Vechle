const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const CONST_KEY = require("../utils/constantKey");

// Define the Permission Management Schema schema
const PermissionManagementSchema = new Schema(
  {
    role_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "role",
    },
    module_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "insurance_admin_module",
    },
    privilege_type: {
      type: String,
      enum: [CONST_KEY.PRIVILEGE_TYPE.ADD, CONST_KEY.PRIVILEGE_TYPE.EDIT,
      CONST_KEY.PRIVILEGE_TYPE.VIEW, CONST_KEY.PRIVILEGE_TYPE.DELETE,
      CONST_KEY.PRIVILEGE_TYPE.EDIT_ACTIONS, CONST_KEY.PRIVILEGE_TYPE.ALL]
    },
    revoke: {
      type: Boolean,
      default: false
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user"
    },
  },
  {
    timestamps: true, // Automatically manage createdAt and updatedAt fields
  }
);

// Create a model based on the schema
const PermissionManagement = mongoose.model("permission_management", PermissionManagementSchema, "permission_management");

module.exports = PermissionManagement;
