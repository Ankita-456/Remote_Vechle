const supportManagementDao = require("../../../dao/v1/super_admin/supportManagementDao");
const { successResponse, errorResponse } = require("../../../utils/apiResponse");
const httpStatus = require("http-status");
const success_messages = require("../../../helpers/success_messages");
const error_messages = require("../../../helpers/error_messages");
const CONST_KEY = require("../../../utils/constantKey");

//Get- Support-ticket
// exports.getSupportTicketsSuperAdmin = async (req, res) => {
//   try {
//     const { page = 1, limit = 10, search } = req.query;

//     const query = {};
//     if (search) {
//       query.issue = { $regex: search, $options: "i" };
//     }

//     const options = {
//       skip: (parseInt(page) - 1) * parseInt(limit),
//       limit: parseInt(limit),
//       sort: { createdAt: -1 }
//     };
//     // Fetch tickets
//     const tickets = await supportManagementDao.getSupports(query, options);
//     const total = await supportManagementDao.countSupports(query);

//     // Populate user data
//     const ticketsWithUser = await Promise.all(
//       tickets.map(async (ticket) => {
//         await ticket.populate("user_id", "name email"); // populate user_id, not name
//         return {
//           ticket_id: ticket._id,
//           issue: ticket.type,
//           description: ticket.issue,
//           ticket_status: ticket.ticket_status,
//           createdAt: ticket.createdAt,
//           updatedAt: ticket.updatedAt,
//           imageUpload: ticket.imageUpload || null,
//           user: ticket.user_id
//             ? {
//               tenant_name: ticket.user_id.name,
//               email: ticket.user_id.email
//             }
//             : null
//         };
//       })
//     );
//     return successResponse(
//       req,
//       res,
//       {
//         tickets: ticketsWithUser,
//         page: parseInt(page),
//         limit: parseInt(limit),
//         total,
//         totalPages: Math.ceil(total / parseInt(limit))
//       },
//       httpStatus.OK,
//       success_messages.SUPPORT_TICKET_FETCHED
//     );
//   } catch (error) {
//     console.error("Error in getSupportTicketsSuperAdmin:", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
//   }
// };

exports.getSupportTicketsSuperAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, status } = req.query;

    const options = {
      skip: (parseInt(page) - 1) * parseInt(limit),
      limit: parseInt(limit),
      sort: { createdAt: -1 },
      search,
      status,
    };
    const tickets = await supportManagementDao.getSupports({}, options);
    const total = await supportManagementDao.countSupports(options);
    const ticketsWithUser = await Promise.all(
      tickets.map(async (ticket) => {
        await ticket.populate("user_id", "name email");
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
                email: ticket.user_id.email,
              }
            : null,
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
        totalPages: Math.ceil(total / parseInt(limit)),
      },
      httpStatus.OK,
      success_messages.SUPPORT_TICKET_FETCHED
    );
  } catch (error) {
    console.error("Error in getSupportTicketsSuperAdmin:", error);
    return errorResponse(
      req,
      res,
      httpStatus.INTERNAL_SERVER_ERROR,
      error_messages.SERVER_ERROR
    );
  }
};

//GetDetails- Support-ticket
exports.getSupportTicketByIdSuperAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.TICKET_ID_REQUIRED);
    }

    const ticket = await supportManagementDao.getSupportById(id);
    if (!ticket) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.SUPPORT_TICKET_NOT_FOUND);
    }

    await ticket.populate("user_id", "name email");

    const ticketData = {
      ticket_id: ticket._id,
      issue: ticket.issue,
      description: ticket.description,
      ticket_status: ticket.ticket_status,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
      imageUpload: ticket.imageUpload || null,
      type: ticket.type,
      user_response: ticket.user_response,
      admin_response: ticket.admin_response,
      user: ticket.user_id
        ? {
          _id: ticket.user_id._id,
          tenant_name: ticket.user_id.name,
        }
        : null
    };
    return successResponse(
      req,
      res,
      ticketData,
      httpStatus.OK,
      success_messages.SUPPORT_TICKET_FETCHED
    );
  } catch (error) {
    console.error("Error in getSupportTicketByIdSuperAdmin:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
  }
};

//UpdateStatus- Support-ticket
exports.updateTicketResolved = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.TICKET_ID_REQUIRED);
    }

    const ticket = await supportManagementDao.getSupportById(id);
    if (!ticket) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.SUPPORT_TICKET_NOT_FOUND);
    }

    ticket.ticket_status = CONST_KEY.TICKET_STATUS.RESOLVED;
    await ticket.save();

    return successResponse(
      req,
      res,
      { ticket_id: ticket._id, ticket_status: ticket.ticket_status },
      httpStatus.OK,
      success_messages.TICKET_STATUS_UPDATED
    );

  } catch (error) {
    console.error("Error in markTicketResolved API:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
  }
};

//Submit-Response
// module.exports.submitResponse = async (req, res) => {
//   try {
//     const { ticket_id } = req.params;
//     const { type, description } = req.body;

//     if (!type || !description) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_FIELDS);
//     }

//     if (!["user", "insurance_admin"].includes(type)) {
//       return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.INVALID_TYPE);
//     }

//     const ticket = await supportManagementDao.getSupportById(ticket_id);
//     if (!ticket) {
//       return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.TICKET_NOT_FOUND);
//     }

//     if (type === "user") {
//       ticket.user_response = description;
//     } else if (type === "insurance_admin") {
//       ticket.admin_response = description;
//     }
//     ticket.type = type;

//     await ticket.save();

//     return successResponse(
//       req,
//       res,
//       ticket,
//       httpStatus.OK,
//       success_messages.RESPONSE_SUBMITTED
//     );
//   } catch (error) {
//     console.error("Error in submitResponse:", error);
//     return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
//   }
// };

module.exports.submitResponse = async (req, res) => {
  try {
    const { ticket_id } = req.params;
    const { user_response, admin_response } = req.body;
    if (!user_response && !admin_response) {
      return errorResponse(req, res, httpStatus.BAD_REQUEST, error_messages.REQUIRED_FIELDS);
    }
    const ticket = await supportManagementDao.getSupportById(ticket_id);
    if (!ticket) {
      return errorResponse(req, res, httpStatus.NOT_FOUND, error_messages.TICKET_NOT_FOUND);
    }

    if (user_response) {
      ticket.user_response = user_response;
    }

    if (admin_response) {
      ticket.admin_response = admin_response;
    }

    ticket.last_updated_at = new Date();

    await ticket.save();

    return successResponse(
      req,
      res,
      ticket,
      httpStatus.OK,
      success_messages.RESPONSE_SUBMITTED
    );
  } catch (error) {
    console.error("Error in submitResponse:", error);
    return errorResponse(req, res, httpStatus.INTERNAL_SERVER_ERROR, error_messages.SERVER_ERROR);
  }
};
