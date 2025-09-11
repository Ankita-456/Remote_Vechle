const mongoose = require("mongoose");

const customerAssessmentDetailsSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    customer_assessment_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "CustomerAssessment",
        required: true
    },
    vin_image: {
        type: String
    },
    vin_number: {
        type: String
    },
    front_image: {
        type: String
    },
    rear_image: {
        type: String
    },
    front_left_image: {
        type: String
    },
    rear_left_image: {
        type: String
    },
    front_right_image: {
        type: String
    },
    rear_right_image: {
        type: String
    },
    signature_image: {
        type: String
    },
    ai_response: {
        type: mongoose.Schema.Types.Mixed // stores JSON data
    },
    status: {
        type: Number,
        required: true
    }
}, {
    timestamps: true // includes createdAt and updatedAt
});

const CustomerAssessmentDetails = mongoose.model("CustomerAssessmentDetails", customerAssessmentDetailsSchema, "customer_assessment_details");
module.exports = CustomerAssessmentDetails;
