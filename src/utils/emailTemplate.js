module.exports = {

  superAdminForgotPassword: (resetLink) => ({
    emailSubject: "Remote Vehicle :Password Reset Request",
    emailBody: `
      Dear User,

      We received a request to reset your password for your account on Remote Vehicle. 
      If you made this request, please click the link below to reset your password:
    
      ${resetLink}

      If you did not initiate this request, please disregard this email. 
      Your account remains secure.

      Best regards,  
      Remote Vehicle Team
    `
  }),

  addTenant: (companyName, loginUrl, companyAdminEmail, randomPassword) => ({
    emailSubject: "Subject: Your InsurAI Admin Account Has Been Successfully Created",
    emailBody: `
      Dear ${companyName},

      Your Insurance Admin account has been created successfully.

      You may access your account using the link below:
            Login URL: ${loginUrl}
            Email: ${companyAdminEmail}
            Password: ${randomPassword}

      If you did not request the creation of this account, please disregard this email.
      If you did, we strongly recommend logging in and updating your password immediately for security purposes.

      Best regards,  
      InsurAI Support Team
    `
  }),

  updateTenant: (companyName, loginUrl, companyAdminEmail, randomPassword) => ({
    emailSubject: "Your InsurAI Admin Account Has Been Successfully Created",
    emailBody: `
      Dear ${companyName},

      Your Insurance Admin account has been created successfully.

      You may access your account using the link below:
            Login URL: ${loginUrl}
            Email: ${companyAdminEmail}
            Password: ${randomPassword}

      If you did not request the creation of this account, please disregard this email.
      If you did, we strongly recommend logging in and updating your password immediately for security purposes.

      Best regards,  
      InsurAI Support Team
    `
  }),

  supportTicketCreated: (agentName, issue, description, ticketId, ticketStatus, createdAt) => ({
    emailSubject: `New Support Ticket Created for Agent: ${agentName}`,
    emailBody: `
    Dear Super Admin,

    A new support ticket has been created in the system.

    Ticket Details:

        Agent Name   : ${agentName}
        Session ID   : ${ticketId}
        Issue Type   : ${issue}
        Description  : ${description}
        Status       : ${ticketStatus}
        createdAt    : ${createdAt}

    Please log in to your admin dashboard to review this ticket.

    Best regards,
    InsurAI Support Team
  `
  })
};