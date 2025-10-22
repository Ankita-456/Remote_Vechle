const supportDao = require("../../../dao/v1/insurance_admin/supportAdminDao");
const userDao = require("../../../dao/v1/user/userDao");
const httpStatus = require("http-status");
const { successResponse, errorResponse } = require('../../../utils/apiResponse');
const CONST_KEY = require("../../../utils/constantKey");
const error_messages = require("../../../helpers/error_messages");
const success_messages = require("../../../helpers/success_messages");

// Create new Support Ticket
exports.createSupportTicket = async (req, res) => {
    try {
        const { description, issue } = req.body;
        if (!description || !issue) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.SUPPORT_DATA_REQUIRED);
        }

        const loggedInAdmin = req.insurance_admin;
        const userInfo = await userDao.findById(loggedInAdmin._id);

        if (!userInfo) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.USER_NOT_FOUND);
        }
        let imageUpload = "";
        if (req.files && req.files.length > 0) {
            imageUpload = `${process.env.BASE_URL}/fileUpload/${req.files[0].filename}`;
        }
        const supportData = {
            user_id: userInfo._id,
            agent_name: userInfo.name,
            description,
            issue,
            ticket_status: CONST_KEY.TICKET_STATUS.IN_PROGRESS,
            imageUpload, // save array of URLs
            created_by: userInfo._id,
            updated_by: userInfo._id,
        };

        const newTicket = await supportDao.createSupport(supportData);

        const responseData = {
            _id: newTicket._id,
            description: newTicket.description,
            issue: newTicket.issue,
            status: newTicket.status,
            ticket_status: newTicket.ticket_status,
            createdAt: newTicket.createdAt,
            user_name: userInfo.name || null,
            imageUpload: newTicket.imageUpload || [],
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
exports.getSupportTickets = async (req, res) => {
    try {
        const { page = 1, limit = 10, search } = req.query;

        const query = {};
        if (search) {
            query.issue = { $regex: search, $options: "i" };
        }

        const options = {
            skip: (page - 1) * limit,
            limit: parseInt(limit),
        };

        // const tickets = await supportDao.getSupports(query, options);
        const tickets = await supportDao
            .getSupports(query, options)
            .populate("user_id", "name email type");

        return successResponse(req, res, tickets, httpStatus.OK, success_messages.SUPPORT_TICKET_FETCHED);
    } catch (error) {
        console.error("Error in getSupportTickets:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
    }
};

// Fecth Details ById
// exports.getSupportTicketById = async (req, res) => {
//     try {
//         const { id } = req.params;

//         const ticket = await supportDao.getSupportById(id);

//         if (!ticket) {
//             return errorResponse(req, res, 404, "Support ticket not found");
//         }

//         const responseData = {
//             _id: ticket._id,
//             description: ticket.description,
//             issue: ticket.issue,
//             ticket_status: ticket.ticket_status,
//             createdAt: ticket.createdAt,
//             updatedAt: ticket.updatedAt,
//             user_name: ticket.created_by?.name || null,
//             imageUpload: ticket.imageUpload || null,
//         };
//         console.log("=========================", responseData)

//         return successResponse(req, res, responseData, 200, "Support ticket details fetched successfully");
//     } catch (error) {
//         console.error("Error in getSupportTicketById:", error);
//         return errorResponse(req, res, 500, "Server error");
//     }
// };

exports.getSupportTicketById = async (req, res) => {
    try {
        const { id } = req.params;

        const ticket = await supportDao
            .getSupportById(id)
            .populate("created_by", "name email type");

        if (!ticket) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.NOT_FOUND);
        }

        const responseData = {
            _id: ticket._id,
            issue: ticket.issue,
            description: ticket.description,
            ticket_status: ticket.ticket_status,
            imageUpload: ticket.imageUpload || null,
            createdAt: ticket.createdAt,
            updatedAt: ticket.updatedAt,

            // return user details
            user: ticket.created_by
                ? {
                    _id: ticket.created_by._id,
                    name: ticket.created_by.name,
                    email: ticket.created_by.email,
                    type: ticket.created_by.type,
                }
                : null,
        };

        return successResponse(
            req,
            res,
            responseData,
            httpStatus.OK, success_messages.SUPPORT_TICKET_FETCHED
        );
    } catch (error) {
        console.error("Error in getSupportTicketById:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
    }
};
