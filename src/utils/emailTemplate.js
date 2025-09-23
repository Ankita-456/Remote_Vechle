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
  })
  
};