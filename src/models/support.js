const mongoose = require("mongoose");
const CONST_KEY = require("../utils/constantKey");
const Schema = mongoose.Schema;

const supportSchema = new Schema(
    {
        user_id: {
            type: Schema.Types.ObjectId,
            ref: "user",
            required: true,
        },
        type: {
            type: String,
            enum: ["user", "insurance_admin"],
            default: null
        },
        issue: {
            type: String,
        },
        ticket_status: {
            type: Number,
            default: CONST_KEY.TICKET_STATUS.IN_PROGRESS
        },
        review: {
            type: String,
            default: null,
        },
        imageUpload: {
            type: String,
        },
        description: {
            type: String,
        },
        user_response: {
            type: String,
            default: null,
        },
        admin_response: {
            type: String,
            default: null,
        },
        created_by: {
            type: Schema.Types.ObjectId,
            ref: "user",
        },
        updated_by: {
            type: Schema.Types.ObjectId,
            ref: "user",
        },
    },
    { timestamps: true }
);

const Support = mongoose.model("support", supportSchema, "support");
module.exports = Support;