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
  
    addTenant: (companyName,loginUrl,companyAdminEmail,randomPassword) => ({
    emailSubject: "Remote Vehicle :Insurance Admin Account Created Request",
    emailBody: `
      Dear ${companyName},

      Your Insurance Admin account has been created successfully.

            Login URL: ${loginUrl}
            Email: ${companyAdminEmail}
            Password: ${randomPassword}

      If you did not initiate this request, please disregard this email. 
      or Please login and change your password immediately.

      Best regards,  
      Remote Vehicle Team
    `
  }),

updateTenant: (companyName,loginUrl,companyAdminEmail,randomPassword) => ({
    emailSubject: "Remote Vehicle :Insurance Admin Account Email Update Request",
    emailBody: `
      Dear ${companyName},

      Your Insurance Admin account email has been updated successfully.

            Login URL: ${loginUrl}
            Email: ${companyAdminEmail}
            Password: ${randomPassword}

      If you did not initiate this request, please disregard this email. 
      or Please login and change your password immediately.

      Best regards,  
      Remote Vehicle Team
    `
  })
};