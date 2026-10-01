// Central error handler — the LAST middleware mounted in app.js.
// Turns any thrown error into the standard { success: false, error } envelope.
// Known errors (ApiError) keep their status + message; everything else becomes
// a generic 500 so we never leak internals/stack traces to the client.

export const errorMiddleware = (err, req, res, _next) => {
  const status = err.statusCode || 500;
  const message = err.statusCode ? err.message : "Internal server error";

  console.error(`[${req.method} ${req.originalUrl}]`, err);

  res.status(status).json({ success: false, error: message });
};
