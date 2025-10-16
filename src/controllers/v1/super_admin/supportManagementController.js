const supportManagementDao = require("../../../dao/v1/super_admin/supportManagementDao");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const success_messages = require("../../../helpers/success_messages");
const error_messages = require("../../../helpers/error_messages");

exports.getSupportTicketsSuperAdmin = async (req, res) => {
    try {
        const { page = 1, limit = 10, search } = req.query;

        const query = {};
        if (search) {
            query.issue = { $regex: search, $options: "i" };
        }

        const options = {
            skip: (parseInt(page) - 1) * parseInt(limit),
            limit: parseInt(limit),
            sort: { createdAt: -1 }
        };
        // Fetch tickets
        const tickets = await supportManagementDao.getSupports(query, options);
        const total = await supportManagementDao.countSupports(query);

        // Populate user data
        const ticketsWithUser = await Promise.all(
            tickets.map(async (ticket) => {
                await ticket.populate("name");
                return {
                    ticket_id: ticket._id,
                    issue: ticket.type,
                    description: ticket.issue,
                    ticket_status: ticket.ticket_status,
                    createdAt: ticket.createdAt,
                    updatedAt: ticket.updatedAt,
                    imageUpload: ticket.imageUpload || null,
                    user: ticket.user_id
                        ? {
                            tenant_name: ticket.user_id.name,
                        }
                        : null
                };
            })
        );
        return successResponse(
            req,
            res,
            {
                tickets: ticketsWithUser,
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / parseInt(limit))
            },
            httpStatus.OK,
            success_messages.SUPPORT_TICKET_FETCHED
        );
    } catch (error) {
        console.error("Error in getSupportTicketsSuperAdmin:", error);
        return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
    }
};


// exports.getSupportTicketByIdSuperAdmin = async (req, res) => {
//   try {
//     const { id } = req.params;
//     if (!id) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.TICKET_ID_REQUIRED);
//     }

//     // Fetch ticket
//     const ticket = await supportManagementDao.getSupportById(id);
//     if (!ticket) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.TICKET_NOT_FOUND);
//     }

//     // Populate user info
//     await ticket.populate("user_id", "name email");

//     const ticketData = {
//       _id: ticket._id,
//       type: ticket.type,
//       issue: ticket.issue,
//       ticket_status: ticket.ticket_status,
//       createdAt: ticket.createdAt,
//       updatedAt: ticket.updatedAt,
//       imageUpload: ticket.imageUpload || null,
//       user: ticket.user_id
//         ? {
//             _id: ticket.user_id._id,
//             name: ticket.user_id.name,
//             email: ticket.user_id.email
//           }
//         : null
//     };

//     return successResponse(
//       req,
//       res,
//       ticketData,
//       httpStatus.OK,
//       success_messages.SUPPORT_TICKET_FETCHED
//     );
//   } catch (error) {
//     console.error("Error in getSupportTicketByIdSuperAdmin:", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
//   }
// };
