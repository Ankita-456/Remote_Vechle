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
        },
        issue: {
            type: String,
        },
        ticket_status: {
            type: Number,
            default: CONST_KEY.TICKET_STATUS
        },
        review: {
            type: String,
            default: null,
        },
        imageUpload: {
            type: String,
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