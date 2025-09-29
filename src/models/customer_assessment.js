const mongoose = require("mongoose");
const CONST_KEY = require("../utils/constantKey");

const customerAssessmentSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
    },
    /*customer_name: {
        type: String,
    },
    customer_phone: {
        type: String,
    },
    customer_email: {
        type: String
    },*/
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
    location_coordinates: {
        latitude: {
            type: Number
        },
        longitude: {
            type: Number
        },
    },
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
},
    {
        timestamps: true // Adds createdAt and updatedAt
    });

const CustomerAssessment = mongoose.model("CustomerAssessment", customerAssessmentSchema, "customer_assessment");
module.exports = CustomerAssessment;
