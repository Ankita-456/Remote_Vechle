const nodemailer = require("nodemailer");
const config = require("../config/config");

const smtpConfig = {
  host: config.EMAIL_HOST,
  port: 465,
  secure: true,
  auth: {
    user: config.EMAIL_SERVER,
    pass: config.EMAIL_SERVER_PASSWORD,
  },
};

const transporter = nodemailer.createTransport(smtpConfig);

const sendMail = async function (emailTo,emailSubject,emailBody,Attachment = {}) {
  try {
    const mailOptions = {
      from: config.EMAIL_SERVER,
      to: emailTo,
      subject: emailSubject,
      text: emailBody,
    };
    // if (Attachment) {
    //   mailOptions.attachments = [Attachment];
    // }
    return await transporter.sendMail(mailOptions);
  } catch (error) {
    console.log("Unable to trigger sending email" ,error);
    throw error;
  }
};

const sendMailToMultiUsers = async function (emailTo,emailSubject,emailBody,Attachment = {}) {
  try {
    const mailOptions = {
      from: config.EMAIL_SERVER,
      to: emailTo.join(', '),
      subject: emailSubject,
      text: emailBody,
    };
    if (Attachment) {
      mailOptions.attachments = [Attachment];
    }

    return await transporter.sendMail(mailOptions);
  } catch (error) {
    console.log("Unable to trigger sending email" ,error);
    throw error;
  }
};

module.exports = { sendMail,sendMailToMultiUsers };