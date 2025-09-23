const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../../.env') });

module.exports = {
  ENV: process.env.NODE_ENV,
  PORT: process.env.PORT,
  MONGO_URI : process.env.mongoURI,
  JWT_SECRET : process.env.JWT_SECRET,
  JWT_ACCESS_EXPIRATION_MINUTES : process.env.JWT_ACCESS_EXPIRATION_MINUTES,
  SERVER_URL:process.env.SERVER_URL,
  ADMIN_URL:process.env.ADMIN_URL,
  INSURANCE_ADMIN_URL : process.env.INSURANCE_ADMIN_URL,
  SUPER_ADMIN_URL: process.env.SUPER_ADMIN_URL,
  EMAIL_HOST : process.env.EMAIL_HOST,
  EMAIL_SERVER : process.env.EMAIL_SERVER,
  EMAIL_SERVER_PASSWORD : process.env.EMAIL_SERVER_PASSWORD,

};