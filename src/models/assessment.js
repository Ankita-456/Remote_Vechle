const mongoose = require("mongoose");

const photoSchema = new mongoose.Schema({
    type: { type: String, required: true },
    image_url: { type: String, required: true }
});

const assessmentSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    session_token: {
        type: String,
        required: true
    },
    vin_photo_url: {
        type: String
    },
    vin_text: {
        type: String
    },
    photos: [photoSchema],
    signature: {
        type: String
    },
    status: {
        type: String,
        enum: ["pending", "in_progress", "completed"],
        default: "pending"
    },
    rating: {
        type: String,
        enum: ["bad", "great", "regular"],
        default: "regular"
    },
}, {
    timestamps: true
});

const Assessment = mongoose.model("Assessment", assessmentSchema, "assessment");
module.exports = Assessment;
