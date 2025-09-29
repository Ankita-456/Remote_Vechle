const InsuranceAdminDetail = require("../../../models/insurance_admin_detail");

exports.createInsuranceAdminDetail = async (detailData) => {
    try {
        const detail = new InsuranceAdminDetail(detailData);
        return await detail.save();
    } catch (error) {
        console.error("Error in createInsuranceAdminDetail DAO:", error);
        throw error;
    }
};

exports.updateInsuranceAdminDetail = async (userId, updateData) => {
    try {
        return await InsuranceAdminDetail.findOneAndUpdate(
            { user_id: userId },
            updateData,
            { new: true }
        );
    } catch (error) {
        console.error("Error in updateInsuranceAdminDetail DAO:", error);
        throw error;
    }
};

exports.findByUserIds = async (userIds) => {
    try {
        return await InsuranceAdminDetail.find({ user_id: { $in: userIds } });
    } catch (error) {
        console.error("Error in findByUserIds DAO:", error);
        throw error;
    }
};

exports.findByUserId = async (userId) => {
    try {
        return await InsuranceAdminDetail.findOne({ user_id: userId });
    } catch (error) {
        console.error("Error in findByUserId DAO:", error);
        throw error;
    }
};


exports.getTenantDetail = async (query) => {
    try {
        return await InsuranceAdminDetail.findOne(query).populate("user_id");
    } catch (error) {
        console.error("Error in findByUserId DAO:", error);
        throw error;
    }
};
