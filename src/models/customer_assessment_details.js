const mongoose = require("mongoose");

const customerAssessmentDetailsSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
    customer_assessment_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "CustomerAssessment",
        required: true
    },
    vin_image: {
        type: String
    },
    // vin_number: {
    //     type: String
    // },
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
    odo_image: {
        type: String
    },
    signature_image: {
        type: String
    },
    // decoded: {
    //     // vin_number: String,
    //     make: String,
    //     model: String,
    //     year: String,
    //     engine: String,
    //     body: String,
    //     color: String,
    //     gearbox_type: Number
    // },
    status: {
        type: Number,
    },
    preferred_language: {
        type: String,
        enum: ["English", "Greek", "Russian", "Hebrew"],
        default: "English"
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
    review: {
        type: String,
        default: ""
    },
    rating: {
        type: Number,
        min: 1,
        max: 5
    },
    title: {
        type: String
    },
    description: {
        type: String
    },
    image: {
        type: String
    },
    vin_number: { type: String },
    ai_message: {
        type: String,
        default: null
    },
    decoded: {                            // Decoded vehicle info
        make: String,
        model: String,
        year: Number,
        engine: String,
        body: String,
        color: String,
        gearbox: Number
    },
    damage_analysis: [
        {
            side_of_image: { type: String },
            annotated_image_url: { type: String },
            message: { type: String },
            overlaps: [
                {
                    damage: { type: String },
                    part: { type: String },
                    ai_message: { type: String },
                },
            ],
        },
    ],
    location_coordinates: {
        latitude: {
            type: Number,
            default: null
        },
        longitude: {
            type: Number,
            default: null
        },
    },
}, {
    timestamps: true // includes createdAt and updatedAt
});

const CustomerAssessmentDetails = mongoose.model("CustomerAssessmentDetails", customerAssessmentDetailsSchema, "customer_assessment_details");
module.exports = CustomerAssessmentDetails;
