const ERROR_MESSAGE = require("../../../helpers/error_messages");
const SUCCESS_MESSAGE = require("../../../helpers/success_messages");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const subAdminDao = require("../../../dao/v1/insurance_admin/subAdminDao");
const roleDao = require("../../../dao/v1/insurance_admin/roleDao");
const insuranceAdminAuthDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthDao");
const CONST_KEY = require("../../../utils/constantKey");
const bcrypt = require('bcrypt');

module.exports.createSubAdminRole = async (req, res) => {
    const { role, module_permission } = req.body;
    try {
        let checkRole = await roleDao.findRole({ role, status: CONST_KEY.STATUS.ACTIVE })
        if (checkRole) {
            return errorResponse(
                req,
                res,
                httpStatus.BAD_REQUEST,
                ERROR_MESSAGE.ROLE_ALREADY_EXISTS
            );
        }

        const createRole = {
            role: role,
            editable: true,
            created_by: req.insurance_admin._id
        }
        const getRole = await roleDao.createSubAdminRole(createRole)

        const permissions = module_permission.map(p => ({
            role_id: getRole._id,
            module_id: p.module_id,
            privilege_type: p.privilege_type,
            created_by: req.insurance_admin._id
        }));

        const getPermissions = await subAdminDao.insertManyPermission(permissions);

        let data = {
            role: getRole,
            permissions: getPermissions
        }

        return successResponse(
            req,
            res,
            data,
            httpStatus.OK,
            SUCCESS_MESSAGE.ROLE_CREATE
        );

    } catch (error) {
        console.error(error); // Log the error for debugging
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
    }
};


module.exports.createSubAdmin = async (req, res) => {
    const { role_id, name, email, password } = req.body;
    try {
        let checkRole = await roleDao.findRole({
            _id: role_id, editable: true,
            status: CONST_KEY.STATUS.ACTIVE
        })
        if (!checkRole) {
            return errorResponse(
                req,
                res,
                httpStatus.BAD_REQUEST,
                ERROR_MESSAGE.ROLE_NOT_EXISTS
            );
        }
        const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
            email: email, status: { $ne: CONST_KEY.STATUS.DELETED }, role_id: role_id });
        if (admin) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.USER_ALREADY_REGISTER);
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const createSubAdmin = {
            role_id: role_id,
            name: name,
            email: email,
            password: hashedPassword,
            created_by: req.insurance_admin._id
        }
        let subAdmin = await insuranceAdminAuthDao.createInsuranceAdmin(createSubAdmin)
        subAdmin = subAdmin.toObject();
        delete subAdmin.password;
        return successResponse(
            req,
            res,
            subAdmin,
            httpStatus.OK,
            SUCCESS_MESSAGE.SUB_ADMIN_CREATE
        );

    } catch (error) {
        console.error(error); // Log the error for debugging
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
    }
};


module.exports.deleteSubAdminRole = async (req, res) => {
    const { role_id } = req.body;
    try {
        let checkRole = await roleDao.findRole({
            _id: role_id, editable: true,
            status: CONST_KEY.STATUS.ACTIVE
        })
        if (!checkRole) {
            return errorResponse(
                req,
                res,
                httpStatus.BAD_REQUEST,
                ERROR_MESSAGE.ROLE_NOT_EXISTS
            );
        }
        const subAdminRole = await roleDao.updateSubAdminRole({
            _id : role_id },{status : CONST_KEY.STATUS.DELETED})

        return successResponse(
            req,
            res,
            subAdminRole,
            httpStatus.OK,
            SUCCESS_MESSAGE.ROLE_DELETED
        );

    } catch (error) {
        console.error(error); // Log the error for debugging
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
    }
};


module.exports.deleteSubAdmin = async (req, res) => {
    const { user_id } = req.body;
    try {
        const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
            _id : user_id });
        if (!admin) {
            return errorResponse(
                req,
                res,
                httpStatus.BAD_REQUEST,
                ERROR_MESSAGE.USER_NOT_FOUND
            );
        }
        const subAdminRole = await insuranceAdminAuthDao.updateInsuranceAdmin({
            _id : user_id },{status : CONST_KEY.STATUS.DELETED})

        return successResponse(
            req,
            res,
            subAdminRole,
            httpStatus.OK,
            SUCCESS_MESSAGE.SUB_ADMIN_DELETED
        );

    } catch (error) {
        console.error(error); // Log the error for debugging
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
    }
};
