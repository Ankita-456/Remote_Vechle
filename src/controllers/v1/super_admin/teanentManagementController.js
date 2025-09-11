const teanentManagementDao = require('../../../dao/v1/super_admin/teanentManagementDao');
const httpStatus = require('http-status');
const { successResponse, errorResponse } = require('../../../utils/apiResponse');
const successMessages = require('../../../helpers/success_messages');

// Add tenant
const addTenant = async (req, res) => {
    try {
        const {
            companyName, companyAdminEmail, phoneNumber, defaultLanguages,
            maxAgentLimit, enableBranding, footer, primaryColor, secondaryColor, textAlignment
        } = req.body;

        if (!companyName || !companyAdminEmail || !phoneNumber) {
            return errorResponse(req, res, 400, httpStatus.BAD_REQUEST, 'Missing required fields');
        }
        // Get uploaded file
        const upload_logo = req.file
            ? `${req.protocol}://${req.get('host')}/uploads/logoUpload/${req.file.filename}`
            : null;

        const tenantData = {
            companyName,
            companyAdminEmail,
            phoneNumber,
            defaultLanguages,
            maxAgentLimit,
            enableBranding,
            footer,
            upload_logo,
            primaryColor,
            secondaryColor,
            textAlignment
        };
        const tenant = await teanentManagementDao.createTenant(tenantData);
        return successResponse(req, res, tenant, 201, successMessages.TEANENT_CREATED);
    } catch (err) {
        console.error("Error adding tenant:", err);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, 'Failed to create assessment', err.message);
    }
};

// update tenant
const updateTenant = async (req, res) => {
    try {
        const { id } = req.params;
        const upload_logo = req.file
            ? `${req.protocol}://${req.get('host')}/uploads/logoUpload/${req.file.filename}`
            : null;

        const tenantData = {
            ...req.body,
            ...(upload_logo && { upload_logo }),
        };
        const tenant = await teanentManagementDao.updateTenant(id, tenantData);
        if (!tenant) {
            return res.status(404).json({ success: false, message: "Tenant not found" });
        }
        return successResponse(req, res, tenant, 201, successMessages.TEANENT_UPDATED);
    } catch (err) {
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, 'Failed to create assessment', err.message);
    }
};

// get tenant list
const getTenantList = async (req, res) => {
    try {
        let { page = 1, limit = 10, search = "", sortBy = "createdAt", sortOrder = "desc" } = req.query;
        page = parseInt(page);
        limit = parseInt(limit);
        const query = {};
        if (search) {
            query.$or = [
                { companyName: { $regex: search, $options: "i" } },
                { companyAdminEmail: { $regex: search, $options: "i" } },
                { phoneNumber: { $regex: search, $options: "i" } }
            ];
        }
        const options = {
            sort: { [sortBy]: sortOrder === "asc" ? 1 : -1 },
            skip: (page - 1) * limit,
            limit: limit
        };
        const { tenants, total } = await teanentManagementDao.getAllTenants(query, options);
        return successResponse(req, res, {
            tenants,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        }, 200, successMessages.TEANENT_LIST);

    } catch (err) {
        console.error("Error fetching tenant list:", err);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, "Failed to fetch tenants", err.message);
    }
};

//get tenant details
const getTenantDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const tenant = await teanentManagementDao.getTenantById(id);
        if (!tenant) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, "Teanent not found!");
        }
        return successResponse(req, res, tenant, 200, successMessages.TEANENT_DETAIL);
    } catch (err) {
        console.error("Error fetching tenant details:", err);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, 'Failed to fetch tenant details', err.message);
    }
};

// delete tenant
const deleteTenant = async (req, res) => {
    try {
        const { id } = req.params;
        const tenant = await teanentManagementDao.deleteTenantById(id);
        if (!tenant) {
            return errorResponse(req, res, 404, httpStatus.NOT_FOUND, "Tenant not found");
        }
        return successResponse(req, res, tenant, 200, successMessages.TENANT_DELETED);
    } catch (err) {
        console.error("Error deleting tenant:", err);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, 'Failed to fetch tenant details', err.message);

    }
};

module.exports = {
    addTenant,
    updateTenant,
    getTenantList,
    getTenantDetails,
    deleteTenant
};