// Example DAO
const Tenant = require('../../../models/teanent_management');

const createTenant = async (tenantData) => {
    try {
        const tenant = new Tenant(tenantData);
        return await tenant.save();
    } catch (error) {
        console.error("DAO Error - createTenant:", error);
        throw error;
    }
};

const updateTenant = async (id, tenantData) => {
    try {
        return await Tenant.findByIdAndUpdate(id, tenantData, { new: true });
    } catch (error) {
        console.log("DAO error - updateTenant", error);
        throw error;
    }
};

const getAllTenants = async (query, options = {}) => {
    try {
        const safeLimit = Math.max(1, parseInt(options.limit) || 10);
        const safeSkip = Math.max(0, parseInt(options.skip) || 0);
        const tenants = await Tenant.find(query)
            .sort(options.sort || { createdAt: -1 })
            .skip(safeSkip)
            .limit(safeLimit);

        const total = await Tenant.countDocuments(query);

        return { tenants, total };
    } catch (error) {
        console.error("DAO error - getAllTenants:", error.message);
        throw error;
    }
};

const getTenantById = async (id) => {
    try {
        return await Tenant.findById(id);
    } catch (error) {
        console.log("DAO error - getTenantById", error);
        throw error;
    }
};

const deleteTenantById = async (id) => {
    try {
        return await Tenant.findByIdAndDelete(id);
    } catch (error) {
        console.error("DAO error - deleteTenantById:", error);
        throw error;
    }
};

const findOneTenant = async (query) => {
    try {
        return await Tenant.findOne(query);
    }
    catch (error) {
        console.error("DAO error - deleteTenantById:", error);
        throw error;
    }
};


const updateTenantStatus = async (id, statusValue) => {
    try {
        const updatedTenant = await Tenant.findByIdAndUpdate(
            id,
            { status: statusValue }, // now stores "Active" or "Suspend"
            { new: true }
        );

        if (!updatedTenant) {
            throw new Error("Tenant not found");
        }
        return updatedTenant;
    } catch (error) {
        console.error("DAO error updating tenant status:", error);
        throw error;
    }
};
module.exports = {
    createTenant,
    updateTenant,
    getAllTenants,
    getTenantById,
    deleteTenantById,
    findOneTenant,
    updateTenantStatus
};
