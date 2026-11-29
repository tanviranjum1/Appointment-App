const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

const errorHandler = (err, req, res, next) => {
  const statusCode = err.status || (res.statusCode === 200 ? 500 : res.statusCode);
  res.status(statusCode);
  res.json({
    message: statusCode >= 500 && !err.status ? "Unexpected server error" : err.message,
    stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
};

exports.notFound = notFound;
exports.errorHandler = errorHandler;
