const supportDao = require("../../../dao/v1/insurance_admin/supportAdminDao");
const userDao = require("../../../dao/v1/user/userDao");
const httpStatus = require("http-status");
const { successResponse, errorResponse } = require('../../../utils/apiResponse');
const CONST_KEY = require("../../../utils/constantKey");
const error_messages = require("../../../helpers/error_messages");
const success_messages = require("../../../helpers/success_messages");

// Create new Support Ticket
// exports.createSupportTicket = async (req, res) => {
//     try {
//         const { description, issue } = req.body;
//         if (!description || !issue) {
//             return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.SUPPORT_DATA_REQUIRED);
//         }

//         const loggedInAdmin = req.insurance_admin;
//         const userInfo = await userDao.findById(loggedInAdmin._id);

//         if (!userInfo) {
//             return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.USER_NOT_FOUND);
//         }
//         let imageUpload = "";
//         if (req.files && req.files.length > 0) {
//             imageUpload = `${process.env.BASE_URL}/fileUpload/${req.files[0].filename}`;
//         }
//         const supportData = {
//             user_id: userInfo._id,
//             agent_name: userInfo.name,
//             description,
//             issue,
//             ticket_status: CONST_KEY.TICKET_STATUS.IN_PROGRESS,
//             imageUpload, // save array of URLs
//             created_by: userInfo._id,
//             updated_by: userInfo._id,
//         };

//         const newTicket = await supportDao.createSupport(supportData);

//         const responseData = {
//             _id: newTicket._id,
//             description: newTicket.description,
//             issue: newTicket.issue,
//             status: newTicket.status,
//             ticket_status: newTicket.ticket_status,
//             createdAt: newTicket.createdAt,
//             user_name: userInfo.name || null,
//             imageUpload: newTicket.imageUpload || [],
//         };

//         return successResponse(
//             req,
//             res,
//             responseData,
//             httpStatus.OK,
//             success_messages.SUPPORT_TICKET_CREATED
//         );

//     } catch (error) {
//         console.error("Error in createSupportTicket:", error);
//         return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
//     }
// };

exports.createSupportTicket = async (req, res) => {
    try {
        const { agent_name, description, issue } = req.body;

        if (!agent_name || !description || !issue) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.SUPPORT_DATA_REQUIRED);
        }
        user = await userDao.create({
            name: agent_name,
           
            created_by: req.insurance_admin?._id,
            updated_by: req.insurance_admin?._id,
        });
        let imageUpload = "";
        if (req.files && req.files.length > 0) {
            imageUpload = `${process.env.BASE_URL}/fileUpload/${req.files[0].filename}`;
        }
        const supportData = {
            user_id: user._id,
            description,
            issue,
            ticket_status: CONST_KEY.TICKET_STATUS.IN_PROGRESS,
            imageUpload,
            created_by: user._id,
            updated_by: user._id,
        };

        const newTicket = await supportDao.createSupport(supportData);
        const responseData = {
            _id: newTicket._id,
            agent_name: user.name,
            description: newTicket.description,
            issue: newTicket.issue,
            ticket_status: newTicket.ticket_status,
            imageUpload: newTicket.imageUpload,
            createdAt: newTicket.createdAt,
        };

        return successResponse(
            req,
            res,
            responseData,
            httpStatus.OK,
            success_messages.SUPPORT_TICKET_CREATED
        );

    } catch (error) {
        console.error("Error in createSupportTicket:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
    }
};

//Update Support Ticket
exports.updateSupportTicket = async (req, res) => {
    try {
        const { id } = req.params;
        const { description, issue, ticket_status } = req.body;
        const loggedInAdmin = req.insurance_admin;

        console.log("req.body =====>", req.body);

        const ticket = await supportDao.getSupportById(id);
        if (!ticket || ticket.created_by.toString() !== loggedInAdmin._id.toString()) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.SUPPORT_TICKET_NOT_FOUND);
        }

        const updatedData = { updated_by: loggedInAdmin._id };

        if (description !== undefined) updatedData.description = description;
        if (issue !== undefined) updatedData.issue = issue;
        if (ticket_status !== undefined) updatedData.ticket_status = ticket_status;

        if (req.files && req.files.length > 0) {
            updatedData.imageUpload = `${process.env.BASE_URL}/fileUpload/${req.files[0].filename}`;
        }

        const updatedTicket = await supportDao.updateSupport(id, updatedData);

        await updatedTicket.populate("created_by", "name");

        const responseData = {
            _id: updatedTicket._id,
            description: updatedTicket.description,
            issue: updatedTicket.issue,
            ticket_status: updatedTicket.ticket_status,
            createdAt: updatedTicket.createdAt,
            updatedAt: updatedTicket.updatedAt,
            user_name: updatedTicket.created_by?.name || null,
            imageUpload: updatedTicket.imageUpload || null,
        };

        return successResponse(req, res, responseData, httpStatus.OK, success_messages.SUPPORT_TICKET_UPDATED);

    } catch (error) {
        console.error("Error in updateSupportTicket:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
    }
};

// Fetch List- Support Ticket
// exports.getSupportTickets = async (req, res) => {
//     try {
//         const { page = 1, limit = 10, search } = req.query;
//         const query = {};
//         const loggedInUser = req.insurance_admin;

//         if (loggedInUser && loggedInUser._id) {
//             const isSubAdmin =
//                 loggedInUser?.role_type === "sub_admin" ||
//                 loggedInUser?.role_id?.role?.toLowerCase()?.includes("subadmin");

//             const hasCreatorAdmin = !!loggedInUser.created_by;

//             if (isSubAdmin || hasCreatorAdmin) {
//                 query.user_id = { $in: [loggedInUser._id, loggedInUser.created_by] };
//                 console.log("Sub-admin/child admin: fetching tickets of self and creator admin:", query.user_id);
//             } else {
//                 const subAdmins = await userDao.find(
//                     { created_by: loggedInUser._id, role_type: "sub_admin" },
//                     "_id"
//                 );

//                 const userIds = [loggedInUser._id, ...subAdmins.map((s) => s._id)];
//                 query.user_id = { $in: userIds };
//                 console.log("Top-level admin: fetching tickets for IDs:", userIds);
//             }
//         }

//         if (search) {
//             query.issue = { $regex: search, $options: "i" };
//         }

//         const skip = (page - 1) * limit;
//         const limitNum = parseInt(limit);

//         const totalCount = await supportDao.countSupports(query);

//         const tickets = await supportDao
//             .getSupports(query, { skip, limit: limitNum })
//             .populate("user_id", "name email type");

//         const pagination = {
//             totalRecords: totalCount,
//             currentPage: parseInt(page),
//             totalPages: Math.ceil(totalCount / limitNum),
//             pageSize: limitNum,
//         };
//         return successResponse(
//             req,
//             res,
//             { tickets, pagination },
//             httpStatus.OK,
//             success_messages.SUPPORT_TICKET_FETCHED
//         );
//     } catch (error) {
//         console.error(" Error in getSupportTickets:", error);
//         return errorResponse(
//             req,
//             res,
//             httpStatus.INTERNAL_SERVER_ERROR,
//             error_messages.SERVER_ERROR
//         );
//     }
// };

exports.getSupportTickets = async (req, res) => {
    try {
        const { page = 1, limit = 10, search } = req.query;
        const loggedInUser = req.insurance_admin;
        const query = {};

        let allowedUserIds = [];

        const isSubAdmin =
            loggedInUser?.role_type === "sub_admin" ||
            loggedInUser?.role_id?.role?.toLowerCase()?.includes("subadmin");

        if (isSubAdmin) {
            const usersUnderSubAdmin = await userDao.find(
                { created_by: loggedInUser._id },
                "_id"
            );
            allowedUserIds = usersUnderSubAdmin.map((u) => u._id);

        } else {
            const subAdmins = await userDao.find(
                { created_by: loggedInUser._id, role_type: "sub_admin" },
                "_id"
            );

            const subAdminIds = subAdmins.map((sa) => sa._id);
            const usersUnderAdmin = await userDao.find(
                { created_by: { $in: [loggedInUser._id, ...subAdminIds] } },
                "_id"
            );

            allowedUserIds = usersUnderAdmin.map((u) => u._id);
        }

        if (allowedUserIds.length > 0) {
            query.$or = [
                { user_id: { $in: allowedUserIds } },
                { created_by: { $in: allowedUserIds } }
            ];
        }

        if (search) {
            query.$or = [
                ...(query.$or || []),
                { issue: { $regex: search, $options: "i" } },
                { description: { $regex: search, $options: "i" } }
            ];
        }

        const skip = (page - 1) * limit;
        const limitNum = parseInt(limit);

        const totalCount = await supportDao.countSupports(query);

        const tickets = await supportDao
            .getSupports(query, { skip, limit: limitNum })
            .populate("user_id", "name email created_by");

        const formattedTickets = tickets.map((ticket) => ({
            _id: ticket._id,
            agent_name: ticket.user_id?.name || null,
            description: ticket.description,
            issue: ticket.issue,
            ticket_status: ticket.ticket_status,
            imageUpload: ticket.imageUpload,
            createdAt: ticket.createdAt,
        }));

        const pagination = {
            totalRecords: totalCount,
            currentPage: parseInt(page),
            totalPages: Math.ceil(totalCount / limitNum),
            pageSize: limitNum,
        };

        return successResponse(
            req,
            res,
            { tickets: formattedTickets, pagination },
            httpStatus.OK,
            success_messages.SUPPORT_TICKET_FETCHED
        );
    } catch (error) {
        console.error("Error in getSupportTickets:", error);
        return errorResponse(
            req,
            res,
            httpStatus.INTERNAL_SERVER_ERROR,
            error_messages.SERVER_ERROR
        );
    }
};


// exports.getSupportTicketById = async (req, res) => {
//     try {
//         const { id } = req.params;

//         const ticket = await supportDao
//             .getSupportById(id)
//             .populate("created_by", "name email type");

//         if (!ticket) {
//             return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
//         }

//         const responseData = {
//             _id: ticket._id,
//             agent_name: ticket.agent_name || (ticket.created_by ? ticket.created_by.name : null),
//             issue: ticket.issue,
//             description: ticket.description,
//             ticket_status: ticket.ticket_status,
//             imageUpload: ticket.imageUpload || null,
//             createdAt: ticket.createdAt,
//             updatedAt: ticket.updatedAt,

//             // return user details
//             user: ticket.created_by
//                 ? {
//                     _id: ticket.created_by._id,
//                     name: ticket.created_by.name,
//                     email: ticket.created_by.email,
//                     // type: ticket.created_by.type,
//                 }
//                 : null,
//         };

//         return successResponse(
//             req,
//             res,
//             responseData,
//             httpStatus.OK, success_messages.SUPPORT_TICKET_FETCHED
//         );
//     } catch (error) {
//         console.error("Error in getSupportTicketById:", error);
//         return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
//     }
// };

exports.getSupportTicketById = async (req, res) => {
    try {
        const { id } = req.params;
        const loggedInAdmin = req.insurance_admin;

        const ticket = await supportDao
            .getSupportById(id)
            .populate("created_by", "name email type phone_number");

        if (!ticket) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
        }

        const responseData = {
            _id: ticket._id,
            agent_name: ticket.agent_name || (ticket.created_by ? ticket.created_by.name : null),
            issue: ticket.issue,
            description: ticket.description,
            ticket_status: ticket.ticket_status,
            imageUpload: ticket.imageUpload || null,
            createdAt: ticket.createdAt,
            updatedAt: ticket.updatedAt,
            user: loggedInAdmin
                ? {
                    _id: loggedInAdmin._id,
                    name: loggedInAdmin.name,
                    email: loggedInAdmin.email,
                    phone_number: loggedInAdmin.phone_number || null,
                }
                : null,
        };

        return successResponse(
            req,
            res,
            responseData,
            httpStatus.OK,
            success_messages.SUPPORT_TICKET_FETCHED
        );
    } catch (error) {
        console.error("Error in getSupportTicketById:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
    }
};
