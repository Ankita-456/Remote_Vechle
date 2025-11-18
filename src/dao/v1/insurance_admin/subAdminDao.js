const Insurance_Admin_Module = require("../../../models/insurance_admin_module");
const PermissionManagement = require("../../../models/permission");
const Permission = require("../../../models/permission");
const User = require('../../../models/user');
const mongoose = require("mongoose");
const CONST_KEY = require("../../../utils/constantKey");
const Role = require("../../../models/role");

module.exports.insertManyPermission = (insertData) => {
  return Permission.insertMany(insertData);
};

module.exports.deletePermissionsByRole = async (role_id) => {
  return Permission.deleteMany({ role_id });
};

module.exports.updatePermissionRevoke = async (permissionId, revokeValue) => {
  try {
    const permObjectId = new mongoose.Types.ObjectId(permissionId);

    const updated = await Permission.findByIdAndUpdate(
      permObjectId,
      { $set: { revoke: revokeValue } },
      { new: true, timestamps: true }
    );

    return updated;

  } catch (err) {
    console.error("DAO Error - updatePermissionRevoke:", err);
    throw err;
  }
};


module.exports.findPermissionsBySubAdminId = async (subAdminId) => {
  try {
    const subAdminObjectId = new mongoose.Types.ObjectId(subAdminId);
    const permissions = await Permission.find({ created_by: subAdminObjectId });
    return permissions;
  } catch (err) {
    console.error("DAO Error - findPermissionsBySubAdminId:", err);
    throw err;
  }
},

  module.exports.getPermissionsByRole = async (roleId, moduleId) => {
    try {
      const roleObjectId = new mongoose.Types.ObjectId(roleId);
      const moduleObjectId = new mongoose.Types.ObjectId(moduleId);
      const permissions = await PermissionManagement.find({
        role_id: roleObjectId,
        module_id: moduleObjectId,
        revoke: false
      }).select("privilege_type -_id");

      return permissions;
    } catch (error) {
      console.error(" getPermissionsByRole error:", error);
      return [];
    }
  };

module.exports.findAllModules = async () => {
  try {
    const tt = await Insurance_Admin_Module.find({ status: 1 });
    return tt
  } catch (error) {
    console.error("Error fetching modules:", error);
    return [];
  }
}

exports.findModules = async () => {
  try {
    return await Insurance_Admin_Module.find(
      { revoke: false },
      { _id: 1, module_name: 1 }
    ).lean();
  } catch (error) {
    console.error("Error in findAllModules DAO:", error);
    throw error;
  }
};

module.exports.getPermissions = async (roleId) => {
  try {
    const objectRoleId = new mongoose.Types.ObjectId(roleId);

    const permissions = await Permission.find({ role_id: objectRoleId, revoke: false }).lean();

    if (!permissions.length) return [];

    const moduleIds = [...new Set(permissions.map(p => p.module_id.toString()))]
      .map(id => new mongoose.Types.ObjectId(id));

    const modules = await Insurance_Admin_Module.find(
      { _id: { $in: moduleIds } },
      { _id: 1, name: 1 }
    ).lean();

    const moduleMap = modules.reduce((acc, m) => {
      acc[m._id.toString()] = m.name || null;
      return acc;
    }, {});

    return permissions.map(p => ({
      _id: p._id,
      role_id: p.role_id,
      module_id: p.module_id,
      module_name: moduleMap[p.module_id?.toString()] || null,
      privilege_type: p.privilege_type
    }));
  } catch (err) {
    console.error("Error in getPermissions DAO:", err);
    throw err;
  }
};

exports.getPermissionsForSubAdmin = async (subAdmin) => {
  try {
    const roleId = new mongoose.Types.ObjectId(subAdmin.role_id._id);
    const createdBy = new mongoose.Types.ObjectId(subAdmin.created_by);

    // Permissions filter: role_id + created_by + revoke:false
    const permissions = await Permission.find({
      role_id: roleId,
      created_by: createdBy,
      revoke: false
    }).lean();

    if (!permissions.length) return [];

    const moduleIds = [...new Set(permissions.map(p => p.module_id.toString()))]
      .map(id => new mongoose.Types.ObjectId(id));

    const modules = await Insurance_Admin_Module.find(
      { _id: { $in: moduleIds } },
      { _id: 1, name: 1 }
    ).lean();

    const moduleMap = modules.reduce((acc, m) => {
      acc[m._id.toString()] = m.name || null;
      return acc;
    }, {});

    return permissions.map(p => ({
      _id: p._id,
      module_id: p.module_id,
      module_name: moduleMap[p.module_id.toString()] || null,
      privilege_type: p.privilege_type,
      revoke: p.revoke,
      created_by: p.created_by
    }));

  } catch (error) {
    console.error("Error in getPermissionsForSubAdmin DAO:", error);
    throw error;
  }
};

// exports.getSubAdminsList = async (created_by) => {
//   try {

//     let subAdmins = await User.find({
//       created_by: created_by,
//       status: CONST_KEY.STATUS.ACTIVE,
//     })
//       .populate({
//         path: "role_id",
//         select: "_id role editable status",
//       })
//       .lean();
//     if (!Array.isArray(subAdmins)) subAdmins = subAdmins ? [subAdmins] : [];
//     const subAdminsWithPermissions = await Promise.all(
//       subAdmins.map(async (subAdmin) => {
//         const permissions = await Permission.find({
//           created_by: subAdmin.created_by,
//           // revoke: false,
//         }).lean();

//         const moduleIds = [
//           ...new Set(permissions.map((p) => p.module_id.toString())),
//         ].map((id) => new mongoose.Types.ObjectId(id));

//         const modules = await Insurance_Admin_Module.find(
//           { _id: { $in: moduleIds } },
//           { _id: 1, name: 1 }
//         ).lean();

//         const moduleMap = modules.reduce((acc, m) => {
//           acc[m._id.toString()] = m.name || null;
//           return acc;
//         }, {});
//         const permissionsWithModule = permissions.map((p) => ({
//           _id: p._id,
//           module_id: p.module_id,
//           role_id: p.role_id,
//           module_name: moduleMap[p.module_id.toString()] || null,
//           privilege_type: p.privilege_type,
//           revoke: p.revoke,
//           created_by: p.created_by,
//         }));

//         delete subAdmin.password;

//         return {
//           ...subAdmin,
//           permissions: permissionsWithModule,
//         };
//       })
//     );

//     return subAdminsWithPermissions;
//   } catch (err) {
//     console.error("Error in getAllSubAdminsWithPermissions DAO:", err);
//     throw err;
//   }
// };

exports.getSubAdminsList = async (created_by, page, limit, search = "") => {
  try {
    const skip = (page - 1) * limit;

    const filter = {
      created_by,
      status: CONST_KEY.STATUS.ACTIVE,
      ...(search
        ? {
            $or: [
              { name: { $regex: search, $options: "i" } },
              { email: { $regex: search, $options: "i" } },
            ],
          }
        : {}),
    };

    let users = await User.find(filter)
      .populate({
        path: "role_id",
        select: "_id role editable status",
      })
      .skip(skip)
      .limit(limit)
      .lean();

    if (!Array.isArray(users)) users = users ? [users] : [];
    const allRoles = await Role.find({ status: 1 }).select("_id role").lean();
    const subAdminRoleIds = allRoles
      .filter(r => !["support", "admin"].includes(r.role.toLowerCase()))
      .map(r => r._id.toString());

    let subAdmins = users.filter(
      u => u.role_id && subAdminRoleIds.includes(u.role_id._id.toString())
    );

    console.log(
      `Filtered Sub-Admins (created_by: ${created_by}):`,
      subAdmins.map(u => ({ name: u.name, role: u.role_id.role }))
    );

    const subAdminsWithPermissions = await Promise.all(
      subAdmins.map(async (subAdmin) => {
        const permissions = await Permission.find({
          created_by: subAdmin.created_by,
        }).lean();

        const moduleIds = [
          ...new Set(permissions.map(p => p.module_id.toString())),
        ].map(id => new mongoose.Types.ObjectId(id));

        const modules = await Insurance_Admin_Module.find(
          { _id: { $in: moduleIds } },
          { _id: 1, name: 1 }
        ).lean();

        const moduleMap = modules.reduce((acc, m) => {
          acc[m._id.toString()] = m.name || null;
          return acc;
        }, {});

        const permissionsWithModule = permissions.map(p => ({
          _id: p._id,
          module_id: p.module_id,
          role_id: p.role_id,
          module_name: moduleMap[p.module_id.toString()] || null,
          privilege_type: p.privilege_type,
          revoke: p.revoke,
          created_by: p.created_by,
        }));

        delete subAdmin.password;

        return {
          ...subAdmin,
          permissions: permissionsWithModule,
        };
      })
    );

    return subAdminsWithPermissions;
  } catch (err) {
    console.error("Error in getAllSubAdminsWithPermissions DAO:", err);
    throw err;
  }
};

// exports.getSubAdminsList = async (created_by, page, limit, search = "") => {
//   try {
//     const skip = (page - 1) * limit;

//     // Build filter with search
//     const filter = {
//       created_by,
//       status: CONST_KEY.STATUS.ACTIVE,
//       ...(search
//         ? {
//             $or: [
//               { name: { $regex: search, $options: "i" } },
//               { email: { $regex: search, $options: "i" } },
//             ],
//           }
//         : {}),
//     };

//     let subAdmins = await User.find(filter)
//       .populate({
//         path: "role_id",
//         select: "_id role editable status",
//       })
//       .skip(skip)
//       .limit(limit)
//       .lean();

//     if (!Array.isArray(subAdmins)) subAdmins = subAdmins ? [subAdmins] : [];

//     const subAdminsWithPermissions = await Promise.all(
//       subAdmins.map(async (subAdmin) => {
//         const permissions = await Permission.find({
//           created_by: subAdmin.created_by,
//         }).lean();

//         const moduleIds = [
//           ...new Set(permissions.map((p) => p.module_id.toString())),
//         ].map((id) => new mongoose.Types.ObjectId(id));

//         const modules = await Insurance_Admin_Module.find(
//           { _id: { $in: moduleIds } },
//           { _id: 1, name: 1 }
//         ).lean();

//         const moduleMap = modules.reduce((acc, m) => {
//           acc[m._id.toString()] = m.name || null;
//           return acc;
//         }, {});

//         const permissionsWithModule = permissions.map((p) => ({
//           _id: p._id,
//           module_id: p.module_id,
//           role_id: p.role_id,
//           module_name: moduleMap[p.module_id.toString()] || null,
//           privilege_type: p.privilege_type,
//           revoke: p.revoke,
//           created_by: p.created_by,
//         }));

//         delete subAdmin.password;

//         return {
//           ...subAdmin,
//           permissions: permissionsWithModule,
//         };
//       })
//     );

//     return subAdminsWithPermissions;
//   } catch (err) {
//     console.error("Error in getAllSubAdminsWithPermissions DAO:", err);
//     throw err;
//   }
// };


exports.findByRoleIdAndCreator = async (role_id, created_by) => {
  console.log("Created_by in DAO ===>", created_by);

  let result = [];

  if (role_id && created_by) {
    result = await Permission.find({ role_id, created_by })
      .populate("module_id", "name")
      .select("module_id privilege_type revoke") 
      .lean();
  }

  if (!result.length && created_by) {
    console.log("created_by only permissions...=============");
    result = await Permission.find({ created_by })
      .populate("module_id", "name")
      .select("module_id privilege_type revoke")
      .lean();
  }

  console.log("PERMISSION RESULT ===>", result);
  return result;
};



exports.findAllPermissions = async (filter = {}) => {
  try {
    console.log(" Permission Filter============ =>", filter);

    // convert role_id and created_by to ObjectId
    if (filter.role_id) filter.role_id = new mongoose.Types.ObjectId(filter.role_id);
    if (filter.created_by) filter.created_by = new mongoose.Types.ObjectId(filter.created_by);

    const permissions = await Permission.find(filter)
      .select("module_id privilege_type revoke role_id created_by")
      .lean();

    console.log("Permissions fetched:", permissions.length);
    return permissions;
  } catch (error) {
    console.error("Error in findAllPermissions DAO:", error);
    throw error;
  }
};

exports.findAll = async (filter = {}) => {
  return await PermissionManagement.find(filter)
    .select("module_id privilege_type revoke")
    .lean();
};