const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../../.env') });

module.exports = {
  ENV: process.env.NODE_ENV,
  PORT: process.env.PORT,
  MONGO_URI : process.env.mongoURI,
  JWT_SECRET : process.env.JWT_SECRET,
  SERVER_URL:process.env.SERVER_URL,
  ADMIN_URL:process.env.ADMIN_URL
};