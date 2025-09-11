const mongoose = require("mongoose");

const customerAssessmentSchema = new mongoose.Schema({
    user_id: {
        type: String, // Assuming this is a string (not an ObjectId)
        required: true
    },
    shared_link: {
        type: String,
        required: true
    },
    insurance_admin_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    assessment_status: {
        type: Number,
        required: true
    },
    policy_number: {
        type: String,
        required: true
    },
    preferred_language: {
        type: String,
        required: true
    },
    status: {
        type: Number,
        required: true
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
}, {
    timestamps: true // Adds createdAt and updatedAt
});

const CustomerAssessment = mongoose.model("CustomerAssessment", customerAssessmentSchema, "customer_assessment");
module.exports = CustomerAssessment;
