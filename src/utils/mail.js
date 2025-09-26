// const nodemailer = require("nodemailer");
// const config = require("../config/config");

// const smtpConfig = {
//   service: "gmail",
//   host: config.EMAIL_HOST,
//   port: 465,
//   secure: true,
//   auth: {
//     user: config.EMAIL_SERVER,
//     pass: config.EMAIL_SERVER_PASSWORD,
//   },
// };

// const transporter = nodemailer.createTransport(smtpConfig);

// const sendMail = async function (emailTo,emailSubject,emailBody,Attachment = {}) {
//   try {
//     const mailOptions = {
//       from: config.EMAIL_SERVER,
//       to: emailTo,
//       subject: emailSubject,
//       text: emailBody,
//     };
    
//     // if (Attachment) {
//     //   mailOptions.attachments = [Attachment];
//     // }
//     return await transporter.sendMail(mailOptions);
//   } catch (error) {
//     console.log("Unable to trigger sending email", error);
//     throw error;
//   }
// };

// const sendMailToMultiUsers = async function (emailTo, emailSubject, emailBody, Attachment = {}) {
//   try {
//     const mailOptions = {
//       from: config.EMAIL_SERVER,
//       to: emailTo.join(', '),
//       subject: emailSubject,
//       text: emailBody,
//     };
//     if (Attachment) {
//       mailOptions.attachments = [Attachment];
//     }

//     return await transporter.sendMail(mailOptions);
//   } catch (error) {
//     console.log("Unable to trigger sending email", error);
//     console.log("Unable to trigger sending email" ,error);
//     throw error;
//   }
// };

// module.exports = { sendMail, sendMailToMultiUsers };

// // require("dotenv").config();
// // const axios = require("axios");
// // const qs = require("qs");
// // const nodemailer = require("nodemailer");

// // const getAccessToken = async () => {
// //   try {
// //     const tokenUrl = `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}/oauth2/v2.0/token`;
// //     const body = qs.stringify({
// //       client_id: process.env.AZURE_CLIENT_ID,
// //       client_secret: process.env.AZURE_CLIENT_SECRET,
// //       scope: "https://outlook.office365.com/.default",
// //       grant_type: "client_credentials",
// //     });

// //     const response = await axios.post(tokenUrl, body, {
// //       headers: { "Content-Type": "application/x-www-form-urlencoded" },
// //     });

// //     return response.data.access_token;
// //   } catch (error) {
// //     console.error("Error fetching access token:", error.response?.data || error.message);
// //     throw new Error("TOKEN_FETCH_FAILED");
// //   }
// // };

// // const sendMail = async (to, subject, text) => {
// //   try {
// //     const accessToken = await getAccessToken();

// //     const transporter = nodemailer.createTransport({
// //       host: "smtp.office365.com",
// //       port: 587,
// //       secure: false,
// //       auth: {
// //         type: "OAuth2",
// //         user: process.env.SMTP_USER_EMAIL,
// //         accessToken,
// //       },
// //     });
// //     console.log("tranporter---------------", transporter)
    
// //     const info = await transporter.sendMail({
// //       from: "insurai@lapapasavvas.com",
// //       to: "ankita.gupta@quytech.com",
// //       subject: "Hello",
// //       text,
// //     });

// //     console.log("Mail sent:", info.messageId);
// //     return info;
// //   } catch (err) {
// //     console.error("Error sending mail:", err.response?.data || err.message);
// //     throw new Error("MAIL_SEND_FAILED");
// //   }
// // };

// // module.exports = { sendMail, getAccessToken };
const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_SERVER,         // your gmail
    pass: process.env.EMAIL_SERVER_PASSWORD // your gmail password / app password
  },
});

const sendMail = async (to, subject, body) => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_SERVER,
      to,
      subject,
      text: body,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("Mail sent successfully:", info.messageId);
    return info;
  } catch (error) {
    console.error("Error sending mail:", error);
    throw error;
  }
};

module.exports = { sendMail };
