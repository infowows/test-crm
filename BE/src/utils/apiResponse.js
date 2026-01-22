// src/utils/apiResponse.js
export const successResponse = (
  res,
  data,
  message = "Success",
  statusCode = 200,
) => {
  // For AppSheet compatibility: if data is array, return it directly
  // Otherwise wrap in {success, message, data}
  if (Array.isArray(data)) {
    res.status(statusCode).json(data);
  } else {
    res.status(statusCode).json({
      success: true,
      message,
      data,
    });
  }
};

export const errorResponse = (
  res,
  message = "Error",
  statusCode = 400,
  error = null,
) => {
  res.status(statusCode).json({
    success: false,
    message,
    error,
  });
};
