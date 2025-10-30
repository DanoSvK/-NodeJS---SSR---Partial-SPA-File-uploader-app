const { Router } = require("express");
const errorRouter = Router();
const AppError = require("../middlewares/errorMiddleware").AppError;

// Send user to error page if non-existent page is accessed
errorRouter.use((req, res, next) => {
  req.isPageRequest = true;
  next(new AppError("Page not found!", 404));
});

module.exports = errorRouter;
