const mongoose = require("mongoose");
const CONST_KEY = require("../utils/constantKey");

const insuranceAdminModuleSchema = new mongoose.Schema(
  {
    name : {
      type: String
    },
    status: {
      type: Number,
      default :  CONST_KEY.STATUS.ACTIVE
    }
  },
  {
    timestamps: true,
  }
);

// Create the model
const Insurance_Admin_Module = mongoose.model("insurance_admin_module", insuranceAdminModuleSchema,"insurance_admin_module");
module.exports = Insurance_Admin_Module;