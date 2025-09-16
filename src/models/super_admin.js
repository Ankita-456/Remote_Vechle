const mongoose = require("mongoose");

const superAdminSchema = new mongoose.Schema({
    role_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "role",
    },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    status: { type: Number, default: 1 } // 1 = ACTIVE, 0 = INACTIVE, 2 = DELETED
}, { timestamps: true });

module.exports = mongoose.model("SuperAdmin", superAdminSchema);
