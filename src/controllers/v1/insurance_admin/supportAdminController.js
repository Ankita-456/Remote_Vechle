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
        const { type, issue } = req.body;
        if (!type || !issue) {
            return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.SUPPORT_DATA_REQUIRED);
        }

        const loggedInAdmin = req.insurance_admin;
        const userInfo = await userDao.findById(loggedInAdmin._id);

        if (!userInfo) {
            return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.USER_NOT_FOUND);
        }

        // Handle uploaded files safely
        let imageUpload = [];
        if (req.files && req.files.length > 0) {
            imageUpload = req.files.map(file => `${process.env.BASE_URL}/fileUpload/${file.filename}`);
        }

        const supportData = {
            user_id: userInfo._id,
            agent_name: userInfo.name,
            type,
            issue,
            ticket_status: CONST_KEY.TICKET_STATUS.IN_PROGRESS,
            imageUpload, // save array of URLs
            created_by: userInfo._id,
            updated_by: userInfo._id,
        };

        const newTicket = await supportDao.createSupport(supportData);

        const responseData = {
            _id: newTicket._id,
            type: newTicket.type,
            issue: newTicket.issue,
            status: newTicket.status,
            ticket_status: newTicket.ticket_status,
            createdAt: newTicket.createdAt,
            user_name: userInfo.name || null,
            imageUpload: newTicket.imageUpload || [], // return array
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



// exports.updateSupportTicket = async (req, res) => {
//     try {
//         const { id } = req.params;
//         const { type, issue, ticket_status } = req.body;
//         const loggedInAdmin = req.insurance_admin;

//         const ticket = await supportDao.findSupportById(id);

//         if (!ticket || ticket.created_by.toString() !== loggedInAdmin._id.toString()) {
//             return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.SUPPORT_TICKET_NOT_FOUND);
//         }

//         const updatedData = {};
//         if (type) updatedData.type = type;
//         if (issue) updatedData.issue = issue;
//         if (ticket_status) updatedData.ticket_status = ticket_status;
//         updatedData.updated_by = loggedInAdmin._id;

//         const updatedTicket = await supportDao.updateSupport(id, updatedData);

//         const responseData = {
//             _id: updatedTicket._id,
//             type: updatedTicket.type,
//             issue: updatedTicket.issue,
//             status: updatedTicket.status,
//             ticket_status: updatedTicket.ticket_status,
//             createdAt: updatedTicket.createdAt,
//             updatedAt: updatedTicket.updatedAt,
//             user_name: updatedTicket.agent_name,
//         };

//         return successResponse(req, res, responseData, httpStatus.OK, success_messages.SUPPORT_TICKET_UPDATED);
//     } catch (error) {
//         console.error("Error in updateSupportTicket:", error);
//         return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
//     }
// };
