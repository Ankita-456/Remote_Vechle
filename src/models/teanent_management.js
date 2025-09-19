const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema({
    companyName: {
        type: String,
        required: true
    },
    companyAdminEmail: {
        type: String,
        required: true
    },
    phoneNumber: {
        type: String,
        required: true
    },
    defaultLanguages: [{
        type: String,
        default: []
    }],
    maxAgentLimit: {
        type: Number,
        default: 0
    },
    enableBranding: {
        type: Boolean,
        default: true
    },
    footer: {
        type: String
    },
    upload_logo: {
        type: String
    }, // store uploaded logo URL or path
    primaryColor: {

        type: String
    },
    secondaryColor: {
        type: String
    },
    assessment_volume: {
        type: Number
    },
    status: {
        type: String,
        enum: ['Active', 'Suspend'],
        default: 'Active'
    },
    textAlignment: {
        type: String,
        enum: ['Left', 'Center', 'Right'],
        default: 'Left'
    },
}, { timestamps: true });

module.exports = mongoose.model('Tenant', tenantSchema);
