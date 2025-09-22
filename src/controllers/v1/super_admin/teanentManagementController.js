const teanentManagementDao = require('../../../dao/v1/super_admin/teanentManagementDao');
const httpStatus = require('http-status');
const { successResponse, errorResponse } = require('../../../utils/apiResponse');
const successMessages = require('../../../helpers/success_messages');
const error_messages = require('../../../helpers/error_messages');
const success_messages = require('../../../helpers/success_messages');
const { STATUS_MAP } = require('../../../utils/constantKey');

// Post- Create_Tenant
const addTenant = async (req, res) => {
  try {
    const {
      companyName, companyAdminEmail, phoneNumber, assessment_volume, status, defaultLanguages, maxAgentLimit, enableBranding, footer,
      primaryColor, secondaryColor, textAlignment } = req.body;

    if (!companyName || !companyAdminEmail || !phoneNumber) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_FIELDS);
    }
    const companyNameExist = await teanentManagementDao.findOneTenant({ companyName });
    if (companyNameExist) {
      return errorResponse(req, res, httpStatus.CONFLICT, error_messages.COMPANY_NAME_ALREADY_EXIST);
    }

    const emailExists = await teanentManagementDao.findOneTenant({ companyAdminEmail });
    if (emailExists) {
      return errorResponse(req, res, httpStatus.CONFLICT, error_messages.COMPANY_EMAIL_ALREADY_EXIST);
    }

    const phoneExists = await teanentManagementDao.findOneTenant({ phoneNumber });
    if (phoneExists) {
      return errorResponse(req, res, httpStatus.CONFLICT, error_messages.PHONE_NUMBER_ALREADY_EXIST);
    }
    // Get uploaded file
    const upload_logo = req.file
      ? `${req.protocol}://${req.get("host")}/uploads/logoUpload/${req.file.filename}`
      : null;

    const tenantData = {
      companyName,
      companyAdminEmail,
      phoneNumber,
      assessment_volume,
      defaultLanguages,
      maxAgentLimit,
      enableBranding,
      footer,
      upload_logo,
      primaryColor,
      secondaryColor,
      textAlignment,
      status
    };
    const tenant = await teanentManagementDao.createTenant(tenantData);

    return successResponse(req, res, tenant, httpStatus.OK, success_messages.TEANENT_CREATED);
  } catch (error) {
    console.error("Error adding tenant:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_CREATE_FAILED, error_messages);
  }
};

// update tenant
const updateTenant = async (req, res) => {
  try {
    const { id } = req.params;
    const upload_logo = req.file
      ? `${req.protocol}://${req.get("host")}/uploads/logoUpload/${req.file.filename}`
      : null;
    const tenantData = {
      ...req.body,
      ...(upload_logo && { upload_logo }),
    };

    const tenant = await teanentManagementDao.updateTenant(id, tenantData);
    if (!tenant) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.TENANT_NOT_FOUND);
    }

    return successResponse(req, res, tenant, httpStatus.OK, success_messages.TEANENT_UPDATED);
  } catch (error) {
    console.error("Error updating tenant:", err);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.TENANT_UPDATE_FAILED,
      error_messages
    );
  }
};

// Get tenant list
const getTenantList = async (req, res) => {
  try {
    let { page = 1, limit = 10, search = "", sortBy = "createdAt", sortOrder = "desc" } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);

    const query = {};

    if (search) {
      const statusSearch = STATUS_MAP[search.toLowerCase()];
      query.$or = [
        ...(statusSearch !== undefined ? [{ status: statusSearch }] : []),
        { companyAdminEmail: { $regex: search, $options: "i" } },
        { phoneNumber: { $regex: search, $options: "i" } },
      ];
    }
    const options = {
      sort: {
        [sortBy]: sortBy === "status" ? 1 : sortOrder === "asc" ? 1 : -1
      },
      skip: (page - 1) * limit,
      limit: limit,
    };

    const { tenants, total } = await teanentManagementDao.getAllTenants(query, options);
    return successResponse(
      req,
      res,
      {
        tenants,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
      httpStatus.OK,
      success_messages.TENANT_LIST
    );
  } catch (error) {
    console.error("Error fetching tenant list:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_LIST_FAILED, error_messages);
  }
};

// Get tenant details
const getTenantDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const tenant = await teanentManagementDao.getTenantById(id);

    if (!tenant) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.TENANT_NOT_FOUND);
    }

    return successResponse(req, res, tenant, httpStatus.OK, success_messages.TEANENT_DETAIL);
  } catch (error) {
    console.error("Error fetching tenant details:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_DETAIL_FAILED, error_messages);
  }
};

// Put tenant status
const updateTenantStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!id) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.TENANT_ID_REQUIRED);
    }
    if (!status) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.STATUS_REQUIRED);
    }
    const statusValue = STATUS_MAP[status.toLowerCase()];
    if (!statusValue) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_STATUS);
    }

    // Update tenant status in DB
    const updatedTenant = await teanentManagementDao.updateTenantStatus(id, statusValue);
    return successResponse(
      req,
      res,
      updatedTenant,
      httpStatus.OK,
      success_messages.TENANT_STATUS_UPDATED, "${updatedTenant.status}"
    );
  } catch (error) {
    console.error("Error updating tenant status:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages);
  }
};

// Delete tenant
const deleteTenant = async (req, res) => {
  try {
    const { id } = req.params;
    const tenant = await teanentManagementDao.deleteTenantById(id);

    if (!tenant) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.TENANT_NOT_FOUND);
    }

    return successResponse(req, res, tenant, httpStatus.OK, success_messages.TENANT_DELETED);
  } catch (error) {
    console.error("Error deleting tenant:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_DELETE_FAILED, error_messages);
  }
};

module.exports = {
  addTenant,
  updateTenant,
  getTenantList,
  getTenantDetails,
  deleteTenant,
  updateTenantStatus
};