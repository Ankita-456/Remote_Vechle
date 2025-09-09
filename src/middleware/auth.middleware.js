const jwt = require('jsonwebtoken');
const CONST_KEY = require('../utils/constantKey');
const { errorResponse } = require('../utils/apiResponse');

const authenticateJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(' ')[1];

    jwt.verify(token, CONST_KEY.JWT_SECRET, (err, user) => {
      if (err) {
        return errorResponse(res, "Invalid token", 403);
      }
      req.user = user; 
      next();
    });
  } else {
    return errorResponse(res, "Authorization token missing", 401);
  }
};

module.exports = authenticateJWT;
