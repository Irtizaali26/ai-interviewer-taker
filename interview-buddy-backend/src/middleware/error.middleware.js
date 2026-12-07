// Central error handler — the LAST middleware mounted in app.js.
// Turns any thrown error into the standard { success: false, error } envelope.
// Known errors (ApiError) keep their status + message; everything else becomes
// a generic 500 so we never leak internals/stack traces to the client.

export const errorMiddleware = (err, req, res, _next) => {
  const status = err.statusCode || 500;
  const message = err.statusCode ? err.message : "Internal server error";

  // Client errors are expected traffic — one line; server errors keep the stack.
  if (status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  } else if (process.env.NODE_ENV !== "test") {
    console.warn(`[${req.method} ${req.originalUrl}] ${status} ${message}`);
  }

  res.status(status).json({ success: false, error: message });
};
