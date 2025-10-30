const ERROR_MESSAGE = require("../../../helpers/error_messages");
const SUCCESS_MESSAGE = require("../../../helpers/success_messages");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const subAdminDao = require("../../../dao/v1/insurance_admin/subAdminDao");
const roleDao = require("../../../dao/v1/insurance_admin/roleDao");
const insuranceAdminAuthDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthDao");
const CONST_KEY = require("../../../utils/constantKey");
const bcrypt = require('bcrypt');
const mongoose = require("mongoose");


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
        //Validate role_id format
        if (!mongoose.Types.ObjectId.isValid(role_id)) {
            return errorResponse(
                req,
                res,
                httpStatus.BAD_REQUEST,
                ERROR_MESSAGE.ROLE_ID_NOT_EXISTS
            );
        }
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
            email: email, status: { $ne: CONST_KEY.STATUS.DELETED }, role_id: role_id
        });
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
            _id: role_id
        }, { status: CONST_KEY.STATUS.DELETED })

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
            _id: user_id
        });
        if (!admin) {
            return errorResponse(
                req,
                res,
                httpStatus.BAD_REQUEST,
                ERROR_MESSAGE.USER_NOT_FOUND
            );
        }
        const subAdminRole = await insuranceAdminAuthDao.updateInsuranceAdmin({
            _id: user_id
        }, { status: CONST_KEY.STATUS.DELETED })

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


// module.exports.getSubAdminRoles = async (req, res) => {
//     try {
//         const { role_id, search, page = 1, limit = 10 } = req.query;

//         let query = {
//             created_by: req.insurance_admin._id,
//             status: { $ne: CONST_KEY.STATUS.DELETED }
//         };
//         if (role_id) query._id = role_id;
//         if (search) query.role = { $regex: search, $options: 'i' };

//         const pageNumber = parseInt(page, 10);
//         const limitNumber = parseInt(limit, 10);
//         const skip = (pageNumber - 1) * limitNumber;

//         const total = await roleDao.countRoles(query);
//         let roles = await roleDao.findRoles(query, { skip, limit: limitNumber });

//         roles = await Promise.all(
//             roles.map(async (role) => {
//                 const permissions = await subAdminDao.getPermissions(role._id);
//                 return {
//                     ...role.toObject(),
//                     permissions
//                 };
//             })
//         );

//         return successResponse(
//             req,
//             res,
//             {
//                 roles,
//                 pagination: {
//                     total,
//                     page: pageNumber,
//                     limit: limitNumber,
//                     totalPages: Math.ceil(total / limitNumber)
//                 }
//             },
//             httpStatus.OK,
//             SUCCESS_MESSAGE.SUB_ADMIN_ROLE_FETCHED
//         );
//     } catch (error) {
//         console.error(error);
//         return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
//     }
// };


module.exports.getSubAdminRoles = async (req, res) => {
    try {
        const { search = "", page = 1, limit = 10 } = req.query;
        let query = {
            created_by: req.insurance_admin._id,
            status: { $ne: CONST_KEY.STATUS.DELETED }
        };
        if (search) {
            query.role = { $regex: search, $options: "i" };
        }

        const pageNumber = parseInt(page, 10);
        const limitNumber = parseInt(limit, 10);
        const skip = (pageNumber - 1) * limitNumber;

        const total = await roleDao.countRoles(query);
        const roles = await roleDao.findRoles(query, { skip, limit: limitNumber });

        const rolesWithPermissions = await Promise.all(
            roles.map(async (role) => {
                const permissions = await subAdminDao.getPermissions(role._id);
                return {
                    role,
                    permissions
                };
            })
        );
        return successResponse(
            req,
            res,
            {
                roles: rolesWithPermissions,
                pagination: {
                    total,
                    page: pageNumber,
                    limit: limitNumber,
                    totalPages: Math.ceil(total / limitNumber)
                }
            },
            httpStatus.OK,
            SUCCESS_MESSAGE.SUB_ADMIN_ROLE_FETCHED
        );

    } catch (error) {
        console.error("Error in getSubAdminRoleList:", error);
        return errorResponse(
            req,
            res,
            httpStatus.INTERNAL_SERVER_ERROR,
            ERROR_MESSAGE.SERVER_ERROR
        );
    }
};

module.exports.updateSubAdminRole = async (req, res) => {
    const { role_id } = req.params;
    const { role, module_permission } = req.body;
    if (!role_id) {
        return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.ROLE_ID_REQUIRED);
    }
    try {
        const existingRole = await roleDao.findRole({ _id: role_id, editable: true });
        if (!existingRole) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.ROLE_NOT_EXISTS);
        }

        // Check for duplicate role name
        const duplicateRole = await roleDao.findRole({
            role,
            status: CONST_KEY.STATUS.ACTIVE,
            _id: { $ne: role_id }
        });
        if (duplicateRole) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.ROLE_ALREADY_EXISTS);
        }
        const updatedRole = await roleDao.updateRole(role_id, { role });

        await subAdminDao.deletePermissionsByRole(role_id);

        const permissions = module_permission.map(p => ({
            role_id: role_id,
            module_id: p.module_id,
            privilege_type: p.privilege_type,
            created_by: req.insurance_admin._id
        }));
        const updatedPermissions = await subAdminDao.insertManyPermission(permissions);

        const data = {
            role: updatedRole,
            permissions: updatedPermissions
        };

        return successResponse(
            req,
            res,
            data,
            httpStatus.OK,
            SUCCESS_MESSAGE.SUB_ADMIN_ROLE_UPDATED
        );

    } catch (error) {
        console.error(error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
    }
};

// exports.getSubAdmins = async (req, res) => {
//     try {
//         const { page = 1, limit = 10 } = req.query;
//         const createdById = new mongoose.Types.ObjectId(req.insurance_admin._id);

//         const subAdminsData = await subAdminDao.getSubAdminsList(
//             createdById,
//             parseInt(page),
//             parseInt(limit)
//         );
//         return successResponse(
//             req,
//             res,
//             subAdminsData,
//             httpStatus.OK,
//             SUCCESS_MESSAGE.SUB_ADMIN_FECTHED
//         );
//     } catch (error) {
//         console.error("Error in getSubAdmins API:", error);
//         return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
//     }
// };


exports.getSubAdmins = async (req, res) => {
    try {
        const { page = 1, limit = 10, search = "" } = req.query;
        const createdById = new mongoose.Types.ObjectId(req.insurance_admin._id);

        const subAdminsData = await subAdminDao.getSubAdminsList(
            createdById,
            parseInt(page),
            parseInt(limit),
            search
        );

        return successResponse(
            req,
            res,
            subAdminsData,
            httpStatus.OK,
            SUCCESS_MESSAGE.SUB_ADMIN_FECTHED
        );
    } catch (error) {
        console.error("Error in getSubAdmins API:", error);
        return errorResponse(
            req,
            res,
            httpStatus.INTERNAL_SERVER_ERROR,
            ERROR_MESSAGE.SERVER_ERROR
        );
    }
};


module.exports.updateSubAdmin = async (req, res) => {
    const { userId } = req.params;
    const { role_id, name, email, password } = req.body;

    if (!userId) {
        return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.USER_ID_REQUIRED);
    }
    try {
        const existingUser = await insuranceAdminAuthDao.findInsuranceAdminDetail({ _id: userId });
        if (!existingUser) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.USER_NOT_FOUND);
        }
        if (role_id) {
            const checkRole = await roleDao.findRole({
                _id: role_id,
                editable: true,
                status: CONST_KEY.STATUS.ACTIVE
            });
            if (!checkRole) {
                return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.ROLE_NOT_EXISTS);
            }
        }
        const normalizedEmail = email ? email.trim().toLowerCase() : null;
        const existingEmail = existingUser.email ? existingUser.email.trim().toLowerCase() : null;

        if (normalizedEmail && normalizedEmail !== existingEmail) {
            const duplicate = await insuranceAdminAuthDao.findInsuranceAdmin({
                email: normalizedEmail,
                _id: { $ne: userId }
            });
            if (duplicate) {
                return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.USER_ALREADY_REGISTER);
            }
        }

        const updateData = {};
        if (role_id) updateData.role_id = role_id;
        if (name) updateData.name = name;
        if (normalizedEmail) updateData.email = normalizedEmail;
        if (password) updateData.password = await bcrypt.hash(password, 10);

        const updatedSubAdmin = await insuranceAdminAuthDao.updateSubAdminById(userId, updateData);

        if (!updatedSubAdmin) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.UPDATE_FAILED);
        }

        const data = updatedSubAdmin.toObject ? updatedSubAdmin.toObject() : updatedSubAdmin;
        delete data.password;

        return successResponse(req, res, data, httpStatus.OK, SUCCESS_MESSAGE.SUB_ADMIN_UPDATED);
    } catch (error) {
        console.error("Error updating sub-admin:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
    }
};


module.exports.revokeSubAdminPermission = async (req, res) => {
    try {
        const { subAdminId } = req.params;
        const { revoke } = req.body;

        if (!subAdminId) {
            return errorResponse(req, res, 400, "Sub-admin ID is required.");
        }

        if (!revoke || !['yes', 'no'].includes(revoke.toLowerCase())) {
            return errorResponse(req, res, 400, "Invalid revoke value, should be 'yes' or 'no'.");
        }

        const revokeValue = revoke.toLowerCase() === 'yes';
        const permissions = await subAdminDao.findPermissionsBySubAdminId(subAdminId);
        if (!permissions.length) {
            return errorResponse(req, res, 404, "No permissions found for this sub-admin.");
        }
        const updatedPermissions = await Promise.all(
            permissions.map(async (perm) => {
                const updated = await subAdminDao.updatePermissionRevoke(perm._id, revokeValue);
                return {
                    module_id: updated.module_id,
                    privilege_type: updated.privilege_type,
                    revoke: updated.revoke
                };
            })
        );
        return successResponse(
            req,
            res,
            {
                subAdminId,
                revoke: revokeValue,
                updatedCount: updatedPermissions.length,
                updatedPermissions
            },
            200,
            "Permissions updated successfully"
        );

    } catch (err) {
        console.error("Error in revokeSubAdminPermission:", err);
        return errorResponse(req, res, 500, "Server error");
    }
};


// module.exports.getModulePermissions = async (req, res) => {
//     try {
//         const insuranceAdminId = req.insurance_admin?._id;
//         if (!insuranceAdminId) {
//             return errorResponse(req, res, httpStatus.UNAUTHORIZED, ERROR_MESSAGE.INSURANCE_ADMIN_NOT_AUTHORIZED);
//         }

//         const role = await roleDao.findRoleById(req.insurance_admin.role_id);
//         if (!role) {
//             return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.ROLE_NOT_FOUND);
//         }

//         const modules = await subAdminDao.findAllModules();
//         const allPermissions = await subAdminDao.findAllModules({
//             role_id: role._id,
//             revoke: false,
//         });

//         const permissionMap = {};
//         allPermissions.forEach((perm) => {
//             if (!permissionMap[perm.module_id]) {
//                 permissionMap[perm.module_id] = [];
//             }
//             permissionMap[perm.module_id].push(perm.privilege_type);
//         });

//         const modulesWithAccess = modules.map((mod) => {
//             const privileges = permissionMap[mod._id] || [];

//             const access = privileges.map((p) => ({ name: p }));
//             return {
//                 module_id: mod._id,
//                 module_name: mod.name,
//                 access: access.length ? access : [
//                     { name: "Add" },
//                     { name: "Edit" },
//                     { name: "View" },
//                     { name: "Delete" },
//                     { name: "All" },
//                 ]
//             };
//         });

//         return successResponse(
//             req,
//             res,
//             { modules: modulesWithAccess },
//             httpStatus.OK,
//             SUCCESS_MESSAGE.PERMISSION_MODULES
//         );

//     } catch (error) {
//         console.error("getModulePermissions error:", error);
//         return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGE.SERVER_ERROR);
//     }
// };


module.exports.getModulePermissions = async (req, res) => {
    try {
        const insuranceAdminId = req.insurance_admin?._id;
        if (!insuranceAdminId) {
            return errorResponse(
                req,
                res,
                httpStatus.UNAUTHORIZED,
                ERROR_MESSAGE.INSURANCE_ADMIN_NOT_AUTHORIZED
            );
        }

        const role = await roleDao.findRoleById(req.insurance_admin.role_id);
        if (!role) {
            return errorResponse(
                req,
                res,
                httpStatus.NOT_FOUND,
                ERROR_MESSAGE.ROLE_NOT_FOUND
            );
        }

        const modules = await subAdminDao.findAllModules();
        const allPermissions = await subAdminDao.findAll({
            role_id: role._id,
            revoke: false,
        });

        const permissionMap = {};
        allPermissions.forEach((perm) => {
            if (!permissionMap[perm.module_id]) {
                permissionMap[perm.module_id] = [];
            }
            permissionMap[perm.module_id].push(perm.privilege_type);
        });
        const defaultAccessMap = {
            "Dashboard": [{ name: "View" },{ name: "All" },],
            "Assessments Management": [
                { name: "Add" },
                { name: "View" },
                { name: "Edit_Action" },
                { name: "All" },
            ],
            "Customer Management": [
                { name: "View" },
                { name: "Edit_Action" },
                { name: "All" },
            ],
            "Sub-Admin Management": [
                { name: "Add" },
                { name: "Edit" },
                { name: "View" },
                { name: "Delete" },
                { name: "All" },
            ],
            "Help And Support": [
                { name: "Add" },
                { name: "View" },
                { name: "All" },
            ],
        };
        const modulesWithAccess = modules.map((mod) => {
            const privileges = permissionMap[mod._id] || [];
            const access = privileges.length
                ? privileges.map((p) => ({ name: p }))
                : (defaultAccessMap[mod.name] || []);

            return {
                module_id: mod._id,
                module_name: mod.name,
                access,
            };
        });

        return successResponse(
            req,
            res,
            { modules: modulesWithAccess },
            httpStatus.OK,
            SUCCESS_MESSAGE.PERMISSION_MODULES
        );
    } catch (error) {
        console.error("getModulePermissions error:", error);
        return errorResponse(
            req,
            res,
            httpStatus.INTERNAL_SERVER_ERROR,
            ERROR_MESSAGE.SERVER_ERROR
        );
    }
};
