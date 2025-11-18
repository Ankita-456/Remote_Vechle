const supportDao = require("../../../dao/v1/insurance_admin/supportAdminDao");
const userDao = require("../../../dao/v1/user/userDao");
const httpStatus = require("http-status");
const { successResponse, errorResponse } = require('../../../utils/apiResponse');
const CONST_KEY = require("../../../utils/constantKey");
const error_messages = require("../../../helpers/error_messages");
const success_messages = require("../../../helpers/success_messages");
const mongoose = require("mongoose");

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

// exports.getSupportTickets = async (req, res) => {
//   try {
//     const { page = 1, limit = 10, search } = req.query;
//     const loggedInUser = req.insurance_admin;
//     const query = {};

//     let allowedUserIds = [];
//     const isSubAdmin = !!loggedInUser.created_by;

//     if (isSubAdmin) {

//       const subAdminId = loggedInUser._id;
//       const parentAdminId = loggedInUser.created_by;

//       const parentUsers = await userDao.find(
//         { created_by: parentAdminId },
//         "_id"
//       );

//       const subUsers = await userDao.find(
//         { created_by: subAdminId },
//         "_id"
//       );

//       let allAllowedUsers = [
//         ...parentUsers.map(u => u._id),
//         ...subUsers.map(u => u._id),
//         subAdminId,
//         parentAdminId
//       ];

//       query.user_id = { $in: allAllowedUsers };
//     }
//     else {
//       const adminId = loggedInUser._id;

//       const subAdmins = await userDao.find(
//         { created_by: adminId, role_type: "sub_admin" },
//         "_id"
//       );
//       const subAdminIds = subAdmins.map(sa => sa._id);

//       const users = await userDao.find(
//         { created_by: { $in: [adminId, ...subAdminIds] } },
//         "_id"
//       );

//       allowedUserIds = users.map(u => u._id);
//       query.user_id = { $in: allowedUserIds };
//     }
//     const skip = (page - 1) * limit;
//     const limitNum = parseInt(limit);

//     let tickets = await supportDao
//       .getSupports(query, { skip: 0, limit: 0 })
//       .populate("user_id", "name email created_by");

//     if (search) {
//       const regex = new RegExp(search, "i");
//       tickets = tickets.filter(ticket =>
//         regex.test(ticket._id.toString()) ||
//         regex.test(ticket.user_id?.name || "") ||
//         regex.test(ticket.issue || "") ||
//         regex.test(ticket.description || "")
//       );
//     }

//     const totalCount = tickets.length;
//     const paginatedTickets = tickets.slice(skip, skip + limitNum);

//     const formattedTickets = paginatedTickets.map(ticket => ({
//       _id: ticket._id,
//       agent_name: ticket.user_id?.name || null,
//       description: ticket.description,
//       issue: ticket.issue,
//       ticket_status: ticket.ticket_status,
//       imageUpload: ticket.imageUpload,
//       admin_response: ticket.admin_response,
//       createdAt: ticket.createdAt,
//     }));

//     const pagination = {
//       totalRecords: totalCount,
//       currentPage: parseInt(page),
//       totalPages: Math.ceil(totalCount / limitNum),
//       pageSize: limitNum,
//     };

//     return successResponse(
//       req,
//       res,
//       { tickets: formattedTickets, pagination },
//       httpStatus.OK,
//       success_messages.SUPPORT_TICKET_FETCHED
//     );

//   } catch (error) {
//     console.error("Error in getSupportTickets:", error);
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       error_messages.SERVER_ERROR
//     );
//   }
// };

exports.getSupportTickets = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const loggedInUser = req.insurance_admin;
    const query = {};

    const skip = (page - 1) * limit;
    const limitNum = parseInt(limit);

    let allowedUserIds = [];

    if (loggedInUser.created_by) {
      // Sub-admin login
      const subAdminId = loggedInUser._id;
      const adminId = loggedInUser.created_by;

      const users = await userDao.find({
        $or: [
          { _id: subAdminId },          // sub-admin themselves
          { created_by: subAdminId },   // users created by sub-admin
          { created_by: adminId }       // users created by admin
        ]
      }, "_id");

      allowedUserIds = users.map(u => u._id);
      query.user_id = { $in: allowedUserIds };
    }
    else {
      const adminId = loggedInUser._id;

      const subAdmins = await userDao.find({ created_by: adminId }, "_id");
      const subAdminIds = subAdmins.map(sa => sa._id);

      const users = await userDao.find({ created_by: { $in: [adminId, ...subAdminIds] } }, "_id");
      allowedUserIds = users.map(u => u._id);

      allowedUserIds.push(adminId);
    }

    query.user_id = { $in: allowedUserIds };

    // Fetch tickets
    let tickets = await supportDao
      .getSupports(query, { skip: 0, limit: 0 })
      .populate("user_id", "name email created_by")
      .lean();

    // Apply search filter
    if (search) {
      const regex = new RegExp(search, "i");
      tickets = tickets.filter(ticket =>
        regex.test(ticket._id.toString()) ||
        regex.test(ticket.user_id?.name || "") ||
        regex.test(ticket.issue || "") ||
        regex.test(ticket.description || "")
      );
    }

    // Pagination
    const totalCount = tickets.length;
    const paginatedTickets = tickets.slice(skip, skip + limitNum);

    // Format response
    const formattedTickets = paginatedTickets.map(ticket => ({
      _id: ticket._id,
      agent_name: ticket.user_id?.name || null,
      description: ticket.description,
      issue: ticket.issue,
      ticket_status: ticket.ticket_status,
      imageUpload: ticket.imageUpload,
      admin_response: ticket.admin_response,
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


// exports.getSupportTickets = async (req, res) => {
//   try {
//     const { page = 1, limit = 10, search } = req.query;
//     const loggedInUser = req.insurance_admin;
//     const query = {};

//     const skip = (page - 1) * limit;
//     const limitNum = parseInt(limit);

//     // Determine allowed users based on login type
//     let allowedUserIds = [];

//     if (loggedInUser.created_by) {
//       // Sub-admin login
//       const subAdminId = loggedInUser._id;

//       // Users created by this sub-admin
//       const subUsers = await userDao.find({ created_by: subAdminId }, "_id");
//       allowedUserIds = subUsers.map(u => u._id);

//       // Optionally include sub-admin themselves if they can create tickets
//       allowedUserIds.push(subAdminId);

//       query.user_id = { $in: allowedUserIds };
//     } else {
//       // Admin login
//       const adminId = loggedInUser._id;

//       // All sub-admins created by this admin
//       const subAdmins = await userDao.find({ created_by: adminId, role_type: "sub_admin" }, "_id");
//       const subAdminIds = subAdmins.map(sa => sa._id);

//       // Users created by admin and sub-admins
//       const users = await userDao.find({ created_by: { $in: [adminId, ...subAdminIds] } }, "_id");
//       allowedUserIds = users.map(u => u._id);

//       // Optionally include admin themselves if they can create tickets
//       allowedUserIds.push(adminId);

//       query.user_id = { $in: allowedUserIds };
//     }

//     // Fetch tickets with populated user info
//     let tickets = await supportDao
//       .getSupports(query, { skip: 0, limit: 0 })
//       .populate("user_id", "name email created_by")
//       .lean();

//     // Search filter
//     if (search) {
//       const regex = new RegExp(search, "i");
//       tickets = tickets.filter(ticket =>
//         regex.test(ticket._id.toString()) ||
//         regex.test(ticket.user_id?.name || "") ||
//         regex.test(ticket.issue || "") ||
//         regex.test(ticket.description || "")
//       );
//     }

//     // Pagination
//     const totalCount = tickets.length;
//     const paginatedTickets = tickets.slice(skip, skip + limitNum);

//     // Format response
//     const formattedTickets = paginatedTickets.map(ticket => ({
//       _id: ticket._id,
//       agent_name: ticket.user_id?.name || null,
//       description: ticket.description,
//       issue: ticket.issue,
//       ticket_status: ticket.ticket_status,
//       imageUpload: ticket.imageUpload,
//       admin_response: ticket.admin_response,
//       createdAt: ticket.createdAt,
//     }));

//     const pagination = {
//       totalRecords: totalCount,
//       currentPage: parseInt(page),
//       totalPages: Math.ceil(totalCount / limitNum),
//       pageSize: limitNum,
//     };

//     return successResponse(
//       req,
//       res,
//       { tickets: formattedTickets, pagination },
//       httpStatus.OK,
//       success_messages.SUPPORT_TICKET_FETCHED
//     );

//   } catch (error) {
//     console.error("Error in getSupportTickets:", error);
//     return errorResponse(
//       req,
//       res,
//       httpStatus.INTERNAL_SERVER_ERROR,
//       error_messages.SERVER_ERROR
//     );
//   }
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
      admin_response: ticket.admin_response,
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
