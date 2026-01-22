// src/middleware/errorHandler.js
export const errorHandler = (err, req, res, next) => {
  console.error("❌ Error:", err);

  const status = err.status || 500;
  const message = err.message || "Internal Server Error";

  res.status(status).json({
    success: false,
    error: {
      status,
      message,
      details: process.env.NODE_ENV === "development" ? err.stack : undefined,
    },
  });
};

export default errorHandler;
