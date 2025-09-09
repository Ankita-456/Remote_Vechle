const successResponse = (res, message, data = {}, code = 200) => {
  return res.status(code).json({
    success: true,
    message,
    data,
    code,
  });
};

const errorResponse = (res, message = "Something went wrong", code = 500, error = null) => {
  return res.status(code).json({
    success: false,
    message,
    error,
    code,
  });
};

module.exports = { successResponse, errorResponse };
