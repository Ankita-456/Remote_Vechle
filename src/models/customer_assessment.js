const mongoose = require("mongoose");
const CONST_KEY = require("../utils/constantKey");

const customerAssessmentSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
    },
    shared_link: {
        type: String,
    },
    insurance_admin_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
    },
    policy_number: {
        type: String,
    },
    preferred_language: {
        type: String,
        enum: ["English", "Greek", "Russian", "Hebrew"],
        default: "English"
    },
    // assessment_status: {
    //     type: String,
    //     enum: ["Pending", "Completed", "Expired", "Flagged for Review"],
    //     default: "Pending"
    // },
    status: {
        type: Number,
        default: CONST_KEY.STATUS.ACTIVE
    },
    review: {
        type: String,
        default: ""
    },
    rating: {
        type: Number,
        min: 1,
        max: 5
    },
    location_permission: {
        type: Boolean,
        default: false
    },
    camera_permission: {
        type: Boolean,
        default: false
    },
    // location_coordinates: {
    //     latitude: {
    //         type: Number
    //     },
    //     longitude: {
    //         type: Number
    //     },
    // },
    terms_content: {
        type: String,
    },
    terms_accepted: {
        type: Boolean,
        default: false,
    },
    terms_accepted_at: {
        type: Date,
    },
    action: {
        type: String,
        enum: ["Accept", "Reject", "Resend", " "],
        default: " "
    },
    title: {
        type: String
    },
    description: {
        type: String
    },
    images: {
        type: String
    },
    expiresAt: {
        type: Date
    },
    license_plate: {
        type: String,
    },
    // vin_number: { type: String },       // SB1JC28E90F071898
    // decoded: {                            // Decoded vehicle info
    //     make: String,
    //     model: String,
    //     year: Number,
    //     engine: String,
    //     body: String,
    //     color: String,
    //     gearbox: Number
    // },
    // damage_analysis: [
    //     {
    //         side_of_image: { type: String },
    //         annotated_image_url: { type: String },
    //         message: { type: String },
    //         overlaps: [
    //             {
    //                 damage: { type: String },
    //                 part: { type: String },
    //                 ai_message: { type: String },
    //             },
    //         ],
    //     },
    // ],
},
    {
        timestamps: true // Adds createdAt and updatedAt
    });

const CustomerAssessment = mongoose.model("CustomerAssessment", customerAssessmentSchema, "customer_assessment");
module.exports = CustomerAssessment;
