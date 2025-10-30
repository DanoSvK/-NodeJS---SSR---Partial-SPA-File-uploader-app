class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";
    this.isOperational = true;
  }
}

function errorHandler(err, req, res, next) {
  if (req.isPageRequest) {
    return res.status(err.statusCode || 500).render("error", {
      message: err.message || "Something went wrong",
    });
  }

  if (err.isOperational) {
    return res
      .status(err.statusCode)
      .json({ success: false, message: err.message });
  }

  res.status(500).json({
    success: false,
    message: "Internal server error. Try again later.",
  });
}

module.exports = { AppError, errorHandler };
