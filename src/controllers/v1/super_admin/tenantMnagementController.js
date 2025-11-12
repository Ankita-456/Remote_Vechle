const CONST_KEY = require("../../../utils/constantKey");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const success_messages = require("../../../helpers/success_messages");
const error_messages = require("../../../helpers/error_messages");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const userDao = require("../../../dao/v1/user/userDao");
const insuranceDao = require("../../../dao/v1/insurance_admin/insuranceAdminDetailsDao");
const { sendMail } = require("../../../utils/mail");
const insuranceAdminAuthDao = require("../../../dao/v1/insurance_admin/insuranceAdminAuthDao");
const roleDao = require("../../../dao/v1/common/roleDao");
const mongoose = require("mongoose");
const config = require("../../../config/config");
const emailTemplate = require("../../../utils/emailTemplate");
const { getErrorMessages, getSuccessMessages } = require("../../../helpers/helperFunction");
//-------------------create_tenants-------------------------------//

// exports.createTenant = async (req, res) => {
//     try {
//         const {
//             companyName,
//             companyAdminEmail,
//             phoneNumber,
//             defaultLanguages,
//             maxAgentLimit,
//             enableBranding,
//             footer,
//             primaryColor,
//             secondaryColor,
//             textAlignment,
//         } = req.body;

//         const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
//             email: companyAdminEmail, status: { $ne: CONST_KEY.STATUS.DELETED },
//         });

//         if (admin && (admin.role_id.role != CONST_KEY.ROLE.SUPER_ADMIN &&
//             admin.role_id.role != CONST_KEY.ROLE.USER)
//         ) {
//             return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.USER_ALREADY_REGISTER);
//         }

//         // Generate random password
//         const randomPassword = crypto.randomBytes(6).toString("hex"); // e.g. "a1b2c3d4e5f6"
//         const hashedPassword = await bcrypt.hash(randomPassword, 10);

//         // Get uploaded logo
//         /*const uploadedLogo = req.file
//             ? `${req.protocol}://${req.get("host")}/uploads/logoUpload/${req.file.filename}`
//             : null; */
//         const roleData = await roleDao.findRole({
//             role: CONST_KEY.ROLE.INSURENCE_ADMIN,
//             editable: false
//         })
//         // Create user with hashed password
//         const savedUser = await userDao.createUser({
//             role_id: roleData._id,
//             name: companyName,
//             email: companyAdminEmail,
//             phone_number: phoneNumber,
//             created_by: req.super_admin._id,
//             password: hashedPassword,
//             //status: CONST_KEY.STATUS.ACTIVE
//         });
//         let file = req.file
//         const image = file ? `${config.SERVER_URL}logoUpload/${file.filename}` : ""

//         // Create insurance admin detail
//         const newInsuranceAdminDetail = await insuranceDao.createInsuranceAdminDetail({
//             user_id: savedUser._id,
//             language: [defaultLanguages],
//             agent_limit: maxAgentLimit,
//             branding: enableBranding,
//             footer,
//             logo: image,
//             primary_color: primaryColor,
//             secondary_color: secondaryColor,
//             text_allignment: textAlignment,
//             status: CONST_KEY.STATUS.ACTIVE,
//             updated_by: req.super_admin._id
//         });

//         // Send email to tenant with login details
//         const loginUrl = `${process.env.INSURANCE_ADMIN_URL}`; // URL for Insurance Admin login
//         const { emailSubject, emailBody } = emailTemplate.addTenant(companyName, loginUrl, companyAdminEmail, randomPassword);

//         sendMail(companyAdminEmail, emailSubject, emailBody)
//             .catch(err => console.error("Error sending tenant email:", err));

//         // Merge data for response
//         const { password, ...userWithoutPassword } = savedUser._doc;

//         const tenant = {
//             ...userWithoutPassword,
//             insurance_detail: { ...newInsuranceAdminDetail._doc },
//         };
//         return successResponse(req, res, tenant, httpStatus.OK, success_messages.TEANENT_CREATED);
//     } catch (error) {
//         console.error("Error creating tenant:", error);
//         return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_CREATE_FAILED);
//     }
// };

exports.createTenant = async (req, res) => {
    try {
        // ===== multilaanguage messages =====
        const successMessages = await getSuccessMessages(req);
        const errorMessages = await getErrorMessages(req);
        const SUCCESS_MESSAGE = successMessages.SUCCESS;
        const ERROR_MESSAGE = errorMessages.ERROR;

        const {
            companyName,
            companyAdminEmail,
            phoneNumber,
            defaultLanguages,
            maxAgentLimit,
            enableBranding,
            footer,
            primaryColor,
            secondaryColor,
            textAlignment,
            contactPerson,
        } = req.body;

        const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
            email: companyAdminEmail,
            status: { $ne: CONST_KEY.STATUS.DELETED },
        });

        if (
            admin &&
            (admin.role_id.role != CONST_KEY.ROLE.SUPER_ADMIN &&
                admin.role_id.role != CONST_KEY.ROLE.USER)
        ) {
            return errorResponse(
                req,
                res,
                httpStatus.BAD_REQUEST,
                ERROR_MESSAGE.USER_ALREADY_REGISTER
            );
        }

        const randomPassword = crypto.randomBytes(6).toString("hex");
        const hashedPassword = await bcrypt.hash(randomPassword, 10);

        const roleData = await roleDao.findRole({
            role: CONST_KEY.ROLE.INSURENCE_ADMIN,
            editable: false,
        });

        // ===== Create tenant user =====
        const savedUser = await userDao.createUser({
            role_id: roleData._id,
            name: companyName,
            email: companyAdminEmail,
            phone_number: phoneNumber,
            created_by: req.super_admin._id,
            password: hashedPassword,
        });

        let file = req.file;
        const image = file ? `${config.SERVER_URL}logoUpload/${file.filename}` : "";

        const brandingData = enableBranding
            ? {
                footer,
                logo: image,
                primary_color: primaryColor,
                secondary_color: secondaryColor,
                text_allignment: textAlignment,
            }
            : {
                footer: "",
                logo: "",
                primary_color: "",
                secondary_color: "",
                text_allignment: "",
            };
        // ===== Create insurance admin detail =====
        const newInsuranceAdminDetail = await insuranceDao.createInsuranceAdminDetail({
            user_id: savedUser._id,
            language: [defaultLanguages],
            agent_limit: maxAgentLimit,
            branding: enableBranding,
            contactPerson: contactPerson,
            status: CONST_KEY.STATUS.ACTIVE,
            updated_by: req.super_admin._id,
            ...brandingData,
        });

        // ===== Email tenant login credentials =====
        const loginUrl = `${process.env.INSURANCE_ADMIN_URL}`;
        const { emailSubject, emailBody } = emailTemplate.addTenant(
            companyName,
            loginUrl,
            companyAdminEmail,
            randomPassword
        );

        sendMail(companyAdminEmail, emailSubject, emailBody).catch((err) =>
            console.error("Error sending tenant email:", err)
        );

        // ===== Prepare final response data =====
        const { password, ...userWithoutPassword } = savedUser._doc;
        const tenant = {
            ...userWithoutPassword,
            insurance_detail: { ...newInsuranceAdminDetail._doc },
        };

        // ===== Set tenant language for localized response =====
        const tenantLanguage =
            (tenant.insurance_detail?.language &&
                tenant.insurance_detail.language[0]) ||
            "en";
        req.insurance_admin = { language: tenantLanguage };

        // ===== Reload localized messages based on tenant language =====
        const langSuccessMessages = await getSuccessMessages(req);
        const langErrorMessages = await getErrorMessages(req);
        const LANG_SUCCESS_MESSAGE = langSuccessMessages.SUCCESS;
        const LANG_ERROR_MESSAGE = langErrorMessages.ERROR;

        // ===== Send success response =====
        return successResponse(
            req,
            res,
            tenant,
            httpStatus.OK,
            LANG_SUCCESS_MESSAGE.TEANENT_CREATED
        );
    } catch (error) {
        console.error("Error creating tenant:", error);

        const errorMessages = await getErrorMessages(req);
        const ERROR_MESSAGE = errorMessages.ERROR;

        return errorResponse(
            req,
            res,
            httpStatus.INTERNAL_SERVER_ERROR,
            ERROR_MESSAGE.TENANT_CREATE_FAILED
        );
    }
};

//-------------------update_tenants-------------------------------//

exports.updateTenants = async (req, res) => {
    try {
        const {
            tenantId,
            companyName,
            companyAdminEmail,
            phoneNumber,
            defaultLanguages,
            maxAgentLimit,
            enableBranding,
            footer,
            primaryColor,
            secondaryColor,
            textAlignment,
            contactPerson
        } = req.body;

        const existingUser = await insuranceDao.getTenantDetail({
            user_id: tenantId, status: CONST_KEY.STATUS.ACTIVE
        });
        if (!existingUser) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.USER_NOT_FOUND);
        }

        let userUpdateData = {
            name: companyName || existingUser.user_id.name,
            phone_number: phoneNumber || existingUser.user_id.phone_number,
            updated_by: req.super_admin._id,
        };

        if (companyAdminEmail) {
            const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
                email: companyAdminEmail,
                status: { $ne: CONST_KEY.STATUS.DELETED },
            });
            if (admin && admin._id.toString() != tenantId.toString()) {
                return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.USER_ALREADY_REGISTER);
            }

            const randomPassword = crypto.randomBytes(6).toString("hex");
            const hashedPassword = await bcrypt.hash(randomPassword, 10);

            userUpdateData = {
                ...userUpdateData,
                email: companyAdminEmail,
                password: hashedPassword,
            };

            const loginUrl = `${process.env.INSURANCE_ADMIN_URL}`;
            const { emailSubject, emailBody } = emailTemplate.updateTenant(
                existingUser.user_id.name,
                loginUrl,
                companyAdminEmail,
                randomPassword
            );

            sendMail(companyAdminEmail, emailSubject, emailBody)
                .catch((err) => console.error("Error sending tenant email:", err));
        }

        let file = req.file;
        const image = file ? `${config.SERVER_URL}logoUpload/${file.filename}` : null;
        console.log("userUpdateData ", userUpdateData);

        let updatedUser = await insuranceAdminAuthDao.updateInsuranceAdmin({ _id: tenantId }, userUpdateData);

        const insuranceUpdateData = {
            language: defaultLanguages || existingUser.language,
            agent_limit: maxAgentLimit || existingUser.agent_limit,
            branding: enableBranding || existingUser.branding,
            contactPerson: contactPerson || existingUser.contactPerson,
            updated_by: req.super_admin._id,
        };

        if (enableBranding === true) {
            insuranceUpdateData.footer = footer || existingUser.footer;
            insuranceUpdateData.primary_color = primaryColor || existingUser.primary_color;
            insuranceUpdateData.secondary_color = secondaryColor || existingUser.secondary_color;
            insuranceUpdateData.text_allignment = textAlignment || existingUser.text_allignment;
            if (image) insuranceUpdateData.logo = image;
        }

        if (enableBranding === false) {
            delete insuranceUpdateData.footer;
            delete insuranceUpdateData.primary_color;
            delete insuranceUpdateData.secondary_color;
            delete insuranceUpdateData.text_allignment;
            delete insuranceUpdateData.logo;
        }

        const updatedInsuranceDetail = await insuranceDao.updateInsuranceAdminDetail(tenantId, insuranceUpdateData);

        const tenant = {
            ...updatedUser._doc,
            insurance_detail: { ...updatedInsuranceDetail._doc },
        };

        return successResponse(req, res, tenant, httpStatus.OK, success_messages.TENANT_UPDATED);
    } catch (error) {
        console.error("Error updating tenant:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_UPDATE_FAILED);
    }
};


// exports.updateTenants = async (req, res) => {
//     try {
//         // ===== multilingual messages =====
//         const successMessages = await getSuccessMessages(req);
//         const errorMessages = await getErrorMessages(req);
//         const SUCCESS_MESSAGE = successMessages.SUCCESS;
//         const ERROR_MESSAGE = errorMessages.ERROR;

//         const {
//             tenantId,
//             companyName,
//             companyAdminEmail,
//             phoneNumber,
//             defaultLanguages,
//             maxAgentLimit,
//             enableBranding,
//             footer,
//             primaryColor,
//             secondaryColor,
//             textAlignment,
//             contactPerson
//         } = req.body;

//         // ===== Check if user exists =====
//         const existingUser = await insuranceDao.getTenantDetail({
//             user_id: tenantId, status: CONST_KEY.STATUS.ACTIVE
//         });

//         if (!existingUser) {
//             return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.USER_NOT_FOUND);
//         }

//         let userUpdateData = {
//             name: convertedUserData.name,
//             phone_number: phoneNumber || existingUser.user_id.phone_number,
//             updated_by: req.super_admin._id,
//         };

//         if (companyAdminEmail) {
//             const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
//                 email: companyAdminEmail, status: { $ne: CONST_KEY.STATUS.DELETED },
//             });
//             if (admin && admin._id.toString() != tenantId.toString()) {
//                 return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.USER_ALREADY_REGISTER);
//             }

//             // Generate random password
//             const randomPassword = crypto.randomBytes(6).toString("hex");
//             const hashedPassword = await bcrypt.hash(randomPassword, 10);

//             userUpdateData = {
//                 ...userUpdateData,
//                 email: companyAdminEmail,
//                 password: hashedPassword
//             };

//             const loginUrl = `${process.env.INSURANCE_ADMIN_URL}`;
//             const { emailSubject, emailBody } = emailTemplate.updateTenant(
//                 existingUser.user_id.name,
//                 loginUrl,
//                 companyAdminEmail,
//                 randomPassword
//             );

//             sendMail(companyAdminEmail, emailSubject, emailBody)
//                 .catch(err => console.error("Error sending tenant email:", err));
//         }

//         let file = req.file;
//         const image = file ? `${config.SERVER_URL}logoUpload/${file.filename}` : null;

//         const updatedUser = await insuranceAdminAuthDao.updateInsuranceAdmin({ _id: tenantId }, userUpdateData);

//         const insuranceUpdateData = {
//             language: defaultLanguages || existingUser.language,
//             agent_limit: maxAgentLimit || existingUser.agent_limit,
//             branding: enableBranding ?? existingUser.branding,
//             footer: convertedAdminData.footer,
//             primary_color: primaryColor || existingUser.primary_color,
//             secondary_color: secondaryColor || existingUser.secondary_color,
//             text_allignment: textAlignment || existingUser.text_allignment,
//             contactPerson: convertedContactPerson.contactPerson,
//             updated_by: req.super_admin._id,
//         };
//         if (image) insuranceUpdateData.logo = image;

//         const updatedInsuranceDetail = await insuranceDao.updateInsuranceAdminDetail(tenantId, insuranceUpdateData);

//         const tenant = {
//             ...updatedUser._doc,
//             insurance_detail: { ...updatedInsuranceDetail._doc }
//         };

//         const tenantLanguage = tenant.insurance_detail?.language?.[0] || "en";
//         req.insurance_admin = { language: tenantLanguage };

//         const langSuccessMessages = await getSuccessMessages(req);
//         const LANG_SUCCESS_MESSAGE = langSuccessMessages.SUCCESS;

//         const filterByLanguage = (obj) => {
//             if (typeof obj !== "object" || obj === null) return obj;
//             if (obj instanceof mongoose.Types.ObjectId) return obj;
//             if (obj instanceof Date) return obj;

//             if (obj.en && obj.ru && obj.gr) {
//                 return obj[tenantLanguage] || obj["en"];
//             }

//             const filtered = Array.isArray(obj) ? [] : {};
//             for (const key in obj) {
//                 filtered[key] = filterByLanguage(obj[key]);
//             }
//             return filtered;
//         };

//         const localizedTenant = filterByLanguage(tenant);

//         return successResponse(
//             req,
//             res,
//             localizedTenant,
//             httpStatus.OK,
//             LANG_SUCCESS_MESSAGE.TENANT_UPDATED
//         );

//     } catch (error) {
//         console.error("Error updating tenant:", error);

//         const errorMessages = await getErrorMessages(req);
//         const ERROR_MESSAGE = errorMessages.ERROR;

//         return errorResponse(
//             req,
//             res,
//             httpStatus.INTERNAL_SERVER_ERROR,
//             ERROR_MESSAGE.TENANT_UPDATE_FAILED
//         );
//     }
// };


//-------------------getlist_tenants-------------------------------//

// exports.getTenants = async (req, res) => {
//     try {
//         const page = parseInt(req.query.page) || 1;
//         const limit = parseInt(req.query.limit) || 10;
//         let search = req.query.search;
//         let status = req.query.status;
//         const sortBy = req.query.sortBy || 'createdAt';  // <-- fixed: was req.query.status
//         const order = req.query.order || 'desc';

//         let filter = {};

//         // Apply search filter only if provided
//         if (search && typeof search === "string" && search.trim() !== "") {
//             filter.$or = [
//                 { name: { $regex: search, $options: "i" } },
//                 { email: { $regex: search, $options: "i" } }
//             ];
//         }

//         // Handle status
//         if (status !== undefined) {
//             status = parseInt(status);
//             if (![CONST_KEY.STATUS.ACTIVE, CONST_KEY.STATUS.INACTIVE].includes(status)) {
//                 return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_STATUS);
//             }
//             filter.status = status;
//         } else {
//             // If status not passed, exclude deleted users
//             filter.status = { $ne: CONST_KEY.STATUS.DELETED };
//         }

//         console.log("filter ", filter);

//         const total = await insuranceAdminAuthDao.countInsuranceAdmin(filter);

//         const users = await insuranceAdminAuthDao.getInsuranceAdmin(filter, sortBy, order, page, limit);

//         if (!users.length) {
//             return successResponse(req, res, { tenants: [], total, page, limit }, httpStatus.OK, error_messages.TENANT_NOT_FOUND);
//         }

//         const userIds = users.map(u => u._id);
//         const insuranceDetails = await insuranceDao.findByUserIds(userIds);

//         const tenants = users.map(user => {
//             const insuranceDetail = insuranceDetails.find(d => d.user_id.toString() === user._id.toString());
//             return {
//                 ...user._doc,
//                 insurance_detail: insuranceDetail ? { ...insuranceDetail._doc } : null
//             };
//         });

//         return successResponse(
//             req,
//             res,
//             { tenants, total, page, limit },
//             httpStatus.OK,
//             success_messages.TENANT_LIST
//         );

//     } catch (error) {
//         console.error("Error fetching tenants:", error);
//         return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_LIST_FAILED);
//     }
// };

exports.getTenants = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    let search = req.query.search;
    let status = req.query.status;
    const sortBy = req.query.sortBy || "createdAt";
    const order = req.query.order || "desc";
    const preferred_language = req.query.language;
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;

    req.insurance_admin = req.insurance_admin || {};
    req.insurance_admin.language = preferred_language || "en";

    const successMessages = await getSuccessMessages(req);
    const errorMessages = await getErrorMessages(req);
    const SUCCESS_MESSAGE = successMessages.SUCCESS;
    const ERROR_MESSAGE = errorMessages.ERROR;

    let filter = { status: { $ne: CONST_KEY.STATUS.DELETED } };

    if (search && search.trim() !== "") {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    if (status !== undefined) {
      status = parseInt(status);
      if (![CONST_KEY.STATUS.ACTIVE, CONST_KEY.STATUS.INACTIVE].includes(status)) {
        return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.INVALID_STATUS);
      }
      filter.status = status;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    // Fetch tenants (admins only)
    const allUsers = await insuranceAdminAuthDao.getInsuranceAdmin(
      filter,
      sortBy,
      order
    );

    if (!allUsers.length) {
      return successResponse(
        req,
        res,
        { tenants: [], total: 0, page, limit },
        httpStatus.OK,
        ERROR_MESSAGE.TENANT_NOT_FOUND
      );
    }

    const userIds = allUsers.map((u) => u._id);
    const insuranceDetails = await insuranceDao.findByUserIds(userIds);

    // Merge insurance details
    let tenants = allUsers.map((user) => {
      const insuranceDetail = insuranceDetails.find(
        (d) => d.user_id.toString() === user._id.toString()
      );
      return {
        ...user._doc,
        insurance_detail: insuranceDetail ? { ...insuranceDetail._doc } : null,
      };
    });

    // Filter by language if needed
    if (preferred_language) {
      tenants = tenants.filter((t) => {
        const lang = t?.insurance_detail?.language;
        if (Array.isArray(lang)) {
          return lang.map((l) => l.toLowerCase()).includes(preferred_language.toLowerCase());
        } else if (typeof lang === "string") {
          return lang.toLowerCase() === preferred_language.toLowerCase();
        }
        return false;
      });

      // fallback to English if none found
      if (tenants.length === 0) {
        tenants = allUsers.filter((t) => {
          const lang = t?.insurance_detail?.language;
          if (Array.isArray(lang)) {
            return (
              lang.map((l) => l.toLowerCase()).includes("en") ||
              lang.map((l) => l.toLowerCase()).includes("english")
            );
          } else if (typeof lang === "string") {
            return ["en", "english"].includes(lang.toLowerCase());
          }
          return false;
        });
      }
    }

    const totalFiltered = tenants.length;
    const startIndex = (page - 1) * limit;
    const paginatedTenants = tenants.slice(startIndex, startIndex + limit);

    return successResponse(
      req,
      res,
      { tenants: paginatedTenants, total: totalFiltered, page, limit },
      httpStatus.OK,
      SUCCESS_MESSAGE.TENANT_LIST
    );
  } catch (error) {
    console.error("Error fetching tenants:", error);

    req.insurance_admin = req.insurance_admin || {};
    req.insurance_admin.language = req.query.language || "en";
    const errorMessages = await getErrorMessages(req);

    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      errorMessages.ERROR.TENANT_LIST_FAILED
    );
  }
};

// exports.getTenants = async (req, res) => {
//     try {
//         const page = parseInt(req.query.page) || 1;
//         const limit = parseInt(req.query.limit) || 10;
//         let search = req.query.search;
//         let status = req.query.status;
//         const sortBy = req.query.sortBy || "createdAt";
//         const order = req.query.order || "desc";
//         const preferred_language = req.query.language;
//         const startDate = req.query.startDate;
//         const endDate = req.query.endDate;

//         req.insurance_admin = req.insurance_admin || {};
//         req.insurance_admin.language = preferred_language || "en";

//         const successMessages = await getSuccessMessages(req);
//         const errorMessages = await getErrorMessages(req);
//         const SUCCESS_MESSAGE = successMessages.SUCCESS;
//         const ERROR_MESSAGE = errorMessages.ERROR;

//         let filter = {};

//         if (search && typeof search === "string" && search.trim() !== "") {
//             filter.$or = [
//                 { name: { $regex: search, $options: "i" } },
//                 { email: { $regex: search, $options: "i" } }
//             ];
//         }

//         if (status !== undefined) {
//             status = parseInt(status);
//             if (![CONST_KEY.STATUS.ACTIVE, CONST_KEY.STATUS.INACTIVE].includes(status)) {
//                 return errorResponse(req, res, httpStatus.BAD_REQUEST, ERROR_MESSAGE.INVALID_STATUS);
//             }
//             filter.status = status;
//         } else {
//             filter.status = { $ne: CONST_KEY.STATUS.DELETED };
//         }

//         if (startDate || endDate) {
//             filter.createdAt = {};
//             if (startDate) filter.createdAt.$gte = new Date(startDate);
//             if (endDate) filter.createdAt.$lte = new Date(endDate);
//         }

//         const total = await insuranceAdminAuthDao.countInsuranceAdmin(filter);
//         const users = await insuranceAdminAuthDao.getInsuranceAdmin(filter, sortBy, order, page, limit);

//         if (!users.length) {
//             return successResponse(
//                 req,
//                 res,
//                 { tenants: [], total, page, limit },
//                 httpStatus.OK,
//                 ERROR_MESSAGE.TENANT_NOT_FOUND
//             );
//         }

//         const userIds = users.map(u => u._id);
//         const insuranceDetails = await insuranceDao.findByUserIds(userIds);

//         let tenants = users.map(user => {
//             const insuranceDetail = insuranceDetails.find(
//                 d => d.user_id.toString() === user._id.toString()
//             );
//             return {
//                 ...user._doc,
//                 insurance_detail: insuranceDetail ? { ...insuranceDetail._doc } : null
//             };
//         });

//         if (preferred_language) {
//             let filteredTenants = tenants.filter(t => {
//                 const lang = t?.insurance_detail?.language;
//                 if (Array.isArray(lang)) {
//                     return lang.map(l => l.toLowerCase()).includes(preferred_language.toLowerCase());
//                 } else if (typeof lang === "string") {
//                     return lang.toLowerCase() === preferred_language.toLowerCase();
//                 }
//                 return false;
//             });

//             if (filteredTenants.length === 0) {
//                 filteredTenants = tenants.filter(t => {
//                     const lang = t?.insurance_detail?.language;
//                     if (Array.isArray(lang)) {
//                         return (
//                             lang.map(l => l.toLowerCase()).includes("en") ||
//                             lang.map(l => l.toLowerCase()).includes("english")
//                         );
//                     } else if (typeof lang === "string") {
//                         return ["en", "english"].includes(lang.toLowerCase());
//                     }
//                     return false;
//                 });
//             }

//             tenants = filteredTenants;
//         }
//         return successResponse(
//             req,
//             res,
//             { tenants, total, page, limit },
//             httpStatus.OK,
//             SUCCESS_MESSAGE.TENANT_LIST
//         );

//     } catch (error) {
//         console.error("Error fetching tenants:", error);

//         req.insurance_admin = req.insurance_admin || {};
//         req.insurance_admin.language = req.query.language || "en";
//         const errorMessages = await getErrorMessages(req);

//         return errorResponse(
//             req,
//             res,
//             httpStatus.INTERNAL_SERVER_ERROR,
//             errorMessages.ERROR.TENANT_LIST_FAILED
//         );
//     }
// };

//-------------------tenants_details--------------------------------//

// exports.getTenantById = async (req, res) => {
//     try {
//         const { tenantId } = req.params;

//         const user = await insuranceDao.getTenantDetail({ user_id: tenantId, status: CONST_KEY.STATUS.ACTIVE });
//         if (!user) {
//             return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.USER_NOT_FOUND);
//         }
//         if (user.user_id) {
//             const { password, ...userWithoutPassword } = user.user_id._doc || user.user_id;
//             user.user_id = userWithoutPassword;
//         }
//         return successResponse(req, res, user, httpStatus.OK, success_messages.TENANT_DETAIL);

//     } catch (error) {
//         console.error("Error fetching tenant by ID:", error);
//         return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_DETAIL_FAILED);
//     }
// };

exports.getTenantById = async (req, res) => {
    try {
        const { tenantId } = req.params;

        const user = await insuranceDao.getTenantDetail({
            user_id: tenantId,
            status: CONST_KEY.STATUS.ACTIVE,
        });

        if (!user) {
            const messages = await getErrorMessages(req);
            const ERROR_MESSAGE = messages.ERROR;
            return errorResponse(req, res, httpStatus.NOT_FOUND, ERROR_MESSAGE.USER_NOT_FOUND);
        }

        const tenantLanguage = (user?.language && user.language[0]) || "en";
        req.insurance_admin = { language: tenantLanguage };

        console.log("=======================305", req.language)
        const successMessages = await getSuccessMessages(req);
        const errorMessages = await getErrorMessages(req);
        const SUCCESS_MESSAGE = successMessages.SUCCESS;
        const ERROR_MESSAGE = errorMessages.ERROR;

        console.log("=============== SUCCESS MESSAGE LOADED 312===============");
        console.log(SUCCESS_MESSAGE);
        console.log("=============== ERROR_MESSAGE MESSAGE LOADED ===============", ERROR_MESSAGE);
        if (user.user_id) {
            const { password, ...userWithoutPassword } = user.user_id._doc || user.user_id;
            user.user_id = userWithoutPassword;
        }
        return successResponse(req, res, user, httpStatus.OK, SUCCESS_MESSAGE.TENANT_DETAIL);

    } catch (error) {
        console.error("Error fetching tenant by ID:", error);

        const messages = await getErrorMessages(req);
        const ERROR_MESSAGE = messages.ERROR;

        return errorResponse(
            req,
            res,
            httpStatus.INTERNAL_SERVER_ERROR,
            ERROR_MESSAGE.TENANT_DETAIL_FAILED
        );
    }
};
//-----------------------update_tenats-------------------------------//

exports.tenantStatusUpdate = async (req, res) => {
    try {
        const { tenantId, status } = req.body;

        const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
            _id: tenantId
        });
        if (!admin) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.USER_NOT_FOUND);
        }

        // Update tenant status via DAO
        const updatedTenant = await insuranceAdminAuthDao.updateInsuranceAdmin({
            _id: tenantId
        }, { status: status });

        return successResponse(
            req,
            res,
            updatedTenant,
            httpStatus.OK,
            success_messages.TENANT_STATUS_UPDATED
        );

    } catch (error) {
        console.error("Error updating tenant status:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_UPDATE_FAILED);
    }
};

//-----------------------tenant_delete-----------------------------------//

exports.deleteTenants = async (req, res) => {
    try {
        const { tenantId } = req.params;
        const admin = await insuranceAdminAuthDao.findInsuranceAdminDetail({
            _id: tenantId
        });
        if (!admin) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.USER_NOT_FOUND);
        }
        const deletedTenant = await insuranceAdminAuthDao.updateInsuranceAdmin({
            _id: tenantId
        }, { status: CONST_KEY.STATUS.DELETED });
        return successResponse(
            req,
            res,
            deletedTenant,
            httpStatus.OK,
            success_messages.TENANT_DELETED
        );

    } catch (error) {
        console.error("Error deleting tenant:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.TENANT_DELETE_FAILED);
    }
};