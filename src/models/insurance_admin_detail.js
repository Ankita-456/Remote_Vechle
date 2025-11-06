const mongoose = require("mongoose");
const CONST_KEY = require("../utils/constantKey");

const insuranceAdminDetailSchema = new mongoose.Schema(
    {
        user_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user"
        },
        language: {
            type: [String]
        },
        agent_limit: {
            type: Number
        },
        branding: {
            type: Boolean
        },
        // footer: {
        //     en: { type: String },
        //     ru: { type: String },
        //     gr: { type: String }
        // },
        footer: {
            type:String
        },
        logo: {
            type: String
        },
        primary_color: {
            type: String,
        },
        secondary_color: {
            type: String,
        },
        text_allignment: {
            type: String,
        },
        contactPerson:{
            type: String
        },
        // contactPerson: {
        //     en: { type: String },
        //     ru: { type: String },
        //     gr: { type: String }
        // },
        status: {
            type: Number,
            default: CONST_KEY.STATUS.ACTIVE
        },
        updated_by: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
        }
    },
    {
        timestamps: true,
    }
);

// Create the model
const Insurance_Admin_Detail = mongoose.model("insurance_admin_detail", insuranceAdminDetailSchema, "insurance_admin_detail");
module.exports = Insurance_Admin_Detail;